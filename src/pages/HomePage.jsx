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
import { resetDemo } from '../lib/demo'
import ContributorHub from './ContributorHub'

const ease = [0.16, 1, 0.3, 1]
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || name

/**
 * Contributor entry only — name gate.
 * Srishti uses /for-you (never this flow).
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
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#f6eee4]">
        <p className="font-hand text-3xl text-ink-soft">One moment…</p>
      </main>
    )
  }

  if (phase === 'app' && viewer) {
    return <ContributorHub viewer={viewer} people={people} onRefresh={reloadViewer} onSignOut={signOut} />
  }

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 py-14 sm:py-16">
      <div className="contributor-glow pointer-events-none absolute inset-0" />

      <div className="relative z-10 w-full max-w-md">
        <AnimatePresence mode="wait">
          {phase === 'ask' && (
            <motion.div
              key="ask"
              className="text-center"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.7, ease }}
            >
              <motion.div
                className="mx-auto mb-7 h-16 w-16 rounded-full bg-gradient-to-br from-blush/25 to-sage/20 shadow-[0_12px_40px_rgb(196_120_106/0.2)] ring-1 ring-blush/20"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.8, ease }}
              />
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.38em] text-ink-faint">
                For family & friends
              </p>
              <h1 className="mt-3 font-hand text-5xl text-ink sm:text-6xl">Leave a page</h1>
              <p className="mt-3 font-serif text-[15px] italic leading-relaxed text-ink-soft sm:text-base">
                Type your name to open your invitation. This keepsake is private — only invited
                people can write.
              </p>

              <form onSubmit={onSubmitName} className="mt-8 space-y-4 text-left">
                <label className="block space-y-2">
                  <span className="label">What is your name?</span>
                  <input
                    className="field text-center font-hand text-2xl sm:text-3xl"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Dishaani"
                    autoComplete="name"
                    required
                    autoFocus
                  />
                </label>
                <button type="submit" className="btn btn-primary w-full py-3.5 text-[15px]">
                  Continue
                </button>
              </form>

              {isDemo && (
                <div className="mt-8 space-y-2 rounded-2xl border border-ink/8 bg-white/45 px-4 py-3 text-left backdrop-blur-sm">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">
                    Demo
                  </p>
                  <p className="font-serif text-xs leading-relaxed text-ink-soft">
                    Try <strong>Dishaani</strong>, <strong>Rohit</strong>, <strong>Srijoni</strong>,{' '}
                    <strong>সঞ্চারিণা</strong>, or <strong>শঙ্কর</strong>.
                  </p>
                  <p className="font-serif text-xs text-ink-faint">
                    Srishti’s gift opens separately at{' '}
                    <Link className="text-blush underline-offset-2 hover:underline" to="/for-you">
                      /for-you
                    </Link>
                    {' · '}
                    <Link className="underline-offset-2 hover:underline" to="/admin">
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
              className="paper-sheet rounded-[1.75rem] p-7 text-center sm:p-8"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease }}
            >
              <p className="font-hand text-4xl text-ink">We’re sorry</p>
              <p className="mt-4 font-serif text-[15px] italic leading-relaxed text-ink-soft">
                We couldn’t find <span className="text-ink">{nameInput.trim() || 'that name'}</span> on
                this notebook’s guest list. Only people Shankar invited can leave a page here.
              </p>
              <p className="mt-3 font-serif text-sm italic text-ink-faint">
                If this feels like a mistake, message him — he’ll add you with care.
              </p>
              <button
                type="button"
                className="btn btn-ghost mt-8"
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
              className="text-center"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, filter: 'blur(8px)' }}
              transition={{ duration: 0.8, ease }}
            >
              <motion.p
                className="font-sans text-[10px] font-semibold uppercase tracking-[0.35em] text-ink-faint"
                initial={{ opacity: 0, letterSpacing: '0.65em' }}
                animate={{ opacity: 1, letterSpacing: '0.35em' }}
                transition={{ duration: 1, ease }}
              >
                Welcome
              </motion.p>
              <motion.h1
                className="mt-4 font-hand text-5xl text-ink sm:text-6xl"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.85, ease }}
              >
                Welcome, {firstName(viewer.name)}
              </motion.h1>
              <motion.p
                className="mx-auto mt-4 max-w-sm font-serif text-[15px] italic leading-relaxed text-ink-soft"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35 }}
              >
                A few gentle questions and your photo — then you can read what others wrote for
                Srishti.
              </motion.p>
              <motion.button
                type="button"
                className="btn btn-primary mt-9 px-8 py-3.5"
                onClick={() => setPhase('app')}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 }}
              >
                Begin
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
