import { useCopy } from '../copy/copy.jsx'
import Shot from './Shot.jsx'
import { Out } from './icons.jsx'
import oliwka from '../assets/shots/oliwka.webp'
import oliwkaS from '../assets/shots/oliwka-s.webp'
import aurelia from '../assets/shots/aurelia.webp'
import aureliaS from '../assets/shots/aurelia-s.webp'
import ministore from '../assets/shots/ministore.webp'
import ministoreS from '../assets/shots/ministore-s.webp'
import northgate from '../assets/shots/northgate.webp'
import northgateS from '../assets/shots/northgate-s.webp'
import del from '../assets/shots/delete.webp'
import delS from '../assets/shots/delete-s.webp'

const GITHUB = 'https://github.com/otabekmamadaliev'

// place: which crowd scene goes with the project (src/crowd/places.js).
// Oliwka has no public link on purpose: orders placed there land in a working system.
const PROJECTS = [
  { id: 'oliwka', place: 'restaurant', shot: [oliwka, oliwkaS] },
  { id: 'aurelia', place: 'hotel', shot: [aurelia, aureliaS], site: 'https://aurelia-booking.vercel.app', code: `${GITHUB}/aurelia-booking` },
  { id: 'ministore', place: 'shop', shot: [ministore, ministoreS], site: 'https://mini-store-olive.vercel.app', code: `${GITHUB}/mini-store` },
  { id: 'northgate', place: 'support', shot: [northgate, northgateS], site: 'https://ai-support-widget-sand.vercel.app', code: `${GITHUB}/ai-support-widget` },
  { id: 'delete', place: 'exit', shot: [del, delS], site: 'https://deleteanything.com' },
]

export default function Work() {
  const { copy } = useCopy()
  const c = copy.work
  return (
    <section className="work" id="work">
      <div className="wrap">
        <h2 className="mega" data-rise="0">{c.title}</h2>
        {PROJECTS.map(({ id, place, shot, site, code }) => {
          const item = c.items[id]
          return (
            <article className="job" key={id} id={id} data-id={id}>
              <div className="job-ground" data-place={place} aria-hidden="true" />
              <div className="job-text">
                <h3 className="job-name" data-rise="0">{item.name}</h3>
                <p className="job-kind" data-rise="0.4">{item.kind}</p>
                <p data-rise="0.8">{item.what}</p>
                <p className="job-hard" data-rise="1.2">{item.hard}</p>
                <ul className="tags" data-rise="1.6">{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                <div className="actions" data-rise="2">
                  {site && <a className="btn btn-ink" href={site} target="_blank" rel="noreferrer">{c.open}<Out /></a>}
                  {code && <a className="link" href={code} target="_blank" rel="noreferrer">{c.code}<Out /></a>}
                  {!site && <span className="job-ask">{c.ask}</span>}
                </div>
              </div>
              <div className="job-shot" data-rise="1">
                <Shot large={shot[0]} small={shot[1]} alt={`${item.name}: ${item.kind}`} sizes="(max-width: 900px) 92vw, 480px" />
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
