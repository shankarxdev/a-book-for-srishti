import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Atmosphere from '../components/Atmosphere'
import GiftBook from '../components/GiftBook'
import LottieHeart from '../components/LottieHeart'
import SoftDivider from '../components/SoftDivider'
import { photoUrl } from '../lib/store'

const ease = [0.16, 1, 0.3, 1]

const ACTS = ['arrive', 'hello', 'why', 'faces', 'dedication', 'howto', 'book', 'epilogue']

const ACT_LABELS = {
  arrive: 'quiet',
  hello: 'you',
  why: 'why',
  faces: 'faces',
  dedication: 'us',
  howto: 'how',
  epilogue: 'always',
}

function Heart({ style, className = '' }) {
  return (
    <span className={`heart-float ${className}`} style={style}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s-6.7-4.35-9.33-8.1C.8 10.1 1.2 6.8 3.7 5.2c2-1.3 4.5-.6 5.8 1.2C10.8 4.6 13.3 3.9 15.3 5.2c2.5 1.6 2.9 4.9 1.03 7.7C18.7 16.65 12 21 12 21z" />
      </svg>
    </span>
  )
}

function Shell({ children, className = '', reduceMotion }) {
  return (
    <motion.div
      className={`relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-16 text-center safe-pad sm:px-8 sm:py-20 ${className}`}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14, filter: 'blur(3px)' }}
      transition={{ duration: reduceMotion ? 0.22 : 0.7, ease }}
    >
      {children}
    </motion.div>
  )
}

function FadeIn({ children, delay = 0, className = '', reduceMotion }) {
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: reduceMotion ? 0.2 : 0.75, ease }}
    >
      {children}
    </motion.div>
  )
}

function Continue({ onClick, children = 'Continue', hint, delay = 0.7 }) {
  return (
    <motion.div
      className="mt-10 flex flex-col items-center sm:mt-12"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.7, ease }}
    >
      <motion.button
        type="button"
        className="btn btn-love relative gap-2 px-9 py-3.5"
        onClick={onClick}
        whileHover={{ y: -3, scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      >
        <span className="pointer-events-none absolute -left-3 -top-3 h-9 w-9 opacity-90">
          <LottieHeart variant="beat" className="h-full w-full" />
        </span>
        {children}
      </motion.button>
      {hint && (
        <motion.p
          className="mt-3 font-hand text-lg text-rose/70"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.25, duration: 0.5 }}
        >
          {hint}
        </motion.p>
      )}
    </motion.div>
  )
}

function Progress({ act }) {
  const visible = ACTS.filter((a) => a !== 'book')
  const i = visible.indexOf(act === 'book' ? 'howto' : act)
  if (act === 'book' || i < 0) return null
  const fill = (i + 1) / visible.length

  return (
    <motion.div
      className="pointer-events-none absolute left-1/2 top-5 z-20 w-[min(220px,70vw)] -translate-x-1/2 sm:top-8"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease }}
    >
      <div className="h-[2px] overflow-hidden rounded-full bg-rose/15">
        <motion.div
          className="gift-progress-fill h-full origin-left rounded-full bg-gradient-to-r from-rose/60 via-love to-rose"
          animate={{ scaleX: fill }}
          transition={{ duration: 0.55, ease }}
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={act}
          className="mt-2 text-center font-hand text-sm tracking-wide text-rose/65"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.35 }}
        >
          {ACT_LABELS[act] || ''}
        </motion.p>
      </AnimatePresence>
    </motion.div>
  )
}

/**
 * Long-form gift journey for Srishti — paced scenes, then the notebook, then an epilogue.
 * Opened via /for-you
 */
