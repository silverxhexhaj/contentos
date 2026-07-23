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
import type {
  CarouselSlide,
  ContentPackageSnapshot,
  PlatformVariant,
  StoryFrame,
  ThreadPost,
  VideoScript,
} from '@/lib/packages/types';
import {
  formatNeedsSlides,
  platformCharLimit,
  slidesFromCaption,
} from '@/lib/packages/structured';
import {
  postsFromPackage,
  upsertContentItems,
  upsertContentPackage,
  saveContentVersion,
} from '@/lib/packages/queries';
import type { ContentPackage } from '@/lib/packages/types';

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
  adaptPlatform: 'Adapted for platform',
  regenHook: 'Hook regenerated',
};

export interface StudioAttachment {
  kind: string;
  url?: string;
  note?: string;
  mediaId?: string;
}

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
  transforming: boolean;
  version: 1 | 2 | 3;
  preview: string;
  imgRatio: string;
  imgGen: boolean;
  imgGenLoading: boolean;
  imgPersisting: boolean;
  imgUrl: string;
  imgBrief: string;
  imageVariants: Array<{ url: string; concept?: string }>;
  /** Preferred image model provider. */
  imageProvider: 'gemini' | 'openai';
  skill: string | null;
  hookIdx: number;
  editingPostId: string | null;
  packageId: string | null;
  attachments: StudioAttachment[];

  hooks: string[];
  captions: { v1: string; v2: string; v3: string };
  hashtags: string[];
  ctaLine: string;
  caption: string;
  captionLive: string;
  capKey: number;
  clientFeedback: string | null;
  altText: string;
  visualDirection: string;
  slides: CarouselSlide[];
  frames: StoryFrame[];
  thread: ThreadPost[];
  video: VideoScript | null;
  variants: PlatformVariant[];

  setField: (patch: Partial<StudioState>) => void;
  setBiz: (id: string) => void;
  syncActiveBusiness: (id: string | null) => void;
  togglePlat: (k: string) => void;
  toggleCtx: (k: 'ctxProduct' | 'ctxPillars' | 'ctxOffer') => void;
  setCreativity: (n: number) => void;
  generate: () => Promise<void>;
  setVersion: (n: 1 | 2 | 3) => void;
  regenHook: () => Promise<void>;
  applyTransform: (kind: TransformKind, platform?: string) => Promise<void>;
  adaptForPlatform: (platform: string) => Promise<void>;
  editCaption: (text: string) => void;
  setPreview: (k: string) => void;
  setRatio: (r: string) => void;
  genImage: () => Promise<void>;
  selectImageVariant: (index: number) => void;
  attachMedia: (media: SeedMedia) => void;
  removeAttachment: (index: number) => void;
  setSlide: (index: number, patch: Partial<CarouselSlide>) => void;
  addSlide: () => void;
  removeSlide: (index: number) => void;
  moveSlide: (from: number, to: number) => void;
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
  exportPackage: () => Promise<void>;
  ensureDurableImage: () => Promise<string | undefined>;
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
  transforming: false,
  version: 1 as 1 | 2 | 3,
  preview: 'ig',
  imgRatio: '4:5',
  imgGen: false,
  imgGenLoading: false,
  imgPersisting: false,
  imgUrl: '',
  imgBrief: '',
  imageVariants: [] as Array<{ url: string; concept?: string }>,
  imageProvider: 'gemini' as 'gemini' | 'openai',
  skill: null as string | null,
  hookIdx: 0,
  editingPostId: null as string | null,
  packageId: null as string | null,
  attachments: [] as StudioAttachment[],

  hooks: [] as string[],
  captions: { v1: '', v2: '', v3: '' },
  hashtags: [] as string[],
  ctaLine: '',
  caption: '',
  captionLive: '',
  capKey: 1,
  clientFeedback: null as string | null,
  altText: '',
  visualDirection: '',
  slides: [] as CarouselSlide[],
  frames: [] as StoryFrame[],
  thread: [] as ThreadPost[],
  video: null as VideoScript | null,
  variants: [] as PlatformVariant[],
});

