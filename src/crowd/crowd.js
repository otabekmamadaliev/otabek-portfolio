// The crowd: one group of people who live on the page itself, in document coordinates,
// and walk from section to section as the reader scrolls. One canvas follows the
// viewport and draws whoever is in sight.

import { PLACES } from './places.js'
import { ROOMS } from './rooms.js'
import { label } from './furniture.js'
import { CLOTHES, HAIR, SKIN, drawPerson, drawShadow } from './person.js'
import { RACE } from '../data/race.js'

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, u) => a + (b - a) * u
const smooth = (u) => u * u * (3 - 2 * u)
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const rand = (a, b) => a + Math.random() * (b - a)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

const KINDS = { ...PLACES, ...ROOMS }
const LAMP = { idle: [255, 201, 130], booked: [104, 236, 178], clash: [255, 112, 92] }
const MARGIN = 130 // room for the light that falls out of a door
const PLAYBACK = 26 // one recorded millisecond lasts this many on the page

function glowSprite() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  const r = g.createRadialGradient(256, 256, 0, 256, 256, 256)
  r.addColorStop(0, 'rgba(255,214,150,.62)')
  r.addColorStop(0.16, 'rgba(255,196,120,.34)')
  r.addColorStop(0.45, 'rgba(120,130,220,.13)')
  r.addColorStop(1, 'rgba(60,80,190,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 512, 512)
  return c
}