export default function SrishtiGiftPage({ people }) {
  const [act, setAct] = useState('arrive')
  const reduceMotion = useReducedMotion()

  const writers = useMemo(
    () => people.filter((p) => p.role === 'contributor' && p.entry),
    [people],
  )
  const husband = useMemo(() => people.find((p) => p.role === 'admin') || null, [people])
  const next = () => {
    const i = ACTS.indexOf(act)
    setAct(ACTS[Math.min(ACTS.length - 1, i + 1)])
  }

  const openBook = () => setAct('book')

  return (
    <main className="gift-room relative min-h-[100dvh] overflow-x-hidden overflow-y-auto">
      <div className="pointer-events-none fixed inset-0 z-0">
        <Atmosphere />
      </div>
      <Progress act={act} />

      <AnimatePresence mode="wait">
        {act === 'arrive' && (
          <Shell key="arrive" reduceMotion={reduceMotion}>
            {!reduceMotion && (
              <div className="pointer-events-none absolute right-[8%] top-[18%] h-24 w-24 opacity-90 sm:h-32 sm:w-32">
                <LottieHeart variant="float" className="h-full w-full" />
              </div>
            )}
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-love/70">slow down for a moment</p>
            </FadeIn>
            <FadeIn delay={0.35} reduceMotion={reduceMotion}>
              <h1 className="mt-8 max-w-lg font-hand text-5xl leading-tight text-ink sm:text-7xl">
                This is not a website.
                <br />
                <span className="ink-underline text-love">It is a quiet room.</span>
              </h1>
            </FadeIn>
            <FadeIn delay={0.85} reduceMotion={reduceMotion}>
              <p className="mt-6 max-w-md font-serif text-base italic leading-relaxed text-ink-soft sm:text-lg">
                Made for evenings when Canada feels far, and you want to hear home again.
              </p>
            </FadeIn>
            <Continue onClick={next} hint="no rush — take your time" delay={1.15}>
              I’m ready
            </Continue>
          </Shell>
        )}

        {act === 'hello' && (
          <Shell key="hello" reduceMotion={reduceMotion}>
            <motion.div
              className="relative mb-8"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 1.1, ease }}
            >
              <div className="portrait-halo absolute -inset-6 rounded-full bg-love/35 blur-3xl" />
              {!reduceMotion && (
                <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 sm:-right-14 sm:-top-14 sm:h-36 sm:w-36">
                  <LottieHeart variant="float" className="h-full w-full" />
                </div>
              )}
              <img
                src="/srishti-cover.jpg"
                alt=""
                className="relative h-36 w-36 rounded-[2rem] object-cover shadow-[0_28px_70px_rgb(232_58_79/0.32)] ring-[5px] ring-white/90 sm:h-44 sm:w-44"
              />
              {!reduceMotion && (
                <>
                  <Heart style={{ left: '8%', top: '10%', animationDelay: '0.2s', '--hx': '-12px' }} />
                  <Heart style={{ right: '4%', top: '18%', animationDelay: '1.1s', '--hx': '14px' }} />
                  <Heart style={{ left: '18%', bottom: '6%', animationDelay: '2s', '--hx': '-6px' }} />
                  <Heart style={{ right: '12%', bottom: '12%', animationDelay: '2.8s', '--hx': '10px' }} />
                </>
              )}
            </motion.div>
            <FadeIn delay={0.25} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-rose/70">
                for you, always
              </p>
            </FadeIn>
            <FadeIn delay={0.4} reduceMotion={reduceMotion}>
              <h1 className="mt-4 font-hand text-6xl text-ink sm:text-8xl">Srishti</h1>
            </FadeIn>
            <FadeIn delay={0.75} reduceMotion={reduceMotion}>
              <p className="mt-5 max-w-md font-serif text-base italic leading-relaxed text-ink-soft sm:text-lg">
                The people who love you gathered words and photographs — so you can carry them across
                the ocean.
              </p>
            </FadeIn>
            <Continue onClick={next} delay={1.05}>
              Tell me more
            </Continue>
          </Shell>
        )}

        {act === 'why' && (
          <Shell key="why" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-rose/70">
                why this exists
              </p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="mt-4 max-w-xl font-hand text-4xl leading-snug text-ink sm:text-6xl">
                Because chat messages fade.
                <br />
                <span className="ink-underline text-love">Love shouldn’t.</span>
              </h2>
            </FadeIn>
            <div className="mt-8 max-w-lg space-y-5 text-left font-serif text-[15px] italic leading-relaxed text-ink-soft sm:text-base">
              <FadeIn delay={0.45} reduceMotion={reduceMotion}>
                <p>
                  Before you leave India, your people wanted to leave something lasting — not a
                  scroll of texts, but a notebook you can reopen on any quiet morning.
                </p>
              </FadeIn>
              <FadeIn delay={0.7} reduceMotion={reduceMotion}>
                <SoftDivider className="my-2" />
              </FadeIn>
              <FadeIn delay={0.85} reduceMotion={reduceMotion}>
                <p>
                  Each page answers gentle questions: what they learned from you, a memory they keep,
                  and what they want you to carry into Canada.
                </p>
              </FadeIn>
            </div>
            <Continue onClick={next} delay={1.15}>
              Who wrote for me?
            </Continue>
          </Shell>
        )}

        {act === 'faces' && (
          <Shell
            key="faces"
            className="justify-start pt-20 sm:justify-center sm:pt-16"
            reduceMotion={reduceMotion}
          >
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-rose/70">your people</p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="mt-3 font-hand text-4xl text-ink sm:text-6xl">
                {writers.length} voices · one wall of love
              </h2>
            </FadeIn>
            <FadeIn delay={0.35} reduceMotion={reduceMotion}>
              <p className="mt-3 max-w-md font-letter text-[16px] text-ink-soft sm:text-[17px]">
                Hover a face to see who they are to you. When you’re ready, begin the notebook from
                the first page.
              </p>
            </FadeIn>

            <div className="faces-wall mt-9 w-full max-w-2xl">
              {writers.map((w, i) => {
                const photo = photoUrl(w.entry?.photo_path)
                const tilt = ((i % 5) - 2) * 1.4
                return (
                  <motion.div
                    key={w.id}
                    className="face-tile group"
                    style={{ '--tilt': `${tilt}deg` }}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.15 + i * 0.07, duration: 0.55, ease }}
                  >
                    <div className="face-tile-photo">
                      {photo ? (
                        <img src={photo} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose/25 to-love/15 font-hand text-3xl text-rose">
                          {w.name.slice(0, 1)}
                        </div>
                      )}
                    </div>
                    <p className="mt-2.5 font-hand text-2xl leading-none text-ink sm:text-[1.7rem]">
                      {w.name}
                    </p>
                    <p className="face-tile-note mt-1 font-letter text-[13px] text-ink-faint sm:text-sm">
                      {w.entry?.relation_note || 'with love'}
                    </p>
                  </motion.div>
                )
              })}
            </div>

            <motion.div
              className="mt-10 flex w-full max-w-md flex-col items-center gap-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + writers.length * 0.06, duration: 0.65, ease }}
            >
              <button type="button" className="btn btn-love w-full px-8 py-3.5 sm:w-auto" onClick={openBook}>
                Begin reading the notebook
              </button>
              <button
                type="button"
                className="font-hand text-xl text-rose/70 underline-offset-4 hover:text-love hover:underline"
                onClick={next}
              >
                first, a note from Shankar →
              </button>
            </motion.div>
          </Shell>
        )}

        {act === 'dedication' && (
          <Shell key="dedication" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-rose/70">
                dedication
              </p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="mt-3 font-hand text-4xl text-ink sm:text-5xl">From your husband</h2>
            </FadeIn>
            <motion.div
              className="love-sheet mt-8 max-w-lg rounded-[1.75rem] p-6 text-left sm:p-9"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.85, ease }}
            >
              {husband?.entry?.photo_path && (
                <div className="mb-5 flex items-center gap-3">
                  <img
                    src={photoUrl(husband.entry.photo_path)}
                    alt=""
                    className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white"
                  />
                  <div>
                    <p className="font-hand text-2xl text-ink">{husband.name}</p>
                    <p className="font-serif text-xs italic text-ink-faint">
                      {husband.entry.relation_note}
                    </p>
                  </div>
                </div>
              )}
              <p className="font-serif text-[15px] italic leading-[1.9] text-ink-soft sm:text-base">
                Before any plane takes off, I wanted you to have more than a goodbye. These pages are
                our people — their warmth folded into something you can open whenever Canada feels
                new. You have been my calm and my courage. I am so proud to walk this next chapter
                with you.
              </p>
              <SoftDivider className="mt-5 mb-3" />
              <p className="font-hand text-3xl text-love">— with all my love</p>
            </motion.div>
            <Continue onClick={next} delay={0.95}>
              How do I read this?
            </Continue>
          </Shell>
        )}

        {act === 'howto' && (
          <Shell key="howto" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-rose/70">
                a small guide
              </p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="mt-3 font-hand text-4xl text-ink sm:text-6xl">Read it like a letter</h2>
            </FadeIn>
            <ul className="mt-10 w-full max-w-md space-y-6 text-left">
              {[
                ['01', 'Go slowly', 'There is no rush. Pause on any page as long as you need.'],
                ['02', 'Turn gently', 'Swipe sideways, or use the arrows — like turning paper.'],
                ['03', 'Come back', 'This link stays. Open it on hard days and soft ones.'],
                ['04', 'You are loved', 'Every page was written because someone wanted you to feel it.'],
              ].map(([num, title, body], i) => (
                <motion.li
                  key={title}
                  className="flex gap-4"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.14, duration: 0.55, ease }}
                >
                  <span className="mt-0.5 font-hand text-2xl text-rose/70">{num}</span>
                  <div>
                    <p className="font-hand text-2xl leading-none text-ink sm:text-3xl">{title}</p>
                    <p className="mt-1.5 font-serif text-sm italic leading-relaxed text-ink-soft">
                      {body}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ul>
            <Continue onClick={openBook} delay={1.05} hint="the notebook is waiting">
              Open my notebook
            </Continue>
          </Shell>
        )}

        {act === 'book' && (
          <motion.div
            key="book"
            className="relative z-10 flex min-h-[100dvh] flex-col items-center px-3 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-14 safe-pad"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease }}
          >
            <div className="relative mb-2 flex items-center justify-center gap-2">
              {!reduceMotion && (
                <span className="h-10 w-10 shrink-0">
                  <LottieHeart variant="beat" className="h-full w-full" />
                </span>
              )}
              <p className="font-hand text-lg tracking-wide text-love/70">the notebook</p>
            </div>
            <p className="mb-7 font-hand text-3xl text-ink-soft sm:mb-9 sm:text-4xl">Your book of us</p>
            <GiftBook key="gift-book" people={people} onReachEnd={() => setAct('epilogue')} />
            <button
              type="button"
              className="mt-7 font-hand text-lg text-rose/65 underline-offset-4 hover:text-love hover:underline"
              onClick={() => setAct('epilogue')}
            >
              Skip to the closing note
            </button>
          </motion.div>
        )}

        {act === 'epilogue' && (
          <Shell key="epilogue" reduceMotion={reduceMotion}>
            {!reduceMotion && (
              <div className="pointer-events-none absolute left-1/2 top-[12%] h-36 w-36 -translate-x-1/2 opacity-95 sm:h-44 sm:w-44">
                <LottieHeart variant="burst" className="h-full w-full" />
              </div>
            )}
            <motion.div
              className="relative mb-7"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease }}
            >
              <div className="portrait-halo absolute -inset-5 rounded-full bg-love/30 blur-2xl" />
              <img
                src="/srishti-cover.jpg"
                alt=""
                className="relative h-28 w-28 rounded-[1.5rem] object-cover ring-[4px] ring-white/85 sm:h-32 sm:w-32"
              />
              {!reduceMotion && (
                <>
                  <Heart style={{ left: '0%', top: '0%', animationDelay: '0.4s', '--hx': '-10px' }} />
                  <Heart style={{ right: '0%', top: '8%', animationDelay: '1.6s', '--hx': '12px' }} />
                  <div className="pointer-events-none absolute -bottom-6 left-1/2 h-14 w-14 -translate-x-1/2">
                    <LottieHeart variant="beat" className="h-full w-full" />
                  </div>
                </>
              )}
            </motion.div>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <p className="font-hand text-lg tracking-wide text-rose/70">
                after the last page
              </p>
            </FadeIn>
            <FadeIn delay={0.35} reduceMotion={reduceMotion}>
              <h2 className="mt-4 max-w-lg font-hand text-4xl leading-snug text-ink sm:text-6xl">
                The book ends.
                <br />
                <span className="ink-underline text-love">Our love doesn’t.</span>
              </h2>
            </FadeIn>
            <FadeIn delay={0.7} reduceMotion={reduceMotion}>
              <p className="mt-6 max-w-md font-serif text-base italic leading-relaxed text-ink-soft sm:text-lg">
                Whenever you miss a voice, open this again. We are still in these pages — and still
                one call away.
              </p>
            </FadeIn>
            <motion.div
              className="mt-10 flex flex-col gap-3 sm:flex-row"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.65, ease }}
            >
              <button type="button" className="btn btn-love px-8" onClick={openBook}>
                Read the notebook again
              </button>
              <button type="button" className="btn btn-ghost px-8" onClick={() => setAct('faces')}>
                See everyone once more
              </button>
            </motion.div>
          </Shell>
        )}
      </AnimatePresence>
    </main>
  )
}
