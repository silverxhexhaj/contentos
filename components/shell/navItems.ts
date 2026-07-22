export type NavItem = {
  id: string;
  label: string;
  href: string;
  d: string;
};

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', href: '/home', d: 'M2.5 7.3 L8 2.8 L13.5 7.3 V13.2 H2.5 Z' },
  { id: 'create', label: 'Create', href: '/create', d: 'M8 2.2 a5.8 5.8 0 1 0 0 11.6 a5.8 5.8 0 1 0 0 -11.6 M8 5.6 V10.4 M5.6 8 H10.4' },
  { id: 'content', label: 'Content', href: '/content', d: 'M3 4.6 H13 M3 8 H13 M3 11.4 H9.4' },
  { id: 'calendar', label: 'Calendar', href: '/calendar', d: 'M2.8 4 H13.2 V13.2 H2.8 Z M2.8 7 H13.2 M5.5 2.2 V4.8 M10.5 2.2 V4.8' },
  { id: 'ideas', label: 'Ideas', href: '/ideas', d: 'M8 2.2 a4 4 0 0 1 2.4 7.2 c-.5.4-.9 1-.9 1.6 H6.5 c0-.6-.4-1.2-.9-1.6 A4 4 0 0 1 8 2.2 Z M6.6 13.4 H9.4' },
  { id: 'skills', label: 'AI Skills', href: '/skills', d: 'M8 1.8 L9.5 6.5 L14.2 8 L9.5 9.5 L8 14.2 L6.5 9.5 L1.8 8 L6.5 6.5 Z' },
  { id: 'media', label: 'Media Library', href: '/media', d: 'M2.6 3.6 H13.4 V12.4 H2.6 Z M5.6 6.6 a1 1 0 1 0 0 -0.01 M4.2 12 L9 8.4 L13.4 12.2' },
  { id: 'analytics', label: 'Analytics', href: '/analytics', d: 'M3.4 13 V8.8 M8 13 V4.6 M12.6 13 V7.4' },
  { id: 'billing', label: 'Billing', href: '/billing', d: 'M2.4 4.4 H13.6 V11.6 H2.4 Z M2.4 6.8 H13.6 M4.6 9.4 H7.4' },
  { id: 'rituals', label: 'Rituals', href: '/rituals', d: 'M8 1.6 a6.4 6.4 0 1 0 0 12.8 a6.4 6.4 0 1 0 0 -12.8 M8 4.4 V8 L10.4 9.6' },
  { id: 'businesses', label: 'Businesses', href: '/businesses', d: 'M2.6 2.6 H7 V7 H2.6 Z M9 2.6 H13.4 V7 H9 Z M2.6 9 H7 V13.4 H2.6 Z M9 9 H13.4 V13.4 H9 Z' },
  { id: 'settings', label: 'Brand Settings', href: '/settings', d: 'M2.6 5 H13.4 M2.6 11 H13.4 M6 3.2 V6.8 M10 9.2 V12.8' },
];
