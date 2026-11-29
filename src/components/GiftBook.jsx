import { cloneElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SoftDivider from './SoftDivider'
import { entryAnswerSections, facePhotoPath, pagePhotoPath, photoUrl, relationToHer, splitLetterSections } from '../lib/store'

const riseEase = [0.22, 1, 0.36, 1]
const TURN_MS = 820

function fitBook(vw, vh, slotH, controlsH) {
  if (vw >= 768) {
    const avail = slotH > 240 ? slotH : Math.max(420, vh - 156)
    let pageH = Math.max(200, Math.floor(avail - controlsH))
    let pageW = Math.min(500, Math.max(270, vw - 80))
    pageW = Math.min(pageW, Math.floor(pageH / 1.2))
    pageW = Math.max(270, pageW)
    pageH = Math.min(pageH, Math.floor(pageW * 1.48))
    return { w: pageW, h: pageH }
  }

  const maxW = vw < 640 ? Math.min(360, vw - 32) : Math.min(520, vw - 96)
  const maxH = vw < 640 ? vh - 150 : vh - 180
  const w = Math.max(300, maxW)
  const h = Math.max(460, Math.min(w * 1.45, maxH))
  return { w, h }
}

function useBookSize(rootRef) {
  const [size, setSize] = useState(() =>
    fitBook(
      typeof window === 'undefined' ? 1200 : window.innerWidth,
      typeof window === 'undefined' ? 800 : window.innerHeight,
      0,
      88,
    ),
  )

  useEffect(() => {
    const root = rootRef.current
    const slot = root?.parentElement
    const measure = () => {
      const controls = root?.querySelector('.book-controls')
      let controlsH = 88
      if (controls) {
        const style = getComputedStyle(controls)
        controlsH =
          controls.offsetHeight +
          Number.parseFloat(style.marginTop || '0') +
          Number.parseFloat(style.marginBottom || '0') +
          6
      }
      const slotH = slot?.getBoundingClientRect().height || 0
      setSize((prev) => {
        const next = fitBook(window.innerWidth, window.innerHeight, slotH, controlsH)
        if (Math.abs(prev.w - next.w) <= 1 && Math.abs(prev.h - next.h) <= 1) return prev
        return next
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (slot) ro.observe(slot)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [rootRef])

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
    if (cut <= 0) cut = maxChars
    chunks.push(remaining.slice(0, cut).trim())
    remaining = remaining.slice(cut).trim()
  }
  if (remaining) chunks.push(remaining)
  return chunks
}

function takeChunk(text, maxChars) {
  const value = String(text || '').trim()
  if (!value) return ['', '']
  if (value.length <= maxChars) return [value, '']
  let cut = value.lastIndexOf(' ', maxChars)
  if (cut < maxChars * 0.45) {
    const nl = value.lastIndexOf('\n', maxChars)
    cut = nl > maxChars * 0.35 ? nl : maxChars
  }
  if (cut <= 0) cut = Math.min(maxChars, value.length)
  return [value.slice(0, cut).trim(), value.slice(cut).trim()]
}

function paginateAnswer(title, body, firstLimit = 150, nextLimit = 220) {
  const opening = title ? firstLimit : firstLimit + 40
  const [first, rest] = takeChunk(body, opening)
  if (!first) return [{ title, continued: '', body: '' }]
  const pages = [{ title, continued: '', body: first }]
  let remaining = rest
  while (remaining) {
    const [chunk, next] = takeChunk(remaining, nextLimit)
    if (!chunk || next === remaining) break
    pages.push({ title: '', continued: title, body: chunk })
    remaining = next
  }
  return pages
}

function parseSections(text, firstLimit, nextLimit) {
  const sections = splitLetterSections(text)
  if (!sections) {
    return chunkBody(text, firstLimit + 40).map((body) => ({ title: '', continued: '', body }))
  }

  const pages = []
  for (const section of sections) {
    pages.push(...paginateAnswer(section.title, section.body, firstLimit, nextLimit))
  }
  return pages
}

function riseProps(instant, delay = 0, distance = 12) {
  if (instant) return { initial: false }
  return {
    initial: { opacity: 0, y: distance },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.66, ease: riseEase },
  }
}

function Answer({ section }) {
  const heading = section.title || section.continued
  return (
    <div className="w-full max-w-[24rem]">
      {section.title ? (
        <h3 className="book-q font-hand text-rose">{section.title}</h3>
      ) : section.continued ? (
        <div>
          <p className="font-hand text-[1.05rem] leading-none text-rose/65">continued</p>
          <h3 className="book-q mt-1 font-hand text-rose">
            {section.continued}
          </h3>
        </div>
      ) : null}
      <p
        className={`gift-answer whitespace-pre-wrap font-letter text-ink ${
          heading ? 'mt-3' : ''
        }`}
      >
        {section.body}
      </p>
    </div>
  )
}

function Cover({ instant = false }) {
  return (
    <div className="gift-page gift-cover relative flex h-full flex-col items-center justify-end overflow-hidden px-5 pb-7 text-center text-paper sm:px-7 sm:pb-8">
      <img src="/srishti-cover.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1f1713] via-[#2a201b]/70 to-[#2a201b]/20" />
      <motion.div className="relative" {...riseProps(instant, 0, 16)}>
        <p className="font-hand text-[1.15rem] tracking-wide text-paper/60">for my wife</p>
        <h1 className="font-hand">For Srishti</h1>
        <p className="mx-auto mt-3 max-w-[18rem] font-letter text-[17px] leading-relaxed text-paper/80 sm:text-[18px]">
          They wrote this because they already miss you.
        </p>
        <p className="book-sign mt-5 font-hand text-blush-soft">turn the page</p>
      </motion.div>
    </div>
  )
}

function Contents({ writers, offset = 0, pageLabel, instant = false }) {
  return (
    <div className="gift-page book-pad flex h-full flex-col overflow-hidden px-5 py-6 sm:px-7 sm:py-7">
      <motion.p className="font-hand text-[1.05rem] text-rose/70" {...riseProps(instant)}>
        the pages
      </motion.p>
      <motion.h2
        className="book-display mt-1 font-hand text-ink"
        {...riseProps(instant, 0.08)}
      >
        Everyone who wrote
      </motion.h2>
      {pageLabel ? <p className="mt-1 font-hand text-base text-rose/60">{pageLabel}</p> : null}
      <SoftDivider className="my-3" />
      <ul className="mt-1 flex min-h-0 flex-1 flex-col justify-evenly gap-1 overflow-hidden">
        {writers.map((w, i) => (
          <motion.li
            key={w.id}
            className="flex min-w-0 items-baseline gap-2"
            {...riseProps(instant, 0.12 + i * 0.05, 8)}
          >
            <span className="w-6 shrink-0 font-hand text-lg text-rose/70">
              {String(offset + i + 1).padStart(2, '0')}
            </span>
            <div className="h-7 w-7 shrink-0 self-center overflow-hidden rounded-full bg-paper-2 ring-2 ring-white">
              {photoUrl(facePhotoPath(w.entry)) ? (
                <img src={photoUrl(facePhotoPath(w.entry))} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-hand text-sm text-ink-faint">
                  {w.name.slice(0, 1)}
                </div>
              )}
            </div>
            <p className="shrink-0 font-hand text-[1.4rem] leading-none text-ink sm:text-[1.55rem]">
              {w.name.split(' ')[0]}
            </p>
            <span className="mb-[0.35em] h-px min-w-4 flex-1 border-b border-dotted border-rose/35" />
            <p className="max-w-[7rem] truncate text-right font-letter text-[13px] text-ink-faint">
              {relationToHer(w.entry) || 'with love'}
            </p>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function LetterOpen({ person, section, pageLabel, instant = false }) {
  const together = Boolean(person.entry?.with_photo_path)
  const photo = photoUrl(pagePhotoPath(person.entry))
  return (
    <div className="gift-page book-pad flex h-full flex-col overflow-hidden px-5 py-6 sm:px-7 sm:py-7">
      <motion.div className="flex items-center gap-3" {...riseProps(instant)}>
        <div
          className={
            together
              ? 'letter-polaroid shrink-0 !h-[5.15rem] !w-[7.35rem] !p-1.5 sm:!h-[5.85rem] sm:!w-[8.5rem]'
              : 'letter-polaroid shrink-0 !h-[4.4rem] !w-[3.85rem] !p-1.5 sm:!h-[5.2rem] sm:!w-[4.5rem]'
          }
        >
          {photo ? (
            <img
              src={photo}
              alt=""
              className={together ? 'h-full w-full bg-paper-2 object-contain' : 'h-full w-full object-cover'}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-paper-2 font-hand text-2xl text-ink-faint">
              {person.name.slice(0, 1)}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="book-name font-hand text-ink">{person.name}</h2>
          <p className="mt-1 font-letter text-base leading-snug text-ink-soft">
            {relationToHer(person.entry) || 'for you'}
          </p>
          {pageLabel && <p className="mt-1.5 font-hand text-base text-rose/60">{pageLabel}</p>}
        </div>
      </motion.div>
      <SoftDivider className="my-3" />
      <motion.div className="min-h-0 flex-1 overflow-hidden" {...riseProps(instant, 0.15, 14)}>
        <Answer section={section} />
      </motion.div>
      <motion.p className="book-sign mt-auto pt-3 font-hand text-rose/75" {...riseProps(instant, 0.35, 0)}>
        — for you
      </motion.p>
    </div>
  )
}

function LetterContinue({ person, section, pageLabel, instant = false }) {
  return (
    <div className="gift-page book-pad flex h-full flex-col overflow-hidden px-5 py-6 sm:px-7 sm:py-7">
      <motion.div {...riseProps(instant)}>
        <p className="book-name font-hand text-rose/70">{person.name}</p>
        <p className="mt-1 font-hand text-base text-ink-faint">{pageLabel}</p>
      </motion.div>
      <SoftDivider className="my-3" />
      <motion.div className="min-h-0 flex-1 overflow-hidden" {...riseProps(instant, 0.12, 14)}>
        <Answer section={section} />
      </motion.div>
      <p className="book-sign mt-auto pt-3 font-hand text-rose/70">…</p>
    </div>
  )
}

function Closing({ cue, instant = false }) {
  return (
    <div className="gift-page book-pad flex h-full flex-col items-center justify-center overflow-hidden px-5 text-center sm:px-7">
      <motion.p className="font-hand text-[1.15rem] text-rose/70" {...riseProps(instant)}>
        don’t put us away
      </motion.p>
      <motion.h2 className="book-display mt-2 font-hand text-ink" {...riseProps(instant, 0.1)}>
        We meant it
      </motion.h2>
      <SoftDivider className="my-4" />
      <motion.p
        className="max-w-[20rem] font-letter text-[17px] leading-relaxed text-ink-soft sm:text-[18px]"
        {...riseProps(instant, 0.2)}
      >
        When the apartment goes quiet, we’re in here. Call if you want the real voice.
      </motion.p>
      {cue && (
        <motion.p className="book-sign mt-5 font-hand text-rose/80" {...riseProps(instant, 0.45, 0)}>
          then come back out
        </motion.p>
      )}
    </div>
  )
}

function renderSlide(slide, instant) {
  if (!instant) return slide.node
  return cloneElement(slide.node, { instant: true })
}

export default function GiftBook({ people = [], onReachEnd }) {
  const reduceMotion = useReducedMotion()
  const rootRef = useRef(null)
  const writers = useMemo(
    () => people.filter((p) => p.role === 'contributor' && p.entry),
    [people],
  )

  const [closingCue, setClosingCue] = useState(false)
  const { w, h } = useBookSize(rootRef)

  const slides = useMemo(() => {
    const firstLimit = h < 540 ? 112 : 150
    const nextLimit = h < 540 ? 165 : 220
    const namesPerPage = Math.max(4, Math.min(8, Math.floor((h - 156) / 52)))
    const namePages = []
    for (let i = 0; i < writers.length; i += namesPerPage) {
      namePages.push(writers.slice(i, i + namesPerPage))
    }
    if (!namePages.length) namePages.push([])

    const list = [{ id: 'cover', node: <Cover /> }]
    namePages.forEach((group, page) => {
      list.push({
        id: `contents-${page}`,
        node: (
          <Contents
            writers={group}
            offset={page * namesPerPage}
            pageLabel={namePages.length > 1 ? `${page + 1} of ${namePages.length}` : ''}
          />
        ),
      })
    })

    for (const person of writers) {
      const fromColumns = entryAnswerSections(person.entry)
      const sections = fromColumns
        ? fromColumns.flatMap((section) => paginateAnswer(section.title, section.body, firstLimit, nextLimit))
        : parseSections(person.entry?.body || '', firstLimit, nextLimit)
      if (!sections.length) {
        list.push({
          id: `${person.id}-empty`,
          node: (
            <LetterOpen
              person={person}
              section={{ title: '', body: 'This page is still empty. They’re writing it.' }}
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
  }, [writers, closingCue, h])

  const [index, setIndex] = useState(0)
  const [turn, setTurn] = useState(null)
  const [fade, setFade] = useState(false)
  const pointer = useRef({ x: 0, y: 0, active: false })
  const endFired = useRef(false)
  const turnRef = useRef(null)
  const pageIndex = Math.min(index, Math.max(0, slides.length - 1))
  const pageRef = useRef(pageIndex)
  pageRef.current = pageIndex

  useEffect(() => {
    turnRef.current = turn
  }, [turn])

  const finish = useCallback((completed) => {
    if (!completed || turnRef.current !== completed) return
    turnRef.current = null
    setTurn(null)
    setIndex(completed.to)
  }, [])

  useEffect(() => {
    if (!turn || turn.phase !== 'prep') return
    let alive = true
    const frame = requestAnimationFrame(() => {
      const leaf = document.querySelector('.book-leaf')
      if (leaf && turn.dir < 0) {
        leaf.classList.remove('is-instant')
        void leaf.offsetWidth
      }
      requestAnimationFrame(() => {
        if (!alive) return
        setTurn((current) => {
          if (!current || current.phase !== 'prep') return current
          const running = { ...current, phase: 'run' }
          turnRef.current = running
          return running
        })
      })
    })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
    }
  }, [turn])

  useEffect(() => {
    if (!turn || turn.phase !== 'run') return
    const completed = turn
    const timer = window.setTimeout(() => finish(completed), TURN_MS + 140)
    return () => window.clearTimeout(timer)
  }, [turn, finish])

  const go = useCallback(
    (next) => {
      if (turnRef.current) return
      const current = pageRef.current
      const clamped = Math.max(0, Math.min(slides.length - 1, next))
      if (clamped === current) return
      if (clamped === slides.length - 1 && onReachEnd && !endFired.current) {
        endFired.current = true
        setClosingCue(true)
        window.setTimeout(() => onReachEnd(), 2000)
      }
      if (reduceMotion) {
        setFade(true)
        setIndex(clamped)
        window.setTimeout(() => setFade(false), 200)
        return
      }
      const nextTurn = { from: current, to: clamped, dir: clamped > current ? 1 : -1, phase: 'prep' }
      turnRef.current = nextTurn
      setTurn(nextTurn)
    },
    [slides.length, onReachEnd, reduceMotion],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(pageRef.current + 1)
      if (e.key === 'ArrowLeft') go(pageRef.current - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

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
    if (dx < 0) go(pageRef.current + 1)
    else go(pageRef.current - 1)
  }

  const onLeafTransitionEnd = (e) => {
    if (e.propertyName !== 'rotate' || e.target !== e.currentTarget) return
    finish(turnRef.current)
  }

  const baseIndex = !turn ? pageIndex : turn.dir > 0 ? turn.to : turn.from
  const leafIndex = turn ? (turn.dir > 0 ? turn.from : turn.to) : null
  const leafTurned = Boolean(turn) && (turn.dir > 0 ? turn.phase === 'run' : turn.phase === 'prep')
  const leafInstant = Boolean(turn) && turn.dir < 0 && turn.phase === 'prep'
  const stageTurn =
    turn?.phase === 'run' ? (turn.dir > 0 ? 'is-turning-forward' : 'is-turning-back') : ''
  const busy = Boolean(turn)

  return (
    <div ref={rootRef} className="book-fit relative mx-auto flex w-full max-w-full flex-col items-center select-none">
      <div className="relative" style={{ width: w, height: h }}>
        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[45%] bg-[radial-gradient(ellipse,rgb(42_35_28/0.22),transparent_68%)] blur-2xl sm:-inset-10" />
        <div className="pointer-events-none absolute -bottom-4 left-1/2 h-8 w-[70%] -translate-x-1/2 rounded-full bg-rose/20 blur-xl" />

        <div
          className={`book-viewport${h < 540 ? ' is-short' : ''}`}
          style={{ width: w, height: h }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            pointer.current.active = false
          }}
        >
          <div className={`book-stage ${stageTurn}`}>
            <div className="book-sheet">
              <div
                className={`book-page-shadow h-full w-full overflow-hidden rounded-r-2xl rounded-l-[6px] ring-1 ring-ink/10 ${
                  fade ? 'is-fading' : ''
                }`}
              >
                {renderSlide(slides[baseIndex], Boolean(turn))}
              </div>
            </div>

            <div className="book-cast" aria-hidden="true" />

            {leafIndex != null && (
              <div
                className={`book-leaf${leafTurned ? ' is-turned' : ''}${leafInstant ? ' is-instant' : ''}`}
                onTransitionEnd={onLeafTransitionEnd}
              >
                <div className="book-leaf-face">
                  <div className="book-page-shadow h-full w-full overflow-hidden rounded-r-2xl rounded-l-[6px] ring-1 ring-ink/10">
                    {renderSlide(slides[leafIndex], true)}
                  </div>
                  <div className="book-leaf-shade" aria-hidden="true" />
                </div>
              </div>
            )}

            <div className="book-spine" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="book-controls mt-4 flex flex-col items-center">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            className="btn btn-ghost book-nav book-nav-prev h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
            disabled={pageIndex === 0 || busy}
            onClick={() => go(pageIndex - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="min-w-[4.5rem] text-center font-hand text-[1.2rem] text-ink-soft sm:text-[1.35rem]">
            {pageIndex + 1} / {slides.length}
          </p>
          <button
            type="button"
            className="btn btn-ghost book-nav book-nav-next h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
            disabled={pageIndex === slides.length - 1 || busy}
            onClick={() => go(pageIndex + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 font-letter text-base text-ink-faint">Swipe, or use the arrows</p>
      </div>
    </div>
  )
}
