import { create } from 'zustand';
import { SEED } from '@/lib/seed';
import type { BizId, PlatformId, SeedMedia, SeedPost } from '@/lib/seed/types';
import { dateKeyFromDate, formatDateLabel } from '@/lib/posts/dates';
import { useAppStore } from '@/lib/store/appStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { createBrowserClient } from '@/lib/db/supabase';
import { uploadMediaFile } from '@/lib/db/queries';
import type {
  GenerateImageRequest,
  GenerateImageResponse,
  GenerateImageErrorResponse,
  GenerateRequest,
  GenerateResponse,
  TransformKind,
  TransformRequest,
  TransformResponse,
} from '@/lib/ai/types';

function activeBizOrEmpty(): string {
  return useAppStore.getState().activeBusinessId ?? '';
}

function getBusiness(id: string) {
  return useBusinessStore.getState().businesses[id as BizId];
}

function getPlatform(id: string) {
  return SEED.platforms.find((p) => p.id === id);
}

function formatToType(format: string): string {
  switch (format) {
    case 'Short video':
      return 'Reel';
    case 'LinkedIn post':
      return 'Post';
    case 'X thread':
      return 'Thread';
    default:
      return format.replace(/ post$/, '');
  }
}

const transformToastMap: Record<TransformKind, string> = {
  rewrite: 'Caption rewritten',
  shorten: 'Caption shortened',
  expand: 'Caption expanded',
  bold: 'Caption made bolder',
  translate: 'Caption translated',
  improveCta: 'CTA improved',
  hashtags: 'Hashtags updated',
};

export interface StudioState {
  prompt: string;
  biz: string;
  plats: string[];
  format: string;
  campaign: string;
  audience: string;
  objective: string;
  tone: string;
  lang: string;
  cta: string;
  length: string;
  creativity: number;
  model: string;
  ctxProduct: boolean;
  ctxPillars: boolean;
  ctxOffer: boolean;
  generating: boolean;
  generated: boolean;
  version: 1 | 2 | 3;
  preview: string;
  imgRatio: string;
  imgGen: boolean;
  imgGenLoading: boolean;
  imgUrl: string;
  skill: string | null;
  hookIdx: number;
  /** When set, save actions update this post instead of inserting a new one. */
  editingPostId: string | null;

  hooks: string[];
  captions: { v1: string; v2: string; v3: string };
  hashtags: string[];
  ctaLine: string;
  caption: string;
  captionLive: string;
  capKey: number;
  /** Client "request changes" note — shown when editing a post that has feedback. */
  clientFeedback: string | null;

  setField: (patch: Partial<StudioState>) => void;
  setBiz: (id: string) => void;
  syncActiveBusiness: (id: string | null) => void;
  togglePlat: (k: string) => void;
  toggleCtx: (k: 'ctxProduct' | 'ctxPillars' | 'ctxOffer') => void;
  setCreativity: (n: number) => void;
  generate: () => Promise<void>;
  setVersion: (n: 1 | 2 | 3) => void;
  regenHook: () => void;
  applyTransform: (kind: TransformKind) => Promise<void>;
  editCaption: (text: string) => void;
  setPreview: (k: string) => void;
  setRatio: (r: string) => void;
  genImage: () => Promise<void>;
  loadStudio: (
    partial: Partial<Omit<StudioState, 'generate'>> & {
      generate?: boolean;
      editingPostId?: string | null;
    }
  ) => void;
  saveDraft: () => Promise<void>;
  sendForApproval: () => Promise<void>;
  schedule: (day: number, time: string) => Promise<void>;
  publishNow: () => Promise<void>;
  reset: () => void;
}

