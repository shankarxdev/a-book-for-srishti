import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import HTMLFlipBook from 'react-pageflip'
import { entryAnswerSections, facePhotoPath, pagePhotoPath, photoUrl, splitLetterSections } from '../lib/store'

/**
 * Shankar's words, copied from the gift scenes.
 * Nothing here is a new fact about her life.
 */
const OPENING_PARAGRAPHS = [
  'I love this face. Behind it, the people who love you wrote things they don’t always say out loud.',
  'For the nights Canada gets too quiet, and you want a voice that knows you.',
  'I kept thinking about your first morning there. New kitchen. Nobody in the next room. I didn’t want a thread of messages to be all you had of us.',
  'So I asked them what you’re like when you’re just you. A day with you they still see. One thing you should carry there. What they want you to remember when Canada gets quiet. And the longer thing — about you, or for you.',
  'I kept rewriting this. None of the pretty versions sounded like me. You’re getting on a plane and I hate that I can’t sit next to you for all of it. So I did the next thing. I asked the people who know your laugh to write it down. Some of these pages will undo you. That’s alright. I’m proud of you. Call me when you land. Call me before that if you want.',
]

const CLOSING_BODY = 'When the apartment goes quiet, we’re in here. Call if you want the real voice.'
const EMPTY_PAGE = 'This page is still empty. They’re writing it.'

function pageTone(w, h) {
  const tight = h < 400
  const short = tight || h < 500 || w < 270
  const roomy = !short && w >= 340 && h >= 520
  return { tight, short, roomy }
}

const BOARD_X = 34
const BOARD_Y = 32

function seesPair(index, count, wide) {
  // showCover keeps page 0 alone. Open spreads then start on the odd pages.
  if (!wide || index <= 0) return false
  return index % 2 === 1 && index + 1 < count
}

function atBookEnd(index, count, wide) {
  if (count <= 1) return true
  if (!wide) return index >= count - 1
  if (index <= 0) return false
  const lastLeft = count % 2 === 0 ? count - 1 : count - 2
  return index >= lastLeft
}

function fitBook(vw, vh, slotW, slotH, controlsH) {
  const spread = vw >= 768
  if (spread) {
    const availW = Math.max(280, (slotW > 280 ? slotW : vw - 56) - 12 - BOARD_X)
    const availH = Math.max(180, (slotH > 240 ? slotH : vh - 148) - controlsH - BOARD_Y)
    let pageW = Math.min(420, Math.floor(availW / 2))
    let pageH = Math.min(availH, Math.floor(pageW * 1.5))
    if (pageH < pageW * 1.12) pageW = Math.max(168, Math.min(pageW, Math.floor(pageH / 1.12)))
    if (pageW * 2 > availW) pageW = Math.floor(availW / 2)
    pageW -= pageW % 2
    pageH = Math.max(190, Math.min(Math.floor(pageH), Math.floor(availH)))
    return { w: Math.max(160, pageW), h: pageH, spread: true }
  }

  const availW = Math.min(440, Math.max(200, vw - 32 - BOARD_X))
  const availH = vh - 248 - controlsH - BOARD_Y
  let pageH = availH >= 300 ? Math.min(Math.floor(availW * 1.42), availH) : Math.max(280, availH)
  let pageW = Math.min(availW, Math.floor(pageH / 1.18))
  pageW = Math.max(200, Math.min(pageW, availW))
  pageH = Math.max(280, Math.floor(pageH))
  return { w: Math.floor(pageW), h: pageH, spread: false }
}

