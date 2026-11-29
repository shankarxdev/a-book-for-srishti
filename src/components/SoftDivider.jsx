/** Hand-drawn style wavy divider — draws in on mount */
export default function SoftDivider({ className = '', tone = 'rose' }) {
  const stroke =
    tone === 'ink'
      ? 'rgb(42 35 28 / 0.28)'
      : tone === 'soft'
        ? 'rgb(255 92 110 / 0.4)'
        : 'rgb(232 58 79 / 0.55)'

  return (
    <svg
      className={`mx-auto block h-5 w-full max-w-[16rem] ${className}`}
      viewBox="0 0 240 20"
      fill="none"
      aria-hidden="true"
      pathLength="1"
    >
      <path
        className="soft-draw"
        d="M4 11 C 28 4, 42 17, 66 10 S 110 3, 132 11 S 176 18, 200 9 S 224 5, 236 12"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
        style={{ animationDelay: '120ms' }}
      />
      <path
        className="soft-draw"
        d="M18 13 C 40 16, 58 7, 82 12 S 128 16, 150 9 S 190 6, 222 13"
        stroke={stroke}
        strokeWidth="0.9"
        strokeOpacity="0.45"
        strokeLinecap="round"
        pathLength="1"
        style={{ animationDelay: '280ms' }}
      />
      <circle
        className="rise-in"
        cx="120"
        cy="10"
        r="1.8"
        fill={stroke}
        opacity="0.55"
        style={{ animationDelay: '520ms', animationDuration: '500ms' }}
      />
    </svg>
  )
}
