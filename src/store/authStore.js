import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: null, // { uid, email, displayName, role }
  loading: true,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
}));
