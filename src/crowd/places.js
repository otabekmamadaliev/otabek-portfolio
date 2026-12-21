// The places people walk into. Each one is a real product on the page.
//
// layout(w, h) returns { s, spots, ... }: s is the size of a person, spots are where
// people stand (local pixels) and which way they face. A spot may move: `tick` updates it.
// draw(ctx, L, env) paints the floor and furniture under the people.
// over(ctx, L, env) paints what belongs above them.

import { box, disc, label } from './furniture.js'

const PI = Math.PI
const TAU = PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)

/** Point and heading at distance d along a list of [x, y] corners. */
function along(path, d) {
  for (let i = 1; i < path.length; i += 1) {
    const [ax, ay] = path[i - 1]
    const [bx, by] = path[i]
    const len = Math.hypot(bx - ax, by - ay)
    if (d <= len || i === path.length - 1) {
      const u = clamp(d / len, 0, 1)
      return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, face: Math.atan2(by - ay, bx - ax) }
    }
    d -= len
  }
  return { x: path[0][0], y: path[0][1], face: 0 }
}
const lengthOf = (path) => path.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - path[i][0], y - path[i][1]), 0)

/* ---------------------------------------------------------------- clinic ---- */

const DOCTORS = [
  ['Zawadzki', '#4568e8'], ['Rostova', '#4568e8'], ['Nowak', '#d6404a'],
  ['Wiśniewska', '#d6404a'], ['Kamiński', '#149c7c'], ['Kaczmarek', '#7158e2'],
]
const VISITS = ['x.xx.xx.x.', '.xx.x.xxx.', 'xx.x.xx..x', '..xx.x.xx.', 'x.xxx..x.x', '.x.xx.xx.x']

const clinic = {
  layout(w, h) {
    const narrow = w < 640
    const cols = narrow ? 5 : 10
    const left = narrow ? 98 : 150
    const top = 34
    const cw = (w - left) / cols
    const ch = (h - top) / DOCTORS.length
    const s = clamp(Math.min(cw, ch) / 34, 0.85, 1.6)
    const spots = []
    const cells = []
    DOCTORS.forEach((_, r) => {
      spots.push({ x: left - (narrow ? 13 : 22) * s, y: top + ch * (r + 0.5), face: 0, coat: true })
      for (let c = 0; c < cols; c += 1) {
        const taken = VISITS[r][c] === 'x'
        cells.push({ r, c, taken })
        if (taken) spots.push({ x: left + cw * (c + 0.5), y: top + ch * (r + 0.5), face: PI, cell: cells.length - 1 })
      }
    })
    return { s, w, h, cols, left, top, cw, ch, spots, cells, narrow }
  },
  draw(ctx, L) {
    const { cols, left, top, cw, ch, cells, narrow } = L
    for (let c = 0; c < cols; c += 1) {
      const min = 8 * 60 + c * 30
      label(ctx, `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`, left + cw * (c + 0.5), 14, narrow ? 17 : 21, '#4a5572', 'center')
    }
    DOCTORS.forEach(([name], r) => label(ctx, name, 0, top + ch * (r + 0.5), narrow ? 16 : 22, '#111a35'))
    cells.forEach(({ r, c }, i) => {
      const x = left + cw * c + 3
      const y = top + ch * r + 3
      const here = L.arrived?.[i] || 0
      ctx.beginPath()
      ctx.roundRect(x, y, cw - 6, ch - 6, 9)
      ctx.fillStyle = 'rgba(255,255,255,.72)'
      ctx.fill()
      if (here > 0) {
        ctx.globalAlpha = here
        ctx.fillStyle = DOCTORS[r][1]
        ctx.fill()
        ctx.globalAlpha = 1
      }
    })
  },
}

/* ------------------------------------------------------------ restaurant ---- */

