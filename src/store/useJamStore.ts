import { create } from 'zustand';
import { JamReport } from '../types';

export interface JamTopic {
  topic: string;
  framingHint: string;
}

interface JamState {
  jamTopic: JamTopic | null;
  jamReport: JamReport | null;
  setJamTopic: (jamTopic: JamTopic | null) => void;
  setJamReport: (jamReport: JamReport | null) => void;
  resetJam: () => void;
}

export const useJamStore = create<JamState>()((set) => ({
  jamTopic: null,
  jamReport: null,
  setJamTopic: (jamTopic) => set({ jamTopic }),
  setJamReport: (jamReport) => set({ jamReport }),
  resetJam: () => set({ jamTopic: null, jamReport: null }),
}));
