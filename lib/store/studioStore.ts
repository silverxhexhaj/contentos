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

function initialBiz(): string {
  const workspace = useAppStore.getState().workspace;
  return workspace === 'all' ? 'vento' : workspace;
}

function getBusiness(id: string) {
  return useBusinessStore.getState().businesses[id as BizId] ?? SEED.businesses[id as BizId];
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
  loadStudio: (partial: Partial<Omit<StudioState, 'generate'>> & { generate?: boolean }) => void;
  saveDraft: () => void;
  sendForApproval: () => void;
  schedule: (day: number, time: string) => void;
  publishNow: () => void;
  reset: () => void;
}

const defaultState = () => ({
  prompt: '',
  biz: initialBiz(),
  plats: ['ig'],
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
  overrides: Partial<Pick<SeedPost, 'status' | 'day' | 'time' | 'feedback' | 'camp'>>
): SeedPost {
  const biz = (state.biz as BizId) ?? 'vento';
  const pl = (state.plats[0] as PlatformId) ?? 'ig';
  const title = (state.captionLive.split('\n')[0] || '').slice(0, 64);
  return {
    id: `p_${Math.random().toString(36).slice(2, 10)}`,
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
    // Persist the generated content so the drawer / Edit in Studio can
    // rehydrate this exact post instead of falling back to seed demo copy.
    hook: state.hooks[state.hookIdx] || undefined,
    caption: state.captionLive || undefined,
    hashtags: state.hashtags.length ? state.hashtags : undefined,
    cta: state.ctaLine || undefined,
    // Persist a durable public URL only — never an inline data: URL (which
    // would bloat the post row before the media upload resolves).
    imageUrl: state.imgUrl.startsWith('http') ? state.imgUrl : undefined,
    // Clear client feedback when the agency revises (unless explicitly kept).
    feedback: overrides.feedback,
  };
}

/** Decode base64 image data into a File for Storage upload (browser only). */
function base64ToFile(base64: string, mimeType: string, name: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], name, { type: mimeType });
}

let genImageCounter = 0;

/**
 * Uploads a freshly generated image to the media library in the background,
 * then swaps the studio's inline data URL for the durable public URL so any
 * post saved afterwards references Storage rather than the base64 blob.
 */
async function persistGeneratedImage(
  data: GenerateImageResponse,
  businessId: string
): Promise<void> {
  const userId = useMediaStore.getState().userId;
  if (!userId) return; // not signed in — the data URL preview still works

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
      biz: (businessId as BizId) ?? 'vento',
      kind: 'AI',
      title: `AI image — ${biz?.name ?? businessId}`,
      tag: 'generated',
      url,
      storagePath,
    };
    useMediaStore.getState().addMedia(media, { mime: data.mimeType, sizeBytes: file.size });
    // Swap the inline preview for the durable URL (only if still the same image).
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
    if (get().generated) {
      get().generate();
    }
  },

  togglePlat: (k) => {
    const current = get().plats;
    const next = current.includes(k)
      ? current.filter((p) => p !== k)
      : [...current, k];
    set({ plats: next.length > 0 ? next : ['ig'] });
  },

  toggleCtx: (k) => set((s) => ({ [k]: !s[k] } as Partial<StudioState>)),

  setCreativity: (n) => set({ creativity: n }),

  generate: async () => {
    set({ generating: true, generated: false });
    const s = get();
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
      if (!res.ok) throw new Error('Generation failed');
      const data: GenerateResponse = await res.json();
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

  regenHook: () => set((s) => ({ hookIdx: (s.hookIdx + 1) % 3 })),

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
      if (!res.ok) throw new Error('Transform failed');
      const data: TransformResponse = await res.json();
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
    set(rest as Partial<StudioState>);
    if (shouldGenerate) {
      get().generate();
    }
  },

  saveDraft: () => {
    const state = get();
    const post = buildPostFromState(state, { status: 'draft', feedback: undefined });
    usePostsStore.getState().addPost(post);
    set({ clientFeedback: null });
    const biz = getBusiness(state.biz);
    useAppStore.getState().showToast(`Draft saved to ${biz?.name ?? state.biz}`);
  },

  sendForApproval: () => {
    const state = get();
    const post = buildPostFromState(state, { status: 'approval', feedback: undefined });
    usePostsStore.getState().addPost(post);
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

  schedule: (day, time) => {
    const state = get();
    const post = buildPostFromState(state, { status: 'scheduled', day, time, feedback: undefined });
    usePostsStore.getState().addPost(post);
    set({ clientFeedback: null });
    useAppStore.getState().showToast(`Scheduled — ${formatDateLabel(day)} · ${time}`);
  },

  publishNow: () => {
    const state = get();
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const post = buildPostFromState(state, {
      status: 'published',
      day: dateKeyFromDate(now),
      time: `${hh}:${mm}`,
      feedback: undefined,
    });
    usePostsStore.getState().addPost(post);
    set({ clientFeedback: null });
    const biz = getBusiness(state.biz);
    const platform = getPlatform(state.plats[0]);
    useAppStore
      .getState()
      .showToast(
        `Marked as published for ${platform?.name ?? state.plats[0]} · @${biz?.handle ?? ''} (simulation — live publishing coming soon)`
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
    }),
}));