export function createCrowd(canvas, { still = false, word = 'hello', onRace } = {}) {
  const ctx = canvas.getContext('2d')
  const glow = glowSprite()
  const people = []
  let stages = []
  let squares = []
  let race = null
  let waiting = null
  let seen = 0
  let W = 0
  let H = 0
  let viewH = 0
  let docH = 0
  let dpr = 1
  let clock = 0
  let light = { dawn0: 0, dawn1: 1, dusk0: 1e9, dusk1: 1e9 + 1 }
  const pointer = { x: 0, y: 0, on: false }
  const lamp = { x: 0, y: 0 }

  /* ---------------------------------------------------------- people ---- */

  function makePerson() {
    return {
      x: -200, y: -9999, vx: 0, vy: 0, dir: rand(0, TAU), speed: 0, phase: rand(0, TAU),
      cloth: pick(CLOTHES), hair: pick(HAIR), skin: pick(SKIN), own: Math.random() < 0.22 ? 'bag' : undefined,
      carry: undefined, coat: false, seated: false, alpha: 1, phone: 0,
      pace: rand(34, 50), rush: 0, owner: null, spot: null, locked: false, script: null, goal: null, then: null, wait: 0, via: 0, room: null,
    }
  }

  function release(p) {
    p.owner = null
    p.spot = null
    p.locked = false
    p.script = null
    p.goal = null
    p.then = null
    p.via = 0
    p.room = null
    p.seated = false
    p.coat = false
    p.carry = p.own
    p.alpha = 1
  }

  /* --------------------------------------------------------- measuring ---- */

  const rectOf = (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height }
  }

  function measure() {
    W = document.documentElement.clientWidth
    viewH = window.innerHeight
    H = Math.round(viewH * 1.5)
    docH = document.documentElement.scrollHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
    }
    const target = W < 700 ? 134 : 210
    while (people.length < target) people.push(makePerson())

    const dawn = document.querySelector('[data-light="dawn"]')
    const dusk = document.querySelector('[data-light="dusk"]')
    if (dawn && dusk) {
      const a = rectOf(dawn)
      const b = rectOf(dusk)
      light = { dawn0: a.y, dawn1: a.y + a.h * 0.85, dusk0: b.y + b.h * 0.15, dusk1: b.y + b.h }
    }

    // People on the first screen are one size, in the square and in the lit rooms.
    const town = clamp(Math.min(W / 1440, viewH / 720), 0.8, 1.32)
    const old = new Map(stages.map((st) => [st.el, st]))
    stages = [...document.querySelectorAll('[data-place]')].map((el) => {
      const def = KINDS[el.dataset.place]
      const rect = rectOf(el)
      const prev = old.get(el)
      old.delete(el)
      const L = def.layout(rect.w, rect.h, { word, limit: people.length - 13, s: town })
      const st = prev || { el, def, name: el.dataset.place, on: false, crew: [] }
      if (st.crew.length > L.spots.length) st.crew.splice(L.spots.length).forEach((p) => p && release(p))
      st.crew.forEach((p, i) => {
        if (p) p.spot = L.spots[i]
      })
      st.rect = rect
      st.L = L
      def.tick?.(L, clock)
      return st
    })
    old.forEach((st) => st.crew.forEach((p) => p && release(p)))
    measureSquares(town)
  }

  /* ------------------------------------------------------- open squares ---- */

  // Ground that people wander over: the first screen, and the one where the race is run.
  const grow = (r, by) => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 })

  function measureSquares(town) {
    const clear = [...document.querySelectorAll('[data-keep-clear]')].map((el) => grow(rectOf(el), 14))
    const rooms = stages.filter((st) => st.def.night).map((st) => grow(st.rect, 15 * town))
    const old = squares
    squares = [...document.querySelectorAll('[data-square]')].map((el) => {
      const rect = rectOf(el)
      const at = el.querySelector('[data-slot]')
      const sq = old.find((q) => q.el === el) || { el, on: false, strollers: [], racers: [], inside: [], next: 4, mode: null, phase: 'idle', state: 'idle', t0: 0, color: [...LAMP.idle], booked: 0, refused: 0 }
      const s = at ? clamp(Math.min(rect.w / 560, rect.h / 430), 0.78, 1.5) : town
      Object.assign(sq, { rect, s, top: at ? 26 : 84, avoid: clear.concat(rooms), count: at ? (W < 700 ? 3 : 8) : W < 700 ? 9 : 24 })
      if (at) {
        const r = rectOf(at)
        sq.slot = { x: r.x + r.w / 2, y: r.y + r.h / 2, w: 84 * s, h: 78 * s }
      }
      return sq
    })
    race = squares.find((sq) => sq.slot) || null
    race?.inside.forEach((p, i) => {
      p.goal = insideSpot(i)
      if (still) Object.assign(p, { x: p.goal.x, y: p.goal.y, dir: p.goal.face })
    })
  }

  const blocked = (sq, x, y) => sq.avoid.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h)
  const nearSlot = (sq, x, y, k = 1.5) => Boolean(sq.slot) && Math.hypot(x - sq.slot.x, y - sq.slot.y) < sq.slot.w * k

  function openGround(sq, from) {
    const { rect } = sq
    let x = 0
    let y = 0
    for (let tries = 0; tries < 24; tries += 1) {
      x = rand(rect.x + 20, rect.x + rect.w - 20)
      y = rand(rect.y + sq.top, rect.y + rect.h - 24)
      if (blocked(sq, x, y) || nearSlot(sq, x, y)) continue
      if (!from) break
      let clear = true
      for (let k = 1; k < 9 && clear; k += 1) {
        const px = lerp(from.x, x, k / 9)
        const py = lerp(from.y, y, k / 9)
        clear = !blocked(sq, px, py) && !nearSlot(sq, px, py, 1.1)
      }
      if (clear) break
    }
    return { x, y }
  }

  function insideSpot(i) {
    // The first person stands in the middle; anyone after that crowds around, below the time.
    const { slot, s } = race
    if (i === 0) return { x: slot.x, y: slot.y + 13 * s, face: Math.PI / 2 }
    const a = i * 2.39996
    const d = 15.5 * s * Math.sqrt(i)
    return { x: slot.x + Math.cos(a) * d * 1.16, y: slot.y + 25 * s + Math.sin(a) * d * 0.66, face: a + Math.PI }
  }

  function fill(sq, need) {
    for (let i = 0; i < need; i += 1) {
      const p = people.find((q) => !q.owner)
      if (!p) return
      release(p)
      p.owner = sq
      Object.assign(p, openGround(sq), { dir: rand(0, TAU), wait: rand(0, 2), speed: 0 })
      sq.strollers.push(p)
    }
  }

  function setSquare(sq, on) {
    if (on === sq.on) return
    sq.on = on
    if (on) {
      fill(sq, sq.count + (sq.slot ? 24 - sq.inside.length : 0) - sq.strollers.length)
      sq.inside.forEach((p, i) => Object.assign(p, insideSpot(i)))
    } else {
      if (sq.phase === 'run') finishNow()
      sq.strollers.splice(0).forEach(release)
    }
  }

  /* -------------------------------------- the race for one appointment ---- */

  function report() {
    onRace?.({ mode: race.mode, phase: race.phase, booked: race.booked, refused: race.refused })
  }

  function runRace(mode) {
    if (!race) return
    // Nobody is watching: run it when the appointment comes into view.
    if (!race.on) {
      waiting = mode
      return
    }
    waiting = null
    const again = race.mode !== null
    race.racers.concat(race.inside).forEach((p) => {
      p.script = null
      p.goal = null
      race.strollers.push(p)
    })
    race.racers = []
    race.inside = []
    Object.assign(race, { mode, phase: 'run', state: 'idle', booked: 0, refused: 0, t0: clock })
    fill(race, 24 - race.strollers.length)
    const { slot } = race
    const far = (p) => Math.hypot(p.x - slot.x, p.y - slot.y)
    const runners = race.strollers.sort((a, b) => far(a) - far(b)).splice(0, 24)
    const rows = RACE[mode].map((r) => ({ ...r })).sort((a, b) => a.read - b.read)
    const wait = again ? 1.25 : 0.7
    race.racers = runners.map((p, i) => {
      const from = nearSlot(race, p.x, p.y, 2.1) ? openGround(race) : { x: p.x, y: p.y }
      return Object.assign(p, { script: { row: rows[i], from, home: { x: p.x, y: p.y }, wait, step: 'ready' }, goal: null })
    })
    // Everyone gets a place on the ring around the slot, in the order they come from.
    const bearing = (p) => Math.atan2(p.script.from.y - slot.y, p.script.from.x - slot.x)
    const order = [...race.racers].sort((a, b) => bearing(a) - bearing(b))
    let turn = 0
    order.forEach((p, i) => {
      turn += wrap(bearing(p) - (i * TAU) / 24) / 24
    })
    order.forEach((p, i) => {
      const a = (i * TAU) / 24 + turn
      const c = Math.cos(a)
      const d = Math.sin(a)
      const r = 1 / (Math.abs(c / (slot.w / 2 + 19 * race.s)) ** 5 + Math.abs(d / (slot.h / 2 + 19 * race.s)) ** 5) ** 0.2
      const a0 = bearing(p)
      const sc = p.script
      sc.a0 = a0
      sc.a1 = a0 + wrap(a - a0)
      sc.r0 = Math.hypot(sc.from.x - slot.x, sc.from.y - slot.y)
      sc.r1 = r
      sc.late = mode === 'atomic' ? rand(-0.32, 0) : 0
    })
    report()
    if (still) finishNow()
  }

  /** Away from the slot, but never under the header or behind a panel. */
  function stepBack(p) {
    const { rect, slot } = race
    const away = Math.atan2(p.y - slot.y, p.x - slot.x)
    for (let k = 0; k < 14; k += 1) {
      const a = away + (k % 2 ? 1 : -1) * k * 0.16
      const d = rand(50, 140)
      const x = p.x + Math.cos(a) * d
      const y = p.y + Math.sin(a) * d
      if (x > rect.x + 20 && x < rect.x + rect.w - 20 && y > rect.y + 26 && y < rect.y + rect.h - 24 && !blocked(race, x, y)) return { x, y }
    }
    return { x: p.x, y: p.y }
  }

  function settle(p) {
    const { row } = p.script
    p.script = null
    p.phone = 0
    race.racers = race.racers.filter((q) => q !== p)
    if (row.kind === 'no') {
      race.refused += 1
      race.strollers.push(p)
      p.goal = stepBack(p)
      p.wait = 0
    } else {
      race.booked += 1
      race.state = race.booked > 1 ? 'clash' : 'booked'
      p.goal = insideSpot(race.inside.length)
      race.inside.push(p)
    }
    if (!race.racers.length) race.phase = 'done'
    report()
  }

  function finishNow() {
    ;[...race.racers].forEach((p) => {
      settle(p)
      if (race.inside.includes(p)) Object.assign(p, p.goal, { dir: p.goal.face, speed: 0 })
      else Object.assign(p, openGround(race), { goal: null, speed: 0 })
    })
  }

  function runScript(p, dt) {
    const sc = p.script
    const { slot, s } = race
    const t = clock - race.t0
    const x0 = p.x
    const y0 = p.y
    const go = sc.wait + 0.55
    const arrive = go + (sc.row.read * PLAYBACK) / 1000 + sc.late
    const answer = go + (sc.row.end * PLAYBACK) / 1000 + (sc.row.kind === 'no' && race.mode === 'atomic' ? 0.22 : 0)
    if (t < sc.wait) {
      const u = smooth(clamp(t / sc.wait, 0, 1))
      p.x = lerp(sc.home.x, sc.from.x, u)
      p.y = lerp(sc.home.y, sc.from.y, u)
    } else if (t < go) {
      p.phone = Math.min(1, p.phone + dt * 6)
      face(p, Math.atan2(slot.y - p.y, slot.x - p.x), dt, 10)
      p.speed = 0
      return
    } else {
      const u = clamp((t - go) / (arrive - go), 0, 1)
      const m = u * u * (2.2 - 1.2 * u)
      const a = lerp(sc.a0, sc.a1, smooth(u))
      const r = lerp(sc.r0, sc.r1, m)
      p.x = slot.x + Math.cos(a) * r
      p.y = slot.y + Math.sin(a) * r
      p.phone = Math.max(0, p.phone - dt * 1.4)
    }
    const dx = p.x - x0
    const dy = p.y - y0
    const v = Math.hypot(dx, dy) / Math.max(dt, 0.001)
    p.speed = lerp(p.speed, v, 0.4)
    if (v > 12) face(p, Math.atan2(dy, dx), dt, 12)
    else face(p, Math.atan2(slot.y - p.y, slot.x - p.x), dt, 9)
    p.phase += (p.speed * dt * 0.17) / s
    if (t >= answer && t >= arrive) settle(p)
  }

  /* ---------------------------------------------------------- walking ---- */

  function face(p, angle, dt, rate) {
    p.dir += wrap(angle - p.dir) * Math.min(1, dt * rate)
  }

  function walkTo(p, tx, ty, s, dt, top) {
    const dx = tx - p.x
    const dy = ty - p.y
    const d = Math.hypot(dx, dy)
    const v = Math.min(top, d * 4 + 6)
    let ax = d > 0.01 ? (dx / d) * v : 0
    let ay = d > 0.01 ? (dy / d) * v : 0
    if (pointer.on) {
      const px = p.x - pointer.x
      const py = p.y - pointer.y
      const near = Math.hypot(px, py)
      if (near < 92 && near > 0.1) {
        const push = (1 - near / 92) * 170
        ax += (px / near) * push
        ay += (py / near) * push
      }
    }
    const k = Math.min(1, dt * 7)
    p.vx += (ax - p.vx) * k
    p.vy += (ay - p.vy) * k
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.speed = Math.hypot(p.vx, p.vy)
    if (p.speed > 9) face(p, Math.atan2(p.vy, p.vx), dt, 8)
    p.phase += (p.speed * dt * 0.17) / s
    return d
  }

  function keepApart(list, r) {
    for (let i = 0; i < list.length; i += 1) {
      const a = list[i]
      if (a.speed < 6) continue
      for (let j = 0; j < list.length; j += 1) {
        const b = list[j]
        if (i === j) continue
        const dx = a.x - b.x
        const dy = a.y - b.y
        if (Math.abs(dx) > r || Math.abs(dy) > r) continue
        const d = Math.hypot(dx, dy)
        if (d > 0.1 && d < r) {
          const push = (r - d) * 0.12
          a.x += (dx / d) * push
          a.y += (dy / d) * push
        }
      }
    }
  }

  /** The slot belongs to whoever booked it: everyone else walks around. True after a long detour. */
  function keepOut(p, dt) {
    const { slot, s } = race
    const r = Math.hypot(slot.w, slot.h) / 2 + 13 * s
    const dx = p.x - slot.x
    const dy = p.y - slot.y
    const d = Math.hypot(dx, dy) || 1
    if (d >= r) {
      p.detour = 0
      return false
    }
    const turn = dx * (p.goal.y - slot.y) - dy * (p.goal.x - slot.x) > 0 ? 1 : -1
    const a = Math.atan2(dy, dx) + (turn * p.pace * s * dt) / r
    const out = d + (r - d) * Math.min(1, dt * 9)
    p.x = slot.x + Math.cos(a) * out
    p.y = slot.y + Math.sin(a) * out
    p.detour = (p.detour || 0) + dt
    return p.detour > 6
  }

  function stepSquare(sq, dt) {
    const { s } = sq
    sq.strollers.forEach((p) => {
      p.phone = Math.max(0, p.phone - dt * 2)
      if (p.wait > 0) {
        p.wait -= dt
        walkTo(p, p.x, p.y, s, dt, 10)
        return
      }
      if (!p.goal) p.goal = openGround(sq, p)
      const left = walkTo(p, p.goal.x, p.goal.y, s, dt, p.pace * s)
      if ((sq.slot && keepOut(p, dt)) || left < 14) {
        p.goal = p.then
        p.wait = p.room || Math.random() > 0.55 ? 0 : rand(0.5, 3.4)
        if (!p.then) p.room = null
        p.then = null
      }
    })
    keepApart(sq.strollers, 17 * s)
    if (sq.slot) stepRace(dt)
    else mingle(sq, dt)
  }

  function stepRace(dt) {
    race.racers.slice().forEach((p) => runScript(p, dt))
    race.inside.forEach((p) => {
      const d = walkTo(p, p.goal.x, p.goal.y, race.s, dt, 210)
      if (d < 3) {
        p.speed = 0
        face(p, p.goal.face, dt, 5)
      }
    })
    const c = LAMP[race.state]
    race.color.forEach((v, i) => {
      race.color[i] = v + (c[i] - v) * (still ? 1 : Math.min(1, dt * 5))
    })
  }

  /** Both sides of a doorway: people pass one and then the other, never through a wall. */
  const doorOf = (st, side) => ({ x: st.rect.x + st.L.door[side].x, y: st.rect.y + st.L.door[side].y })

  /** The town never stands still: someone comes out of a door, someone else goes in. */
  function mingle(sq, dt) {
    sq.next -= dt
    if (sq.next > 0) return
    sq.next = rand(0.35, 1.1)
    const st = pick(stages.filter((q) => q.on && q.def.night))
    if (!st) return
    const i = pick(st.L.spots.map((_, k) => k).filter((k) => st.L.spots[k].swap && st.crew[k]?.locked))
    const door = doorOf(st, 'out')
    const far = (p) => Math.hypot(p.x - door.x, p.y - door.y)
    const next = sq.strollers.filter((p) => !p.room).sort((a, b) => far(a) - far(b))[0]
    if (i === undefined || !next) return
    const out = st.crew[i]
    release(out)
    Object.assign(out, { owner: sq, room: st, goal: doorOf(st, 'in'), then: door, wait: 0 })
    sq.strollers = sq.strollers.filter((p) => p !== next).concat(out)
    release(next)
    Object.assign(next, { owner: st, spot: st.L.spots[i], via: 2, rush: next.pace * sq.s * 1.7 })
    st.crew[i] = next
  }

  function staff(st) {
    const { rect, L } = st
    const free = people.filter((p) => !p.owner)
    const top = window.scrollY - 60
    const bottom = window.scrollY + viewH + 60
    L.spots.forEach((spot, i) => {
      if (st.crew[i] || !free.length) return
      const x = rect.x + spot.x
      const y = rect.y + spot.y
      let best = -1
      let score = Infinity
      free.forEach((p, k) => {
        const seen = p.y > top && p.y < bottom && p.x > 0 && p.x < W
        // Someone who needs a coat or a tray should not change in front of the reader.
        const cost = Math.hypot(p.x - x, p.y - y) + (seen && (spot.coat || spot.carry) ? 5000 : 0)
        if (cost < score) {
          score = cost
          best = k
        }
      })
      const p = free.splice(best, 1)[0]
      const seen = p.y > top && p.y < bottom && p.x > -40 && p.x < W + 40
      if (!seen && Math.hypot(p.x - x, p.y - y) > 60) {
        p.x = x < W / 2 || (st.def.night && Math.random() < 0.6) ? -rand(30, 160) : W + rand(30, 160)
        p.y = st.def.night ? rect.y + rand(-0.4, 0.5) * viewH : y + rand(-130, 130)
      }
      Object.assign(p, { owner: st, spot, locked: false, coat: Boolean(spot.coat), carry: spot.carry || (spot.seat || spot.coat ? undefined : p.own), seated: false, alpha: 1 })
      p.via = st.def.night ? 2 : 0
      p.rush = clamp(Math.hypot(p.x - x, p.y - y) / (st.def.night ? rand(1.7, 4.2) : rand(1.1, 2.1)), 70, 1300)
      st.crew[i] = p
      if (still) place(p, st)
    })
  }

  function place(p, st) {
    p.x = st.rect.x + p.spot.x
    p.y = st.rect.y + p.spot.y
    p.dir = p.spot.face
    p.speed = 0
    p.locked = true
    p.via = 0
    p.room = st.def.night ? st : null
    p.seated = Boolean(p.spot.seat)
    p.alpha = p.spot.fade ?? 1
  }

  function stepPlace(st, dt) {
    const { L, rect, def } = st
    def.tick?.(L, clock)
    if (L.cells) L.arrived = L.arrived || []
    st.crew.forEach((p) => {
      if (!p) return
      const { spot } = p
      const x = rect.x + spot.x
      const y = rect.y + spot.y
      if (p.locked) {
        const v = Math.hypot(x - p.x, y - p.y) / Math.max(dt, 0.001)
        if (v > 700) {
          p.x = x
          p.y = y
        }
        p.x = lerp(p.x, x, 0.6)
        p.y = lerp(p.y, y, 0.6)
        p.speed = v > 700 ? 0 : lerp(p.speed, v, 0.25)
        face(p, spot.face, dt, 7)
        p.phase += (p.speed * dt * 0.17) / L.s
        p.alpha = spot.fade ?? 1
      } else if (p.via) {
        const door = doorOf(st, p.via === 2 ? 'out' : 'in')
        if (walkTo(p, door.x, door.y, L.s, dt, Math.max(p.rush, 60)) < 12 * L.s) {
          p.via -= 1
          p.room = st
          p.rush = Math.min(p.rush, 230)
        }
      } else {
        const d = walkTo(p, x, y, L.s, dt, Math.max(p.rush, 60))
        if (d < 5) {
          p.locked = true
          p.seated = Boolean(spot.seat)
        }
      }
      if (spot.cell !== undefined) L.arrived[spot.cell] = clamp((L.arrived[spot.cell] || 0) + (p.locked ? dt * 4 : -dt * 4), 0, 1)
    })
  }

  /* ------------------------------------------------------------ light ---- */

  function dayAt(y) {
    if (y < light.dusk0) return smooth(clamp((y - light.dawn0) / (light.dawn1 - light.dawn0), 0, 1))
    return 1 - smooth(clamp((y - light.dusk0) / (light.dusk1 - light.dusk0), 0, 1))
  }

  /** Where the sun throws a shadow at this height of the page: long, short, long again. */
  function sunAt(y) {
    const p = clamp((y - light.dawn1) / (light.dusk0 - light.dawn1), 0, 1)
    const noon = 1 - Math.abs(p * 2 - 1)
    return { angle: lerp(2.55, 0.5, p), reach: lerp(1.75, 0.8, smooth(noon)) }
  }

  function nearestLamp(p) {
    if (p.y > light.dusk0) return lamp
    let best = null
    let near = Infinity
    stages.forEach((st) => {
      if (!st.on || !st.def.night) return
      const x = st.rect.x + st.rect.w / 2
      const y = st.rect.y + st.rect.h / 2
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < near) {
        near = d
        best = { x, y }
      }
    })
    return best
  }

  function drawOne(p, s, top) {
    // Under the ceiling light of a room: bright, with a short shadow.
    if (p.room) {
      const { rect } = p.room
      drawShadow(ctx, p.x, p.y - top, s, Math.atan2(p.y - rect.y - rect.h / 2, p.x - rect.x - rect.w / 2), 22 * s, 0.4 * p.alpha)
      return { lit: 1, toLamp: null }
    }
    const day = dayAt(p.y)
    let lit = 0.1 + 0.9 * day
    let toLamp = null
    if (day < 1) {
      const l = nearestLamp(p)
      if (l) {
        const dx = p.x - l.x
        const dy = p.y - l.y
        const d = Math.hypot(dx, dy)
        const fall = clamp(1 - d / Math.max(W * 0.5, 460), 0, 1)
        lit = clamp(lit + fall ** 1.15 * (1 - day), 0, 1)
        if (d > 8 * s) {
          toLamp = Math.atan2(-dy, -dx)
          drawShadow(ctx, p.x, p.y - top, s, Math.atan2(dy, dx), clamp(d * 0.4, 14, 128) * Math.min(1.2, s), 0.78 * fall ** 0.6 * (1 - day) * p.alpha)
        }
      }
    }
    if (day > 0) {
      const sun = sunAt(p.y)
      drawShadow(ctx, p.x, p.y - top, s, sun.angle, 32 * s * sun.reach, 0.36 * day * p.alpha)
    }
    return { lit, toLamp }
  }

  function drawSlot(top) {
    const { slot, s, color } = race
    const x = slot.x - slot.w / 2
    const y = slot.y - slot.h / 2 - top
    const rgb = color.map(Math.round).join(',')
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 2.1)
    for (let k = 3; k > 0; k -= 1) {
      const g = k * (7 + pulse * 2.5) * s
      ctx.fillStyle = `rgba(${rgb},${0.085})`
      ctx.beginPath()
      ctx.roundRect(x - g, y - g, slot.w + g * 2, slot.h + g * 2, 12 * s + g * 0.8)
      ctx.fill()
    }
    ctx.fillStyle = `rgb(${rgb})`
    ctx.beginPath()
    ctx.roundRect(x, y, slot.w, slot.h, 11 * s)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.42)'
    ctx.beginPath()
    ctx.roundRect(x + 4 * s, y + 4 * s, slot.w - 8 * s, slot.h - 8 * s, 8 * s)
    ctx.fill()
    label(ctx, '10:00', slot.x, y + 18 * s, 27 * s, '#16204a', 'center', 900)
  }

  /** The furniture of a lit room never moves: it is drawn once and kept until the size changes. */
  function pictureOf(st, env) {
    if (st.art?.L === st.L && st.art.dpr === dpr) return st.art.canvas
    const w = Math.ceil(st.L.w + MARGIN * 2)
    const h = Math.ceil(st.L.h + MARGIN * 2)
    const c = document.createElement('canvas')
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
    const g = c.getContext('2d')
    g.scale(dpr, dpr)
    g.translate(MARGIN, MARGIN)
    st.def.draw(g, st.L, env)
    st.art = { L: st.L, dpr, w, h, canvas: c }
    return c
  }

  function draw(top) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const shown = []
    stages.forEach((st) => {
      if (!st.on) return
      const sun = sunAt(st.rect.y + st.rect.h / 2)
      const env = { t: clock, sun: st.def.night ? { x: 0.16, y: 0.3 } : { x: Math.cos(sun.angle) * sun.reach, y: Math.sin(sun.angle) * sun.reach } }
      if (st.name === 'hello') {
        const r = Math.max(W, 900) * 1.15
        ctx.drawImage(glow, lamp.x - r / 2, lamp.y - top - r / 2, r, r)
      }
      if (st.def.night) {
        ctx.drawImage(pictureOf(st, env), Math.round(st.rect.x) - MARGIN, Math.round(st.rect.y) - top - MARGIN, st.art.w, st.art.h)
      } else {
        ctx.save()
        ctx.translate(st.rect.x, st.rect.y - top)
        st.def.draw?.(ctx, st.L, env)
        ctx.restore()
      }
      st.env = env
      st.crew.forEach((p) => p && shown.push([p, st.L.s]))
    })
    if (race?.on) drawSlot(top)
    squares.forEach((sq) => {
      if (sq.on) sq.strollers.concat(sq.racers, sq.inside).forEach((p) => shown.push([p, sq.s]))
    })
    const lit = shown.map(([p, s]) => drawOne(p, s, top))
    shown.forEach(([p, s], i) => {
      const y = p.y
      p.y = y - top
      drawPerson(ctx, p, s, lit[i].lit, lit[i].toLamp)
      p.y = y
    })
    stages.forEach((st) => {
      if (!st.on || !st.def.over) return
      ctx.save()
      ctx.translate(st.rect.x, st.rect.y - top)
      st.def.over(ctx, st.L, st.env)
      ctx.restore()
    })
  }

  function moveLamp(st, dt) {
    const { rect } = st
    let x = rect.x + rect.w * (0.5 + 0.36 * Math.sin(clock * 0.42))
    let y = rect.y + rect.h * (0.5 + 0.5 * Math.cos(clock * 0.31))
    if (pointer.on && pointer.y > rect.y - 200) {
      x = pointer.x
      y = pointer.y
    }
    const k = lamp.x === 0 || still ? 1 : Math.min(1, dt * 3.2)
    lamp.x = lerp(lamp.x, x, k)
    lamp.y = lerp(lamp.y, y, k)
  }

  /* ------------------------------------------------------------ frame ---- */

  function frame(dt) {
    const y = window.scrollY
    clock += dt
    stages.forEach((st) => {
      const on = st.rect.y < y + viewH * 1.18 && st.rect.y + st.rect.h > y - viewH * 0.18
      if (st.on && !on) {
        st.crew.splice(0).forEach((p) => p && release(p))
        if (st.L.arrived) st.L.arrived = []
      }
      st.on = on
    })
    squares.forEach((sq) => setSquare(sq, sq.rect.y < y + viewH * 1.18 && sq.rect.y + sq.rect.h > y - viewH * 0.18))
    if (waiting && race?.on && race.slot.y > y && race.slot.y < y + viewH * 0.76) {
      seen += dt
      if (still || seen > 1.5) runRace(waiting)
    }
    stages.forEach((st) => {
      if (!st.on) return
      staff(st)
      stepPlace(st, dt)
      if (st.name === 'hello') moveLamp(st, dt)
      if (still && st.L.cells) st.crew.forEach((p) => {
        if (p?.spot.cell !== undefined) st.L.arrived[p.spot.cell] = 1
      })
    })
    squares.forEach((sq) => sq.on && stepSquare(sq, dt))
    const top = Math.round(clamp(y - viewH * 0.25, 0, Math.max(0, docH - H)))
    canvas.style.transform = `translate3d(0,${top}px,0)`
    draw(top)
  }

  return {
    measure,
    frame,
    runRace,
    /** Runs the race once the reader can see the appointment, with a moment to read first. */
    raceWhenSeen(mode) {
      waiting = mode
    },
    setWord(next) {
      word = next
    },
    movePointer(clientX, clientY) {
      pointer.on = clientX !== null
      if (pointer.on) {
        pointer.x = clientX + window.scrollX
        pointer.y = clientY + window.scrollY
      }
    },
    /** For checks: move the squares on without drawing, and count who stands in the slot unbooked. */
    step(dt) {
      clock += dt
      squares.forEach((sq) => sq.on && stepSquare(sq, dt))
    },
    trespassers() {
      const { slot, strollers, phase } = race
      return { phase, count: strollers.filter((p) => Math.abs(p.x - slot.x) < slot.w / 2 && Math.abs(p.y - slot.y) < slot.h / 2).length }
    },
    /** For checks: how many people are placed, and where the race stands. */
    status: () => ({
      people: people.length,
      race: race && { on: race.on, phase: race.phase, booked: race.booked, refused: race.refused },
      strollers: squares.map((sq) => sq.strollers.length),
      places: stages.map((st) => ({ name: st.name, on: st.on, spots: st.L.spots.length, here: st.crew.filter((p) => p?.locked).length })),
    }),
  }
}
