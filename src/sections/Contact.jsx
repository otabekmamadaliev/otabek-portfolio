import { useState } from 'react'
import { useCopy } from '../copy/copy.jsx'
import { CV, EMAIL, PROFILES, SOURCE } from '../data/links.js'
import { Out } from './icons.jsx'

export default function Contact() {
  const { copy } = useCopy()
  const c = copy.contact
  const [copied, setCopied] = useState(false)

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  return (
    <>
      <div className="dusk" data-light="dusk" aria-hidden="true" />
      <footer className="contact" id="contact">
        <div className="wrap">
          <div className="contact-in">
            <div className="hello" data-place="hello" role="img" aria-label={c.word} />
            <h2 className="mega">{c.title}</h2>
            <div className="contact-how">
              <p className="lead">{c.lead}</p>
              <a className="mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
              <div className="actions">
                <button type="button" className="btn btn-lamp" onClick={copyAddress}><span aria-live="polite">{copied ? c.copied : c.copy}</span></button>
                <a className="btn btn-line" href={CV} target="_blank" rel="noreferrer">{copy.hero.cv}</a>
              </div>
            </div>
          </div>
          <div className="foot">
            <p>{c.foot} <a href={SOURCE} target="_blank" rel="noreferrer">{c.source}</a></p>
            <ul>
              {PROFILES.map(([name, href]) => <li key={name}><a href={href} target="_blank" rel="noreferrer">{name}<Out /></a></li>)}
            </ul>
          </div>
        </div>
      </footer>
    </>
  )
}
