import { useEffect, useRef, useState } from 'react'
import { LANGS, LANG_NAMES, useCopy } from '../copy/copy.jsx'
import { CV } from '../data/links.js'
import { onFrame, scrollToId } from '../motion/page.js'
import { setStill, useStill } from '../motion/preference.js'
import { Burger, Cross, Pause, Play } from './icons.jsx'

const SECTIONS = ['cure', 'work', 'interview', 'background', 'contact']

export default function Header() {
  const { copy, lang, setLang } = useCopy()
  const still = useStill()
  const bar = useRef(null)
  const [open, setOpen] = useState(false)
  const [here, setHere] = useState('top')

  // The bar takes the colour of the hour behind it, and marks the current section.
  useEffect(() => {
    let now = 'top'
    return onFrame(() => {
      const y = window.scrollY
      const dawn = document.querySelector('[data-light="dawn"]').getBoundingClientRect()
      const dusk = document.querySelector('[data-light="dusk"]').getBoundingClientRect()
      const night = dawn.top + dawn.height * 0.45 > 36 || dusk.top + dusk.height * 0.6 < 36
      bar.current.dataset.tone = night ? 'night' : 'day'
      bar.current.dataset.lifted = y > 30 ? 'yes' : 'no'
      let current = 'top'
      SECTIONS.forEach((id) => {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) current = id
      })
      if (current !== now) {
        now = current
        setHere(current)
      }
    })
  }, [still])

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])

  const go = (e, id) => {
    e.preventDefault()
    setOpen(false)
    scrollToId(id)
  }

  const languages = (
    <div className="langs" role="group" aria-label={copy.header.language}>
      {LANGS.map((code) => (
        <button key={code} type="button" lang={code} title={LANG_NAMES[code]} aria-label={LANG_NAMES[code]} aria-pressed={lang === code} onClick={() => setLang(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )

  return (
    <header className="bar" ref={bar} data-tone="night" data-open={open ? 'yes' : 'no'}>
      <a className="bar-name" href="#top" onClick={(e) => go(e, 'top')}>Otabek Mamadaliev</a>
      <nav className="bar-nav" id="menu" aria-label={copy.header.menu}>
        {SECTIONS.map((id) => (
          <a key={id} href={`#${id}`} aria-current={here === id ? 'true' : undefined} onClick={(e) => go(e, id)}>{copy.nav[id]}</a>
        ))}
        <div className="bar-nav-foot">{languages}</div>
      </nav>
      <div className="bar-tools">
        <div className="bar-langs">{languages}</div>
        <button type="button" className="round" onClick={() => setStill(!still)} title={still ? copy.header.moving : copy.header.still} aria-label={still ? copy.header.moving : copy.header.still}>
          {still ? <Play /> : <Pause />}
        </button>
        <a className="btn btn-bar" href={CV} target="_blank" rel="noreferrer">{copy.header.cv}</a>
        <button type="button" className="round bar-burger" aria-expanded={open} aria-controls="menu" aria-label={open ? copy.header.close : copy.header.menu} onClick={() => setOpen(!open)}>
          {open ? <Cross /> : <Burger />}
        </button>
      </div>
    </header>
  )
}
