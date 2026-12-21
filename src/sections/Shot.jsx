/** A product screenshot, in the size the screen needs. */
export default function Shot({ large, small, alt, sizes }) {
  return (
    <div className="shot">
      <img src={small} srcSet={`${small} 800w, ${large} 1600w`} sizes={sizes} width="1600" height="1000" alt={alt} loading="lazy" decoding="async" />
    </div>
  )
}
