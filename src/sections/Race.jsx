import { useCopy } from '../copy/copy.jsx'
import { Replay } from './icons.jsx'

const WAYS = ['atomic', 'naive']

/** 24 people, one free visit: two recorded runs, played by the crowd (src/data/race.js). */
export default function Race({ race, onRun }) {
  const { copy } = useCopy()
  const c = copy.race
  const { mode, phase, booked, refused } = race
  const result = booked > 1 ? 'clash' : booked ? 'booked' : 'idle'
  return (
    <div className="race" id="race" data-result={result}>
      <div className="race-story">
        <h3 className="title" data-rise="0">{c.title}</h3>
        <p data-rise="0.6">{c.story}</p>
        <div className="race-ways" data-rise="1.2">
          {WAYS.map((way) => (
            <button key={way} type="button" className="race-way" aria-pressed={mode === way} onClick={() => onRun(way)}>
              {c.ways[way]}
              {mode === way && phase === 'done' && <span title={c.again}><Replay /></span>}
            </button>
          ))}
        </div>
      </div>
      <div className="race-stage" data-square>
        <p className="race-sign" data-keep-clear><b>{c.sign[0]}</b> {c.sign[1]}</p>
        <div className="race-slot" data-slot aria-hidden="true" />
      </div>
      <div className="race-end" data-rise="0.6">
        <p className="race-count" aria-hidden="true">
          <span data-kind="booked"><b>{booked}</b> {c.booked}</span>
          <i>{Array.from({ length: 24 }, (_, i) => <s key={i} data-on={i < booked ? 'booked' : i >= 24 - refused ? 'refused' : 'no'} />)}</i>
          <span data-kind="refused"><b>{refused}</b> {c.refused}</span>
        </p>
        <div className="race-text">
          <p className="race-result" aria-live="polite">{phase === 'done' ? c.result[mode] : c.running}</p>
          <p className="race-why">{c.why[mode]}</p>
        </div>
        <p className="race-source">{c.source}</p>
      </div>
    </div>
  )
}
