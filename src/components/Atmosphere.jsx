import { useEffect, useMemo, useState } from 'react'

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

/**
 * Soft living atmosphere — petals, sparkles, drifting light.
 * Hearts are rare accents, not the whole scene.
 */
export default function Atmosphere({ intensity = 'full' } = {}) {
  const reduced = usePrefersReducedMotion()
  const light = intensity === 'light'

  const petals = useMemo(
    () =>
      Array.from({ length: light ? 8 : 16 }, (_, i) => ({
        id: `p${i}`,
        left: `${(i * 13 + 7) % 96}%`,
        delay: `${(i % 9) * 0.7}s`,
        dur: `${11 + (i % 7)}s`,
        size: 7 + (i % 5) * 2.2,
        drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 12),
        hue: i % 3 === 0 ? 'blush' : i % 3 === 1 ? 'rose' : 'gold',
        opacity: 0.28 + (i % 4) * 0.08,
      })),
    [light],
  )

  const sparkles = useMemo(
    () =>
      Array.from({ length: light ? 8 : 18 }, (_, i) => ({
        id: `s${i}`,
        left: `${(i * 19 + 5) % 94}%`,
        top: `${(i * 17 + 9) % 86}%`,
        delay: `${(i % 8) * 0.55}s`,
        dur: `${2.8 + (i % 5) * 0.7}s`,
        size: 2 + (i % 3),
      })),
    [light],
  )

  const floats = useMemo(
    () =>
      (light
        ? [
            { left: '14%', top: '26%', kind: 'dot', size: 8, delay: '0s', dur: '14s', drift: 16 },
            { left: '78%', top: '34%', kind: 'ring', size: 14, delay: '2s', dur: '16s', drift: -12 },
            { left: '48%', top: '70%', kind: 'heart', size: 11, delay: '5s', dur: '15s', drift: 10 },
          ]
        : [
            { left: '10%', top: '20%', kind: 'dot', size: 9, delay: '0s', dur: '15s', drift: 20 },
            { left: '84%', top: '22%', kind: 'ring', size: 16, delay: '1.8s', dur: '17s', drift: -18 },
            { left: '22%', top: '58%', kind: 'petal', size: 12, delay: '3.5s', dur: '14s', drift: 14 },
            { left: '70%', top: '62%', kind: 'heart', size: 12, delay: '0.8s', dur: '18s', drift: -16 },
            { left: '52%', top: '14%', kind: 'dot', size: 7, delay: '4.2s', dur: '13s', drift: 11 },
            { left: '38%', top: '78%', kind: 'ring', size: 13, delay: '6s', dur: '16s', drift: -10 },
            { left: '90%', top: '70%', kind: 'petal', size: 10, delay: '2.6s', dur: '15s', drift: 9 },
          ]
      ).map((f, i) => ({ ...f, id: i })),
    [light],
  )

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(circle 42% at 58% 42%, rgb(236 236 240 / 0.7), transparent 62%),
            radial-gradient(circle 34% at 48% 58%, rgb(228 228 234 / 0.55), transparent 60%),
            radial-gradient(ellipse 48% 36% at -8% -10%, rgb(232 58 79 / 0.55), transparent 58%),
            radial-gradient(circle 26% at 110% 108%, rgb(232 58 79 / 0.5), transparent 60%),
            linear-gradient(180deg, #ffffff 0%, #fff8f9 55%, #ffeef1 100%)
          `,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 70% at 50% 45%, transparent 48%, rgb(232 58 79 / 0.04) 100%)',
        }}
      />

      <div className="orb-breathe absolute left-[-14%] top-[8%] h-80 w-80 rounded-full bg-love/18 blur-3xl" />
      <div className="orb-breathe-slow absolute right-[-12%] top-[36%] h-[22rem] w-[22rem] rounded-full bg-rose/16 blur-3xl" />
      <div className="orb-breathe absolute bottom-[-10%] left-[28%] h-64 w-64 rounded-full bg-blush/20 blur-3xl" />
      <div className="orb-breathe-slow absolute left-[55%] top-[8%] h-48 w-48 rounded-full bg-love/10 blur-3xl" />

      {!reduced && <div className="ambient-shimmer absolute inset-0" />}
      {!reduced && <div className="ambient-aurora absolute inset-0" />}
      <div className="paper-grain" />

      {!reduced &&
        petals.map((p) => (
          <span
            key={p.id}
            className={`petal petal-${p.hue}`}
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 1.35,
              animationDelay: p.delay,
              animationDuration: p.dur,
              opacity: p.opacity,
              '--drift': `${p.drift}px`,
            }}
          />
        ))}

      {!reduced &&
        floats.map((f) => (
          <span
            key={f.id}
            className={`ambient-float ambient-float-${f.kind}`}
            style={{
              left: f.left,
              top: f.top,
              width: f.size,
              height: f.size,
              animationDelay: f.delay,
              animationDuration: f.dur,
              '--drift': `${f.drift}px`,
            }}
          />
        ))}

      {!reduced &&
        sparkles.map((t) => (
          <span
            key={t.id}
            className="ambient-twinkle"
            style={{
              left: t.left,
              top: t.top,
              width: t.size,
              height: t.size,
              animationDelay: t.delay,
              animationDuration: t.dur,
            }}
          />
        ))}
    </div>
  )
}