function buildSnapshot(state: StudioState): ContentPackageSnapshot {
  const platforms = state.plats as PlatformId[];
  const baseVariants =
    state.variants.length > 0
      ? state.variants.map((v) =>
          v.platform === state.preview
            ? {
                ...v,
                caption: state.captionLive || v.caption,
                hook: state.hooks[state.hookIdx] || v.hook,
                hashtags: state.hashtags.length ? state.hashtags : v.hashtags,
                cta: state.ctaLine || v.cta,
                imageUrl: state.imgUrl.startsWith('http') ? state.imgUrl : v.imageUrl,
                slides: state.slides.length ? state.slides : v.slides,
                frames: state.frames.length ? state.frames : v.frames,
                thread: state.thread.length ? state.thread : v.thread,
                video: state.video || v.video,
                altText: state.altText || v.altText,
              }
            : v
        )
      : platforms.map((platform) => ({
          platform,
          hook: state.hooks[state.hookIdx] || '',
          caption: state.captionLive,
          hashtags: state.hashtags,
          cta: state.ctaLine,
          altText: state.altText || undefined,
          slides: state.slides.length ? state.slides : undefined,
          frames: state.frames.length ? state.frames : undefined,
          thread: state.thread.length ? state.thread : undefined,
          video: state.video || undefined,
          imageUrl: state.imgUrl.startsWith('http') ? state.imgUrl : undefined,
          imageRatio: state.imgRatio,
        }));

  return {
    hooks: state.hooks,
    captions: state.captions,
    hashtags: state.hashtags,
    cta: state.ctaLine,
    variants: baseVariants,
    slides: state.slides.length ? state.slides : undefined,
    frames: state.frames.length ? state.frames : undefined,
    thread: state.thread.length ? state.thread : undefined,
    video: state.video || undefined,
    altText: state.altText || undefined,
    visualDirection: state.visualDirection || undefined,
    selectedVersion: state.version,
    selectedHookIdx: state.hookIdx,
    imgRatio: state.imgRatio,
    imgUrl: state.imgUrl.startsWith('http') ? state.imgUrl : undefined,
  };
}

function buildPackage(state: StudioState): ContentPackage {
  return {
    id: state.packageId || crypto.randomUUID(),
    biz: (state.biz as BizId) || '',
    title: (state.captionLive.split('\n')[0] || state.hooks[0] || 'Untitled').slice(0, 64),
    brief: state.prompt,
    format: state.format,
    objective: state.objective,
    audience: state.audience,
    language: state.lang,
    tone: state.tone,
    campaign: state.campaign === 'None' ? '' : state.campaign,
    status: 'draft',
    skill: state.skill,
    platforms: state.plats as PlatformId[],
    snapshot: buildSnapshot(state),
    versionNum: 1,
  };
}

