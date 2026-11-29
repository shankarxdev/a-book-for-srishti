import { photoUrl } from '../lib/store'

export function CoverPage() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-[var(--color-cover)] px-8 text-center text-paper">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(80% 60% at 50% 20%, rgb(196 120 106 / 0.35), transparent 55%), linear-gradient(160deg, #4a372e, #2a201b 70%)',
        }}
      />
      <div className="relative">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.4em] text-paper/55">
          A private notebook
        </p>
        <h1 className="mt-6 font-hand text-6xl font-medium leading-[0.9] sm:text-7xl">For Srishti</h1>
        <div className="mx-auto my-7 h-px w-20 bg-gradient-to-r from-transparent via-blush-soft to-transparent" />
        <p className="mx-auto max-w-[15rem] font-serif text-[15px] italic leading-relaxed text-paper/75">
          Memories from the people who love you — to carry across the ocean.
        </p>
        <p className="mt-10 font-hand text-2xl text-blush-soft">Open me</p>
      </div>
    </div>
  )
}

export function ContentsPage({ people = [] }) {
  return (
    <div className="paper-sheet flex h-full flex-col px-7 py-8 sm:px-8">
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-ink-faint">
        In this book
      </p>
      <h2 className="mt-3 font-hand text-4xl text-ink">Who wrote for you</h2>
      <div className="ink-rule my-5" />
      <ul className="space-y-3 overflow-y-auto pr-1">
        {people.map((p, i) => (
          <li key={p.id} className="flex items-baseline justify-between gap-3 border-b border-ink/8 pb-2">
            <span className="font-hand text-2xl text-ink">{p.name}</span>
            <span className="font-serif text-xs italic text-ink-faint">
              {p.entry?.relation_note || `page ${i + 1}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ClosingPage() {
  return (
    <div className="paper-sheet flex h-full flex-col items-center justify-center px-8 text-center">
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-ink-faint">
        The last leaf
      </p>
      <p className="mt-5 font-hand text-5xl leading-tight text-ink">Carry us with you</p>
      <div className="ink-rule my-6 w-20" />
      <p className="max-w-sm font-serif text-[15px] italic leading-relaxed text-ink-soft">
        Across oceans and ordinary Tuesdays — these pages stay.
      </p>
      <p className="mt-10 font-hand text-2xl text-blush">with love, always</p>
    </div>
  )
}

export default function MemoryPage({ person }) {
  const entry = person?.entry
  const photo = photoUrl(entry?.photo_path)

  return (
    <div className="paper-sheet flex h-full flex-col overflow-hidden px-6 py-7 sm:px-8 sm:py-8">
      <div className="flex items-start gap-4">
        <div className="h-[4.75rem] w-[4.75rem] shrink-0 overflow-hidden rounded-full bg-paper-2 shadow-[0_8px_24px_rgb(42_35_28/0.12),inset_0_0_0_1px_rgb(42_35_28/0.08)] sm:h-24 sm:w-24">
          {photo ? (
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-hand text-3xl text-ink-faint">
              {(person?.name || '?').slice(0, 1)}
            </div>
          )}
        </div>
        <div className="min-w-0 pt-1">
          <h2 className="font-hand text-4xl leading-none text-ink sm:text-[2.75rem]">{person?.name}</h2>
          {entry?.relation_note ? (
            <p className="mt-2 font-serif text-sm italic text-ink-soft">{entry.relation_note}</p>
          ) : (
            <p className="mt-2 font-serif text-sm italic text-ink-faint">A page for Srishti</p>
          )}
        </div>
      </div>

      <div className="ink-rule my-5" />

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {entry?.body ? (
          <p className="whitespace-pre-wrap font-serif text-[15px] leading-[1.8] text-ink sm:text-base">
            {entry.body}
          </p>
        ) : (
          <p className="font-serif text-sm italic text-ink-faint">This page is still blank.</p>
        )}
      </div>

      <p className="mt-4 font-hand text-xl text-blush-soft">with love</p>
    </div>
  )
}
