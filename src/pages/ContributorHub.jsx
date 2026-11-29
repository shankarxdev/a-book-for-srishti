import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, BookOpen, PencilLine, X } from 'lucide-react'
import EntryForm from '../components/EntryForm'
import { photoUrl } from '../lib/store'

const ease = [0.16, 1, 0.3, 1]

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
    <main className="contributor-glow mx-auto min-h-[100dvh] max-w-3xl px-4 py-10 sm:px-6 safe-pad">
      <header className="text-center">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-ink-faint">
          Your contribution
        </p>
        <h1 className="mt-2 font-hand text-5xl text-ink">Hi, {viewer.name}</h1>
        <p className="mx-auto mt-3 max-w-md font-serif text-sm italic leading-relaxed text-ink-soft">
          A few gentle questions, your photo, then you can read what others wrote for her. Srishti’s
          notebook view is different — warmer, fuller, made for her.
        </p>
        {onSignOut && (
          <button type="button" onClick={onSignOut} className="mt-3 font-sans text-[11px] text-ink-faint underline">
            Not you? Sign out
          </button>
        )}
      </header>

      <div className="mt-8 flex justify-center gap-2">
        <button
          type="button"
          className={`btn ${tab === 'mine' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('mine')}
        >
          <PencilLine className="h-4 w-4" />
          {viewer.entry ? 'My page' : 'Write my page'}
        </button>
        <button
          type="button"
          className={`btn ${tab === 'others' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('others')}
          disabled={needsWrite}
          title={needsWrite ? 'Write your page first' : undefined}
        >
          <BookOpen className="h-4 w-4" />
          What others wrote
        </button>
      </div>

      {needsWrite && tab === 'others' && (
        <p className="mt-4 text-center font-serif text-sm italic text-blush">
          Place your page in the book first — then you can read the others.
        </p>
      )}

      <div className="mt-8">
        <AnimatePresence mode="wait">
          {tab === 'mine' ? (
            <motion.div
              key="mine"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease }}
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
              transition={{ duration: 0.45, ease }}
            >
              {others.length === 0 ? (
                <p className="paper-sheet rounded-3xl p-8 text-center font-serif italic text-ink-soft">
                  No other pages yet. Check back soon.
                </p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {others.map((p, i) => {
                    const photo = photoUrl(p.entry?.photo_path)
                    return (
                      <motion.li
                        key={p.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06, duration: 0.45, ease }}
                      >
                        <button
                          type="button"
                          onClick={() => setActive(p)}
                          className="group w-full rounded-3xl border border-ink/10 bg-white/60 p-4 text-left shadow-[0_12px_36px_rgb(42_35_28/0.07)] transition hover:-translate-y-0.5 hover:border-blush/30 hover:shadow-[0_18px_40px_rgb(42_35_28/0.12)]"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-14 overflow-hidden rounded-full bg-paper-2">
                              {photo ? (
                                <img src={photo} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center font-hand text-2xl text-ink-faint">
                                  {p.name.slice(0, 1)}
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-hand text-2xl leading-none text-ink group-hover:text-blush">
                                {p.name}
                              </p>
                              <p className="mt-1 font-serif text-xs italic text-ink-faint">
                                {p.entry?.relation_note || 'Read their page'}
                              </p>
                            </div>
                          </div>
                          <p className="mt-3 line-clamp-3 font-serif text-sm leading-relaxed text-ink-soft">
                            {p.entry?.body}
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
            onClick={() => setActive(null)}
          >
            <motion.article
              className="paper-sheet max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-[1.75rem] p-6 sm:p-8"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ duration: 0.4, ease }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 overflow-hidden rounded-full bg-paper-2">
                    {photoUrl(active.entry?.photo_path) ? (
                      <img
                        src={photoUrl(active.entry.photo_path)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div>
                    <h2 className="font-hand text-4xl text-ink">{active.name}</h2>
                    <p className="font-serif text-sm italic text-ink-soft">
                      {active.entry?.relation_note}
                    </p>
                  </div>
                </div>
                <button type="button" className="btn btn-ghost p-2" onClick={() => setActive(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="ink-rule my-5" />
              <p className="whitespace-pre-wrap font-serif text-[15px] leading-[1.8] text-ink">
                {active.entry?.body}
              </p>
              <button type="button" className="btn btn-ghost mt-6" onClick={() => setActive(null)}>
                <ArrowLeft className="h-4 w-4" /> Back to list
              </button>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}
