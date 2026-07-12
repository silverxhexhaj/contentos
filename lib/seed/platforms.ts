import type { SeedPlatform, SeedThumbs } from './types';

// PLAT
export const PLATFORMS: SeedPlatform[] = [
  {
    id: 'ig',
    name: 'Instagram',
    color: '#E1306C',
    glyph:
      'M3.4 1.9 h5.2 a1.7 1.7 0 0 1 1.7 1.7 v5.2 a1.7 1.7 0 0 1 -1.7 1.7 h-5.2 a1.7 1.7 0 0 1 -1.7 -1.7 v-5.2 a1.7 1.7 0 0 1 1.7 -1.7 Z M6 4.3 a1.8 1.8 0 1 0 0 3.6 a1.8 1.8 0 1 0 0 -3.6 M8.8 3.3 v0.01',
  },
  {
    id: 'li',
    name: 'LinkedIn',
    color: '#0A66C2',
    glyph: 'M3.2 5.5 V9.3 M3.2 3.1 V3.11 M5.7 9.3 V5.5 M5.7 6.8 a1.7 1.7 0 0 1 3.2 0.6 V9.3',
  },
  {
    id: 'x',
    name: 'X',
    color: '#101013',
    glyph: 'M2.9 2.9 L9.1 9.1 M9.1 2.9 L2.9 9.1',
  },
  {
    id: 'tt',
    name: 'TikTok',
    color: '#101013',
    glyph: 'M7.2 2.1 V7.7 a2.1 2.1 0 1 1 -1.6 -2 M7.2 2.1 a3 3 0 0 0 2.9 2.9',
  },
  {
    id: 'fb',
    name: 'Facebook',
    color: '#1877F2',
    glyph: 'M7.5 2.1 H6.7 a1.6 1.6 0 0 0 -1.6 1.6 V9.9 M3.9 5.6 H7.1',
  },
  {
    id: 'yt',
    name: 'YouTube Shorts',
    color: '#E02424',
    glyph: 'M1.9 3.3 h8.2 v5.4 h-8.2 Z M5 4.8 L7.3 6 L5 7.2 Z',
  },
];

// THUMB
export const THUMBS: SeedThumbs = {
  vento: ['#1a1a1a', '#fafafa'],
  limited: ['#d8dee4', '#e4e9ed'],
  amvisa: ['#e5d9d3', '#efe4de'],
  personal: ['#dbe3e1', '#e7edeb'],
};