export const restaurant = {
  layout(w, h) {
    const f = clamp(Math.min(w / 680, h / 470), 0.52, 1.2)
    const s = 1.42 * f
    // Three tables to a row and as many rows as the floor has room for, with aisles between.
    const rows = clamp(Math.round(h / (196 * f)), 2, 5)
    const first = 0.25
    const gap = (0.86 - first) / (rows - 1)
    const tables = Array.from({ length: rows * 3 }, (_, i) => {
      const [r, n, sat] = [[32, 4, 4], [25, 2, 2], [31, 4, 3], [26, 3, 2], [33, 5, 5], [25, 2, 0], [31, 4, 4], [27, 3, 3]][i % 8]
      const row = Math.floor(i / 3)
      return { x: w * (0.17 + (i % 3) * 0.33 + (row % 2 ? 0.012 : -0.012)), y: h * (first + row * gap) + ((i % 3) - 1) * (row % 2 ? 9 : -9) * f, r: r * f, n, sat, turn: 0.4 + i * 1.3 }
    })
    const spots = []
    tables.forEach((t) => {
      t.chairs = []
      for (let k = 0; k < t.n; k += 1) {
        const a = t.turn + (k * TAU) / t.n
        const d = t.r + 13 * s
        const chair = { x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d, face: a + PI, seat: true }
        t.chairs.push(chair)
        if (k < t.sat) spots.push(chair)
      }
    })
    const pass = { x: w * 0.88, y: h * 0.065 }
    const aisle = (row) => h * (first + (row + 0.5) * gap)
    const low = aisle(rows - 2)
    const desk = [pass.x - 40 * f, pass.y + 42 * f]
    const round = [desk, [w * 0.67, h * 0.1], [w * 0.665, aisle(0)], [w * 0.335, aisle(0)], [w * 0.335, low], [w * 0.665, low], [w * 0.67, h * 0.1], desk]
    const waiter = { x: round[0][0], y: round[0][1], face: PI, carry: 'tray', coat: true }
    spots.push(waiter, { x: pass.x + 14 * f, y: pass.y - 8 * f, face: PI / 2, coat: true })
    return { s, f, w, h, tables, spots, waiter, round, len: lengthOf(round), pass }
  },
  tick(L, t) {
    const lap = L.len / (62 * L.s)
    Object.assign(L.waiter, along(L.round, ((t % lap) / lap) * L.len))
  },
  draw(ctx, L, env) {
    const { f, pass } = L
    box(ctx, env, pass.x - 58 * f, pass.y + 8 * f, 116 * f, 16 * f, 16, '#fdf9ef', 4)
    L.tables.forEach((t, i) => {
      t.chairs.forEach((c) => disc(ctx, env, c.x - Math.cos(c.face) * 3, c.y - Math.sin(c.face) * 3, 9.5 * L.s, 7, '#8a7445'))
      disc(ctx, env, t.x, t.y, t.r, 13, '#fffdf6')
      t.chairs.forEach((c, k) => {
        const px = t.x - Math.cos(c.face) * t.r * 0.62
        const py = t.y - Math.sin(c.face) * t.r * 0.62
        ctx.fillStyle = '#e6e2d6'
        ctx.beginPath()
        ctx.arc(px, py, 6.6 * f, 0, TAU)
        ctx.fill()
        ctx.fillStyle = ['#d9572f', '#6f8f3c', '#e0a52e', '#b8473a'][(i + k) % 4]
        ctx.beginPath()
        ctx.arc(px, py, 3.5 * f, 0, TAU)
        ctx.fill()
      })
      // The code on the table that guests scan to order.
      ctx.fillStyle = '#1d2f22'
      ctx.beginPath()
      ctx.roundRect(t.x - 5 * f, t.y - 5 * f, 10 * f, 10 * f, 2)
      ctx.fill()
      ctx.fillStyle = '#fffdf6'
      for (let q = 0; q < 4; q += 1) ctx.fillRect(t.x + (-3.4 + (q % 2) * 4) * f, t.y + (-3.4 + (q >> 1) * 4) * f, 2.6 * f, 2.6 * f)
    })
  },
}

