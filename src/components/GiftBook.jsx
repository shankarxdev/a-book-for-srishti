import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { photoUrl } from '../lib/store'

const ease = [0.22, 1, 0.36, 1]

function useBookSize() {
  const [size, setSize] = useState({ w: 320, h: 440 })

  useEffect(() => {
    const calc = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const maxW = vw < 640 ? Math.min(340, vw - 28) : Math.min(480, vw - 80)
      const maxH = vw < 640 ? vh - 168 : vh - 200
      const w = Math.max(280, maxW)
      const h = Math.max(390, Math.min(w * 1.38, maxH))
      setSize({ w, h })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  return size
}

function Cover() {
  return (
    <div className="gift-page gift-cover relative flex flex-col items-center justify-end overflow-hidden px-6 pb-9 text-center text-paper sm:px-8 sm:pb-10">
      <img src="/srishti-cover.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1f1713] via-[#2a201b]/65 to-[#2a201b]/15" />
      <div className="relative">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.4em] text-paper/55">
          Written for you
        </p>
        <h1 className="mt-3 font-hand text-5xl leading-[0.92] sm:mt-4 sm:text-7xl">For Srishti</h1>
        <p className="mx-auto mt-3 max-w-[16rem] font-serif text-sm italic leading-relaxed text-paper/75 sm:mt-4 sm:text-[15px]">
          A notebook of love from the people who already miss your laugh.
        </p>
        <p className="mt-7 font-hand text-xl text-blush-soft sm:mt-8 sm:text-2xl">Turn the page →</p>
      </div>
    </div>
  )
}

function Contents({ writers }) {
  return (
    <div className="gift-page flex flex-col px-6 py-8 sm:px-10 sm:py-10">
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-ink-faint">
        Inside
      </p>
      <h2 className="mt-2 font-hand text-4xl text-ink sm:text-5xl">Who loves you here</h2>
      <div className="my-5 h-px w-full bg-gradient-to-r from-ink/20 via-ink/10 to-transparent" />
      <ul
        data-scrollable
        className="space-y-3.5 overflow-y-auto overscroll-contain pr-1 sm:space-y-4"
      >
        {writers.map((w, i) => (
          <li key={w.id} className="flex items-center gap-3 sm:gap-4">
            <span className="w-6 shrink-0 font-hand text-lg text-blush/80 sm:text-xl">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-paper-2 shadow-sm sm:h-11 sm:w-11">
              {photoUrl(w.entry?.photo_path) ? (
                <img src={photoUrl(w.entry.photo_path)} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="truncate font-hand text-2xl leading-none text-ink sm:text-3xl">{w.name}</p>
              <p className="mt-1 font-serif text-[11px] italic text-ink-faint sm:text-xs">
                {w.entry?.relation_note || 'with love'}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function LetterBody({ text }) {
  const sections = String(text || '').split(/\n\n+/).filter(Boolean)
  const looksStructured = sections.some((s) =>
    /^(What I’ve learned from you|A memory I keep|What I want you to carry)/.test(s),
  )

  if (!looksStructured) {
    return (
      <p className="whitespace-pre-wrap font-serif text-[14px] leading-[1.8] text-ink sm:text-[16px] sm:leading-[1.85]">
        {text}
      </p>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {sections.map((block) => {
        const [title, ...rest] = block.split('\n')
        const body = rest.join('\n').trim()
        return (
          <div key={title}>
            <p className="font-hand text-xl text-blush sm:text-2xl">{title}</p>
            <p className="mt-1 whitespace-pre-wrap font-serif text-[14px] leading-[1.8] text-ink sm:text-[15px]">
              {body}
            </p>
          </div>
        )
      })}
    </div>
  )
}

function Letter({ person }) {
  const photo = photoUrl(person.entry?.photo_path)
  return (
    <div className="gift-page flex flex-col px-5 py-7 sm:px-10 sm:py-10">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full shadow-[0_12px_30px_rgb(42_35_28/0.15)] ring-2 ring-white/80 sm:h-24 sm:w-24">
          {photo ? (
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-paper-2 font-hand text-3xl text-ink-faint">
              {person.name.slice(0, 1)}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="font-hand text-3xl leading-none text-ink sm:text-5xl">{person.name}</h2>
          <p className="mt-1.5 font-serif text-xs italic text-ink-soft sm:mt-2 sm:text-sm">
            {person.entry?.relation_note || 'A page for you'}
          </p>
        </div>
      </div>
      <div className="my-4 h-px bg-gradient-to-r from-blush/40 via-ink/10 to-transparent sm:my-6" />
      <div
        data-scrollable
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5 select-text"
      >
        <LetterBody text={person.entry?.body || ''} />
      </div>
      <p className="mt-4 font-hand text-xl text-blush-soft sm:text-2xl">with love</p>
    </div>
  )
}

function Closing({ cue }) {
  return (
    <div className="gift-page flex flex-col items-center justify-center px-7 text-center sm:px-8">
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.32em] text-ink-faint">
        Keep us close
      </p>
      <h2 className="mt-4 font-hand text-4xl text-ink sm:text-6xl">You are so loved</h2>
      <div className="my-6 h-px w-20 bg-gradient-to-r from-transparent via-blush to-transparent" />
      <p className="max-w-sm font-serif text-[15px] italic leading-relaxed text-ink-soft sm:text-base">
        Whenever Canada feels new, open these pages. We are still right here.
      </p>
      {cue && (
        <p className="mt-8 font-hand text-xl text-blush/80 sm:text-2xl">One more breath…</p>
      )}
    </div>
  )
}

function pageVariants(dir) {
  return {
    enter: {
      opacity: 0,
      x: dir > 0 ? 36 : -36,
      rotateY: dir > 0 ? 18 : -18,
      scale: 0.985,
    },
    center: {
      opacity: 1,
      x: 0,
      rotateY: 0,
      scale: 1,
    },
    exit: {
      opacity: 0,
      x: dir > 0 ? -28 : 28,
      rotateY: dir > 0 ? -12 : 12,
      scale: 0.99,
    },
  }
}

export default function GiftBook({ people = [], onReachEnd }) {
  const writers = useMemo(
    () => people.filter((p) => p.role !== 'srishti' && p.entry),
    [people],
  )

  const [closingCue, setClosingCue] = useState(false)

  const slides = useMemo(
    () => [
      { id: 'cover', node: <Cover /> },
      { id: 'contents', node: <Contents writers={writers} /> },
      ...writers.map((p) => ({ id: p.id, node: <Letter person={p} /> })),
      { id: 'closing', node: <Closing cue={closingCue} /> },
    ],
    [writers, closingCue],
  )

  const { w, h } = useBookSize()
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const pointer = useRef({ x: 0, y: 0, active: false, onScrollable: false })
  const endFired = useRef(false)

  const go = useCallback(
    (next) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, next))
      setDir(clamped > index ? 1 : -1)
      setIndex(clamped)
      if (clamped === slides.length - 1 && onReachEnd && !endFired.current) {
        endFired.current = true
        setClosingCue(true)
        window.setTimeout(() => onReachEnd(), 2200)
      }
    },
    [index, slides.length, onReachEnd],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(index + 1)
      if (e.key === 'ArrowLeft') go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index])

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    pointer.current = {
      x: e.clientX,
      y: e.clientY,
      active: true,
      onScrollable: Boolean(e.target.closest?.('[data-scrollable]')),
    }
  }

  const onPointerUp = (e) => {
    if (!pointer.current.active) return
    pointer.current.active = false
    const selected = typeof window !== 'undefined' && window.getSelection?.()?.toString?.()
    if (selected && selected.length > 0) return

    const dx = e.clientX - pointer.current.x
    const dy = e.clientY - pointer.current.y
    const absX = Math.abs(dx)
    const absY = Math.abs(dy)

    // Vertical scroll / text drag inside letter — don't turn
    if (pointer.current.onScrollable && absY >= absX * 0.85) return
    // Clearly horizontal swipe only
    if (absX < 55 || absX < absY * 1.25) return
    if (dx < 0) go(index + 1)
    else go(index - 1)
  }

  return (
    <div className="relative mx-auto flex w-full flex-col items-center">
      <div
        className="book-stage relative touch-pan-y"
        style={{ width: w, height: h }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          pointer.current.active = false
        }}
      >
        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[45%] bg-[radial-gradient(ellipse,rgb(42_35_28/0.22),transparent_68%)] blur-2xl sm:-inset-10" />
        <div className="pointer-events-none absolute -bottom-4 left-1/2 h-8 w-[70%] -translate-x-1/2 rounded-full bg-blush/15 blur-xl" />

        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={slides[index].id}
            custom={dir}
            className="absolute inset-0 origin-left"
            variants={pageVariants(dir)}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.62, ease }}
            style={{ transformStyle: 'preserve-3d', backfaceVisibility: 'hidden' }}
          >
            <div className="book-page-shadow h-full w-full overflow-hidden rounded-r-2xl rounded-l-[6px] ring-1 ring-ink/10 select-text">
              {slides[index].node}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center gap-3 sm:mt-8 sm:gap-4">
        <button
          type="button"
          className="btn btn-ghost h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
          disabled={index === 0}
          onClick={() => go(index - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="min-w-[4.5rem] text-center font-hand text-xl text-ink-soft sm:text-2xl">
          {index + 1} / {slides.length}
        </p>
        <button
          type="button"
          className="btn btn-ghost h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
          disabled={index === slides.length - 1}
          onClick={() => go(index + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-3 font-sans text-[11px] text-ink-faint">
        Swipe sideways to turn · scroll to read · select any line
      </p>
    </div>
  )
}