const defaultState = () => ({
  prompt: '',
  biz: activeBizOrEmpty(),
  plats: ['ig'] as string[],
  format: 'Social post',
  campaign: 'None',
  audience: 'Brand default',
  objective: 'Engagement',
  tone: 'Brand voice',
  lang: 'SQ + EN',
  cta: 'Soft ask',
  length: 'Medium',
  creativity: 70,
  model: 'Claude Sonnet 4.5',
  ctxProduct: true,
  ctxPillars: true,
  ctxOffer: false,
  generating: false,
  generated: false,
  version: 1 as 1 | 2 | 3,
  preview: 'ig',
  imgRatio: '4:5',
  imgGen: false,
  imgGenLoading: false,
  imgUrl: '',
  skill: null as string | null,
  hookIdx: 0,
  editingPostId: null as string | null,

  hooks: [] as string[],
  captions: { v1: '', v2: '', v3: '' },
  hashtags: [] as string[],
  ctaLine: '',
  caption: '',
  captionLive: '',
  capKey: 1,
  clientFeedback: null as string | null,
});

function buildPostFromState(
  state: StudioState,
  overrides: Partial<Pick<SeedPost, 'status' | 'day' | 'time' | 'feedback' | 'camp' | 'id'>>
): SeedPost {
  const biz = (state.biz as BizId) || (useAppStore.getState().activeBusinessId as BizId) || '';
  const pl = (state.plats[0] as PlatformId) ?? 'ig';
  const title = (state.captionLive.split('\n')[0] || '').slice(0, 64);
  return {
    id: overrides.id ?? state.editingPostId ?? crypto.randomUUID(),
    biz,
    pl,
    type: formatToType(state.format),
    day: overrides.day ?? dateKeyFromDate(new Date()),
    time: overrides.time ?? '10:00',
    status: overrides.status ?? 'draft',
    title,
    camp: overrides.camp ?? (state.campaign === 'None' ? '' : state.campaign),
    er: '',
    reach: '',
    hook: state.hooks[state.hookIdx] || undefined,
    caption: state.captionLive || undefined,
    hashtags: state.hashtags.length ? state.hashtags : undefined,
    cta: state.ctaLine || undefined,
    imageUrl: state.imgUrl.startsWith('http') ? state.imgUrl : undefined,
    feedback: overrides.feedback,
  };
}

async function persistStudioPost(
  state: StudioState,
  overrides: Partial<Pick<SeedPost, 'status' | 'day' | 'time' | 'feedback' | 'camp'>>
): Promise<void> {
  if (!state.biz) {
    useAppStore.getState().showToast('Select a business first');
    return;
  }

  const posts = usePostsStore.getState();
  if (state.editingPostId) {
    const existing = posts.posts.find((p) => p.id === state.editingPostId);
    const post = buildPostFromState(state, {
      ...overrides,
      id: state.editingPostId,
      day: overrides.day ?? existing?.day ?? dateKeyFromDate(new Date()),
      time: overrides.time ?? existing?.time ?? '10:00',
    });
    await posts.updatePost(state.editingPostId, post);
  } else {
    const post = buildPostFromState(state, overrides);
    await posts.addPost(post);
  }
}

/** Decode base64 image data into a File for Storage upload (browser only). */
function base64ToFile(base64: string, mimeType: string, name: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], name, { type: mimeType });
}

let genImageCounter = 0;

async function persistGeneratedImage(
  data: GenerateImageResponse,
  businessId: string
): Promise<void> {
  const userId = useMediaStore.getState().userId;
  if (!userId) return;

  genImageCounter += 1;
  const id = `img${Date.now()}${genImageCounter}`;
  const ext = data.mimeType.split('/')[1] || 'png';
  const file = base64ToFile(data.imageBase64, data.mimeType, `${id}.${ext}`);
  const biz = getBusiness(businessId);

  try {
    const client = createBrowserClient();
    const { storagePath, url } = await uploadMediaFile(client, file, userId, id);
    const media: SeedMedia = {
      id,
      biz: (businessId as BizId) ?? '',
      kind: 'AI',
      title: `AI image — ${biz?.name ?? businessId}`,
      tag: 'generated',
      url,
      storagePath,
    };
    await useMediaStore.getState().addMedia(media, { mime: data.mimeType, sizeBytes: file.size });
    useStudioStore.setState((s) => (s.imgGen ? { imgUrl: url } : {}));
  } catch (err) {
    console.error('Could not save generated image to media library', err);
  }
}