async function persistPackageAndPosts(
  state: StudioState,
  overrides: Partial<Pick<SeedPost, 'status' | 'day' | 'time' | 'feedback'>>
): Promise<void> {
  if (!state.biz) {
    useAppStore.getState().showToast('Select a business first');
    return;
  }

  // Never silently drop a generated image — wait for durable URL.
  const durableUrl = await useStudioStore.getState().ensureDurableImage();
  const fresh = { ...get(), imgUrl: durableUrl || get().imgUrl };

  const pkg = buildPackage(fresh);
  if (overrides.status === 'approval') pkg.status = 'approval';
  else if (overrides.status === 'scheduled') pkg.status = 'scheduled';
  else if (overrides.status === 'published') pkg.status = 'published';
  else if (overrides.status === 'ready') pkg.status = 'ready';
  else pkg.status = 'draft';

  // Apply caption/image to all variants for save consistency on primary fields
  if (durableUrl) {
    pkg.snapshot.imgUrl = durableUrl;
    pkg.snapshot.variants = pkg.snapshot.variants.map((v) => ({
      ...v,
      imageUrl: v.imageUrl || durableUrl,
    }));
  }

  const postsStore = usePostsStore.getState();
  const userId = postsStore.userId;
  const client = userId ? createBrowserClient() : null;

  // Persist the content_package FIRST. Each post carries a `package_id` foreign
  // key to content_package(id), so inserting a post before its package row
  // exists throws a foreign-key violation — surfaced to the user as "Could not
  // save changes" and, because the throw propagates, it also aborts the publish
  // that runs right after the save. When the package can't be saved (e.g. a
  // pending migration), leave the link null instead of dangling: the column is
  // `on delete set null`, so null is always a valid value for it.
  let linkedPackageId: string | null = null;
  if (userId && client) {
    try {
      const saved = await upsertContentPackage(
        client,
        {
          id: pkg.id,
          biz: pkg.biz,
          title: pkg.title,
          brief: pkg.brief,
          format: pkg.format,
          objective: pkg.objective,
          audience: pkg.audience,
          language: pkg.language,
          tone: pkg.tone,
          campaign: pkg.campaign,
          status: pkg.status,
          skill: pkg.skill,
          platforms: pkg.platforms,
          snapshot: pkg.snapshot,
        },
        userId
      );
      linkedPackageId = saved.id;
      pkg.id = saved.id;
      useStudioStore.setState({ packageId: saved.id });
    } catch (err) {
      console.warn('Package persist skipped (migration may be pending)', err);
      linkedPackageId = null;
    }
  }

  // Build posts AFTER the package is persisted so their `package_id` points at a
  // real content_package row (or null when no package was saved).
  const posts = postsFromPackage(pkg, overrides).map((post) => ({
    ...post,
    packageId: linkedPackageId ?? undefined,
  }));

  // If editing a single existing post, update that platform's post and create siblings for others
  const existingId = state.editingPostId;
  const postIds: Record<string, string> = {};

  for (const post of posts) {
    if (existingId && post.pl === (state.plats[0] as PlatformId)) {
      post.id = existingId;
      await postsStore.updatePost(existingId, post);
      postIds[post.pl] = existingId;
    } else {
      // Avoid duplicate spam on re-save: if we already have editingPostId only update that one
      // and still create missing platform posts when multi-select
      if (existingId && posts.length > 1) {
        const already = postsStore.posts.find(
          (p) =>
            p.biz === post.biz &&
            p.pl === post.pl &&
            p.caption === post.caption &&
            p.status === post.status
        );
        if (already) {
          await postsStore.updatePost(already.id, post);
          postIds[post.pl] = already.id;
          continue;
        }
      }
      await postsStore.addPost(post);
      postIds[post.pl] = post.id;
    }
  }

  // Record the version + content items only after the posts exist, since
  // content_item.post_id foreign-keys back to post(id).
  if (userId && client && linkedPackageId) {
    try {
      await saveContentVersion(client, linkedPackageId, userId, pkg.snapshot, 'save');
      await upsertContentItems(client, linkedPackageId, userId, pkg.snapshot.variants, postIds);
    } catch (err) {
      console.warn('Content version/items persist skipped', err);
    }
  }
}

function get(): StudioState {
  return useStudioStore.getState();
}

function base64ToFile(base64: string, mimeType: string, name: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], name, { type: mimeType });
}

let genImageCounter = 0;
let pendingImageUpload: Promise<string | undefined> | null = null;

async function persistGeneratedImage(
  data: GenerateImageResponse,
  businessId: string
): Promise<string | undefined> {
  const userId = useMediaStore.getState().userId;
  if (!userId) return undefined;

  const biz = getBusiness(businessId);

  // The generate-image route persists the primary image itself, using the
  // request-scoped Supabase client so RLS's auth.uid() check always matches
  // (unlike a browser client, whose session can be stale/desynced). When the
  // server already saved it, mirror the row into local state only — do not
  // re-upload from the browser or re-insert into the media table.
  if (data.url) {
    const media: SeedMedia = {
      id: data.mediaId ?? `img${Date.now()}`,
      biz: (businessId as BizId) ?? '',
      kind: 'AI',
      title: `AI image — ${biz?.name ?? businessId}`,
      tag: 'generated',
      url: data.url,
      storagePath: data.storagePath,
    };
    useMediaStore.getState().addLocal(media);
    useStudioStore.setState((s) => ({
      imgUrl: s.imgGen ? media.url! : s.imgUrl,
      variants: s.variants.map((v) => ({
        ...v,
        imageUrl: v.platform === s.preview ? media.url! : v.imageUrl || media.url!,
      })),
    }));
    return media.url;
  }

  // Fallback (older server response without a persisted URL, or the
  // server-side persistence failed): upload from the browser as before.
  genImageCounter += 1;
  const id = `img${Date.now()}${genImageCounter}`;
  const ext = data.mimeType.split('/')[1] || 'png';
  const file = base64ToFile(data.imageBase64, data.mimeType, `${id}.${ext}`);

  try {
    useStudioStore.setState({ imgPersisting: true });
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
    useStudioStore.setState((s) => ({
      imgUrl: s.imgGen ? url : s.imgUrl,
      imgPersisting: false,
      variants: s.variants.map((v) => ({
        ...v,
        imageUrl: v.platform === s.preview ? url : v.imageUrl || url,
      })),
    }));
    return url;
  } catch (err) {
    console.error('Could not save generated image to media library', err);
    useStudioStore.setState({ imgPersisting: false });
    useAppStore.getState().showToast('Image generated but not saved to library yet');
    return undefined;
  }
}

