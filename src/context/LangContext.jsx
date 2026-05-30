import { createContext, useContext, useEffect } from 'react'
import useLangStore from '../store/langStore'

const LangContext = createContext()

export function LangProvider({ children }) {
  const { lang, setLang } = useLangStore()

  useEffect(() => {
    document.body.classList.toggle('lang-en', lang === 'en')
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : 'ar')
    document.documentElement.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl')
  }, [lang])

  const toggle = () => setLang(lang === 'ar' ? 'en' : 'ar')
  const t      = (ar, en) => lang === 'ar' ? ar : en

  return (
    <LangContext.Provider value={{ lang, toggle, t }}>
      {children}
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
