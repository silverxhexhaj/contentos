/**
 * Content package domain — the primary deliverable object.
 * One brief → platform-specific copy, visuals, approval history, export artifacts.
 */

import type { PlatformId, BizId, StatusId } from '@/lib/seed/types';

export type PackageStatus =
  | 'draft'
  | 'generating'
  | 'ready'
  | 'approval'
  | 'approved'
  | 'scheduled'
  | 'exported'
  | 'published';

export type ContentFormat =
  | 'Social post'
  | 'Carousel'
  | 'Story'
  | 'Short video'
  | 'LinkedIn post'
  | 'X thread';

export interface CarouselSlide {
  index: number;
  headline: string;
  body: string;
  visualDirection?: string;
  imageUrl?: string;
}

export interface StoryFrame {
  index: number;
  text: string;
  stickerHint?: string;
  visualDirection?: string;
  imageUrl?: string;
}

export interface ThreadPost {
  index: number;
  text: string;
}

export interface VideoScript {
  hook: string;
  valueBeats: string[];
  cta: string;
  onScreenText: string[];
  shotList: string[];
  spokenScript: string;
}

export interface PlatformVariant {
  platform: PlatformId;
  hook: string;
  caption: string;
  hashtags: string[];
  cta: string;
  altText?: string;
  slides?: CarouselSlide[];
  frames?: StoryFrame[];
  thread?: ThreadPost[];
  video?: VideoScript;
  imageUrl?: string;
  imageRatio?: string;
}

export interface ContentPackageSnapshot {
  hooks: string[];
  captions: { v1: string; v2: string; v3: string };
  hashtags: string[];
  cta: string;
  variants: PlatformVariant[];
  slides?: CarouselSlide[];
  frames?: StoryFrame[];
  thread?: ThreadPost[];
  video?: VideoScript;
  altText?: string;
  visualDirection?: string;
  selectedVersion: 1 | 2 | 3;
  selectedHookIdx: number;
  imgRatio?: string;
  imgUrl?: string;
}

export interface ContentPackage {
  id: string;
  biz: BizId;
  title: string;
  brief: string;
  format: ContentFormat | string;
  objective: string;
  audience: string;
  language: string;
  tone: string;
  campaign: string;
  status: PackageStatus;
  skill?: string | null;
  platforms: PlatformId[];
  snapshot: ContentPackageSnapshot;
  versionNum: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface GenerationRunRecord {
  id: string;
  packageId?: string | null;
  biz?: string | null;
  route: string;
  model?: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  input: Record<string, unknown>;
  output?: Record<string, unknown> | null;
  error?: string | null;
  costUsd: number;
  latencyMs?: number | null;
}

export interface ReviewEventRecord {
  id: string;
  packageId?: string | null;
  postId?: string | null;
  biz: string;
  targetKind: 'package' | 'copy' | 'image' | 'slide' | 'post';
  targetId?: string | null;
  action: 'approve' | 'changes' | 'comment';
  comment?: string | null;
  createdAt: string;
}

export interface VisualKit {
  logoUrl?: string;
  photographyStyle?: string;
  artDirection?: string;
  bannedPatterns?: string[];
  referenceMediaIds?: string[];
  templates?: Array<{ id: string; name: string; notes: string }>;
}

/** Map package status → legacy post status for calendar projection. */
export function packageStatusToPostStatus(status: PackageStatus): StatusId {
  switch (status) {
    case 'generating':
      return 'progress';
    case 'ready':
      return 'ready';
    case 'approval':
      return 'approval';
    case 'approved':
      return 'approved';
    case 'scheduled':
      return 'scheduled';
    case 'published':
      return 'published';
    case 'exported':
      return 'ready';
    default:
      return 'draft';
  }
}
