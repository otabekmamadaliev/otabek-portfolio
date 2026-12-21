import { useEffect, useRef, useState } from 'react'
// The React entry point: the dashboard's snippet is for Next.js and does nothing here.
import { Analytics } from '@vercel/analytics/react'
import { createCrowd } from './crowd/crowd.js'
import { useCopy } from './copy/copy.jsx'
import { useStill } from './motion/preference.js'
import { measureRisers, onFrame, paintOnce, scrollToId, startPage, startStillPage } from './motion/page.js'
import Header from './sections/Header.jsx'
import Hero from './sections/Hero.jsx'
import Cure from './sections/Cure.jsx'
import Work from './sections/Work.jsx'
import Interview from './sections/Interview.jsx'
import Background from './sections/Background.jsx'
import Contact from './sections/Contact.jsx'

export default function App() {
  const { copy } = useCopy()
  const still = useStill()
  const canvas = useRef(null)
  const crowd = useRef(null)
  const chosen = useRef('atomic')
  const [race, setRace] = useState({ mode: 'atomic', phase: 'idle', booked: 0, refused: 0 })
  const word = copy.contact.word
  const spelled = useRef(word)

  useEffect(() => {
    const people = createCrowd(canvas.current, { still, word: spelled.current, onRace: setRace })
    crowd.current = people
    if (import.meta.env.DEV) window.crowd = people

    const measure = () => {
      people.measure()
      if (still) paintOnce()
      else measureRisers()
    }
    measure()
    const stopFrames = onFrame(people.frame)
    const stopPage = still ? startStillPage() : startPage()

    // The page changes height when fonts, pictures or answers open; measure again then.
    let timer = 0
    let height = document.documentElement.scrollHeight
    const later = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(measure, 120)
    }
    const watcher = new ResizeObserver(() => {
      const next = document.documentElement.scrollHeight
      if (next !== height) {
        height = next
        later()
      }
    })
    watcher.observe(document.body)
    window.addEventListener('resize', later)

    const move = (e) => e.pointerType === 'mouse' && people.movePointer(e.clientX, e.clientY)
    const leave = () => people.movePointer(null)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)

    let gone = false
    people.raceWhenSeen(chosen.current)
    document.fonts.ready.then(() => {
      if (gone) return
      measure()
      paintOnce()
      const id = window.location.hash.slice(1)
      if (id) scrollToId(id)
    })

    return () => {
      gone = true
      window.clearTimeout(timer)
      watcher.disconnect()
      window.removeEventListener('resize', later)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      stopFrames()
      stopPage()
    }
  }, [still])

  // Another language: the last crowd spells its own word for hello.
  useEffect(() => {
    if (spelled.current === word) return
    spelled.current = word
    crowd.current.setWord(word)
    crowd.current.measure()
    paintOnce()
  }, [word])

  const run = (mode) => {
    chosen.current = mode
    crowd.current?.runRace(mode)
    paintOnce()
  }

  return (
    <>
      <a className="skip" href="#cure">{copy.header.skip}</a>
      <Header />
      <canvas ref={canvas} className="crowd" aria-hidden="true" />
      <main>
        <Hero />
        <div className="dawn" data-light="dawn" data-place="street" aria-hidden="true" />
        <div className="day">
          <Cure race={race} onRun={run} />
          <Work />
          <Interview />
          <Background />
        </div>
      </main>
      <Contact />
      <Analytics />
    </>
  )
}
