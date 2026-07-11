import { create } from 'zustand';
import { SEED } from '@/lib/seed';
import type { BizId, PlatformId, SeedPost } from '@/lib/seed/types';
import { useAppStore } from '@/lib/store/appStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import type {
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
  skill: string | null;
  hookIdx: number;

  hooks: string[];
  captions: { v1: string; v2: string; v3: string };
  hashtags: string[];
  ctaLine: string;
  caption: string;
  captionLive: string;
  capKey: number;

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
  genImage: () => void;
  loadStudio: (partial: Partial<Omit<StudioState, 'generate'>> & { generate?: boolean }) => void;
  saveDraft: () => void;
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
  skill: null as string | null,
  hookIdx: 0,

  hooks: [] as string[],
  captions: { v1: '', v2: '', v3: '' },
  hashtags: [] as string[],
  ctaLine: '',
  caption: '',
  captionLive: '',
  capKey: 1,
});

function buildPostFromState(
  state: StudioState,
  overrides: Partial<Pick<SeedPost, 'status' | 'day' | 'time'>>
): SeedPost {
  const biz = (state.biz as BizId) ?? 'vento';
  const pl = (state.plats[0] as PlatformId) ?? 'ig';
  const title = (state.captionLive.split('\n')[0] || '').slice(0, 64);
  return {
    id: `p_${Math.random().toString(36).slice(2, 10)}`,
    biz,
    pl,
    type: formatToType(state.format),
    day: overrides.day ?? 11,
    time: overrides.time ?? '10:00',
    status: overrides.status ?? 'draft',
    title,
    camp: state.campaign === 'None' ? '' : state.campaign,
    er: '',
    reach: '',
    // Persist the generated content so the drawer / Edit in Studio can
    // rehydrate this exact post instead of falling back to seed demo copy.
    hook: state.hooks[state.hookIdx] || undefined,
    caption: state.captionLive || undefined,
    hashtags: state.hashtags.length ? state.hashtags : undefined,
    cta: state.ctaLine || undefined,
  };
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

  genImage: () => {
    set({ imgGen: true });
    const biz = getBusiness(get().biz);
    useAppStore
      .getState()
      .showToast(`Image generated with ${biz?.name ?? get().biz} style preset`);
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
    const post = buildPostFromState(state, { status: 'draft' });
    usePostsStore.getState().addPost(post);
    const biz = getBusiness(state.biz);
    useAppStore.getState().showToast(`Draft saved to ${biz?.name ?? state.biz}`);
  },

  schedule: (day, time) => {
    const state = get();
    const post = buildPostFromState(state, { status: 'scheduled', day, time });
    usePostsStore.getState().addPost(post);
    useAppStore.getState().showToast(`Scheduled — Jul ${day} · ${time}`);
  },

  publishNow: () => {
    const state = get();
    const post = buildPostFromState(state, {
      status: 'published',
      day: 10,
      time: '18:20',
    });
    usePostsStore.getState().addPost(post);
    const biz = getBusiness(state.biz);
    const platform = getPlatform(state.plats[0]);
    useAppStore
      .getState()
      .showToast(`Published to ${platform?.name ?? state.plats[0]} · @${biz?.handle ?? ''}`);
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
    }),
}));