export const useStudioStore = create<StudioState>((set, getState) => ({
  ...defaultState(),

  setField: (patch) => set(patch),

  setBiz: (id) => {
    set({ biz: id });
    useAppStore.getState().setActiveBusiness(id);
    if (getState().generated) {
      void getState().generate();
    }
  },

  syncActiveBusiness: (id) => {
    if (!id) return;
    if (getState().editingPostId) return;
    if (getState().biz === id) return;
    set({ biz: id });
  },

  togglePlat: (k) => {
    const current = getState().plats;
    const next = current.includes(k) ? current.filter((p) => p !== k) : [...current, k];
    const plats = next.length > 0 ? next : ['ig'];
    set({
      plats,
      preview: plats.includes(getState().preview) ? getState().preview : plats[0],
    });
  },

  toggleCtx: (k) => set((s) => ({ [k]: !s[k] } as Partial<StudioState>)),

  setCreativity: (n) => set({ creativity: n }),

  generate: async () => {
    set({ generating: true, generated: false });
    const s = getState();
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
      skill: s.skill,
      clientFeedback: s.clientFeedback,
      attachments: s.attachments,
      packageId: s.packageId,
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
      const slides =
        data.slides?.length
          ? data.slides
          : formatNeedsSlides(s.format)
            ? slidesFromCaption(data.captions.v1)
            : [];
      set((state) => ({
        hooks: data.hooks,
        captions: data.captions,
        hashtags: data.hashtags,
        ctaLine: data.cta,
        altText: data.altText ?? '',
        visualDirection: data.visualDirection ?? '',
        slides,
        frames: data.frames ?? [],
        thread: data.thread ?? [],
        video: data.video ?? null,
        variants: data.variants ?? [],
        generating: false,
        generated: true,
        version: 1,
        hookIdx: 0,
        caption: data.captions.v1,
        captionLive: data.captions.v1,
        packageId: data.packageId ?? state.packageId,
        capKey: state.capKey + 1,
      }));
    } catch {
      set({ generating: false });
      useAppStore.getState().showToast('Generation failed');
    }
  },

  setVersion: (n) => {
    const captions = getState().captions;
    const key = `v${n}` as 'v1' | 'v2' | 'v3';
    const text = captions[key];
    set((state) => ({
      version: n,
      caption: text,
      captionLive: text,
      capKey: state.capKey + 1,
    }));
  },

  regenHook: async () => {
    await getState().applyTransform('regenHook');
  },

  applyTransform: async (kind, platform) => {
    const s = getState();
    if (s.transforming) return;
    set({ transforming: true });
    const req: TransformRequest = {
      caption: s.captionLive,
      kind,
      businessId: s.biz,
      language: s.lang,
      platform: platform || s.preview,
      hook: s.hooks[s.hookIdx],
      format: s.format,
      brand: useBusinessStore.getState().businesses[s.biz as BizId],
    };
    try {
      const res = await fetch('/api/ai/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      const data = (await res.json()) as TransformResponse & { error?: string };
      if (!res.ok || data.error) {
        set({ transforming: false });
        useAppStore
          .getState()
          .showToast(
            data.error === 'unavailable' ? 'AI is unavailable right now' : 'Transform failed'
          );
        return;
      }

      if (kind === 'regenHook' && data.hook) {
        const hooks = [...s.hooks];
        hooks[s.hookIdx] = data.hook;
        set((state) => ({
          hooks,
          transforming: false,
          caption: data.caption || state.captionLive,
          captionLive: data.caption || state.captionLive,
          capKey: data.caption ? state.capKey + 1 : state.capKey,
        }));
      } else {
        set((state) => ({
          caption: data.caption,
          captionLive: data.caption,
          hashtags: data.hashtags?.length ? data.hashtags : state.hashtags,
          transforming: false,
          capKey: state.capKey + 1,
          hooks:
            data.hook && kind === 'adaptPlatform'
              ? state.hooks.map((h, i) => (i === state.hookIdx ? data.hook! : h))
              : state.hooks,
          variants: state.variants.map((v) =>
            v.platform === (platform || state.preview)
              ? {
                  ...v,
                  caption: data.caption,
                  hook: data.hook || v.hook,
                  hashtags: data.hashtags?.length ? data.hashtags : v.hashtags,
                }
              : v
          ),
        }));
      }
      useAppStore.getState().showToast(transformToastMap[kind]);
    } catch {
      set({ transforming: false });
      useAppStore.getState().showToast('Transform failed');
    }
  },

  adaptForPlatform: async (platform) => {
    set({ preview: platform });
    if (!getState().generated) {
      useAppStore.getState().showToast(`Previewing as ${getPlatform(platform)?.name ?? platform}`);
      return;
    }
    // Prefer existing variant if present
    const existing = getState().variants.find((v) => v.platform === platform);
    if (existing?.caption) {
      set((state) => ({
        caption: existing.caption,
        captionLive: existing.caption,
        hashtags: existing.hashtags?.length ? existing.hashtags : state.hashtags,
        capKey: state.capKey + 1,
        hooks: existing.hook
          ? state.hooks.map((h, i) => (i === state.hookIdx ? existing.hook : h))
          : state.hooks,
      }));
      useAppStore
        .getState()
        .showToast(`Showing ${getPlatform(platform)?.name ?? platform} variant`);
      return;
    }
    await getState().applyTransform('adaptPlatform', platform);
  },

  editCaption: (text) => set({ captionLive: text }),

  setPreview: (k) => set({ preview: k }),

  setRatio: (r) => set({ imgRatio: r }),

  genImage: async () => {
    const s = getState();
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
      imageBrief: s.imgBrief || s.visualDirection || undefined,
      referenceUrls: [
        ...s.attachments.filter((a) => a.url).map((a) => a.url!),
        ...(getBusiness(s.biz) as { logoUrl?: string } | undefined)?.logoUrl
          ? [(getBusiness(s.biz) as { logoUrl?: string }).logoUrl!]
          : [],
      ],
      variantCount: 3,
      packageId: s.packageId,
      provider: s.imageProvider,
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
          unavailable: 'Image generation is not configured — add GEMINI_API_KEY or OPENAI_API_KEY',
          quota: 'Image quota reached — check billing on your image provider key',
          failed: 'Image generation failed',
        };
        useAppStore.getState().showToast(messages[data.error]);
        return;
      }

      const dataUrl = `data:${data.mimeType};base64,${data.imageBase64}`;
      const variants = [
        { url: dataUrl, concept: data.concept },
        ...(data.variants ?? []).map((v) => ({
          url: `data:${v.mimeType};base64,${v.imageBase64}`,
          concept: v.concept,
        })),
      ];

      set({
        imgGen: true,
        imgGenLoading: false,
        imgUrl: dataUrl,
        imageVariants: variants,
      });
      useAppStore.getState().showToast('Image generated');
      pendingImageUpload = persistGeneratedImage(data, req.businessId);
      void pendingImageUpload;
    } catch {
      set({ imgGenLoading: false });
      useAppStore.getState().showToast('Image generation failed');
    }
  },

  selectImageVariant: (index) => {
    const variant = getState().imageVariants[index];
    if (!variant) return;
    set({ imgUrl: variant.url, imgGen: true });
  },

  attachMedia: (media) => {
    set((s) => ({
      attachments: [
        ...s.attachments,
        {
          kind: media.kind || 'Image',
          url: media.url,
          note: media.title,
          mediaId: media.id,
        },
      ],
      imgUrl: media.url || s.imgUrl,
      imgGen: Boolean(media.url) || s.imgGen,
    }));
    useAppStore.getState().showToast(`Attached — ${media.title}`);
  },

  removeAttachment: (index) => {
    set((s) => ({
      attachments: s.attachments.filter((_, i) => i !== index),
    }));
  },

  setSlide: (index, patch) => {
    set((s) => ({
      slides: s.slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)),
    }));
  },

  addSlide: () => {
    set((s) => ({
      slides: [...s.slides, { index: s.slides.length, headline: '', body: '' }],
    }));
  },

  removeSlide: (index) => {
    set((s) => ({
      slides: s.slides
        .filter((_, i) => i !== index)
        .map((slide, i) => ({ ...slide, index: i })),
    }));
  },

  moveSlide: (from, to) => {
    set((s) => {
      if (
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= s.slides.length ||
        to >= s.slides.length
      ) {
        return s;
      }
      const next = [...s.slides];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { slides: next.map((slide, i) => ({ ...slide, index: i })) };
    });
  },

  ensureDurableImage: async () => {
    const s = getState();
    if (!s.imgUrl) return undefined;
    if (s.imgUrl.startsWith('http')) return s.imgUrl;
    if (pendingImageUpload) {
      useAppStore.getState().showToast('Saving image…');
      const url = await pendingImageUpload;
      pendingImageUpload = null;
      if (url) return url;
      const current = getState().imgUrl;
      return current.startsWith('http') ? current : undefined;
    }
    // data URL with no pending upload — upload now
    if (s.imgUrl.startsWith('data:')) {
      const match = /^data:([^;]+);base64,(.+)$/.exec(s.imgUrl);
      if (!match) return undefined;
      const [, mimeType, base64] = match;
      pendingImageUpload = persistGeneratedImage(
        { imageBase64: base64, mimeType },
        s.biz
      );
      const url = await pendingImageUpload;
      pendingImageUpload = null;
      return url;
    }
    return undefined;
  },

  loadStudio: (partial) => {
    const { generate: shouldGenerate, ...rest } = partial;
    const active = useAppStore.getState().activeBusinessId;
    const nextBiz = rest.biz ?? active ?? getState().biz;
    if (rest.biz) {
      useAppStore.getState().setActiveBusiness(rest.biz);
    }
    set({
      ...rest,
      biz: nextBiz || '',
    } as Partial<StudioState>);
    if (shouldGenerate) {
      void getState().generate();
    }
  },

  saveDraft: async () => {
    const state = getState();
    await persistPackageAndPosts(state, { status: 'draft', feedback: undefined });
    set({ clientFeedback: null });
    const biz = getBusiness(state.biz);
    const n = state.plats.length;
    useAppStore
      .getState()
      .showToast(
        n > 1
          ? `Draft package saved — ${n} platform variants for ${biz?.name ?? state.biz}`
          : `Draft saved to ${biz?.name ?? state.biz}`
      );
  },

  sendForApproval: async () => {
    const state = getState();
    const biz = getBusiness(state.biz);
    if (!biz?.shareToken) {
      useAppStore
        .getState()
        .showToast('Create the client review link in Settings first, then send for approval');
      return;
    }
    await persistPackageAndPosts(state, { status: 'approval', feedback: undefined });
    set({ clientFeedback: null });
    useAppStore
      .getState()
      .showToast(`Sent for approval — visible on ${biz.name}'s review link`);
  },

  schedule: async (day, time) => {
    const state = getState();
    await persistPackageAndPosts(state, {
      status: 'scheduled',
      day,
      time,
      feedback: undefined,
    });
    set({ clientFeedback: null });
    useAppStore.getState().showToast(`Scheduled — ${formatDateLabel(day)} · ${time}`);
  },

  publishNow: async () => {
    // Persist first so we have real post ids for publish_job FK, then call adapter.
    const state = getState();
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    try {
      await persistPackageAndPosts(state, {
        status: 'ready',
        day: dateKeyFromDate(now),
        time: `${hh}:${mm}`,
        feedback: undefined,
      });

      const fresh = getState();
      const primaryPost =
        usePostsStore.getState().posts.find(
          (p) =>
            p.biz === fresh.biz &&
            (fresh.packageId ? p.packageId === fresh.packageId : true) &&
            fresh.plats.includes(p.pl)
        ) ||
        usePostsStore.getState().posts.find((p) => p.id === fresh.editingPostId);

      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: fresh.biz,
          platforms: fresh.plats,
          packageId: fresh.packageId,
          postId: primaryPost?.id || fresh.editingPostId,
          caption: fresh.captionLive,
          hashtags: fresh.hashtags,
          imageUrl: fresh.imgUrl.startsWith('http') ? fresh.imgUrl : undefined,
          hook: fresh.hooks[fresh.hookIdx],
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: string;
        jobs?: Array<{ platform: string; status: string; error?: string }>;
        message?: string;
      };

      // 'live' mode covers two honest-but-different outcomes: at least one
      // platform actually published, or jobs are merely queued for a future
      // adapter. Only the former should flip the post to 'published' — a
      // queued-only outcome is still just scheduled/pending, nothing left
      // the system yet (mirrors the cron path's semantics).
      const actuallyPublished = data.jobs?.some((j) => j.status === 'published') ?? false;

      if (actuallyPublished) {
        await persistPackageAndPosts(getState(), {
          status: 'published',
          day: dateKeyFromDate(now),
          time: `${hh}:${mm}`,
          feedback: undefined,
        });
        set({ clientFeedback: null });
        useAppStore.getState().showToast(data.message || 'Published');
      } else if (data.mode === 'live') {
        // Queued-only: at least one platform accepted a job, but nothing has
        // actually published yet — keep the post as scheduled, not published.
        await persistPackageAndPosts(getState(), {
          status: 'scheduled',
          day: dateKeyFromDate(now),
          time: `${hh}:${mm}`,
          feedback: undefined,
        });
        set({ clientFeedback: null });
        useAppStore
          .getState()
          .showToast(data.message || 'Queued for publishing — not sent yet.');
      } else {
        set({ clientFeedback: null });
        useAppStore
          .getState()
          .showToast(
            data.message ||
              'Marked ready — live publishing not connected. Use Export package to hand off.'
          );
      }
    } catch {
      await persistPackageAndPosts(getState(), {
        status: 'ready',
        day: dateKeyFromDate(now),
        time: `${hh}:${mm}`,
        feedback: undefined,
      });
      useAppStore.getState().showToast('Marked ready — use Export package for handoff');
    }
  },

  exportPackage: async () => {
    const state = getState();
    if (!state.generated) {
      useAppStore.getState().showToast('Generate content first');
      return;
    }
    const durableUrl = await getState().ensureDurableImage();
    const snapshot = buildSnapshot({ ...state, imgUrl: durableUrl || state.imgUrl });
    const platform = state.preview;
    const limit = platformCharLimit(platform);
    if (limit && state.captionLive.length > limit) {
      useAppStore
        .getState()
        .showToast(
          `Warning: caption is ${state.captionLive.length} chars (limit ${limit} for ${platform})`
        );
    }

    try {
      const res = await fetch('/api/export/package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: state.biz,
          format: state.format,
          platforms: state.plats,
          snapshot,
          title: (state.captionLive.split('\n')[0] || 'content-package').slice(0, 48),
        }),
      });
      if (!res.ok) throw new Error('export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `contentos-package-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      useAppStore.getState().showToast('Package exported');
    } catch {
      // Client-side fallback export
      const parts = [
        `# ${state.biz} — ${state.format}`,
        '',
        '## Hook',
        state.hooks[state.hookIdx] || '',
        '',
        '## Caption',
        state.captionLive,
        '',
        '## Hashtags',
        state.hashtags.join(' '),
        '',
        '## CTA',
        state.ctaLine,
        '',
        '## Alt text',
        state.altText,
        '',
        '## Image',
        durableUrl || state.imgUrl || '(none)',
      ];
      if (snapshot.slides?.length) {
        parts.push('', '## Slides');
        snapshot.slides.forEach((sl) => {
          parts.push(`### ${sl.index + 1}. ${sl.headline}`, sl.body, '');
        });
      }
      if (snapshot.video) {
        parts.push('', '## Video script', snapshot.video.spokenScript);
      }
      const blob = new Blob([parts.join('\n')], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `contentos-package-${Date.now()}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      useAppStore.getState().showToast('Package exported (text fallback)');
    }
  },

  reset: () =>
    set({
      generating: false,
      generated: false,
      transforming: false,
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
      imgPersisting: false,
      imgUrl: '',
      imgBrief: '',
      imageVariants: [],
      imageProvider: 'gemini' as const,
      clientFeedback: null,
      editingPostId: null,
      packageId: null,
      attachments: [],
      altText: '',
      visualDirection: '',
      slides: [],
      frames: [],
      thread: [],
      video: null,
      variants: [],
      biz: activeBizOrEmpty(),
    }),
}));