/* ----------------------------------------------------------------- hotel ---- */

const ROOMS = [2, 1, 0, 2, 1, 2, 2, 0]

export const hotel = {
  layout(w, h, { f = clamp(Math.min(w / 680, h / 470), 0.52, 1.2), cols = 4, stay = false } = {}) {
    const s = 1.4 * f
    const pad = 14 * f
    const hall = 74 * f
    const rw = (w - pad * 2) / cols
    const rh = (h - pad * 2 - hall) / 2
    const rooms = ROOMS.slice(0, cols * 2).map((n, i) => {
      const top = i < cols
      return { n, top, x: pad + (i % cols) * rw, y: top ? pad : pad + rh + hall, w: rw, h: rh }
    })
    const spots = []
    rooms.forEach((r) => {
      const bedY = r.top ? r.y + r.h * 0.34 : r.y + r.h * 0.66
      r.bed = { x: r.x + r.w / 2, y: bedY }
      if (r.n > 0) spots.push({ x: r.x + r.w * 0.2, y: r.top ? r.y + r.h * 0.74 : r.y + r.h * 0.26, face: r.top ? -0.6 : 0.8 })
      if (r.n > 1) spots.push({ x: r.x + r.w * 0.76, y: r.top ? r.y + r.h * 0.78 : r.y + r.h * 0.2, face: r.top ? -2.4 : 2.2 })
    })
    const y = pad + rh + hall / 2
    const guests = [0, 0.09, 0.55].map((lag, i) => ({ x: 0, y: y + (i === 1 ? 10 : -10) * f, face: 0, lag, carry: i === 1 ? undefined : 'case' }))
    spots.push(...guests)
    return { s, f, w, h, cols, stay, rooms, spots, guests, pad }
  },
  tick(L, t) {
    L.guests.forEach((g) => {
      const u = (t / (L.stay ? 9 : 15) + 1 - g.lag) % 1
      g.x = L.stay ? -24 + L.w * u : -30 + (L.w + 60) * u
      g.fade = clamp(Math.min(u, 1 - u) * 14, 0, 1)
    })
  },
  draw(ctx, L, env) {
    const { rooms, f } = L
    rooms.forEach((r) => {
      ctx.fillStyle = r.n ? 'rgba(255,253,248,.62)' : 'rgba(31,61,50,.13)'
      ctx.fillRect(r.x, r.y, r.w, r.h)
      const bw = Math.min(r.w * 0.46, 74 * f)
      const bh = bw * 0.92
      const x = r.bed.x - bw / 2
      const y = r.bed.y - bh / 2
      box(ctx, env, x, y, bw, bh, 9, '#fffdf8', 5)
      ctx.fillStyle = r.n ? '#b9893c' : '#1f3d32'
      ctx.beginPath()
      ctx.roundRect(x, r.top ? y + bh * 0.42 : y, bw, bh * 0.58, 5)
      ctx.fill()
      ctx.fillStyle = '#e9e2d4'
      const py = r.top ? y + 5 * f : y + bh - 17 * f
      ctx.beginPath()
      ctx.roundRect(x + 5 * f, py, bw / 2 - 8 * f, 12 * f, 3)
      ctx.roundRect(x + bw / 2 + 3 * f, py, bw / 2 - 8 * f, 12 * f, 3)
      ctx.fill()
    })
    // Walls, with a door gap onto the corridor in every room.
    const t = 6 * f
    rooms.forEach((r, i) => {
      const far = r.top ? r.y : r.y + r.h - t
      const near = r.top ? r.y + r.h - t : r.y
      box(ctx, env, r.x, far, r.w, t, 11, '#fffaf0', 0)
      box(ctx, env, r.x, near, r.w * 0.36, t, 11, '#fffaf0', 0)
      box(ctx, env, r.x + r.w * 0.64, near, r.w * 0.36, t, 11, '#fffaf0', 0)
      box(ctx, env, r.x, r.y, t, r.h, 11, '#fffaf0', 0)
      if (i % L.cols === L.cols - 1) box(ctx, env, r.x + r.w - t, r.y, t, r.h, 11, '#fffaf0', 0)
    })
  },
}

