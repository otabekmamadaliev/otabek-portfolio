import { useCopy } from '../copy/copy.jsx'

export default function Background() {
  const { copy } = useCopy()
  const c = copy.background
  return (
    <section className="background" id="background">
      <div className="wrap">
        <h2 className="mega" data-rise="0">{c.title}</h2>
        <ol className="entries">
          {c.entries.map((e, i) => (
            <li key={e.what} data-rise={i * 0.3}>
              <span className="when">{e.when}</span>
              <div>
                <h3>{e.what}</h3>
                <p className="where">{e.where}</p>
              </div>
              <div className="entry-text">
                <p>{e.text}</p>
                {e.tags && <p className="entry-tags">{e.tags}</p>}
              </div>
            </li>
          ))}
        </ol>
        <div className="stack">
          <div>
            <h3 className="title" data-rise="0">{c.stackTitle}</h3>
            <p data-rise="0.6">{c.languages}</p>
          </div>
          <dl>
            {c.stack.map(([tool, used], i) => (
              <div key={tool} data-rise={i * 0.2}><dt>{tool}</dt><dd>{used}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
