import { lazy, Suspense } from 'react'

const Lottie = lazy(() =>
  import('lottie-react').then((mod) => ({ default: mod.Lottie })),
)

const SRC = {
  beat: '/lottie/heart-beat.json',
  float: '/lottie/hearts-float.json',
  burst: '/lottie/hearts-float.json',
}

/**
 * Valentine Lottie accent — soft heart animations for gift moments.
 * @param {'beat'|'float'|'burst'} variant
 */
export default function LottieHeart({
  variant = 'beat',
  className = '',
  loop = true,
  autoplay = true,
  style,
}) {
  return (
    <Suspense fallback={<span className={`inline-block ${className}`} style={style} aria-hidden="true" />}>
      <Lottie
        src={SRC[variant] || SRC.beat}
        loop={loop}
        autoplay={autoplay}
        className={className}
        style={style}
        aria-hidden="true"
      />
    </Suspense>
  )
}
