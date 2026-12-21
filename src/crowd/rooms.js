// The four lit places on the first screen, small and at night: a clinic, a restaurant, a
// hotel and a shop, seen through the roof. Same contract as places.js, plus a door that
// people go in and out by. A spot with `swap` can change hands while the page is open.

import { box, disc } from './furniture.js'
import { hotel, restaurant, shop } from './places.js'

const PI = Math.PI
const TAU = PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/* ---------------------------------------------------------------- clinic ---- */

const lobby = {
  layout(w, h, { s }) {
    const split = w * 0.6
    const desk = { x: split * 0.36, y: h * 0.17, w: split * 0.5, h: 13 * s }
    const spots = [
      { x: desk.x + desk.w * 0.5, y: desk.y - 11 * s, face: PI / 2, coat: true },
      { x: desk.x + desk.w * 0.28, y: desk.y + desk.h + 15 * s, face: -PI / 2, swap: true },
      { x: desk.x + desk.w * 0.8, y: desk.y + desk.h + 17 * s, face: -PI / 2, swap: true },
    ]
    const cols = Math.max(2, Math.floor((split - 24 * s) / (25 * s)))
    const rows = clamp(Math.floor((h * 0.5) / (30 * s)), 2, 5)
    const chairs = []
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const chair = { x: 24 * s + c * 25 * s, y: h - 20 * s - r * 30 * s, face: -PI / 2, seat: true, swap: true }
        chairs.push(chair)
        if ((r * 5 + c * 3) % 7 !== 4) spots.push(chair)
      }
    }
    // Two consulting rooms: a doctor and a patient in each.
    const rooms = [0, 1].map((i) => {
      const room = { x: split, y: (h / 2) * i, w: w - split, h: h / 2 }
      room.bed = { x: room.x + room.w - 27 * s, y: room.y + room.h * 0.5 - 23 * s, w: 19 * s, h: 46 * s }
      spots.push(
        { x: room.x + room.w * 0.34, y: room.y + room.h * 0.34, face: 0.5, coat: true },
        { x: room.x + room.w * 0.42, y: room.y + room.h * 0.7, face: -0.9, swap: true },
      )
      return room
    })
    return { s, w, h, split, desk, chairs, rooms, spots }
  },
  draw(ctx, L, env) {
    const { s, desk, split, h } = L
    ctx.fillStyle = '#e2e9fb'
    ctx.fillRect(split, 0, L.w - split, h)
    box(ctx, env, desk.x, desk.y, desk.w, desk.h, 14, '#4568e8', 4 * s)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(desk.x + desk.w / 2 - 4 * s, desk.y + desk.h / 2 - 1.3 * s, 8 * s, 2.6 * s)
    ctx.fillRect(desk.x + desk.w / 2 - 1.3 * s, desk.y + desk.h / 2 - 4 * s, 2.6 * s, 8 * s)
    L.chairs.forEach((c) => disc(ctx, env, c.x, c.y + 3 * s, 9 * s, 5, '#a9b8ea'))
    L.rooms.forEach((r) => {
      box(ctx, env, r.bed.x, r.bed.y, r.bed.w, r.bed.h, 9, '#ffffff', 4 * s)
      ctx.fillStyle = '#a9b8ea'
      ctx.beginPath()
      ctx.roundRect(r.bed.x + 3 * s, r.bed.y + 3 * s, r.bed.w - 6 * s, 9 * s, 3 * s)
      ctx.fill()
    })
    const t = 4 * s
    L.rooms.forEach((r) => {
      box(ctx, env, split - t / 2, r.y, t, r.h * 0.3, 9, '#fffaf0', 0)
      box(ctx, env, split - t / 2, r.y + r.h * 0.68, t, r.h * 0.32, 9, '#fffaf0', 0)
    })
    box(ctx, env, split, h / 2 - t / 2, L.w - split, t, 9, '#fffaf0', 0)
  },
}

/* ------------------------------------------------------------ restaurant ---- */

