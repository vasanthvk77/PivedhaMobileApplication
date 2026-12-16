import { create } from 'zustand';

type Tone = 'success' | 'error' | 'info';
type State = { message: string | null; tone: Tone; id: number; show: (message: string, tone?: Tone) => void; hide: () => void };
export const useToast = create<State>(set => ({
  message: null, tone: 'info', id: 0,
  show: (message, tone = 'info') => set(s => ({ message, tone, id: s.id + 1 })),
  hide: () => set({ message: null }),
}));
export const toast = {
  success: (m: string) => useToast.getState().show(m, 'success'),
  error: (m: string) => useToast.getState().show(m, 'error'),
  info: (m: string) => useToast.getState().show(m, 'info'),
};
