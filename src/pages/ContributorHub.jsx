import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, BookOpen, PencilLine, X } from 'lucide-react'
import Atmosphere from '../components/Atmosphere'
import EntryForm from '../components/EntryForm'
import {
  displayLetter,
  entryAnswerSections,
  facePhotoPath,
  pagePhotoPath,
  photoUrl,
  relationToHer,
  splitLetterSections,
} from '../lib/store'

const ease = [0.22, 1, 0.36, 1]

function letterSections(entry) {
  const fromColumns = entryAnswerSections(entry)
  if (fromColumns?.length) return fromColumns
  const legacy = splitLetterSections(entry?.body || '')
  if (legacy?.length) return legacy.filter((section) => section.body)
  const body = String(entry?.body || '').trim()
  return body ? [{ key: 'body', title: '', body }] : []
}

const JOY_STRIP_COLORS = [
  'rgb(232 58 79 / 0.88)',
  'rgb(255 92 110 / 0.9)',
  'rgb(255 138 152 / 0.92)',
  'rgb(255 179 189 / 0.95)',
  'rgb(255 216 223 / 0.96)',
  'rgb(255 248 249 / 0.98)',
]

const JOY_PAPER_COLORS = [
  'rgb(255 238 241 / 0.96)',
  'rgb(255 216 223 / 0.94)',
  'rgb(255 179 189 / 0.9)',
  'rgb(255 200 208 / 0.92)',
]

function JoyBlast({ show }) {
  if (!show) return null

  const bits = Array.from({ length: 46 }, (_, i) => {
    // Party-popper: shoot from center, bias upward, then fall.
    const angle = ((i * 47) % 360) * (Math.PI / 180)
    const upBias = -0.72
    const reach = 72 + (i % 8) * 22 + (i % 5) * 10
    const dx = Math.cos(angle) * reach * (0.78 + (i % 4) * 0.1)
    const dy = Math.sin(angle) * reach * 0.48 + upBias * reach
    const kind =
      i % 9 === 0 || i % 9 === 5
        ? 'heart'
        : i % 3 === 0 || i % 3 === 1
          ? 'strip'
          : 'paper'
    const size =
      kind === 'strip'
        ? 0.55 + (i % 5) * 0.1
        : kind === 'heart'
          ? 0.72 + (i % 4) * 0.1
          : 0.62 + (i % 5) * 0.11
    const spin = (i % 2 === 0 ? 1 : -1) * (120 + (i % 7) * 55)
    const fall = 140 + (i % 6) * 36 + (i % 4) * 18
    const color =
      kind === 'strip'
        ? JOY_STRIP_COLORS[i % JOY_STRIP_COLORS.length]
        : kind === 'paper'
          ? JOY_PAPER_COLORS[i % JOY_PAPER_COLORS.length]
          : undefined

    return {
      i,
      kind,
      size,
      dx,
      dy,
      spin,
      fall,
      color,
      delay: (i % 10) * 0.018,
      duration: 2.15 + (i % 5) * 0.08,
    }
  })

  return (
    <div className="joy-blast" aria-hidden="true">
      <div className="joy-blast-glow" />
      <div className="joy-blast-glow joy-blast-glow-soft" />
      {bits.map((bit) => (
        <span
          key={bit.i}
          className={`joy-bit joy-bit-${bit.kind}`}
          style={{
            animationDelay: `${bit.delay}s`,
            animationDuration: `${bit.duration}s`,
            '--dx': `${bit.dx}px`,
            '--dy': `${bit.dy}px`,
            '--fall': `${bit.fall}px`,
            '--spin': `${bit.spin}deg`,
            '--size': `${bit.size}rem`,
            ...(bit.color ? { '--bit-color': bit.color } : null),
          }}
        />
      ))}
    </div>
  )
}

/**
 * Contributor (and Shankar-as-writer) experience —
 * clear: My page | What others wrote. Not Srishti's gift ceremony.
 */
