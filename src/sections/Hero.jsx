import { useEffect, useRef } from 'react'
import { useCopy } from '../copy/copy.jsx'
import { CV } from '../data/links.js'
import { scrollToId } from '../motion/page.js'
import { Arrow } from './icons.jsx'

// The four lit places, each a real product further down the page (src/crowd/rooms.js).
const TOWN = [
  { id: 'cure', room: 'lobby' },
  { id: 'oliwka', room: 'bistro' },
  { id: 'aurelia', room: 'inn' },
  { id: 'ministore', room: 'store' },
]

const go = (id) => (e) => {
  e.preventDefault()
  scrollToId(id)
}

export default function Hero() {
  const { copy } = useCopy()
  const root = useRef(null)

  // The light of the clinic falls on the ground and on the lettering.
  useEffect(() => {
    const el = root.current
    const title = el.querySelector('h1')
    const place = () => {
      // Longer words in other languages get a smaller size, so the title keeps two lines.
      title.style.setProperty('--fit', 1)
      const wide = Math.max(...[...title.children].map((line) => line.offsetWidth))
      title.style.setProperty('--fit', Math.min(1, (title.parentElement.clientWidth / wide) * 0.995).toFixed(4))
      const room = el.querySelector('[data-place="lobby"]').getBoundingClientRect()
      const x = room.left + room.width / 2
      const y = room.top + room.height / 2
      const box = el.getBoundingClientRect()
      const h1 = title.getBoundingClientRect()
      el.style.setProperty('--lamp-x', `${x - box.left}px`)
      el.style.setProperty('--lamp-y', `${y - box.top}px`)
      el.style.setProperty('--title-x', `${x - h1.left}px`)
      el.style.setProperty('--title-y', `${y - h1.top}px`)
    }
    place()
    const watcher = new ResizeObserver(place)
    watcher.observe(el)
    watcher.observe(title)
    return () => watcher.disconnect()
  }, [copy])

  return (
    <section className="hero" id="top" ref={root} data-square>
      <div className="hero-head">
        <h1 className="hero-title">
          {copy.hero.title.map((line) => <span key={line}>{line} </span>)}
        </h1>
      </div>
      <div className="hero-copy" data-keep-clear>
        <p className="hero-lead">{copy.hero.lead}</p>
        <div className="actions">
          <a className="btn btn-lamp" href="#cure" onClick={go('cure')}>{copy.hero.cta}<Arrow /></a>
          <a className="btn btn-line" href={CV} target="_blank" rel="noreferrer">{copy.hero.cv}</a>
        </div>
        <p className="hero-open">{copy.hero.open}</p>
      </div>
      <ul className="town">
        {TOWN.map(({ id, room }) => (
          <li key={id} data-id={id}>
            <a className="room" href={`#${id}`} onClick={go(id)}>
              <span className="room-floor" data-place={room} />
              <span className="room-name" data-keep-clear><b>{copy.hero.places[id]}</b> {id === 'cure' ? copy.cure.title : copy.work.items[id].name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
