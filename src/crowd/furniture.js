// The things people stand around, drawn like an architect's model: flat pieces with
// one shared sun. `env.sun` is { x, y }: where the shadow of a one-pixel-tall object ends.

const SHADOW = 'rgba(17,26,53,.17)'

function hull(ctx, x, y, w, h, dx, dy) {
  // Outline of a rectangle swept along (dx, dy).
  const L = x + Math.min(0, dx)
  const R = x + w + Math.max(0, dx)
  const T = y + Math.min(0, dy)
  const B = y + h + Math.max(0, dy)
  ctx.beginPath()
  if (dx * dy >= 0) {
    ctx.moveTo(L, T)
    ctx.lineTo(L + w, T)
    ctx.lineTo(R, B - h)
    ctx.lineTo(R, B)
    ctx.lineTo(R - w, B)
    ctx.lineTo(L, T + h)
  } else {
    ctx.moveTo(R, T)
    ctx.lineTo(R, T + h)
    ctx.lineTo(L + w, B)
    ctx.lineTo(L, B)
    ctx.lineTo(L, B - h)
    ctx.lineTo(R - w, T)
  }
  ctx.closePath()
}

export function box(ctx, env, x, y, w, h, tall, color, r = 4) {
  ctx.fillStyle = SHADOW
  hull(ctx, x + 1, y + 1, w - 2, h - 2, env.sun.x * tall, env.sun.y * tall)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

export function disc(ctx, env, x, y, r, tall, color) {
  ctx.strokeStyle = SHADOW
  ctx.lineCap = 'round'
  ctx.lineWidth = r * 2 - 1
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + env.sun.x * tall, y + env.sun.y * tall)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

export function label(ctx, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color
  ctx.font = `${weight} ${size}px "Sofia Sans Extra Condensed Variable", sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}
