import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function StarMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2.2 14.2 8.5 20.8 9l-5.1 4.3 1.6 6.5L12 16.4 6.7 19.8 8.3 13.3 3.2 9l6.6-.5L12 2.2Z" />
    </svg>
  )
}

function SparkMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 1.2 13.15 9.4 21.6 12 13.15 14.6 12 22.8 10.85 14.6 2.4 12 10.85 9.4 12 1.2Z" />
    </svg>
  )
}

function HeartMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 19.6s-5.7-3.7-8-7C2.2 10.2 2.5 7.5 4.5 6.2c1.7-1.1 3.8-.5 5 1 .9-1.2 3-1.8 4.7-.7 2 1.3 2.3 4 .5 6.4-2.3 3.3-2.7 6.7-2.7 6.7Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function BlossomMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g fill="currentColor">
        <circle cx="12" cy="5" r="3.05" />
        <circle cx="17.7" cy="9.1" r="3.05" />
        <circle cx="15.5" cy="15.7" r="3.05" />
        <circle cx="8.5" cy="15.7" r="3.05" />
        <circle cx="6.3" cy="9.1" r="3.05" />
      </g>
      <circle cx="12" cy="11.1" r="2.05" fill="#fff7f2" />
    </svg>
  )
}

function PetalMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 1.5c3.2 5 7 8.4 6.1 14.2C17.2 22.6 13.6 30 12 30S6.8 22.6 5.9 15.7C5 9.9 8.8 6.5 12 1.5Z" />
    </svg>
  )
}

function CandleMark({ className = '' }) {
  return (
    <span className={`relative block h-full w-full ${className}`}>
      <span className="candle-glow" />
      <svg viewBox="0 0 24 36" className="relative z-[1] h-full w-full" aria-hidden="true">
        <path
          className="candle-flame"
          d="M12 1.2c2.4 3.2 4.6 5.6 4.6 8.8 0 2.8-2 4.6-4.6 4.6s-4.6-1.8-4.6-4.6C7.4 6.8 9.6 4.4 12 1.2Z"
          fill="#ffb15a"
        />
        <path
          className="candle-flame"
          d="M12 4.4c1.15 1.7 2.15 3 2.15 4.6 0 1.35-.95 2.3-2.15 2.3s-2.15-.95-2.15-2.3c0-1.6 1-2.9 2.15-4.6Z"
          fill="#fff3d2"
        />
        <rect x="10.15" y="15.2" width="3.7" height="16.2" rx="1.3" fill="currentColor" />
        <rect x="10.7" y="14.2" width="2.6" height="1.6" rx="0.4" fill="#a33b4c" opacity="0.55" />
      </svg>
    </span>
  )
}

/** Same motion language as the reunion site: twinkle, sway on a thread, drift, rise. */
const STARS = [
  { Icon: SparkMark, className: 'left-[7%] top-[16%] h-5 w-5 text-love/80', duration: '11s', delay: '0s', spin: '8deg' },
  { Icon: HeartMark, className: 'left-[14%] top-[58%] h-4 w-4 text-love/70', duration: '7.5s', delay: '-2.4s', spin: '16deg' },
  { Icon: SparkMark, className: 'left-[24%] top-[11%] hidden h-4 w-4 text-rose/70 sm:block', duration: '14s', delay: '-6s', spin: '6deg' },
  { Icon: StarMark, className: 'left-[6%] bottom-[18%] h-4 w-4 text-rose/75', duration: '9s', delay: '-1.2s', spin: '12deg' },
  { Icon: SparkMark, className: 'left-[34%] bottom-[9%] hidden h-3.5 w-3.5 text-rose/70 sm:block', duration: '16s', delay: '-9s', spin: '5deg' },
  { Icon: StarMark, className: 'right-[28%] top-[12%] h-3.5 w-3.5 text-love/70', duration: '8s', delay: '-3.5s', spin: '14deg' },
  { Icon: SparkMark, className: 'right-[8%] top-[32%] h-6 w-6 text-rose/75', duration: '6.8s', delay: '-1.8s', spin: '18deg' },
  { Icon: BlossomMark, className: 'right-[16%] top-[66%] h-4 w-4 text-rose/70', duration: '12s', delay: '-7s', spin: '9deg' },
  { Icon: SparkMark, className: 'right-[6%] bottom-[14%] h-4 w-4 text-love/70', duration: '15s', delay: '-4s', spin: '7deg' },
  { Icon: StarMark, className: 'left-[42%] top-[8%] hidden h-3 w-3 text-rose/60 lg:block', duration: '18s', delay: '-11s', spin: '4deg' },
  { Icon: SparkMark, className: 'right-[40%] bottom-[12%] hidden h-3 w-3 text-love/55 lg:block', duration: '10s', delay: '-2s', spin: '11deg' },
  { Icon: StarMark, className: 'left-[18%] top-[30%] hidden h-3 w-3 text-rose/60 lg:block', duration: '13s', delay: '-5.5s', spin: '8deg' },
]

