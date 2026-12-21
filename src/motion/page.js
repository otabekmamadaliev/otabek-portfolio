// One animation loop for the whole page: smooth scrolling first, then everything that
// depends on the scroll position, so nothing trails behind by a frame.

import Lenis from 'lenis'

const clamp = (v) => Math.max(0, Math.min(1, v))
const subscribers = new Set()
let lenis = null

export function onFrame(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

/* Elements with data-rise come up into place as they enter the screen and go back down
   when they leave it again: their position is a function of the scroll, not a one-off. */
let risers = []

export function measureRisers() {
  risers = [...document.querySelectorAll('[data-rise]')].map((el) => {
    const shift = el.style.transform
    el.style.transform = 'none'
    const top = el.getBoundingClientRect().top + window.scrollY
    el.style.transform = shift
    return { el, top, delay: Number(el.dataset.rise) || 0, last: -1 }
  })
}

function rise(all) {
  const h = window.innerHeight
  const y = window.scrollY
  const end = document.documentElement.scrollHeight - h
  risers.forEach((r) => {
    const seen = y + h - r.top
    if (!all && r.last >= 0 && (seen < -h || seen > h * 2) && (r.last === 0 || r.last === 1)) return
    let p = clamp((seen - h * (0.02 + r.delay * 0.045)) / (h * 0.24))
    if (y >= end - 2) p = 1 // Nothing may stay hidden at the very bottom.
    if (p === r.last) return
    r.last = p
    const e = 1 - (1 - p) ** 3
    r.el.style.opacity = p === 1 ? '' : e.toFixed(3)
    r.el.style.transform = p === 1 ? '' : `translate3d(0,${((1 - e) * 54).toFixed(1)}px,0)`
  })
}

export function startPage() {
  lenis = new Lenis({ lerp: 0.105, smoothWheel: true, anchors: false, allowNestedScroll: true, respectReducedMotion: false })
  measureRisers()
  rise(true)
  let last = performance.now()
  let raf = requestAnimationFrame(function loop(now) {
    // Asked for first, so one failed frame cannot stop the page.
    raf = requestAnimationFrame(loop)
    // On a slow start the first frame can be stamped earlier than `last`: time never runs back.
    const dt = clamp((now - last) / 50) * 0.05
    last = now
    lenis.raf(now)
    rise()
    subscribers.forEach((fn) => fn(dt))
  })
  return () => {
    cancelAnimationFrame(raf)
    lenis.destroy()
    lenis = null
    risers.forEach(({ el }) => {
      el.style.opacity = ''
      el.style.transform = ''
    })
    risers = []
  }
}

/** The still version draws nothing by itself: ask for one frame after something changed. */
export function paintOnce() {
  if (!lenis) window.dispatchEvent(new Event('paint-once'))
}

/** The still version of the page: redraw only when the reader scrolls or something changes. */
export function startStillPage() {
  let queued = false
  const paint = () => {
    queued = false
    subscribers.forEach((fn) => fn(0))
  }
  const ask = () => {
    if (!queued) {
      queued = true
      requestAnimationFrame(paint)
    }
  }
  window.addEventListener('scroll', ask, { passive: true })
  window.addEventListener('resize', ask)
  window.addEventListener('paint-once', ask)
  ask()
  return () => {
    window.removeEventListener('scroll', ask)
    window.removeEventListener('resize', ask)
    window.removeEventListener('paint-once', ask)
  }
}

export function scrollToY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.2 })
  else window.scrollTo(0, y)
}

export function scrollToId(id) {
  const el = document.getElementById(id)
  if (!el) return
  const offset = Number(el.dataset.offset || 0)
  scrollToY(id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - 76 + offset)
  window.history.replaceState(null, '', id === 'top' ? window.location.pathname : `#${id}`)
}
