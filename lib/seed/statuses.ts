import type { SeedStatus } from './types';

// STATUS
export const STATUSES: SeedStatus[] = [
  { id: 'idea', label: 'Idea', bg: '#eef1f1', color: '#647070' },
  { id: 'draft', label: 'Draft', bg: '#fdf4e3', color: '#a16207' },
  { id: 'progress', label: 'In progress', bg: '#f1ecfb', color: '#7c3aed' },
  { id: 'ready', label: 'Ready', bg: '#eaf1fb', color: '#2b5fb8' },
  { id: 'approval', label: 'Pending approval', bg: '#fdf1e3', color: '#c2620b' },
  { id: 'approved', label: 'Approved', bg: '#e6f4f1', color: '#0f766e' },
  { id: 'scheduled', label: 'Scheduled', bg: '#e3f0f0', color: '#0b7e85' },
  { id: 'published', label: 'Published', bg: '#e9f6ee', color: '#15803d' },
  { id: 'failed', label: 'Failed', bg: '#fdecec', color: '#b91c1c' },
];
