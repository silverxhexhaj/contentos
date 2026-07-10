export * from './types';
export * from './businesses';
export * from './platforms';
export * from './statuses';
export * from './posts';
export * from './skills';
export * from './ideas';
export * from './media';
export * from './generations';
export * from './analytics';

import { BUSINESSES } from './businesses';
import { PLATFORMS, THUMBS } from './platforms';
import { STATUSES } from './statuses';
import { POSTS } from './posts';
import { SKILLS } from './skills';
import { IDEAS } from './ideas';
import { MEDIA } from './media';
import { GENERATIONS } from './generations';
import { ANALYTICS } from './analytics';

// Convenience bundle of all seed data.
export const SEED = {
  businesses: BUSINESSES,
  platforms: PLATFORMS,
  thumbs: THUMBS,
  statuses: STATUSES,
  posts: POSTS,
  skills: SKILLS,
  ideas: IDEAS,
  media: MEDIA,
  generations: GENERATIONS,
  analytics: ANALYTICS,
};
