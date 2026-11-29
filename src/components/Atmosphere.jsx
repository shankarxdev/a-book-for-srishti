import { lazy, Suspense, useEffect, useMemo, useState } from 'react'

const GiftScene3D = lazy(() => import('./GiftScene3D'))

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

function CssFallback({ density = 18, motes = 10 }) {
  const petals = useMemo(
    () =>
      Array.from({ length: Math.min(density, 16) }, (_, i) => ({
        id: i,
        left: `${(i * 17 + 5) % 96}%`,
        delay: `${(i % 11) * 0.55}s`,
        duration: `${12 + (i % 8) * 1.4}s`,
        size: 6 + (i % 6) * 2.2,
        drift: (i % 2 === 0 ? 1 : -1) * (22 + (i % 5) * 14),
        hue: i % 3 === 0 ? 'blush' : i % 3 === 1 ? 'sage' : 'gold',
      })),
    [density],
  )

  return (
    <>
      {petals.map((p) => (
        <span
          key={p.id}
          className={`petal petal-${p.hue}`}
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 1.4,
            animationDelay: p.delay,
            animationDuration: p.duration,
            '--drift': `${p.drift}px`,
          }}
        />
      ))}
      {Array.from({ length: Math.min(motes, 8) }, (_, i) => (
        <span
          key={i}
          className="mote"
          style={{
            left: `${(i * 23 + 11) % 92}%`,
            bottom: `${(i * 13) % 55}%`,
            width: 2 + (i % 3),
            height: 2 + (i % 3),
            animationDelay: `${i * 0.9}s`,
            animationDuration: `${14 + (i % 5) * 2}s`,
            '--drift': `${(i % 2 === 0 ? 1 : -1) * 12}px`,
          }}
        />
      ))}
    </>
  )
}

/** Soft living room — Three.js petals/motes over a warm paper wash */
export default function Atmosphere({ density = 28, motes = 55, softHearts = false }) {
  const reduced = usePrefersReducedMotion()
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
  const petalCount = isMobile ? Math.min(density, 18) : density
  const moteCount = isMobile ? Math.min(motes, 36) : motes

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 90% 70% at 18% -5%, rgb(255 250 240 / 0.98), transparent 52%),
            radial-gradient(ellipse 70% 55% at 88% 8%, rgb(217 163 150 / 0.28), transparent 48%),
            radial-gradient(ellipse 60% 50% at 50% 105%, rgb(125 139 116 / 0.16), transparent 50%),
            radial-gradient(ellipse 50% 40% at 70% 60%, rgb(214 174 98 / 0.08), transparent 55%),
            linear-gradient(168deg, #faf3e9 0%, #f4ebe0 42%, #ebe0d0 100%)
          `,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 70% at 50% 45%, transparent 40%, rgb(42 35 28 / 0.07) 100%)',
        }}
      />
      <div className="orb-breathe absolute left-[-12%] top-[12%] h-72 w-72 rounded-full bg-blush/15 blur-3xl" />
      <div className="orb-breathe-slow absolute right-[-10%] top-[38%] h-80 w-80 rounded-full bg-sage/14 blur-3xl" />
      <div className="paper-grain" />

      {reduced ? (
        <CssFallback density={petalCount} motes={moteCount} />
      ) : (
        <Suspense fallback={<CssFallback density={petalCount} motes={moteCount} />}>
          <GiftScene3D density={petalCount} motes={moteCount} softHearts={softHearts} />
        </Suspense>
      )}
    </div>
  )
}
