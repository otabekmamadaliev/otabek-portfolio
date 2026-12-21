const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="arrow" {...line}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)
export const Out = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="out" {...line}><path d="M7 17 17 7M9 7h8v8" /></svg>
)
export const Replay = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" {...line}><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" /></svg>
)
export const Pause = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...line}><path d="M9 6v12M15 6v12" /></svg>
)
export const Play = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...line}><path d="M8 5.5v13l10-6.5z" /></svg>
)
export const Burger = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...line}><path d="M4 8h16M4 16h16" /></svg>
)
export const Cross = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...line}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const Plus = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="plus" {...line}><path d="M5 12h14" /><path className="plus-up" d="M12 5v14" /></svg>
)
