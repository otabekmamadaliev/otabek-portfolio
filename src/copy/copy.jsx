import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import en from './en.js'

export const LANGS = ['en', 'pl', 'ru', 'uz']
export const LANG_NAMES = { en: 'English', pl: 'Polski', ru: 'Русский', uz: 'O‘zbekcha' }

// English ships with the page; the other languages load when they are needed.
const LOADERS = {
  pl: () => import('./pl.js'),
  ru: () => import('./ru.js'),
  uz: () => import('./uz.js'),
}

const CopyContext = createContext(null)

function firstLanguage() {
  try {
    const saved = localStorage.getItem('lang')
    if (LANGS.includes(saved)) return saved
  } catch {
    // Storage unavailable: use the browser's language.
  }
  const own = (navigator.language || 'en').slice(0, 2).toLowerCase()
  return LANGS.includes(own) ? own : 'en'
}

/** Loads the visitor's language before the first render, so the text never swaps. */
export async function loadFirstCopy() {
  const lang = firstLanguage()
  if (!LOADERS[lang]) return { lang: 'en', copy: en }
  try {
    return { lang, copy: (await LOADERS[lang]()).default }
  } catch {
    return { lang: 'en', copy: en }
  }
}

export function CopyProvider({ first, children }) {
  const [state, setState] = useState(first)

  const setLang = useCallback(async (lang) => {
    const copy = LOADERS[lang] ? (await LOADERS[lang]()).default : en
    setState({ lang, copy })
    try {
      localStorage.setItem('lang', lang)
    } catch {
      // The choice still applies for this visit.
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = state.lang
    document.title = state.copy.meta.title
  }, [state])

  return <CopyContext.Provider value={{ ...state, setLang }}>{children}</CopyContext.Provider>
}

export function useCopy() {
  return useContext(CopyContext)
}
