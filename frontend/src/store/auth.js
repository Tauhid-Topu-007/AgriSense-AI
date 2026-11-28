import { create } from 'zustand';

const saved = JSON.parse(localStorage.getItem('agrisense_auth') || 'null');

export const useAuth = create((set) => ({
  user: saved?.user || null,
  accessToken: saved?.accessToken || null,
  refreshToken: saved?.refreshToken || null,
  setSession: (s) =>
    set((prev) => {
      const next = { user: s.user ?? prev.user, accessToken: s.accessToken, refreshToken: s.refreshToken };
      localStorage.setItem('agrisense_auth', JSON.stringify(next));
      return next;
    }),
  clear: () => {
    localStorage.removeItem('agrisense_auth');
    set({ user: null, accessToken: null, refreshToken: null });
  },
}));