const CANDLES = [
  {
    Icon: CandleMark,
    hang: 30,
    className: 'candle-hang left-[3.5%] h-16 w-9 text-love sm:left-[6%] sm:h-[4.5rem] sm:w-10',
    duration: '22s',
    delay: '0s',
    sway: '2.2deg',
    flame: '5.2s',
  },
  {
    Icon: CandleMark,
    hang: 54,
    className: 'candle-hang right-[3.5%] h-[4.35rem] w-10 text-love sm:right-[6%] sm:h-[4.75rem] sm:w-11',
    duration: '26s',
    delay: '-7s',
    sway: '1.8deg',
    flame: '6s',
  },
]

const HANGING = [
  { Icon: BlossomMark, hang: 96, className: 'left-[13%] h-8 w-8 text-rose/45 lg:h-10 lg:w-10', duration: '13s', delay: '-4s', sway: '6.5deg' },
  { Icon: HeartMark, hang: 46, className: 'left-[15%] h-5 w-5 text-love/70 lg:left-[23%]', duration: '10s', delay: '-2.2s', sway: '8deg' },
  { Icon: BlossomMark, hang: 44, className: 'right-[14%] h-8 w-8 text-rose/40 lg:h-11 lg:w-11', duration: '15s', delay: '-8s', sway: '5.5deg' },
  { Icon: HeartMark, hang: 132, className: 'right-[11%] h-5 w-5 text-love/65 lg:right-[24%]', duration: '11s', delay: '-3.4s', sway: '8.5deg' },
  { Icon: BlossomMark, hang: 188, className: 'left-[7%] h-6 w-6 text-rose/35', duration: '17s', delay: '-5s', sway: '4.5deg' },
  { Icon: HeartMark, hang: 210, className: 'right-[8%] h-5 w-5 text-love/60', duration: '12.5s', delay: '-7s', sway: '7deg' },
]

const DRIFTING = [
  { Icon: HeartMark, className: 'left-[7%] top-[46%] h-6 w-6 text-love/35', duration: '20s', delay: '0s', drift: '10px', lift: '-12px', tilt: '6deg' },
  { Icon: BlossomMark, className: 'right-[7%] top-[52%] h-7 w-7 text-rose/32', duration: '30s', delay: '-8s', drift: '-16px', lift: '-8px', tilt: '4deg' },
  { Icon: HeartMark, className: 'right-[20%] top-[24%] hidden h-4 w-4 text-love/30 sm:block', duration: '16s', delay: '-3s', drift: '14px', lift: '-20px', tilt: '9deg' },
  { Icon: BlossomMark, className: 'left-[18%] bottom-[14%] h-6 w-6 text-rose/28', duration: '26s', delay: '-12s', drift: '12px', lift: '-10px', tilt: '5deg' },
  { Icon: HeartMark, className: 'right-[18%] bottom-[12%] h-5 w-5 text-love/28', duration: '18s', delay: '-5s', drift: '-11px', lift: '-16px', tilt: '8deg' },
  { Icon: BlossomMark, className: 'left-[30%] top-[22%] hidden h-5 w-5 text-rose/25 lg:block', duration: '34s', delay: '-16s', drift: '8px', lift: '-6px', tilt: '3deg' },
]

const FALLING = [
  { Icon: PetalMark, className: 'left-[6%] h-4 w-3 text-rose/35', duration: '28s', delay: '-4s', drift: '28px', rot0: '-10deg', rot1: '40deg' },
  { Icon: PetalMark, className: 'left-[18%] h-3.5 w-2.5 text-love/28', duration: '38s', delay: '-18s', drift: '-18px', rot0: '8deg', rot1: '-30deg' },
  { Icon: PetalMark, className: 'left-[78%] h-4 w-3 text-rose/32', duration: '44s', delay: '-22s', drift: '-24px', rot0: '12deg', rot1: '-36deg' },
  { Icon: PetalMark, className: 'left-[90%] h-3.5 w-2.5 text-love/25', duration: '32s', delay: '-14s', drift: '16px', rot0: '-6deg', rot1: '34deg' },
  { Icon: PetalMark, className: 'left-[94%] hidden h-3 w-2 text-rose/30 sm:block', duration: '48s', delay: '-30s', drift: '-12px', rot0: '4deg', rot1: '-24deg' },
]

function Field({ items, motion }) {
  return items.map((item, i) => {
    const Icon = item.Icon
    return (
      <span
        key={`${motion}-${i}`}
        className={`love-${motion} absolute ${item.className}`}
        style={{
          '--amb-duration': item.duration,
          '--amb-delay': item.delay || '0s',
          '--drift': item.drift || '14px',
          '--lift': item.lift || '-14px',
          '--sway': item.sway || '5deg',
          '--tilt': item.tilt || '6deg',
          '--spin': item.spin || '10deg',
          '--rot0': item.rot0 || '-12deg',
          '--rot1': item.rot1 || '60deg',
          '--flame': item.flame || '3.2s',
          ...(item.hang ? { top: `${item.hang}px`, '--thread': `${item.hang}px` } : null),
        }}
      >
        {item.hang ? (
          <span
            className="pointer-events-none absolute bottom-full left-1/2 w-px -translate-x-1/2"
            style={{
              height: `${item.hang}px`,
              background: 'linear-gradient(to bottom, transparent, currentColor)',
              opacity: 0.45,
            }}
          />
        ) : null}
        {item.flame ? <Icon /> : <Icon className="h-full w-full" />}
      </span>
    )
  })
}

