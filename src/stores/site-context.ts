import { create } from 'zustand';
import type { Site } from '@/types/api';

interface SiteContextState {
  selectedSite: Site | null;
  setSelectedSite: (site: Site | null) => void;
}

export const useSiteContextStore = create<SiteContextState>((set) => ({
  selectedSite: null,
  setSelectedSite: (site) => set({ selectedSite: site }),
}));

