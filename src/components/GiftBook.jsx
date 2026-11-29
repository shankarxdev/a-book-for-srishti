import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SoftDivider from './SoftDivider'
import { photoUrl } from '../lib/store'

const flipEase = [0.65, 0, 0.35, 1]
const riseEase = [0.2, 0.7, 0.2, 1]

function useBookSize() {
  const [size, setSize] = useState({ w: 320, h: 460 })

  useEffect(() => {
    const calc = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const maxW = vw < 640 ? Math.min(348, vw - 28) : Math.min(460, vw - 80)
      const maxH = vw < 640 ? vh - 150 : vh - 180
      const w = Math.max(288, maxW)
      const h = Math.max(420, Math.min(w * 1.42, maxH))
      setSize({ w, h })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  return size
}

function chunkBody(body, maxChars = 280) {
  const text = String(body || '').trim()
  if (!text) return []
  if (text.length <= maxChars) return [text]

  const chunks = []
  let remaining = text
  while (remaining.length > maxChars) {
    let cut = remaining.lastIndexOf(' ', maxChars)
    if (cut < maxChars * 0.45) {
      const nl = remaining.lastIndexOf('\n', maxChars)
      cut = nl > maxChars * 0.35 ? nl : maxChars
    }
    chunks.push(remaining.slice(0, cut).trim())
    remaining = remaining.slice(cut).trim()
  }
  if (remaining) chunks.push(remaining)
  return chunks
}

function parseSections(text) {
  const sections = String(text || '')
    .split(/\n\n+/)
    .filter(Boolean)
  const structured = sections.some((s) =>
    /^(What I’ve learned from you|A memory I keep|What I want you to carry)/.test(s),
  )
  if (!structured) {
    return chunkBody(text).map((body) => ({ title: '', body }))
  }

  const pages = []
  for (const block of sections) {
    const [title, ...rest] = block.split('\n')
    const body = rest.join('\n').trim()
    const chunks = chunkBody(body, 240)
    if (!chunks.length) {
      pages.push({ title, body: '' })
      continue
    }
    chunks.forEach((chunk, i) => {
      pages.push({ title: i === 0 ? title : '', body: chunk })
    })
  }
  return pages
}

function Cover() {
  return (
    <div className="gift-page gift-cover relative flex h-full flex-col items-center justify-end overflow-hidden px-6 pb-9 text-center text-paper sm:px-8 sm:pb-10">
      <img src="/srishti-cover.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1f1713] via-[#2a201b]/70 to-[#2a201b]/20" />
      <motion.div
        className="relative"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: riseEase }}
      >
        <p className="font-hand text-lg tracking-wide text-paper/60">written for you</p>
        <h1 className="mt-2 font-hand text-5xl leading-[0.92] sm:mt-3 sm:text-7xl">For Srishti</h1>
        <p className="mx-auto mt-3 max-w-[16rem] font-letter text-[17px] leading-relaxed text-paper/80 sm:text-[18px]">
          A notebook of love from the people who already miss your laugh.
        </p>
        <p className="mt-7 font-hand text-2xl text-blush-soft sm:mt-8">turn the page →</p>
      </motion.div>
    </div>
  )
}

