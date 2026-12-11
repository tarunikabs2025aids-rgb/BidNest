import { create } from 'zustand';

const storedToken = typeof window !== 'undefined' ? localStorage.getItem('bidnest_token') : null;
const storedUser = typeof window !== 'undefined' ? localStorage.getItem('bidnest_user') : null;

export const useAuthStore = create((set) => ({
  user: storedUser ? JSON.parse(storedUser) : null,
  providerProfile: null,
  accessToken: storedToken || null,
  isBootstrapping: Boolean(storedToken),

  setAuth: ({ user, providerProfile, accessToken }) => {
    if (accessToken) localStorage.setItem('bidnest_token', accessToken);
    if (user) localStorage.setItem('bidnest_user', JSON.stringify(user));
    set((state) => ({
      user: user !== undefined ? user : state.user,
      providerProfile: providerProfile !== undefined ? providerProfile : state.providerProfile,
      accessToken: accessToken !== undefined ? accessToken : state.accessToken,
      isBootstrapping: false,
    }));
  },

  setUser: (user) => {
    if (user) localStorage.setItem('bidnest_user', JSON.stringify(user));
    set({ user });
  },

  setProviderProfile: (providerProfile) => set({ providerProfile }),

  setBootstrapping: (val) => set({ isBootstrapping: val }),

  clearAuth: () => {
    localStorage.removeItem('bidnest_token');
    localStorage.removeItem('bidnest_user');
    set({ user: null, providerProfile: null, accessToken: null, isBootstrapping: false });
  },
}));
