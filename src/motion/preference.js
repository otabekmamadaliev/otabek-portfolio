import { useSyncExternalStore } from 'react'

// The page's own animation switch. It starts on, because many Windows laptops have
// "Animation effects" turned off without their owner knowing; anyone who wants a still
// page turns it off in the header, and the choice is remembered.

const KEY = 'motion'
const listeners = new Set()

let still = false
try {
  still = localStorage.getItem(KEY) === 'off'
} catch {
  // Storage unavailable: the default applies.
}

function apply() {
  document.documentElement.dataset.motion = still ? 'off' : 'on'
}
apply()

export const isStill = () => still

export function setStill(value) {
  still = Boolean(value)
  try {
    localStorage.setItem(KEY, still ? 'off' : 'on')
  } catch {
    // It still applies for this visit.
  }
  apply()
  listeners.forEach((fn) => fn())
}

export function useStill() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    isStill,
    () => false,
  )
}