function Contents({ writers }) {
  return (
    <div className="gift-page flex h-full flex-col overflow-hidden px-5 py-7 sm:px-8 sm:py-8">
      <motion.p
        className="font-hand text-base text-rose/70"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: riseEase }}
      >
        inside
      </motion.p>
      <motion.h2
        className="mt-1 font-hand text-4xl text-ink sm:text-5xl"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.5, ease: riseEase }}
      >
        Who loves you here
      </motion.h2>
      <SoftDivider className="my-3" />
      <ul className="grid grid-cols-2 gap-x-3 gap-y-3.5 content-start sm:gap-x-4 sm:gap-y-4">
        {writers.map((w, i) => (
          <motion.li
            key={w.id}
            className="flex min-w-0 items-center gap-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 + i * 0.05, duration: 0.4, ease: riseEase }}
          >
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-paper-2 shadow-sm ring-2 ring-white/80 sm:h-10 sm:w-10">
              {photoUrl(w.entry?.photo_path) ? (
                <img src={photoUrl(w.entry.photo_path)} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-hand text-lg text-ink-faint">
                  {w.name.slice(0, 1)}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-hand text-xl leading-none text-ink sm:text-2xl">{w.name}</p>
              <p className="mt-0.5 truncate font-letter text-[12px] text-ink-faint">
                {w.entry?.relation_note || 'with love'}
              </p>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function LetterOpen({ person, section, pageLabel }) {
  const photo = photoUrl(person.entry?.photo_path)
  return (
    <div className="gift-page flex h-full flex-col overflow-hidden px-5 py-6 sm:px-8 sm:py-8">
      <motion.div
        className="flex items-center gap-3"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: riseEase }}
      >
        <div className="letter-polaroid shrink-0 !h-[4.4rem] !w-[3.85rem] !p-1.5 sm:!h-[5.2rem] sm:!w-[4.5rem]">
          {photo ? (
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-paper-2 font-hand text-2xl text-ink-faint">
              {person.name.slice(0, 1)}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="font-hand text-[1.85rem] leading-none text-ink sm:text-4xl">{person.name}</h2>
          <p className="mt-1.5 font-letter text-[14px] text-ink-soft">
            {person.entry?.relation_note || 'A page for you'}
          </p>
          {pageLabel && <p className="mt-1 font-hand text-sm text-rose/60">{pageLabel}</p>}
        </div>
      </motion.div>
      <SoftDivider className="my-3.5" />
      <motion.div
        className="min-h-0 flex-1"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.55, ease: riseEase }}
      >
        {section.title ? (
          <p className="font-hand text-[1.3rem] leading-tight text-rose sm:text-[1.45rem]">{section.title}</p>
        ) : null}
        <p
          className={`whitespace-pre-wrap font-letter text-[16px] leading-[1.65] text-ink sm:text-[17px] ${
            section.title ? 'mt-2' : ''
          }`}
        >
          {section.body}
        </p>
      </motion.div>
      <motion.p
        className="mt-auto pt-3 font-hand text-xl text-rose/75 sm:text-2xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.5 }}
      >
        — with love
      </motion.p>
    </div>
  )
}

function LetterContinue({ person, section, pageLabel }) {
  return (
    <div className="gift-page flex h-full flex-col overflow-hidden px-5 py-7 sm:px-8 sm:py-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: riseEase }}
      >
        <p className="font-hand text-base text-rose/70">{person.name}</p>
        <p className="mt-0.5 font-hand text-sm text-ink-faint">{pageLabel}</p>
      </motion.div>
      <SoftDivider className="my-3.5" />
      <motion.div
        className="min-h-0 flex-1"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.55, ease: riseEase }}
      >
        {section.title ? (
          <p className="font-hand text-[1.3rem] leading-tight text-rose sm:text-[1.45rem]">{section.title}</p>
        ) : null}
        <p
          className={`whitespace-pre-wrap font-letter text-[16px] leading-[1.65] text-ink sm:text-[17px] ${
            section.title ? 'mt-2' : ''
          }`}
        >
          {section.body}
        </p>
      </motion.div>
      <p className="mt-auto pt-3 font-hand text-xl text-rose/70">…</p>
    </div>
  )
}

function Closing({ cue }) {
  return (
    <div className="gift-page flex h-full flex-col items-center justify-center overflow-hidden px-7 text-center sm:px-8">
      <motion.p
        className="font-hand text-lg text-rose/70"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: riseEase }}
      >
        keep us close
      </motion.p>
      <motion.h2
        className="mt-2 font-hand text-4xl text-ink sm:text-6xl"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.55, ease: riseEase }}
      >
        You are so loved
      </motion.h2>
      <SoftDivider className="my-5" />
      <motion.p
        className="max-w-sm font-letter text-[17px] leading-relaxed text-ink-soft sm:text-[18px]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.55, ease: riseEase }}
      >
        Whenever Canada feels new, open these pages. We are still right here.
      </motion.p>
      {cue && (
        <motion.p
          className="mt-8 font-hand text-2xl text-rose/80 sm:text-3xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.6 }}
        >
          one more breath…
        </motion.p>
      )}
    </div>
  )
}

function pageVariants(dir) {
  const forward = dir > 0
  return {
    enter: {
      rotateY: forward ? -108 : 108,
      opacity: 0.2,
      scale: 0.985,
      filter: 'brightness(0.78)',
      zIndex: 1,
    },
    center: {
      rotateY: 0,
      opacity: 1,
      scale: 1,
      filter: 'brightness(1)',
      zIndex: 2,
    },
    exit: {
      rotateY: forward ? 96 : -96,
      opacity: 0,
      scale: 0.98,
      filter: 'brightness(0.7)',
      zIndex: 3,
    },
  }
}