/* ------------------------------------------------------------------ shop ---- */

export const shop = {
  layout(w, h, { f = clamp(Math.min(w / 680, h / 470), 0.52, 1.2) } = {}) {
    const s = 1.42 * f
    const tall = h / w > 0.8
    const racks = [0, 1, 2].map((i) => ({ x: w * (0.07 + i * 0.13), y: h * 0.09, w: 24 * f, h: h * (tall ? 0.8 : 0.7) }))
    const till = tall ? { x: w * 0.72, y: h * 0.73 } : { x: w * 0.83, y: h * 0.7 }
    const turns = tall ? [0.09, 0.24, 0.39, 0.54] : [0.1, 0.3, 0.5]
    const door = till.x - 34 * f
    const line = turns.flatMap((y, i) => (i % 2 ? [[w * 0.92, h * y], [w * 0.52, h * y]] : [[w * 0.52, h * y], [w * 0.92, h * y]]))
    line[line.length - 1] = [door, h * turns.at(-1)]
    line.push([door, till.y + 8 * f])
    const queue = Array.from({ length: tall ? 19 : 14 }, (_, i) => ({ x: 0, y: 0, face: 0, i, carry: 'basket' }))
    // Crates of fruit by the way out.
    const crates = tall ? [0, 1, 2].map((i) => ({ x: w * 0.5 + i * 62 * f, y: h * 0.87, w: 50 * f, h: 38 * f })) : []
    const spots = [
      ...queue,
      { x: till.x + 30 * f, y: till.y + 6 * f, face: PI, coat: true },
      { x: racks[0].x + 42 * f, y: h * 0.24, face: PI },
      { x: racks[1].x + 40 * f, y: h * 0.47, face: 0, carry: 'basket' },
      { x: racks[0].x + 42 * f, y: h * 0.63, face: 0 },
      { x: racks[2].x + 42 * f, y: h * 0.36, face: PI, carry: 'basket' },
    ]
    if (tall) spots.push({ x: racks[2].x + 42 * f, y: h * 0.7, face: PI }, { x: crates[1].x + 20 * f, y: crates[1].y - 20 * f, face: PI / 2, carry: 'basket' })
    return { s, f, w, h, racks, till, crates, line, len: lengthOf(line), spots, queue }
  },
  tick(L, t) {
    // Every few seconds the first customer is served and the whole line moves up one.
    const n = L.queue.length
    const beat = t / 2.3
    const step = Math.floor(beat) + ease(clamp((beat % 1) * 2.4 - 1.4, 0, 1))
    L.queue.forEach((q) => {
      const place = (((q.i + step) % (n + 1)) + n + 1) % (n + 1)
      const out = Math.max(0, place - n + 1)
      Object.assign(q, along(L.line, (Math.min(place, n - 1) / (n - 1)) * L.len))
      if (out > 0) {
        q.y += out * 60 * L.f
        q.face = PI / 2
      }
      q.fade = clamp(Math.min(place * 3 + 0.02, (n - place) * 1.6), 0, 1)
    })
  },
  draw(ctx, L, env) {
    const { racks, till, crates, f } = L
    const goods = ['#ff6f5b', '#f5b83d', '#2f9e62', '#4468f2', '#e8839c', '#22a79a']
    racks.forEach((r, i) => {
      box(ctx, env, r.x, r.y, r.w, r.h, 18, '#f9fbf6', 4)
      const n = Math.round(r.h / (28 * f))
      for (let k = 0; k < n; k += 1) {
        ctx.fillStyle = goods[(k * 5 + i * 2) % goods.length]
        const y = r.y + 5 + (k * (r.h - 8)) / n
        ctx.fillRect(r.x + 3, y, r.w / 2 - 4, (r.h - 8) / n - 3)
        ctx.fillStyle = goods[(k * 3 + i + 1) % goods.length]
        ctx.fillRect(r.x + r.w / 2 + 1, y, r.w / 2 - 4, (r.h - 8) / n - 3)
      }
    })
    crates.forEach((c, i) => {
      box(ctx, env, c.x, c.y, c.w, c.h, 11, '#e7d3a4', 4)
      ctx.fillStyle = ['#ff6f5b', '#f5b83d', '#6fa83f'][i]
      ctx.beginPath()
      for (let k = 0; k < 12; k += 1) {
        const x = c.x + (8 + (k % 4) * 11.3) * f
        const y = c.y + (8 + Math.floor(k / 4) * 11) * f
        ctx.moveTo(x + 4.6 * f, y)
        ctx.arc(x, y, 4.6 * f, 0, TAU)
      }
      ctx.fill()
    })
    ctx.strokeStyle = 'rgba(36,92,61,.28)'
    ctx.lineWidth = 2
    ctx.setLineDash([7, 7])
    ctx.lineJoin = 'round'
    ctx.beginPath()
    L.line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
    ctx.setLineDash([])
    box(ctx, env, till.x - 14 * f, till.y - 34 * f, 26 * f, 84 * f, 14, '#245c3d', 5)
    ctx.fillStyle = '#dff3e4'
    ctx.beginPath()
    ctx.roundRect(till.x - 8 * f, till.y - 6 * f, 14 * f, 18 * f, 2)
    ctx.fill()
  },
}