function useBookSize(rootRef) {
  const [size, setSize] = useState(() =>
    fitBook(
      typeof window === 'undefined' ? 1200 : window.innerWidth,
      typeof window === 'undefined' ? 800 : window.innerHeight,
      0,
      0,
      88,
    ),
  )

  useLayoutEffect(() => {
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
          8
      }
      const slotBox = slot?.getBoundingClientRect()
      const next = fitBook(
        window.innerWidth,
        window.innerHeight,
        slotBox?.width || 0,
        slotBox?.height || 0,
        controlsH,
      )
      // The first fit is the small size. A later spread (photos landing,
      // the arrival scale ending) must not grow the page or animate it up.
      setSize((prev) => {
        if (prev.spread !== next.spread) return next
        const w = Math.min(prev.w, next.w)
        const h = Math.min(prev.h, next.h)
        if (w === prev.w && h === prev.h) return prev
        return { w, h, spread: prev.spread }
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (slot) ro.observe(slot)
    const controls = root?.querySelector('.book-controls')
    if (controls) ro.observe(controls)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [rootRef])

  return size
}

function takeChunk(text, maxChars) {
  const value = String(text || '').trim()
  if (!value) return ['', '']
  if (value.length <= maxChars) return [value, '']
  const windowText = value.slice(0, maxChars)
  const para = windowText.lastIndexOf('\n\n')
  if (para >= Math.floor(maxChars * 0.35)) {
    return [value.slice(0, para).trim(), value.slice(para).trim()]
  }
  let cut = windowText.lastIndexOf(' ')
  if (cut < maxChars * 0.45) {
    const nl = windowText.lastIndexOf('\n')
    cut = nl > maxChars * 0.35 ? nl : maxChars
  }
  if (cut <= 0) cut = Math.min(maxChars, value.length)
  return [value.slice(0, cut).trim(), value.slice(cut).trim()]
}

function paginateProse(text, firstLimit, nextLimit) {
  const pages = []
  let remaining = String(text || '').trim()
  let guard = 0
  while (remaining && guard < 80) {
    const limit = pages.length === 0 ? firstLimit : nextLimit
    if (remaining.length <= limit) {
      pages.push(remaining)
      break
    }
    const [chunk, rest] = takeChunk(remaining, limit)
    if (!chunk || !rest || rest === remaining) {
      pages.push(remaining)
      break
    }
    pages.push(chunk)
    remaining = rest
    guard += 1
  }
  return pages.length ? pages : ['']
}

function paginateAnswer(title, body, firstLimit, nextLimit) {
  const [first, rest] = takeChunk(body, firstLimit)
  if (!first) return [{ title, continued: '', body: '' }]
  const pages = [{ title, continued: '', body: first }]
  let remaining = rest
  let guard = 0
  while (remaining && guard < 80) {
    const [chunk, next] = takeChunk(remaining, nextLimit)
    if (!chunk || next === remaining) break
    pages.push({ title: '', continued: title, body: chunk })
    remaining = next
    guard += 1
  }
  return pages
}

function textBudget(w, h) {
  const { tight, short, roomy } = pageTone(w, h)
  const font = short ? 16 : roomy ? 18 : 17
  const line = font * 1.72
  const charsPerLine = Math.max(14, Math.floor((w - (short ? 48 : 64)) / (font * 0.62)))
  const chars = (reserved) => {
    const usable = h - reserved
    const count = Math.floor(usable / line) - 1
    const lines = count >= 1 ? count : 1
    return Math.max(36, charsPerLine * lines)
  }
  const pad = short ? 40 : 52
  const question = short ? 72 : 88
  const continued = 28
  const sign = short ? 32 : 38
  const openHead = tight ? 78 : short ? 96 : 112
  const run = short ? 46 : 54
  const banner = tight ? 84 : short ? 108 : 128
  return {
    openingFirst: chars(pad + openHead + sign),
    openingNext: chars(pad + run + sign),
    personFirst: chars(pad + banner + question + sign),
    personNext: chars(pad + run + question + sign),
    personCont: chars(pad + run + question + continued + sign),
  }
}

function personSections(person, limits) {
  const fromColumns = entryAnswerSections(person.entry)
  if (fromColumns) {
    return fromColumns.flatMap((section, index) =>
      paginateAnswer(
        section.title,
        section.body,
        index === 0 ? limits.personFirst : limits.personNext,
        limits.personCont,
      ),
    )
  }
  const legacy = splitLetterSections(person.entry?.body || '')
  if (!legacy) {
    const body = String(person.entry?.body || '').trim()
    if (!body) return []
    return paginateProse(body, limits.personFirst, limits.personCont).map((chunk) => ({
      title: '',
      continued: '',
      body: chunk,
    }))
  }
  return legacy.flatMap((section, index) =>
    paginateAnswer(
      section.title,
      section.body,
      index === 0 ? limits.personFirst : limits.personNext,
      limits.personCont,
    ),
  )
}

function wallPages(writers, w, h) {
  if (!writers.length) return []
  const { short } = pageTone(w, h)
  const padX = short ? 16 : 20
  const padY = short ? 16 : 22
  const gap = 8
  const nameH = 62
  const innerW = Math.max(80, w - padX * 2)
  const innerH = Math.max(70, h - padY * 2)
  let cols = 2
  if (writers.length >= 3 && innerW >= 270) cols = 3
  if (writers.length >= 8 && innerW >= 360) cols = 4
  if (writers.length === 1) cols = 1
  const cellW = Math.floor((innerW - gap * (cols - 1)) / cols)
  let photoH = Math.round(Math.min(cellW * 1.02, 148))
  const rowsFor = (ph) => Math.max(1, Math.floor((innerH + gap) / (ph + nameH + gap)))
  let rows = rowsFor(photoH)
  while (rows * cols < writers.length && photoH > 62) {
    photoH -= 8
    const next = rowsFor(photoH)
    if (next <= rows) break
    rows = next
  }
  const per = Math.max(1, rows * cols)
  const groups = []
  for (let i = 0; i < writers.length; i += per) groups.push(writers.slice(i, i + per))
  return groups.map((people, index) => ({
    id: `wall-${index}`,
    kind: 'wall',
    people,
    cols,
    photoH,
  }))
}

function buildPages(writers, w, h, signName) {
  const limits = textBudget(w, h)
  const opening = paginateProse(OPENING_PARAGRAPHS.join('\n\n'), limits.openingFirst, limits.openingNext)
  const pages = [{ id: 'cover', kind: 'cover' }]
  pages.push(...opening.map((body, index) => ({
    id: `opening-${index}`,
    kind: 'opening',
    body,
    first: index === 0,
    last: index === opening.length - 1,
    signName,
  })))

  pages.push(...wallPages(writers, w, h))

  for (const person of writers) {
    const sections = personSections(person, limits)
    const sheets = sections.length
      ? sections
      : [{ title: '', continued: '', body: EMPTY_PAGE }]
    sheets.forEach((section, index) => {
      pages.push({
        id: `${person.id}-${index}`,
        kind: index === 0 ? 'person-open' : 'person',
        person,
        section,
        pageInSection: index + 1,
        sectionCount: sheets.length,
        lastOfPerson: index === sheets.length - 1,
      })
    })
  }

  pages.push({
    id: 'closing',
    kind: 'closing',
    body: CLOSING_BODY,
    cue: true,
  })

  // The cover is its own sheet. An even page count leaves the last sheet
  // alone on the left, so a blank endpaper keeps that last spread a pair.
  if (pages.length % 2 === 0) {
    pages.splice(pages.length - 1, 0, { id: 'endpaper', kind: 'endpaper' })
  }

  let sheet = 0
  pages.forEach((page) => {
    page.number = page.kind === 'cover' ? 0 : ++sheet
  })
  return pages
}

function Answer({ section }) {
  const heading = section.title || section.continued
  return (
    <div className="answer-block">
      {section.title ? (
        <h3 className="book-q font-hand text-rose">{section.title}</h3>
      ) : section.continued ? (
        <div>
          <p className="font-hand text-[1.05rem] leading-none text-rose/65">continued</p>
          <h3 className="book-q mt-1 font-hand text-rose">{section.continued}</h3>
        </div>
      ) : null}
      {section.body ? (
        <p className={`gift-answer text-ink ${heading ? 'mt-2' : ''}`}>{section.body}</p>
      ) : null}
    </div>
  )
}

function Opening({ page }) {
  return (
    <>
      {page.first ? (
        <header className="opening-id">
          <img className="opening-portrait" src="/srishti-cover.jpg" alt="" draggable="false" />
          <div className="min-w-0">
            <p className="font-hand text-[1.15rem] leading-none text-rose/75">for my wife</p>
            <h2 className="book-display font-hand text-ink">Twinkle</h2>
          </div>
        </header>
      ) : (
        <header className="run-head">
          <p className="book-name font-hand text-ink">Twinkle</p>
          <p className="font-hand text-base leading-none text-rose/65">from me</p>
        </header>
      )}
      <div className="answer-block">
        <p className="diary-prose text-ink">{page.body}</p>
      </div>
      {page.last ? (
        <p className="book-sign mt-2 shrink-0 font-hand text-love">— yours, {page.signName}</p>
      ) : null}
    </>
  )
}

function Wall({ page }) {
  return (
    <ul className="wall-grid" style={{ gridTemplateColumns: `repeat(${page.cols}, minmax(0, 1fr))` }}>
      {page.people.map((person) => {
        const photo = photoUrl(facePhotoPath(person.entry))
        return (
          <li key={person.id} className="wall-card">
            <div className="wall-photo" style={{ '--photo': `${page.photoH}px` }}>
              {photo ? (
                <img src={photo} alt="" draggable="false" />
              ) : (
                <span className="font-hand">{person.name.slice(0, 1)}</span>
              )}
            </div>
            <p className="wall-name font-hand text-ink">{person.name}</p>
          </li>
        )
      })}
    </ul>
  )
}

function PersonSheet({ page }) {
  const { person, section, pageInSection, sectionCount, lastOfPerson } = page
  const open = page.kind === 'person-open'
  const together = Boolean(person.entry?.with_photo_path)
  const photo = photoUrl(pagePhotoPath(person.entry))
  return (
    <>
      {open ? (
        <header className="person-banner">
          <div className={`diary-polaroid ${together ? 'is-together' : 'is-face'}`}>
            {photo ? (
              <img src={photo} alt="" draggable="false" />
            ) : (
              <span className="diary-initial font-hand">{person.name.slice(0, 1)}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-hand text-[1.05rem] leading-none text-rose/70">from</p>
            <h2 className="book-display font-hand text-ink">{person.name}</h2>
            {sectionCount > 1 ? (
              <p className="font-hand text-base leading-none text-rose/60">
                {pageInSection} of {sectionCount}
              </p>
            ) : null}
          </div>
        </header>
      ) : (
        <header className="run-head">
          <p className="book-name font-hand text-ink">{person.name}</p>
          {sectionCount > 1 ? (
            <p className="font-hand text-base leading-none text-rose/60">
              {pageInSection} of {sectionCount}
            </p>
          ) : null}
        </header>
      )}
      <Answer section={section} />
      {lastOfPerson ? <p className="book-sign mt-2 shrink-0 font-hand text-rose/75">— for you</p> : null}
    </>
  )
}

function Closing({ page }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
      <p className="font-hand text-[1.15rem] text-rose/70">don’t put us away</p>
      <h2 className="book-display mt-2 font-hand text-ink">We meant it</h2>
      <p className="diary-prose mx-auto mt-4 max-w-[18rem] text-ink-soft">{page.body}</p>
      {page.cue ? <p className="book-sign mt-5 font-hand text-rose/80">then come back out</p> : null}
    </div>
  )
}

function pageClass(page) {
  if (page.kind === 'cover') return ' is-cover'
  if (page.kind === 'person-open') return ' person-open'
  if (page.kind === 'person') return ' person-run'
  return ''
}

function Cover() {
  return (
    <div className="book-cover">
      <img className="book-cover-photo" src="/srishti-cover.jpg" alt="" draggable="false" />
      <h2 className="book-cover-title font-hand text-ink">Twinkle</h2>
      <p className="book-cover-quiet">from all of us</p>
    </div>
  )
}

function Endpaper() {
  return <div className="book-endpaper" aria-hidden="true" />
}

function PageFace({ page }) {
  return (
    <>
      {page.kind === 'cover' && <Cover />}
      {page.kind === 'endpaper' && <Endpaper />}
      {page.kind === 'opening' && <Opening page={page} />}
      {page.kind === 'wall' && <Wall page={page} />}
      {(page.kind === 'person-open' || page.kind === 'person') && <PersonSheet page={page} />}
      {page.kind === 'closing' && <Closing page={page} />}
      {page.kind === 'cover' || page.kind === 'endpaper' ? null : (
        <span className="diary-folio font-hand">{page.number}</span>
      )}
    </>
  )
}

export default function GiftBook({ people = [], onReachEnd }) {
  const reduceMotion = useReducedMotion()
  const rootRef = useRef(null)
  const bookRef = useRef(null)
  const endFired = useRef(false)
  const endTimer = useRef(null)
  const handlers = useRef({})
  const { w, h, spread } = useBookSize(rootRef)
  const { short, tight, roomy } = pageTone(w, h)

  const writers = useMemo(
    () => people.filter((person) => person.role === 'contributor' && person.entry),
    [people],
  )
  const signName = people.find((person) => person.role === 'admin')?.name || 'Shankar'
  const pages = useMemo(() => buildPages(writers, w, h, signName), [writers, w, h, signName])

  const bookKey = `${w}x${h}x${spread ? 'spread' : 'page'}x${pages.length}`
  const [opened, setOpened] = useState(false)
  const [pageIndex, setPageIndex] = useState(0)
  const [boundKey, setBoundKey] = useState(bookKey)
  const [orientation, setOrientation] = useState(spread ? 'landscape' : 'portrait')
  const [flipping, setFlipping] = useState(false)
  const [phase, setPhase] = useState('cover')
  const pageRef = useRef(0)
  const liftStarted = useRef(false)

  const safeStart = Math.min(pageIndex, Math.max(0, pages.length - 1))
  if (boundKey !== bookKey) {
    setBoundKey(bookKey)
    if (safeStart !== pageIndex) setPageIndex(safeStart)
    setOrientation(spread ? 'landscape' : 'portrait')
    setFlipping(false)
    if (safeStart <= 0 && !opened) setPhase('cover')
  }

  const landscape = orientation === 'landscape'
  const onCover = pageIndex <= 0
  const atStart = onCover
  const atEnd = atBookEnd(pageIndex, pages.length, landscape)
  const shownRight = seesPair(pageIndex, pages.length, landscape)
  const leftNo = pages[pageIndex]?.number
  const rightNo = pages[pageIndex + 1]?.number
  const label = onCover
    ? 'Cover'
    : shownRight && rightNo
      ? `${leftNo}–${rightNo}`
      : `${leftNo || pageIndex + 1}`
  const lastNo = pages.reduce((max, page) => Math.max(max, page.number || 0), 0)
  const stageW = spread ? w * 2 : w
  const closed = spread && onCover && phase === 'cover'
  const lifting = spread && phase === 'lifting'

  useEffect(() => {
    pageRef.current = pageIndex
  }, [pageIndex])

  useEffect(() => () => window.clearTimeout(endTimer.current), [])

  const notePage = useCallback(
    (index, mode) => {
      const next = Number(index) || 0
      setPageIndex(next)
      const wide = mode ? mode === 'landscape' : landscape
      const reached = atBookEnd(next, pages.length, wide)
      if (reached && onReachEnd && !endFired.current && pages.length > 1) {
        endFired.current = true
        endTimer.current = window.setTimeout(() => onReachEnd(), 2000)
      }
    },
    [landscape, onReachEnd, pages.length],
  )

  useEffect(() => {
    handlers.current = {
      flip(event) {
        setFlipping(false)
        const next = Number(event?.data) || 0
        if (next > 0) {
          setOpened(true)
          setPhase('open')
          const book = bookRef.current?.pageFlip?.()
          const leaves = book?.getPageCollection?.()?.getPages?.() || []
          for (let i = 1; i < leaves.length; i += 1) {
            if (leaves[i]?.getDensity?.() === 'soft') leaves[i].setDrawingDensity('soft')
          }
        } else {
          setPhase('cover')
        }
        notePage(next, null)
      },
      state(event) {
        const name = event?.data
        const moving = name === 'flipping' || name === 'user_fold'
        setFlipping(moving)
        if (moving && pageRef.current <= 0) setPhase('lifting')
      },
      orientation(event) {
        if (event?.data === 'portrait' || event?.data === 'landscape') setOrientation(event.data)
      },
      init(event) {
        const mode = event?.data?.mode
        if (mode === 'portrait' || mode === 'landscape') setOrientation(mode)
        setPageIndex(Number(event?.data?.page) || 0)
        setFlipping(false)
      },
    }
  }, [notePage])

  const turn = useCallback(
    (dir) => {
      const flip = bookRef.current?.pageFlip?.()
      if (!flip) return
      const index = pageRef.current
      const count = flip.getPageCount?.() ?? pages.length
      const mode = flip.getOrientation?.() || (spread ? 'landscape' : 'portrait')
      const wide = mode === 'landscape'
      const ended = atBookEnd(index, count, wide)
      if (dir > 0 && ended) return
      if (dir < 0 && index <= 0) return
      if (dir > 0 && index <= 0) {
        setPhase('lifting')
        return
      }
      try {
        if (reduceMotion) {
          if (dir > 0) flip.turnToNextPage()
          else flip.turnToPrevPage()
        } else if (dir > 0) flip.flipNext('top')
        else flip.flipPrev('top')
      } catch {
        /* already on the last sheet */
      }
    },
    [pages.length, reduceMotion, spread],
  )

  useEffect(() => {
    if (phase !== 'cover' || opened) return undefined
    const delay = reduceMotion ? 800 : 2600
    const timer = window.setTimeout(() => {
      if (pageRef.current > 0) return
      setPhase('lifting')
    }, delay)
    return () => window.clearTimeout(timer)
  }, [phase, opened, reduceMotion, bookKey])

  useLayoutEffect(() => {
    if (phase === 'cover') liftStarted.current = false
    if (phase !== 'lifting' || liftStarted.current) return
    const flip = bookRef.current?.pageFlip?.()
    if (!flip || (flip.getCurrentPageIndex?.() ?? 0) > 0) return
    if (flip.getState?.() && flip.getState() !== 'read') return
    liftStarted.current = true
    const wide = (flip.getOrientation?.() || (spread ? 'landscape' : 'portrait')) === 'landscape'
    try {
      const cover = flip.getPageCollection?.()?.getPage?.(0)
      if (cover) cover.setDensity(wide ? 'hard' : 'soft')
    } catch {
      /* the cover is not in the book yet */
    }
    try {
      if (reduceMotion) flip.turnToNextPage()
      else flip.flipNext('top')
    } catch {
      /* the cover is already turning */
    }
  }, [phase, reduceMotion, spread])

  useEffect(() => {
    const onKey = (event) => {
      if (event.target instanceof Element && event.target.closest('input, textarea')) return
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        turn(1)
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        turn(-1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [turn])

  return (
    <div
      ref={rootRef}
      className={`book-fit${spread ? ' is-spread' : ' is-single'}${short ? ' is-short' : ''}${tight ? ' is-tight' : ''}${roomy ? ' is-roomy' : ''} relative mx-auto flex w-full max-w-full flex-col items-center select-none`}
    >
      <div
        className={`book-board${spread ? ' is-spread' : ' is-single'}${closed ? ' is-closed' : ''}${lifting ? ' is-lifting' : ''}`}
        style={closed ? { width: w + BOARD_X, overflow: 'hidden' } : undefined}
      >
        <div className="diary-shell" style={{ width: stageW, height: h, marginLeft: closed ? -w : 0 }}>
        {spread && (closed || lifting) ? <div className="book-under" aria-hidden="true" /> : null}
        <HTMLFlipBook
          key={bookKey}
          ref={bookRef}
          className="diary-flip"
          width={w}
          height={h}
          size="fixed"
          minWidth={w}
          maxWidth={w}
          minHeight={h}
          maxHeight={h}
          drawShadow
          flippingTime={reduceMotion ? 1 : 1000}
          usePortrait
          startPage={safeStart}
          startZIndex={2}
          autoSize={false}
          maxShadowOpacity={0.35}
          showCover
          mobileScrollSupport
          clickEventForward
          useMouseEvents
          swipeDistance={40}
          showPageCorners
          disableFlipByClick={false}
          renderOnlyPageLengthChange
          style={{ width: stageW, height: h }}
          onFlip={(event) => handlers.current.flip(event)}
          onChangeState={(event) => handlers.current.state(event)}
          onChangeOrientation={(event) => handlers.current.orientation(event)}
          onInit={(event) => handlers.current.init(event)}
        >
          {pages.map((page) => (
            <div
              key={page.id}
              className={`gift-page book-pad${pageClass(page)}`}
              data-kind={page.kind}
              data-density={page.kind === 'cover' ? 'hard' : 'soft'}
            >
              <PageFace page={page} />
            </div>
          ))}
        </HTMLFlipBook>
        </div>
      </div>

      <div className="book-controls mt-4 flex flex-col items-center">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            className="btn btn-ghost book-nav book-nav-prev h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
            disabled={atStart || flipping}
            onClick={() => turn(-1)}
            aria-label={landscape ? 'Previous pages' : 'Previous page'}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p
            className="min-w-[4.5rem] text-center font-hand text-[1.2rem] text-ink-soft sm:text-[1.35rem]"
            aria-live="polite"
          >
            {onCover ? 'Cover' : `${label} / ${lastNo}`}
          </p>
          <button
            type="button"
            className="btn btn-ghost book-nav book-nav-next h-11 w-11 rounded-full p-0 sm:h-12 sm:w-12 disabled:opacity-30"
            disabled={atEnd || flipping}
            onClick={() => turn(1)}
            aria-label={onCover ? 'Open the book' : landscape ? 'Next pages' : 'Next page'}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 font-hand text-base text-ink-faint">
          {onCover ? 'The cover opens, then the pages turn' : 'Swipe, or use the arrows'}
        </p>
      </div>
    </div>
  )
}