export default function GiftBook({ people = [], onReachEnd }) {
  const writers = useMemo(
    () => people.filter((p) => p.role === 'contributor' && p.entry),
    [people],
  )

  const [closingCue, setClosingCue] = useState(false)
  const [turning, setTurning] = useState(false)

  const slides = useMemo(() => {
    const list = [
      { id: 'cover', node: <Cover /> },
      { id: 'contents', node: <Contents writers={writers} /> },
    ]

    for (const person of writers) {
      const sections = parseSections(person.entry?.body || '')
      if (!sections.length) {
        list.push({
          id: `${person.id}-empty`,
          node: (
            <LetterOpen
              person={person}
              section={{ title: '', body: 'A quiet page, waiting for more words.' }}
            />
          ),
        })
        continue
      }
      sections.forEach((section, i) => {
        const pageLabel = sections.length > 1 ? `${i + 1} of ${sections.length}` : ''
        list.push({
          id: `${person.id}-${i}`,
          node:
            i === 0 ? (
              <LetterOpen person={person} section={section} pageLabel={pageLabel} />
            ) : (
              <LetterContinue person={person} section={section} pageLabel={pageLabel} />
            ),
        })
      })
    }

    list.push({ id: 'closing', node: <Closing cue={closingCue} /> })
    return list
  }, [writers, closingCue])

  const { w, h } = useBookSize()
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const pointer = useRef({ x: 0, y: 0, active: false })
  const endFired = useRef(false)
  const busy = useRef(false)

  const go = useCallback(
    (next) => {
      if (busy.current) return
      const clamped = Math.max(0, Math.min(slides.length - 1, next))
      if (clamped === index) return
      busy.current = true
      setTurning(true)
      setDir(clamped > index ? 1 : -1)
      setIndex(clamped)
      window.setTimeout(() => {
        busy.current = false
        setTurning(false)
      }, 860)
      if (clamped === slides.length - 1 && onReachEnd && !endFired.current) {
        endFired.current = true
        setClosingCue(true)
        window.setTimeout(() => onReachEnd(), 2000)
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
    pointer.current = { x: e.clientX, y: e.clientY, active: true }
  }

  const onPointerUp = (e) => {
    if (!pointer.current.active) return
    pointer.current.active = false
    const dx = e.clientX - pointer.current.x
    const dy = e.clientY - pointer.current.y
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return
    if (dx < 0) go(index + 1)
    else go(index - 1)
  }

  return (
    <div className="relative mx-auto flex w-full flex-col items-center select-none">
      <div
        className="book-stage relative overflow-hidden"
        style={{ width: w, height: h }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          pointer.current.active = false
        }}
      >
        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[45%] bg-[radial-gradient(ellipse,rgb(42_35_28/0.22),transparent_68%)] blur-2xl sm:-inset-10" />
        <div className="pointer-events-none absolute -bottom-4 left-1/2 h-8 w-[70%] -translate-x-1/2 rounded-full bg-rose/20 blur-xl" />

        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={slides[index].id}
            custom={dir}
            className="absolute inset-0 will-change-transform"
            variants={pageVariants(dir)}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.82, ease: flipEase }}
            style={{
              transformOrigin: dir > 0 ? 'left center' : 'right center',
              transformStyle: 'preserve-3d',
              backfaceVisibility: 'hidden',
            }}
          >
            <div
              className={`book-page-shadow h-full w-full overflow-hidden rounded-r-2xl rounded-l-[6px] ring-1 ring-ink/10 ${
                turning ? 'book-page-turning' : ''
              }`}
            >
              {slides[index].node}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center gap-3 sm:mt-8 sm:gap-4">
        <motion.button
          type="button"
          className="btn btn-ghost h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
          disabled={index === 0 || turning}
          onClick={() => go(index - 1)}
          aria-label="Previous page"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
        >
          <ChevronLeft className="h-5 w-5" />
        </motion.button>
        <p className="min-w-[4.5rem] text-center font-hand text-xl text-ink-soft sm:text-2xl">
          {index + 1} / {slides.length}
        </p>
        <motion.button
          type="button"
          className="btn btn-ghost h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
          disabled={index === slides.length - 1 || turning}
          onClick={() => go(index + 1)}
          aria-label="Next page"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
        >
          <ChevronRight className="h-5 w-5" />
        </motion.button>
      </div>
      <p className="mt-3 font-letter text-sm text-ink-faint">Swipe or tap the arrows to turn the page</p>
    </div>
  )
}
