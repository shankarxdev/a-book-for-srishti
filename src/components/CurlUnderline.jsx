import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'

const DRAW_S = 2.1
const DELAY_S = 0.55
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const TRIP_S = 16

const fmt = (n) => (Math.round(n * 100) / 100).toString()
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))

/**
 * A relaxed pen underline in the svg's own pixel space, so a round ink drop
 * can ride it without being squashed by a CSS scale.
 */
function buildCurl(width, height) {
  const pad = Math.max(5, height * 0.12)
  const short = width < 200
  const mid = width < 360
  const ys = short
    ? [0.58, 0.84, 0.5]
    : mid
      ? [0.54, 0.86, 0.32, 0.58]
      : [0.5, 0.86, 0.26, 0.84, 0.52]
  const room = Math.min(width * 0.22, Math.max(short ? 26 : 32, width * 0.12))
  const left = pad
  const right = Math.max(left + 24, width - pad - room)
  const pts = ys.map((y, i) => [
    left + ((right - left) * i) / (ys.length - 1),
    clamp(height * y, pad, height - pad),
  ])

  let d = `M ${fmt(pts[0][0])} ${fmt(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    const dx = (b[0] - a[0]) * 0.55
    d += ` C ${fmt(a[0] + dx)} ${fmt(a[1])}, ${fmt(b[0] - dx)} ${fmt(b[1])}, ${fmt(b[0])} ${fmt(b[1])}`
  }

  const a = pts[pts.length - 1]
  const rise = Math.min(Math.max(10, height * 0.32), Math.max(6, a[1] - pad - 1))
  const tipX = Math.min(width - pad, a[0] + room * 0.7)
  const tipY = a[1] - rise
  const c2x = tipX - room * 0.24
  const c2y = tipY + rise * 0.62
  d += ` C ${fmt(a[0] + room * 0.4)} ${fmt(a[1])}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(tipX)} ${fmt(tipY)}`

  const dirx = tipX - c2x
  const diry = tipY - c2y
  const hookX = Math.min(width - pad * 0.45, tipX + room * 0.28)
  const hookY = Math.min(height - pad, tipY + rise * 0.5)
  d += ` C ${fmt(tipX + dirx * 0.8)} ${fmt(tipY + diry * 0.8)}, ${fmt(hookX - room * 0.02)} ${fmt(hookY - rise * 0.16)}, ${fmt(hookX)} ${fmt(hookY)}`
  return d
}

function loosenClipping(el) {
  let node = el.parentElement
  let depth = 0
  while (node && depth < 4 && !node.classList.contains('gift-room')) {
    const overflow = getComputedStyle(node).overflow
    if (overflow === 'hidden' || overflow === 'clip') node.style.overflow = 'visible'
    node = node.parentElement
    depth += 1
  }
}

/**
 * A pen-drawn curl under a phrase. The stroke draws once, then a round drop
 * of ink glides the full path and back.
 */
export default function CurlUnderline({ children, className = '' }) {
  const reduce = useReducedMotion()
  const wordRef = useRef(null)
  const pathRef = useRef(null)
  const softRef = useRef(null)
  const dotRef = useRef(null)
  const haloRef = useRef(null)
  const [box, setBox] = useState(null)

  useLayoutEffect(() => {
    const el = wordRef.current
    if (!el) return
    const measure = () => {
      const fontSize = parseFloat(getComputedStyle(el).fontSize) || 16
      const w = Math.max(el.getBoundingClientRect().width, 48)
      const h = Math.max(fontSize * 0.5, 20)
      setBox((prev) => {
        if (prev && Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5) return prev
        return { w, h }
      })
      loosenClipping(el)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => observer.disconnect()
  }, [])

  const d = box ? buildCurl(box.w, box.h) : ''
  const stroke = box ? clamp(box.h * 0.055, 1.45, 2.25) : 1.7
  const dotR = Math.max(2.2, stroke * 1.05)
  const bornRef = useRef(0)

  useLayoutEffect(() => {
    const path = pathRef.current
    const soft = softRef.current
    if (!path || !box) return
    const dash = path.getTotalLength() + 2
    const paths = [path, soft].filter(Boolean)
    const penDown = reduce !== true
    for (const p of paths) {
      p.style.strokeDasharray = `${dash}`
      p.style.strokeDashoffset = penDown ? `${dash}` : '0'
      p.style.animation = 'none'
    }
    if (!penDown) return
    bornRef.current = performance.now()
    void path.getBoundingClientRect()
    const animation = `curl-draw ${DRAW_S}s ${EASE} ${DELAY_S}s both`
    for (const p of paths) p.style.animation = animation
  }, [box, d, reduce])

  useEffect(() => {
    const path = pathRef.current
    const dot = dotRef.current
    const halo = haloRef.current
    if (!path || !dot || !box || reduce === true) return undefined

    let raf = 0
    const tick = (now) => {
      const lenNow = path.getTotalLength() || 1
      const travel = now - bornRef.current - (DELAY_S + DRAW_S) * 1000
      if (travel < 0) {
        dot.setAttribute('opacity', '0')
        halo?.setAttribute('opacity', '0')
      } else {
        const fadeT = Math.min(1, travel / 700)
        const fade = 1 - Math.pow(1 - fadeT, 3)
        const period = TRIP_S * 1000
        const phase = (((travel % period) + period) % period) / period
        // Start where the pen lifted, then glide the whole curl and back.
        // Cosine keeps the turnarounds continuous, so it never snaps or stalls.
        const u = (1 + Math.cos(phase * Math.PI * 2)) / 2
        const pt = path.getPointAtLength(u * lenNow)
        const x = pt.x.toFixed(2)
        const y = pt.y.toFixed(2)
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
        dot.setAttribute('opacity', (0.96 * fade).toFixed(3))
        if (halo) {
          halo.setAttribute('cx', x)
          halo.setAttribute('cy', y)
          halo.setAttribute('opacity', (0.2 * fade).toFixed(3))
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [box, d, reduce])

  return (
    <span ref={wordRef} className={`curl-word ${className}`}>
      {children}
      {box && (
        <span className="curl-stage" aria-hidden="true">
          <svg
            className="curl-svg"
            viewBox={`0 0 ${box.w} ${box.h}`}
            width={box.w}
            height={box.h}
          >
            <path
              ref={softRef}
              className="curl-path curl-path-soft"
              d={d}
              fill="none"
              strokeWidth={stroke * 2.4}
            />
            <path
              ref={pathRef}
              className={reduce ? 'curl-path curl-path-still' : 'curl-path'}
              d={d}
              fill="none"
              strokeWidth={stroke}
            />
            {reduce !== true && (
              <>
                <circle ref={haloRef} className="curl-dot" r={dotR * 2.15} fill="currentColor" opacity="0" />
                <circle ref={dotRef} className="curl-dot" r={dotR} fill="currentColor" opacity="0" />
              </>
            )}
          </svg>
        </span>
      )}
    </span>
  )
}