/**
 * Living margin for the gift.
 * Stars twinkle, candles and flowers hang and sway, petals fall.
 * The middle of the page stays quiet so the words can be read.
 * quiet: wash + candles only — no hanging streaks, sparks, or drift (hub notes list).
 */
export default function Atmosphere({ intensity = 'full', mood = 'love', quiet = false } = {}) {
  const reduced = usePrefersReducedMotion()
  const light = intensity === 'light'
  const warm = mood === 'warm'

  const stars = quiet ? [] : light ? STARS.filter((_, i) => i % 2 === 0) : STARS
  const hanging = quiet ? [] : light ? HANGING.filter((_, i) => i === 0 || i === 2) : HANGING
  const hangingStars = stars.filter((item) => {
    const match = item.className.match(/top-\[(\d+(?:\.\d+)?)%\]/)
    return match ? Number(match[1]) <= 18 : false
  })
  const fieldStars = stars.filter((item) => !hangingStars.includes(item))
  const drifting = quiet ? [] : light ? DRIFTING.slice(0, 3) : DRIFTING
  const falling = quiet ? [] : light ? FALLING.filter((_, i) => i % 2 === 0) : FALLING

  const wash = warm
    ? `
      radial-gradient(circle 48% at 50% 42%, rgb(255 250 251 / 0.94), transparent 70%),
      radial-gradient(ellipse 36% 28% at 0% 0%, rgb(255 160 176 / 0.2), transparent 60%),
      radial-gradient(ellipse 34% 30% at 100% 8%, rgb(232 58 79 / 0.14), transparent 62%),
      radial-gradient(circle 26% at 100% 100%, rgb(255 92 110 / 0.16), transparent 64%),
      linear-gradient(180deg, #fff8f9 0%, #ffe4ea 52%, #ffd0da 100%)
    `
      : `
      radial-gradient(circle 36% at 50% 46%, rgb(255 252 252 / 0.9), transparent 70%),
      radial-gradient(ellipse 42% 34% at -2% -4%, rgb(255 160 176 / 0.22), transparent 58%),
      radial-gradient(ellipse 40% 32% at 104% 0%, rgb(232 58 79 / 0.14), transparent 60%),
      radial-gradient(circle 30% at 108% 108%, rgb(255 92 110 / 0.16), transparent 62%),
      radial-gradient(circle 26% at -8% 108%, rgb(255 150 164 / 0.14), transparent 60%),
      linear-gradient(180deg, #fff8f9 0%, #ffeef2 48%, #ffd5de 100%)
    `

  return (
    <>
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0" style={{ background: wash }} />

      {!light && (
        <svg
          className="love-spin absolute left-1/2 top-[46%] h-[135vmin] w-[135vmin] -translate-x-1/2 -translate-y-1/2 text-love/15"
          viewBox="0 0 100 100"
          fill="none"
        >
          <circle cx="50" cy="50" r="31" stroke="currentColor" strokeWidth="0.15" />
          <circle cx="50" cy="50" r="41" stroke="currentColor" strokeWidth="0.12" strokeDasharray="0.5 1.6" />
        </svg>
      )}

      <div className="orb-breathe absolute -left-24 top-[6%] h-72 w-72 rounded-full bg-[rgb(255_176_120/0.16)] blur-3xl" />
      <div className="orb-breathe-slow absolute -right-20 top-[38%] h-80 w-80 rounded-full bg-love/10 blur-3xl" />
      <div className="orb-breathe absolute bottom-[-8%] left-[30%] h-64 w-64 rounded-full bg-rose/10 blur-3xl" />

      {!reduced && <div className="ambient-shimmer absolute inset-0 opacity-70" />}
      <div className="paper-grain" />

      {!reduced && (
        <>
          <Field items={fieldStars} motion="twinkle" />
          <Field items={drifting} motion="drift" />
          <Field items={falling} motion="rise" />
        </>
      )}

      {reduced && (
        <>
          <Field items={fieldStars.slice(0, 4)} motion="still" />
        </>
      )}
    </div>
    {typeof document !== 'undefined' &&
      createPortal(
        <>
          <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 overflow-visible" aria-hidden="true">
            <Field items={CANDLES} motion={reduced ? 'still' : 'sway'} />
          </div>
          <div className="pointer-events-none fixed inset-0 z-[8] overflow-visible" aria-hidden="true">
            <Field items={hangingStars} motion={reduced ? 'still' : 'twinkle'} />
            <Field items={hanging} motion={reduced ? 'still' : 'sway'} />
          </div>
        </>,
        document.body,
      )}
    </>
  )
}
