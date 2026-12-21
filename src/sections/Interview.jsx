import { useState } from 'react'
import { useCopy } from '../copy/copy.jsx'
import { Plus } from './icons.jsx'

export default function Interview() {
  const { copy } = useCopy()
  const c = copy.interview
  const [open, setOpen] = useState(0)
  return (
    <section className="interview" id="interview">
      <div className="wrap interview-in">
        <div className="interview-head">
          <h2 className="mega" data-rise="0">{c.title}</h2>
          <p className="lead" data-rise="1">{c.lead}</p>
        </div>
        <div className="asks">
          {c.items.map(([q, a], i) => (
            <div className="ask" key={q} data-open={open === i ? 'yes' : 'no'} data-rise={i * 0.4}>
              <h3>
                <button type="button" aria-expanded={open === i} aria-controls={`answer-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span>{q}</span><Plus />
                </button>
              </h3>
              <div className="answer" id={`answer-${i}`} inert={open !== i}><div><p>{a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