const bistro = {
  layout(w, h, { s }) {
    const f = s / 1.42
    const cols = clamp(Math.floor(w / (84 * s)), 2, 4)
    const top = 34 * s
    const rows = clamp(Math.floor((h - top) / (80 * s)), 1, 4)
    const spots = []
    const tables = Array.from({ length: cols * rows }, (_, i) => {
      const [r, n, sat] = [[18, 4, 4], [15, 3, 2], [15, 2, 2], [18, 4, 3], [15, 3, 3], [18, 4, 4]][i % 6]
      const t = { x: (w * ((i % cols) + 0.5)) / cols, y: top + ((h - top) * (Math.floor(i / cols) + 0.48)) / rows, r: r * s, n, turn: 0.5 + i * 1.3, chairs: [] }
      for (let k = 0; k < n; k += 1) {
        const a = t.turn + (k * TAU) / n
        const d = t.r + 11 * s
        const chair = { x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d, face: a + PI, seat: true, swap: true }
        t.chairs.push(chair)
        if (k < sat) spots.push(chair)
      }
      return t
    })
    // The waiter walks from the kitchen counter down the middle and back.
    const pass = { x: w - 50 * s, y: 12 * s }
    const mid = w / cols
    const round = [[pass.x - 24 * s, pass.y + 24 * s], [mid, top + 2 * s], [mid, h - 24 * s], [mid, top + 2 * s], [pass.x - 24 * s, pass.y + 24 * s]]
    const waiter = { x: round[0][0], y: round[0][1], face: PI, carry: 'tray', coat: true }
    spots.push(waiter)
    const len = round.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - round[i][0], y - round[i][1]), 0)
    return { s, f, w, h, tables, spots, waiter, round, len, pass }
  },
  tick: restaurant.tick,
  draw: restaurant.draw,
}

/* ------------------------------------------------------- hotel and shop ---- */

const inn = {
  layout(w, h, { s }) {
    const L = hotel.layout(w, h, { f: s / 1.4, cols: 2, stay: true })
    L.spots.forEach((p) => {
      if (!L.guests.includes(p)) p.swap = true
    })
    return L
  },
  tick: hotel.tick,
  draw: hotel.draw,
}

const store = {
  layout(w, h, { s }) {
    const L = shop.layout(w, h, { f: s / 1.42 })
    L.spots.forEach((p) => {
      if (!L.queue.includes(p) && !p.coat) p.swap = true
    })
    L.crates = L.crates.slice(0, 2)
    return L
  },
  tick: shop.tick,
  draw: shop.draw,
}

/* ------------------------------------------------- walls, door and light ---- */

const RADIUS = 14

function lit(def, side) {
  return {
    ...def,
    night: true,
    layout(w, h, options) {
      const L = def.layout(w, h, options)
      const gap = 19 * L.s
      const door = side === 'left' ? { x: 0, y: h * 0.36, nx: -1, ny: 0 } : side === 'hall' ? { x: 0, y: h / 2, nx: -1, ny: 0 } : { x: w * 0.44, y: 0, nx: 0, ny: -1 }
      return { ...L, door: { ...door, gap, out: { x: door.x + door.nx * 24 * L.s, y: door.y + door.ny * 24 * L.s }, in: { x: door.x - door.nx * 16 * L.s, y: door.y - door.ny * 16 * L.s } } }
    },
    draw(ctx, L, env) {
      const { w, h, s, door } = L
      const { gap } = door
      // Light falls out of the open door onto the square.
      const far = (door.ny ? 50 : 88) * s
      const spill = ctx.createLinearGradient(door.x, door.y, door.x + door.nx * far, door.y + door.ny * far)
      spill.addColorStop(0, 'rgba(255,226,170,.5)')
      spill.addColorStop(1, 'rgba(255,214,150,0)')
      ctx.fillStyle = spill
      ctx.beginPath()
      ctx.moveTo(door.x + door.ny * gap, door.y + door.nx * gap)
      ctx.lineTo(door.x + door.nx * far + door.ny * gap * 2.3, door.y + door.ny * far + door.nx * gap * 2.3)
      ctx.lineTo(door.x + door.nx * far - door.ny * gap * 2.3, door.y + door.ny * far - door.nx * gap * 2.3)
      ctx.lineTo(door.x - door.ny * gap, door.y - door.nx * gap)
      ctx.fill()

      const r = RADIUS
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(0, 0, w, h, r)
      ctx.clip()
      def.draw(ctx, L, env)
      ctx.restore()

      ctx.strokeStyle = '#fffaf0'
      ctx.lineWidth = 5 * s
      ctx.lineCap = 'round'
      ctx.beginPath()
      if (door.ny) {
        ctx.moveTo(door.x + gap, 0)
        ctx.arcTo(w, 0, w, h, r)
        ctx.arcTo(w, h, 0, h, r)
        ctx.arcTo(0, h, 0, 0, r)
        ctx.arcTo(0, 0, w, 0, r)
        ctx.lineTo(door.x - gap, 0)
      } else {
        ctx.moveTo(0, door.y - gap)
        ctx.arcTo(0, 0, w, 0, r)
        ctx.arcTo(w, 0, w, h, r)
        ctx.arcTo(w, h, 0, h, r)
        ctx.arcTo(0, h, 0, 0, r)
        ctx.lineTo(0, door.y + gap)
      }
      ctx.stroke()
    },
  }
}

export const ROOMS = { lobby: lit(lobby, 'left'), bistro: lit(bistro, 'top'), inn: lit(inn, 'hall'), store: lit(store, 'top') }
