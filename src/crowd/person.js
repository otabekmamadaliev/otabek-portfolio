// Drawing one person as seen from straight above: feet, arms, shoulders, head.
// Everything is in "body units" (shoulders are about 15 units wide) and scaled by s.

const TAU = Math.PI * 2

export const CLOTHES = ['#ff6f5b', '#f5b83d', '#22a79a', '#4468f2', '#a98dff', '#f3ece0', '#e8839c', '#2f3f73', '#6cc7ea', '#7d9a4e']
export const HAIR = ['#1c1a22', '#2b2019', '#4a2f1d', '#7a4e28', '#c69a5b', '#8d8a92', '#1c1a22']
export const SKIN = ['#f0c6a4', '#e2ab83', '#c98a5e', '#9a6340', '#f5d4bb']

const NIGHT = [13, 22, 54]
const shades = new Map()

/** A colour dimmed towards the night: lit 1 is full daylight, 0 is unlit ground. */
export function shade(hex, lit) {
  const level = Math.max(0, Math.min(12, Math.round(lit * 12)))
  const key = hex + level
  let out = shades.get(key)
  if (!out) {
    const n = parseInt(hex.slice(1), 16)
    const k = 0.2 + 0.8 * (level / 12)
    const mix = (c, i) => Math.round(c * k + NIGHT[i] * (1 - k))
    out = `rgb(${mix((n >> 16) & 255, 0)},${mix((n >> 8) & 255, 1)},${mix(n & 255, 2)})`
    shades.set(key, out)
  }
  return out
}

let shadowSprite = null
const SW = 200
const SH = 56

/** One soft, tapering shadow, drawn once and then stretched for every person. */
function getShadow() {
  if (shadowSprite) return shadowSprite
  const c = document.createElement('canvas')
  c.width = SW
  c.height = SH
  const g = c.getContext('2d')
  const fade = g.createLinearGradient(0, 0, SW, 0)
  fade.addColorStop(0, 'rgba(6,10,28,.95)')
  fade.addColorStop(0.45, 'rgba(6,10,28,.55)')
  fade.addColorStop(1, 'rgba(6,10,28,0)')
  g.fillStyle = fade
  if ('filter' in g) g.filter = 'blur(2.5px)'
  g.beginPath()
  g.moveTo(4, SH / 2 - 9)
  g.lineTo(SW * 0.72, SH / 2 - 13)
  g.quadraticCurveTo(SW * 0.8, SH / 2 - 8, SW * 0.94, SH / 2 - 7)
  g.arc(SW * 0.93, SH / 2, 7, -Math.PI / 2, Math.PI / 2)
  g.quadraticCurveTo(SW * 0.8, SH / 2 + 8, SW * 0.72, SH / 2 + 13)
  g.lineTo(4, SH / 2 + 9)
  g.closePath()
  g.fill()
  shadowSprite = c
  return c
}

/** angle: the direction the shadow falls. length and alpha come from the light. */
export function drawShadow(ctx, x, y, s, angle, length, alpha) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  ctx.rotate(angle)
  const h = 24 * s
  ctx.drawImage(getShadow(), -2 * s, -h / 2, length, h)
  ctx.restore()
}

function blob(ctx, x, y, rx, ry) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fill()
}

export function drawPerson(ctx, p, s, lit, lightAngle) {
  ctx.save()
  ctx.globalAlpha *= p.alpha
  ctx.translate(p.x, p.y)
  ctx.rotate(p.dir)
  ctx.scale(s, s)

  const gait = Math.min(1, p.speed / 46)
  const swing = Math.sin(p.phase) * gait
  const cloth = p.coat ? '#fbfcff' : p.cloth

  if (gait > 0.05) {
    ctx.fillStyle = shade('#262b3f', lit)
    blob(ctx, swing * 5.2 + 0.6, 2.7, 3.2, 1.7)
    blob(ctx, -swing * 5.2 + 0.6, -2.7, 3.2, 1.7)
  }
  if (p.seated) {
    ctx.fillStyle = shade('#2c3350', lit)
    blob(ctx, 4.6, 2.4, 4.2, 1.9)
    blob(ctx, 4.6, -2.4, 4.2, 1.9)
  }

  // Arms swing against the legs.
  ctx.fillStyle = shade(cloth, lit * 0.82)
  blob(ctx, 0.6 - swing * 3.4, 6.7, 3, 1.75)
  blob(ctx, 0.6 + swing * 3.4, -6.7, 3, 1.75)

  ctx.fillStyle = shade(cloth, lit)
  blob(ctx, 0, 0, 4, 7.5)

  if (p.carry === 'bag') {
    ctx.fillStyle = shade('#a8693a', lit)
    ctx.beginPath()
    ctx.roundRect(-3.2 - swing * 2, 8.2, 6.4, 4, 1.2)
    ctx.fill()
  } else if (p.carry === 'case') {
    ctx.fillStyle = shade('#d6574a', lit)
    ctx.beginPath()
    ctx.roundRect(-12.5, 3, 7, 9.5, 1.6)
    ctx.fill()
  } else if (p.carry === 'box') {
    ctx.fillStyle = shade('#c99a63', lit)
    ctx.beginPath()
    ctx.roundRect(4.4, -4.6, 7.4, 9.2, 1)
    ctx.fill()
    ctx.fillStyle = shade('#e9c896', lit)
    ctx.fillRect(7.4, -4.6, 1.4, 9.2)
  } else if (p.carry === 'tray') {
    ctx.fillStyle = shade('#f7f7f2', lit)
    blob(ctx, 8.2, 5.4, 5, 5)
    ctx.fillStyle = shade('#ff6f5b', lit)
    blob(ctx, 7.4, 4.4, 1.7, 1.7)
    ctx.fillStyle = shade('#7d9a4e', lit)
    blob(ctx, 9.7, 6.4, 1.5, 1.5)
  } else if (p.carry === 'basket') {
    ctx.fillStyle = shade('#2f9e62', lit)
    ctx.beginPath()
    ctx.roundRect(-1.4 - swing * 2, 8, 6.4, 4.8, 1)
    ctx.fill()
  }

  // Head: skin shows in front, hair covers the rest.
  ctx.fillStyle = shade(p.skin, lit)
  blob(ctx, 1.2, 0, 3.7, 3.5)
  ctx.fillStyle = shade(p.hair, lit)
  blob(ctx, -0.25, 0, 3.7, 3.75)

  if (p.phone > 0.02) {
    ctx.fillStyle = `rgba(196,224,255,${p.phone})`
    ctx.beginPath()
    ctx.roundRect(6.4, -1.5, 3.6, 3, 0.7)
    ctx.fill()
    ctx.fillStyle = `rgba(150,196,255,${p.phone * 0.2})`
    blob(ctx, 8, 0, 8.5, 8.5)
  }

  // A thin edge of light on the side facing the lamp.
  if (lightAngle !== null) {
    ctx.rotate(lightAngle - p.dir)
    ctx.strokeStyle = `rgba(255,226,180,${0.55 * lit})`
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.arc(0, 0, 3.6, -0.9, 0.9)
    ctx.stroke()
  }
  ctx.restore()
}