export default function ContributorHub({ viewer, people, onRefresh, onSignOut }) {
  const others = useMemo(
    () =>
      people.filter(
        (p) => p.role === 'contributor' && p.id !== viewer.id && p.entry,
      ),
    [people, viewer.id],
  )

  const needsWrite = !viewer.entry
  const [tab, setTab] = useState(needsWrite ? 'mine' : 'others')
  const [active, setActive] = useState(null)
  const [joy, setJoy] = useState(false)

  const celebrate = () => {
    setJoy(true)
    window.setTimeout(() => setJoy(false), 2400)
  }

  return (
    <main className="hub-room relative min-h-[100dvh]">
      <div className="pointer-events-none absolute inset-0">
        <Atmosphere intensity="light" mood="warm" quiet />
      </div>
      <JoyBlast show={joy} />
      <div className="hub-frame relative z-10 mx-auto flex min-h-[100dvh] max-w-3xl flex-col py-8 safe-pad">
      <header className="hub-head shrink-0 text-center">
        <p className="hub-kicker font-hand text-rose/70">for Twinkle</p>
        <h1 className="font-hand text-ink">{viewer.name}</h1>
        <p className="hub-intro mx-auto font-serif italic text-ink-soft">
          Tell her something true. Your face for her wall, a photo of you with her, and as many
          photos of her as you want. Then a few things about her. After that you can read the others.
          She never sees this side.
        </p>
        {onSignOut && (
          <button type="button" onClick={onSignOut} className="hub-signout">
            Not you? Sign out
          </button>
        )}
      </header>

      <div className="hub-tabs mt-5 flex shrink-0 justify-center gap-2" role="tablist" aria-label="Your pages">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'mine'}
          className={`btn hub-tab ${tab === 'mine' ? 'btn-primary is-active' : 'btn-ghost'}`}
          onClick={() => setTab('mine')}
        >
          <PencilLine className="h-3.5 w-3.5" />
          {viewer.entry ? 'My page' : 'Write mine'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'others'}
          className={`btn hub-tab ${tab === 'others' ? 'btn-primary is-active' : 'btn-ghost'}`}
          onClick={() => setTab('others')}
          disabled={needsWrite}
          title={needsWrite ? 'Write your page first' : undefined}
        >
          <BookOpen className="h-3.5 w-3.5" />
          What they wrote
        </button>
      </div>

      {needsWrite && tab === 'others' && (
        <p className="hub-lock-note mt-3 text-center font-serif text-base italic text-blush">
          Write yours first. Then the rest of the book opens.
        </p>
      )}

      <div className="hub-body mt-5">
        <AnimatePresence mode="wait">
          {tab === 'mine' ? (
            <motion.div
              key="mine"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'tween', duration: 0.66, ease }}
            >
              <EntryForm
                person={viewer}
                onSaved={async () => {
                  celebrate()
                  await onRefresh()
                  window.setTimeout(() => setTab('others'), 1100)
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="others"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'tween', duration: 0.66, ease }}
            >
              {others.length === 0 ? (
                <p className="hub-empty paper-sheet rounded-[1.55rem] p-6 text-center font-serif text-base italic leading-relaxed text-ink-soft">
                  Nobody else has written yet. Give them a day.
                </p>
              ) : (
                <ul className="hub-notes grid gap-4 sm:grid-cols-2">
                  {others.map((p, i) => {
                    const photo = photoUrl(facePhotoPath(p.entry))
                    const tilt = i % 2 === 0 ? -0.7 : 0.8
                    return (
                      <motion.li
                        key={p.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ type: 'tween', delay: i * 0.06, duration: 0.66, ease }}
                      >
                        <button
                          type="button"
                          onClick={() => setActive(p)}
                          className="note-card group w-full text-left"
                          style={{ '--tilt': `${tilt}deg` }}
                        >
                          <div className="note-card-body">
                            <div className="flex items-start gap-3">
                              <div className="note-polaroid shrink-0">
                                {photo ? (
                                  <img src={photo} alt="" />
                                ) : (
                                  <div className="note-polaroid-empty font-hand text-2xl text-ink-faint">
                                    {p.name.slice(0, 1)}
                                  </div>
                                )}
                              </div>
                              <div className="note-card-meta min-w-0 flex-1">
                                <p className="note-name font-hand text-ink transition-colors group-hover:text-love">
                                  {p.name}
                                </p>
                                <p className="note-relation font-letter text-sm text-ink-faint">
                                  {relationToHer(p.entry) || 'Read their page'}
                                </p>
                              </div>
                            </div>
                            <p className="note-excerpt line-clamp-3 font-serif text-[0.95rem] italic leading-relaxed text-ink-soft">
                              {displayLetter(p.entry)}
                            </p>
                          </div>
                        </button>
                      </motion.li>
                    )
                  })}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            className="letter-scrim fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'tween', duration: 0.5, ease }}
            onClick={() => setActive(null)}
          >
            <motion.article
              className="letter-sheet max-h-[88dvh] w-full max-w-[36rem] overflow-y-auto"
              initial={{ y: 28, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 18, opacity: 0 }}
              transition={{ type: 'tween', duration: 0.62, ease }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="letter-close"
                onClick={() => setActive(null)}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <header className="letter-head">
                <div className="letter-portrait">
                  {photoUrl(pagePhotoPath(active.entry) || facePhotoPath(active.entry)) ? (
                    <img
                      src={photoUrl(pagePhotoPath(active.entry) || facePhotoPath(active.entry))}
                      alt=""
                    />
                  ) : (
                    <span className="font-hand text-3xl text-ink-faint">{active.name.slice(0, 1)}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-hand text-[1.05rem] text-rose/70">from</p>
                  <h2 className="letter-name font-hand text-ink">{active.name}</h2>
                  {relationToHer(active.entry) ? (
                    <p className="mt-0.5 font-serif text-[0.95rem] italic text-ink-soft">
                      {relationToHer(active.entry)}
                    </p>
                  ) : null}
                </div>
              </header>

              <div className="letter-body">
                {letterSections(active.entry).map((section, index) => (
                  <motion.section
                    key={section.key || section.title || index}
                    className="letter-passage"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'tween', delay: 0.08 + index * 0.06, duration: 0.55, ease }}
                  >
                    {section.title ? (
                      <h3 className="letter-passage-title font-hand">{section.title}</h3>
                    ) : null}
                    <p className="letter-passage-text whitespace-pre-wrap">{section.body}</p>
                  </motion.section>
                ))}
              </div>

              <button type="button" className="btn hub-tab btn-ghost mt-5" onClick={() => setActive(null)}>
                <ArrowLeft className="h-3.5 w-3.5" /> Back to list
              </button>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </main>
  )
}