/* --------------------------------------------------------------- support ---- */

const support = {
  layout(w, h) {
    const f = clamp(Math.min(w / 680, h / 470), 0.52, 1.2)
    const s = 1.46 * f
    const cx = w * 0.5
    const cy = h * 0.5
    const spots = []
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU + 0.2
      const d = (112 + (i % 2) * 16) * f
      spots.push({ x: cx + Math.cos(a) * d * 1.12, y: cy + Math.sin(a) * d, face: a + PI, ask: i })
    }
    ;[[0.1, 0.2, 0.7], [0.15, 0.24, -2.4], [0.9, 0.24, 2.6], [0.12, 0.82, -0.5], [0.88, 0.8, -2.6], [0.93, 0.76, 2.4]].forEach(([x, y, face]) => spots.push({ x: x * w, y: y * h, face }))
    return { s, f, w, h, cx, cy, spots }
  },
  draw(ctx, L, env) {
    const { cx, cy, f } = L
    for (let k = 0; k < 3; k += 1) {
      const u = (env.t / 3 + k / 3) % 1
      ctx.strokeStyle = `rgba(47,111,222,${0.22 * (1 - u)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(cx, cy, (52 + u * 118) * f, 0, TAU)
      ctx.stroke()
    }
    disc(ctx, env, cx, cy, 50 * f, 20, '#ffffff')
    ctx.fillStyle = '#2f6fde'
    ctx.beginPath()
    ctx.arc(cx, cy, 36 * f, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.roundRect(cx - 18 * f, cy - 14 * f, 36 * f, 25 * f, 8 * f)
    ctx.moveTo(cx - 9 * f, cy + 10 * f)
    ctx.lineTo(cx - 11 * f, cy + 19 * f)
    ctx.lineTo(cx + 1 * f, cy + 10 * f)
    ctx.fill()
    ctx.fillStyle = '#2f6fde'
    for (let k = -1; k < 2; k += 1) {
      ctx.beginPath()
      ctx.arc(cx + k * 9 * f, cy - 1.5 * f + Math.sin(env.t * 5 - k) * 1.6 * f, 2.7 * f, 0, TAU)
      ctx.fill()
    }
  },
  over(ctx, L, env) {
    // A question goes up from one visitor, the answer comes back to the same one.
    const { cx, cy, f } = L
    for (let k = 0; k < 2; k += 1) {
      const beat = env.t / 2.6 + k * 0.5
      const who = L.spots[(Math.floor(beat) * 4 + k * 3) % 9]
      const u = beat % 1
      const back = u > 0.5
      const m = ease(back ? (u - 0.5) * 2 : u * 2)
      const from = back ? { x: cx, y: cy } : who
      const to = back ? who : { x: cx, y: cy }
      const x = from.x + (to.x - from.x) * m
      const y = from.y + (to.y - from.y) * m - Math.sin(m * PI) * 26 * f
      const w = (back ? 40 : 26) * f
      const h = (back ? 24 : 16) * f
      ctx.globalAlpha = clamp(Math.sin((back ? (u - 0.5) * 2 : u * 2) * PI) * 2.4, 0, 1)
      ctx.fillStyle = back ? '#2f6fde' : '#ffffff'
      ctx.beginPath()
      ctx.roundRect(x - w / 2, y - h / 2, w, h, 6 * f)
      ctx.fill()
      ctx.fillStyle = back ? 'rgba(255,255,255,.85)' : '#8fa3c7'
      const lines = back ? 3 : 2
      for (let q = 0; q < lines; q += 1) ctx.fillRect(x - w / 2 + 6 * f, y - h / 2 + (5 + q * 6) * f, (w - 12 * f) * (q === lines - 1 ? 0.55 : 1), 2.4 * f)
      ctx.globalAlpha = 1
    }
  },
}

/* ------------------------------------------------------------------ exit ---- */

const exit = {
  layout(w, h) {
    const f = clamp(Math.min(w / 680, h / 470), 0.52, 1.2)
    const s = 1.5 * f
    const door = { x: w * 0.8, y: h * 0.5, h: 118 * f }
    const spots = Array.from({ length: h / w > 0.8 ? 21 : 15 }, (_, i) => ({ x: 0, y: 0, face: 0, i, lane: (i % 3) - 1, carry: ['box', undefined, 'case', 'box', 'bag'][i % 5] }))
    return { s, f, w, h, door, spots }
  },
  tick(L, t) {
    const n = L.spots.length
    L.spots.forEach((p) => {
      const u = (t / 22 + p.i / n) % 1
      const start = L.h * (0.5 + p.lane * 0.31)
      const pull = ease(clamp(u * 1.5 - 0.15, 0, 1))
      const nx = L.w * (0.03 + u * 0.93)
      const ny = start + (L.door.y + p.lane * 24 * L.f - start) * pull
      p.face = Math.atan2(ny - p.y || 0, Math.max(0.4, nx - p.x))
      if (nx < p.x) p.face = 0
      p.x = nx
      p.y = ny
      p.fade = clamp(Math.min(u * 12, (0.97 - u) * 9), 0, 1)
    })
  },
  draw(ctx, L, env) {
    const { door, h, w, f } = L
    const light = ctx.createLinearGradient(door.x, 0, w, 0)
    light.addColorStop(0, 'rgba(255,255,255,.95)')
    light.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.moveTo(door.x, door.y - door.h / 2)
    ctx.lineTo(w, door.y - door.h * 0.95)
    ctx.lineTo(w, door.y + door.h * 0.95)
    ctx.lineTo(door.x, door.y + door.h / 2)
    ctx.fill()
    const t = 9 * f
    box(ctx, env, door.x - t / 2, 0, t, door.y - door.h / 2, 20, '#fbfcfd', 2)
    box(ctx, env, door.x - t / 2, door.y + door.h / 2, t, h - door.y - door.h / 2, 20, '#fbfcfd', 2)
    ctx.fillStyle = '#2fa36b'
    ctx.beginPath()
    ctx.roundRect(door.x - 15 * f, door.y - door.h / 2 - 13 * f, 30 * f, 13 * f, 3)
    ctx.roundRect(door.x - 15 * f, door.y + door.h / 2, 30 * f, 13 * f, 3)
    ctx.fill()
  },
}

/* ----------------------------------------------------------------- hello ---- */

// People standing in the shape of a word, read out of the page's own typeface.
const hello = {
  layout(w, h, { word, limit }) {
    const c = document.createElement('canvas')
    c.width = Math.ceil(w)
    c.height = Math.ceil(h)
    const g = c.getContext('2d', { willReadFrequently: true })
    const face = (px) => `620 ${px}px "Sofia Sans Variable", sans-serif`
    g.font = face(100)
    const px = Math.min((w * 0.94) / (g.measureText(word).width / 100), h * 1.02)
    g.font = face(px)
    const all = g.measureText(word)
    const base = (h - all.actualBoundingBoxAscent - all.actualBoundingBoxDescent) / 2 + all.actualBoundingBoxAscent
    const xHeight = g.measureText('x').actualBoundingBoxAscent
    const letters = [...word].map((ch) => ({ ch, m: g.measureText(ch) }))

    // Rows fit the height of a small letter and every letter starts on a column, so stems
    // and curves come out whole however few people there are.
    const stand = (gap) => {
      const row = xHeight / Math.max(5, Math.round(xHeight / (gap * 0.94)))
      g.clearRect(0, 0, c.width, c.height)
      let x = (w - all.width) / 2
      letters.forEach(({ ch, m }) => {
        const ink = Math.round((x - m.actualBoundingBoxLeft) / gap) * gap
        g.fillText(ch, ink + m.actualBoundingBoxLeft, base)
        x += m.width
      })
      const { data } = g.getImageData(0, 0, c.width, c.height)
      const covered = (x0, y0) => {
        let n = 0
        for (let k = 0; k < 25; k += 1) {
          const px0 = Math.floor(x0 + ((k % 5) + 0.5) * (gap / 5))
          const py0 = Math.floor(y0 + (Math.floor(k / 5) + 0.5) * (row / 5))
          if (px0 >= 0 && px0 < c.width && py0 >= 0 && py0 < c.height && data[(py0 * c.width + px0) * 4 + 3] > 127) n += 1
        }
        return n / 25
      }
      const spots = []
      for (let r = -Math.ceil(base / row); r * row + base < h; r += 1) {
        for (let q = 0; q * gap < w; q += 1) {
          if (covered(q * gap, base + r * row) >= 0.4) spots.push({ x: (q + 0.5) * gap, y: base + (r + 0.5) * row, face: PI / 2 + (((q * 7 + r * 13) % 10) - 5) * 0.04 })
        }
      }
      return spots
    }

    // Widen the spacing until the crowd is large enough to fill the word.
    let gap = Math.max(6, px * 0.055)
    let spots = stand(gap)
    for (let tries = 0; tries < 30 && spots.length > limit; tries += 1) {
      gap *= 1.04
      spots = stand(gap)
    }
    return { s: clamp(gap / 15.5, 0.44, 1.7), w, h, spots }
  },
}

/* ---------------------------------------------------------------- street ---- */

// First light: people on their way to all the places below.
const street = {
  layout(w, h) {
    const s = clamp(w / 1000, 0.95, 1.5)
    const n = Math.round(clamp(w / 84, 7, 20))
    const spots = Array.from({ length: n }, (_, i) => {
      const back = i % 4 === 3
      return { x: 0, y: 0, face: back ? PI : 0, back, i, lane: ((i * 0.381966) % 1) * 0.72 + 0.16, pace: (46 + ((i * 29) % 34)) * s, carry: ['case', 'bag', undefined, 'case', 'box'][i % 5] }
    })
    return { s, w, h, spots }
  },
  tick(L, t) {
    const span = L.w + 160
    L.spots.forEach((p) => {
      const d = (((p.i * 0.618034) % 1) * span + t * p.pace) % span
      p.x = p.back ? L.w + 80 - d : d - 80
      p.y = L.h * p.lane + Math.sin(d * 0.006 + p.i) * 9
    })
  },
}

export const PLACES = { street, clinic, restaurant, hotel, shop, support, exit, hello }
