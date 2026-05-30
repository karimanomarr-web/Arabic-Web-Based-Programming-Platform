import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

const useLangStore = create(devtools(
  (set, get) => ({
    lang: localStorage.getItem('lang') || 'ar',

    setLang: (lang) => {
      localStorage.setItem('lang', lang)
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
      set({ lang }, false, 'setLang')
    },

    // t(ar, en) — returns correct string for current language
    t: (ar, en) => get().lang === 'ar' ? ar : (en || ar),
  }),
  { name: 'LangStore' }
))

export default useLangStore
