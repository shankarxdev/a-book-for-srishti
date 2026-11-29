import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, BookOpen, PencilLine, X } from 'lucide-react'
import Atmosphere from '../components/Atmosphere'
import EntryForm from '../components/EntryForm'
import { displayLetter, facePhotoPath, photoUrl, relationToHer } from '../lib/store'

const ease = [0.22, 1, 0.36, 1]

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

  return (
    <main className="hub-room relative min-h-[100dvh]">
      <div className="pointer-events-none absolute inset-0">
        <Atmosphere intensity="light" mood="warm" />
      </div>
      <div className="hub-frame relative z-10 mx-auto flex min-h-[100dvh] max-w-3xl flex-col py-8 safe-pad">
      <header className="hub-head shrink-0 text-center">
        <p className="font-hand text-[1.15rem] text-rose/70">for Twinkle</p>
        <h1 className="font-hand text-ink">{viewer.name}</h1>
        <p className="hub-intro mx-auto font-serif italic text-ink-soft">
          Tell her something true. Your face for her wall, a photo of you with her, and as many
          photos of her as you want. Then a few things about her. After that you can read the others.
          She never sees this side.
        </p>
        {onSignOut && (
          <button type="button" onClick={onSignOut} className="ink-link mt-2 font-sans text-[13px] text-ink-faint">
            Not you? Sign out
          </button>
        )}
      </header>

      <div className="hub-tabs mt-5 flex shrink-0 justify-center gap-2">
        <button
          type="button"
          className={`btn ${tab === 'mine' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('mine')}
        >
          <PencilLine className="h-4 w-4" />
          {viewer.entry ? 'My page' : 'Write mine'}
        </button>
        <button
          type="button"
          className={`btn ${tab === 'others' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('others')}
          disabled={needsWrite}
          title={needsWrite ? 'Write your page first' : undefined}
        >
          <BookOpen className="h-4 w-4" />
          What they wrote
        </button>
      </div>

      {needsWrite && tab === 'others' && (
        <p className="mt-3 text-center font-serif text-base italic text-blush">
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
                  await onRefresh()
                  setTab('others')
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
                <p className="paper-sheet rounded-3xl p-6 text-center font-serif text-base italic leading-relaxed text-ink-soft">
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
                          className="note-card group w-full p-3.5 text-left"
                          style={{ '--tilt': `${tilt}deg` }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-16 w-14 shrink-0 rotate-[-3deg] overflow-hidden bg-white p-1 pb-3 shadow-[0_8px_16px_rgb(42_35_28/0.12)]">
                              {photo ? (
                                <img src={photo} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-paper-2 font-hand text-2xl text-ink-faint">
                                  {p.name.slice(0, 1)}
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-hand text-[1.45rem] leading-none text-ink transition-colors group-hover:text-love">
                                {p.name}
                              </p>
                              <p className="mt-1 truncate font-letter text-sm text-ink-faint">
                                {relationToHer(p.entry) || 'Read their page'}
                              </p>
                            </div>
                          </div>
                          <p className="mt-2 line-clamp-3 font-serif text-base italic leading-relaxed text-ink-soft">
                            {displayLetter(p.entry)}
                          </p>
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
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-4 backdrop-blur-sm sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'tween', duration: 0.66, ease }}
            onClick={() => setActive(null)}
          >
            <motion.article
              className="paper-sheet max-h-[85dvh] w-full max-w-[38rem] overflow-y-auto rounded-[1.75rem] p-5 sm:p-7"
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 18, opacity: 0 }}
              transition={{ type: 'tween', duration: 0.7, ease }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 overflow-hidden rounded-full bg-paper-2">
                    {photoUrl(facePhotoPath(active.entry)) ? (
                      <img
                        src={photoUrl(facePhotoPath(active.entry))}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div>
                    <h2 className="font-hand text-[1.85rem] leading-[1.05] text-ink sm:text-[2.05rem]">{active.name}</h2>
                    <p className="font-serif text-base italic text-ink-soft">
                      {relationToHer(active.entry)}
                    </p>
                  </div>
                </div>
                <button type="button" className="btn btn-ghost p-2" onClick={() => setActive(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="ink-rule my-4" />
              <p className="whitespace-pre-wrap font-serif text-base leading-[1.65] text-ink">
                {displayLetter(active.entry)}
              </p>
              <button type="button" className="btn btn-ghost mt-5" onClick={() => setActive(null)}>
                <ArrowLeft className="h-4 w-4" /> Back to list
              </button>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </main>
  )
}
