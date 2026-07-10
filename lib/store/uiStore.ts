import { create } from 'zustand';

type UiState = {
  drawerPostId: string | null;
  openDrawer: (id: string) => void;
  closeDrawer: () => void;
  paletteOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
  togglePalette: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  drawerPostId: null,
  openDrawer: (id) => set({ drawerPostId: id }),
  closeDrawer: () => set({ drawerPostId: null }),
  paletteOpen: false,
  openPalette: () => set({ paletteOpen: true }),
  closePalette: () => set({ paletteOpen: false }),
  togglePalette: () => set((s) => ({ paletteOpen: !s.paletteOpen })),
}));
