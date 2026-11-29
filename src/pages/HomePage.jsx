import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  findByName,
  forgetViewer,
  getRememberedViewer,
  listBook,
  rememberViewer,
} from '../lib/store'
import { isDemo } from '../lib/supabase'
import Atmosphere from '../components/Atmosphere'
import ContributorHub from './ContributorHub'

const ease = [0.22, 1, 0.36, 1]
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || name

/**
 * Contributor entry only — name gate at /write.
 * Srishti uses / (never this flow).
 */
export default function HomePage() {
  const [phase, setPhase] = useState('loading')
  const [nameInput, setNameInput] = useState('')
  const [viewer, setViewer] = useState(null)
  const [people, setPeople] = useState([])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const book = await listBook()
        if (cancelled) return
        setPeople(book)
        const remembered = await getRememberedViewer()
        if (remembered && remembered.role !== 'srishti') {
          const fresh = book.find((p) => p.id === remembered.id)
          if (fresh) {
            setViewer(fresh)
            setPhase('app')
            return
          }
          forgetViewer()
        }
        setPhase('ask')
      } catch {
        if (!cancelled) setPhase('ask')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const onSubmitName = async (e) => {
    e.preventDefault()
    const person = await findByName(nameInput)
    if (!person || person.role === 'srishti') {
      // Srishti shouldn't enter via name — keep gift link private
      setPhase('denied')
      return
    }
    const book = await listBook()
    const fresh = book.find((p) => p.id === person.id) || person
    setPeople(book)
    setViewer(fresh)
    rememberViewer(fresh)
    setPhase('welcome')
  }

  const signOut = () => {
    forgetViewer()
    setViewer(null)
    setNameInput('')
    setPhase('ask')
  }

  const reloadViewer = async () => {
    const book = await listBook()
    setPeople(book)
    if (viewer) {
      const fresh = book.find((p) => p.id === viewer.id)
      if (fresh) setViewer(fresh)
    }
  }

  if (phase === 'loading') {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 sm:px-8">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere intensity="light" mood="warm" />
        </div>
        <p className="status-line soft-wait relative z-10 font-hand text-ink-soft">One second…</p>
      </main>
    )
  }

  if (phase === 'app' && viewer) {
    return <ContributorHub viewer={viewer} people={people} onRefresh={reloadViewer} onSignOut={signOut} />
  }

  return (
    <main className="gate-room relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 py-8 sm:px-8">
      <div className="pointer-events-none absolute inset-0">
        <Atmosphere intensity="light" mood="warm" />
      </div>

      <div className="relative z-10 w-full max-w-[38rem]">
        <AnimatePresence mode="wait">
          {phase === 'ask' && (
            <motion.div
              key="ask"
              className="gate-panel text-center"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.72, ease }}
            >
              <p className="gate-kicker font-hand text-rose/70">for the people who love her</p>
              <h1 className="display-title mt-3 font-hand text-ink">Write her something</h1>
              <p className="quiet-copy mx-auto mt-4 font-serif italic text-ink-soft">
                Type your name. Shankar only opened this door for you. Twinkle never sees this page.
              </p>

              <form onSubmit={onSubmitName} className="gate-form mx-auto mt-7 max-w-sm space-y-3.5 text-left">
                <label className="block space-y-2">
                  <span className="label">Your name</span>
                  <input
                    className="field gate-name text-center font-hand"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Dishaani"
                    autoComplete="name"
                    required
                    autoFocus
                  />
                </label>
                <button type="submit" className="btn btn-primary gate-cta">
                  That’s me
                </button>
              </form>

              {isDemo && (
                <div className="mx-auto mt-6 max-w-md space-y-2 rounded-2xl border border-ink/8 bg-white/45 px-4 py-3 text-left backdrop-blur-sm">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">
                    Demo
                  </p>
                  <p className="font-serif text-xs leading-relaxed text-ink-soft">
                    Try <strong>Dishani</strong>, <strong>Srijani</strong>, <strong>Sancharina</strong>, or{' '}
                    <strong>Shankar</strong>.
                  </p>
                  <p className="font-serif text-xs text-ink-faint">
                    Twinkle’s gift opens separately at{' '}
                    <Link className="ink-link text-blush" to="/">
                      /
                    </Link>
                    {' · '}
                    <Link className="ink-link" to="/admin">
                      Admin
                    </Link>
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {phase === 'denied' && (
            <motion.div
              key="denied"
              className="gate-denied paper-sheet rounded-[1.75rem] p-7 text-center sm:p-8"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.62, ease }}
            >
              <p className="panel-title font-hand text-ink">I don’t have that name</p>
              <p className="quiet-copy mx-auto mt-4 font-serif italic text-ink-soft">
                <span className="text-ink">{nameInput.trim() || 'That name'}</span> isn’t on the list
                Shankar made. Only the people he asked can write in here.
              </p>
              <p className="mt-3 font-serif text-base italic text-ink-faint">
                If he forgot you, tell him. He’ll add you.
              </p>
              <button
                type="button"
                className="btn btn-ghost gate-cta mt-6"
                onClick={() => {
                  setPhase('ask')
                  setNameInput('')
                }}
              >
                Try another name
              </button>
            </motion.div>
          )}

          {phase === 'welcome' && viewer && (
            <motion.div
              key="welcome"
              className="gate-panel text-center"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, filter: 'blur(3px)' }}
              transition={{ duration: 0.8, ease }}
            >
              <motion.p
                className="gate-kicker font-hand text-rose/70"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, ease }}
              >
                there you are
              </motion.p>
              <motion.h1
                className="display-title mt-3 font-hand text-ink"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.85, ease }}
              >
                {firstName(viewer.name)}
              </motion.h1>
              <motion.p
                className="quiet-copy mx-auto mt-4 font-serif italic text-ink-soft"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.7, ease }}
              >
                A photo, a few true things, then you can read what the others wrote. Her book is a
                different door. This one is yours.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'tween', delay: 0.55, duration: 0.7, ease }}
              >
                <button type="button" className="btn btn-primary gate-cta mt-7" onClick={() => setPhase('app')}>
                  I’ll write
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
