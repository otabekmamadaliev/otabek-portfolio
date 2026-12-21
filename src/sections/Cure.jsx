import { useEffect, useRef, useState } from 'react'
import { useCopy } from '../copy/copy.jsx'
import { CURE } from '../data/links.js'
import { onFrame, scrollToY } from '../motion/page.js'
import { useStill } from '../motion/preference.js'
import Race from './Race.jsx'
import Shot from './Shot.jsx'
import { Arrow, Out } from './icons.jsx'
import patient from '../assets/shots/cure-patient.webp'
import patientS from '../assets/shots/cure-patient-s.webp'
import reception from '../assets/shots/cure-reception.webp'
import receptionS from '../assets/shots/cure-reception-s.webp'
import doctor from '../assets/shots/cure-doctor.webp'
import doctorS from '../assets/shots/cure-doctor-s.webp'
import waiting from '../assets/shots/cure-waiting.webp'
import waitingS from '../assets/shots/cure-waiting-s.webp'
import manager from '../assets/shots/cure-manager.webp'
import managerS from '../assets/shots/cure-manager-s.webp'

const SHOTS = [[patient, patientS], [reception, receptionS], [doctor, doctorS], [waiting, waitingS], [manager, managerS]]
const clamp = (v) => Math.max(0, Math.min(1, v))

/** Scrolling moves through the five screens; scrolling back takes them away again. */
function Tour() {
  const { copy } = useCopy()
  const still = useStill()
  const { tour, tourTitle, shots } = copy.cure
  const outer = useRef(null)
  const cards = useRef([])
  const [at, setAt] = useState(0)
  const last = tour.length - 1

  useEffect(() => {
    if (still) {
      cards.current.forEach((card) => card?.removeAttribute('style'))
      return undefined
    }
    let now = 0
    return onFrame(() => {
      const el = outer.current
      if (!el || window.innerWidth <= 900) return
      const box = el.getBoundingClientRect()
      const h = window.innerHeight
      if (box.top > h * 1.2 || box.bottom < -h * 0.2) return
      const p = clamp(-box.top / (box.height - h)) * last
      cards.current.forEach((card, i) => {
        if (!card) return
        // Each screen rests for a while, then the next one slides over it.
        const come = i === 0 ? 1 : clamp((p - (i - 1) - 0.35) / 0.5)
        const e = come * come * (3 - 2 * come)
        const under = clamp(p - i - 0.35) + clamp(p - i - 1.35) * 0.6
        card.style.transform = `translate3d(0,${((1 - e) * 112).toFixed(2)}%,0) translateY(${(-under * 20).toFixed(1)}px) scale(${(1 - under * 0.045).toFixed(4)})`
        card.style.filter = under > 0.01 ? `brightness(${(1 - Math.min(under, 1) * 0.16).toFixed(3)})` : ''
        card.style.visibility = come === 0 || under > 2.3 ? 'hidden' : 'visible'
      })
      const next = Math.round(clamp((p + 0.02) / last) * last)
      el.style.setProperty('--walk', (p / last).toFixed(4))
      if (next !== now) {
        now = next
        setAt(next)
      }
    })
  }, [still, last])

  const jump = (i) => {
    const box = outer.current.getBoundingClientRect()
    scrollToY(box.top + window.scrollY + ((box.height - window.innerHeight) * i) / last + 2)
  }

  return (
    <div className="tour" ref={outer} data-mode={still ? 'list' : 'pinned'} style={{ '--steps': tour.length }}>
      <div className="tour-stick">
        <div className="wrap tour-in">
          <div className="tour-side">
            <h3 className="tour-title">{tourTitle}</h3>
            <ol className="tour-steps">
              {tour.map((step, i) => (
                <li key={step.who} data-on={still || at === i ? 'yes' : 'no'}>
                  <button type="button" onClick={() => jump(i)} aria-current={at === i ? 'step' : undefined}>{step.who}</button>
                  <div className="tour-text"><p>{step.what}</p></div>
                  <img className="tour-inline" src={SHOTS[i][1]} srcSet={`${SHOTS[i][1]} 800w, ${SHOTS[i][0]} 1600w`} sizes="92vw" width="1600" height="1000" alt={shots[i]} loading="lazy" decoding="async" />
                </li>
              ))}
            </ol>
          </div>
          <div className="tour-screens">
            {tour.map((step, i) => (
              <div className="tour-card" key={step.who} ref={(el) => { cards.current[i] = el }}>
                <Shot large={SHOTS[i][0]} small={SHOTS[i][1]} alt={shots[i]} sizes="60vw" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Cure({ race, onRun }) {
  const { copy } = useCopy()
  const c = copy.cure
  return (
    <section className="cure" id="cure">
      <div className="wrap">
        <div className="cure-head">
          <h2 className="mega" data-rise="0">{c.title}</h2>
          <div className="cure-intro">
            <p className="lead" data-rise="1">{c.lead}</p>
            <p data-rise="1.6">{c.context}</p>
            <div className="actions" data-rise="2.2">
              <a className="btn btn-ink" href={CURE.site} target="_blank" rel="noreferrer">{c.links.site}<Out /></a>
              <a className="link" href={CURE.staff} target="_blank" rel="noreferrer">{c.links.staff}<Out /></a>
              <a className="link" href={CURE.tour} target="_blank" rel="noreferrer">{c.links.tour}<Out /></a>
            </div>
          </div>
        </div>
        <div className="clinic-ground" data-place="clinic" aria-hidden="true" />
        <p className="ground-note">{c.ground}</p>
        <Race race={race} onRun={onRun} />
      </div>

      <Tour />

      <div className="wrap proof">
        <div className="proof-tests">
          <h3 className="title" data-rise="0">{c.proofTitle}</h3>
          <dl>
            {c.proof.map(([n, text], i) => (
              <div key={n} data-rise={i * 0.5}><dt>{n}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </div>
        <div className="proof-code" data-rise="1">
          <h3>{c.codeTitle}</h3>
          <ol>
            {c.code.map(([why, sql]) => (
              <li key={why}><p>{why}</p><pre><code>{sql}</code></pre></li>
            ))}
          </ol>
          <div className="proof-foot">
            <span>{c.codeNote}</span>
            <a className="link" href={CURE.lab} target="_blank" rel="noreferrer">{c.lab}<Arrow /></a>
          </div>
        </div>
      </div>
    </section>
  )
}
