import { create } from 'zustand';
import { translations } from '../i18n/translations';

const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('bidnest-theme') || 'light' : 'light';
const savedLang = typeof window !== 'undefined' ? localStorage.getItem('bidnest-lang') || 'en' : 'en';

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', savedTheme === 'dark');
}

export const useAppStore = create((set, get) => ({
  theme: savedTheme,
  lang: savedLang,
  unreadNotifications: 0,

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('bidnest-theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    set({ theme: next });
  },

  toggleLang: () => {
    const next = get().lang === 'en' ? 'ta' : 'en';
    localStorage.setItem('bidnest-lang', next);
    set({ lang: next });
  },

  t: (key) => {
    const lang = get().lang;
    return translations[lang]?.[key] || translations.en[key] || key;
  },

  setUnreadNotifications: (count) => set({ unreadNotifications: count }),
  incrementUnread: () => set((s) => ({ unreadNotifications: s.unreadNotifications + 1 })),
}));