export const useStudioStore = create<StudioState>((set, get) => ({
  ...defaultState(),

  setField: (patch) => set(patch),

  setBiz: (id) => {
    set({ biz: id });
    useAppStore.getState().setActiveBusiness(id);
    if (get().generated) {
      void get().generate();
    }
  },

  /** Keep studio biz aligned with the global active business when not editing a post. */
  syncActiveBusiness: (id) => {
    if (!id) return;
    if (get().editingPostId) return;
    if (get().biz === id) return;
    set({ biz: id });
  },

  togglePlat: (k) => {
    const current = get().plats;
    const next = current.includes(k) ? current.filter((p) => p !== k) : [...current, k];
    set({ plats: next.length > 0 ? next : ['ig'] });
  },

  toggleCtx: (k) => set((s) => ({ [k]: !s[k] } as Partial<StudioState>)),

  setCreativity: (n) => set({ creativity: n }),

  generate: async () => {
    set({ generating: true, generated: false });
    const s = get();
    if (!s.biz) {
      set({ generating: false });
      useAppStore.getState().showToast('Select a business first');
      return;
    }
    const req: GenerateRequest = {
      prompt: s.prompt,
      businessId: s.biz,
      brand: useBusinessStore.getState().businesses[s.biz as BizId],
      format: s.format,
      platforms: s.plats,
      tone: s.tone,
      language: s.lang,
      ctaStyle: s.cta,
      length: s.length,
      objective: s.objective,
      audience: s.audience,
      creativity: s.creativity,
      model: s.model,
      useProducts: s.ctxProduct,
      usePillars: s.ctxPillars,
      useOffers: s.ctxOffer,
    };
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      const data = (await res.json()) as GenerateResponse & { error?: string };
      if (!res.ok || data.error) {
        set({ generating: false });
        useAppStore
          .getState()
          .showToast(
            data.error === 'unavailable'
              ? 'AI is unavailable right now — check your API key or budget'
              : 'Generation failed'
          );
        return;
      }
      set((state) => ({
        hooks: data.hooks,
        captions: data.captions,
        hashtags: data.hashtags,
        ctaLine: data.cta,
        generating: false,
        generated: true,
        version: 1,
        hookIdx: 0,
        caption: data.captions.v1,
        captionLive: data.captions.v1,
        capKey: state.capKey + 1,
      }));
    } catch {
      set({ generating: false });
      useAppStore.getState().showToast('Generation failed');
    }
  },

  setVersion: (n) => {
    const captions = get().captions;
    const key = `v${n}` as 'v1' | 'v2' | 'v3';
    const text = captions[key];
    set((state) => ({
      version: n,
      caption: text,
      captionLive: text,
      capKey: state.capKey + 1,
    }));
  },

  regenHook: () => set((s) => ({ hookIdx: (s.hookIdx + 1) % Math.max(1, s.hooks.length || 1) })),

  applyTransform: async (kind) => {
    const s = get();
    const req: TransformRequest = {
      caption: s.captionLive,
      kind,
      businessId: s.biz,
      language: s.lang,
    };
    try {
      const res = await fetch('/api/ai/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      const data = (await res.json()) as TransformResponse & { error?: string };
      if (!res.ok || data.error || !data.caption) {
        useAppStore
          .getState()
          .showToast(
            data.error === 'unavailable'
              ? 'AI is unavailable right now'
              : 'Transform failed'
          );
        return;
      }
      set((state) => ({
        caption: data.caption,
        captionLive: data.caption,
        capKey: state.capKey + 1,
      }));
      useAppStore.getState().showToast(transformToastMap[kind]);
    } catch {
      useAppStore.getState().showToast('Transform failed');
    }
  },

  editCaption: (text) => set({ captionLive: text }),

  setPreview: (k) => set({ preview: k }),

  setRatio: (r) => set({ imgRatio: r }),

  genImage: async () => {
    const s = get();
    if (s.imgGenLoading) return;
    set({ imgGenLoading: true });

    const req: GenerateImageRequest = {
      businessId: s.biz,
      brand: useBusinessStore.getState().businesses[s.biz as BizId],
      ratio: s.imgRatio,
      hook: s.hooks[s.hookIdx],
      caption: s.captionLive || s.caption,
      prompt: s.prompt,
      format: s.format,
    };

    try {
      const res = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error('Image generation failed');
      const data = (await res.json()) as GenerateImageResponse | GenerateImageErrorResponse;

      if ('error' in data) {
        set({ imgGenLoading: false });
        const messages: Record<GenerateImageErrorResponse['error'], string> = {
          unavailable: 'Image generation is not configured yet',
          quota: 'Image quota reached — enable billing on your Gemini key',
          failed: 'Image generation failed',
        };
        useAppStore.getState().showToast(messages[data.error]);
        return;
      }

      const dataUrl = `data:${data.mimeType};base64,${data.imageBase64}`;
      set({ imgGen: true, imgGenLoading: false, imgUrl: dataUrl });
      useAppStore.getState().showToast('Image generated');
      void persistGeneratedImage(data, req.businessId);
    } catch {
      set({ imgGenLoading: false });
      useAppStore.getState().showToast('Image generation failed');
    }
  },

  loadStudio: (partial) => {
    const { generate: shouldGenerate, ...rest } = partial;
    const active = useAppStore.getState().activeBusinessId;
    const nextBiz = rest.biz ?? active ?? get().biz;
    if (rest.biz) {
      useAppStore.getState().setActiveBusiness(rest.biz);
    }
    set({
      ...rest,
      biz: nextBiz || '',
    } as Partial<StudioState>);
    if (shouldGenerate) {
      void get().generate();
    }
  },

  saveDraft: async () => {
    const state = get();
    await persistStudioPost(state, { status: 'draft', feedback: undefined });
    set({ clientFeedback: null });
    const biz = getBusiness(state.biz);
    useAppStore.getState().showToast(`Draft saved to ${biz?.name ?? state.biz}`);
  },

  sendForApproval: async () => {
    const state = get();
    await persistStudioPost(state, { status: 'approval', feedback: undefined });
    set({ clientFeedback: null });
    const biz = getBusiness(state.biz);
    const hasLink = Boolean(useBusinessStore.getState().businesses[state.biz as BizId]?.shareToken);
    useAppStore
      .getState()
      .showToast(
        hasLink
          ? `Sent for approval — visible on ${biz?.name ?? state.biz}'s review link`
          : 'Sent for approval — create the review link in Settings to share it'
      );
  },

  schedule: async (day, time) => {
    const state = get();
    await persistStudioPost(state, { status: 'scheduled', day, time, feedback: undefined });
    set({ clientFeedback: null });
    useAppStore.getState().showToast(`Scheduled — ${formatDateLabel(day)} · ${time}`);
  },

  publishNow: async () => {
    const state = get();
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    await persistStudioPost(state, {
      status: 'published',
      day: dateKeyFromDate(now),
      time: `${hh}:${mm}`,
      feedback: undefined,
    });
    set({ clientFeedback: null });
    const biz = getBusiness(state.biz);
    const platform = getPlatform(state.plats[0]);
    useAppStore
      .getState()
      .showToast(
        `Marked as published for ${platform?.name ?? state.plats[0]} · @${biz?.handle ?? ''} (local status only — live publishing is not connected yet)`
      );
  },

  reset: () =>
    set({
      generating: false,
      generated: false,
      version: 1,
      hookIdx: 0,
      hooks: [],
      captions: { v1: '', v2: '', v3: '' },
      hashtags: [],
      ctaLine: '',
      caption: '',
      captionLive: '',
      imgGen: false,
      imgGenLoading: false,
      imgUrl: '',
      clientFeedback: null,
      editingPostId: null,
      biz: activeBizOrEmpty(),
    }),
}));
