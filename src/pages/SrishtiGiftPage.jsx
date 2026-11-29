import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Atmosphere from '../components/Atmosphere'
import CurlUnderline from '../components/CurlUnderline'
import GiftBook from '../components/GiftBook'
import SoftDivider from '../components/SoftDivider'
import { facePhotoPath, photoUrl, relationToHer } from '../lib/store'

const ease = [0.22, 1, 0.36, 1]

const ACTS = ['arrive', 'hello', 'why', 'faces', 'dedication', 'howto', 'book', 'epilogue']

const ACT_LABELS = {
  arrive: 'sit with me',
  hello: 'your face',
  why: 'why I did',
  faces: 'their names',
  dedication: 'my letter',
  howto: 'the pages',
  epilogue: 'still here',
}

function Shell({ children, className = '', reduceMotion }) {
  return (
    <motion.div
      className={`gift-scene relative z-10 flex min-h-[100dvh] flex-col items-center justify-center pb-10 pt-16 text-center safe-pad ${className}`}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(2px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, filter: 'blur(2px)' }}
      transition={{ type: 'tween', duration: reduceMotion ? 0.22 : 0.78, ease }}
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
      transition={{ type: 'tween', delay, duration: reduceMotion ? 0.2 : 0.75, ease }}
    >
      {children}
    </motion.div>
  )
}

function Continue({ onClick, children = 'Continue', hint, delay = 0.7 }) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      className="scene-continue flex flex-col items-center"
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'tween', delay: reduceMotion ? 0 : delay, duration: reduceMotion ? 0.2 : 0.7, ease }}
    >
      <button type="button" className="btn-letter" onClick={onClick}>
        {children}
      </button>
      {hint && (
        <motion.p
          className="mt-3 font-hand text-base text-rose/70"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: 'tween', delay: reduceMotion ? 0 : delay + 0.25, duration: reduceMotion ? 0.2 : 0.66, ease }}
        >
          {hint}
        </motion.p>
      )}
    </motion.div>
  )
}

const WORD_UNDERLINE =
  'M 2 8.4 C 24 8.8, 40 4.4, 62 6.5 C 78 7.8, 88 5, 98 2.4'

function Progress({ act, reduceMotion }) {
  const steps = ACTS.filter((a) => a !== 'book')
  const i = steps.indexOf(act === 'book' ? 'howto' : act)
  if (act === 'book' || i < 0) return null
  const prev = i > 0 ? steps[i - 1] : null
  const next = i < steps.length - 1 ? steps[i + 1] : null
  const word = ACT_LABELS[steps[i]]

  return (
    <motion.div
      className="gift-progress pointer-events-none absolute left-1/2 z-20"
      initial={{ opacity: 0, x: '-50%', y: reduceMotion ? 0 : -4 }}
      animate={{ opacity: 1, x: '-50%', y: 0 }}
      transition={{ type: 'tween', duration: reduceMotion ? 0.2 : 0.8, ease }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={word}
          className="gift-progress-line"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : -3 }}
          transition={{ type: 'tween', duration: reduceMotion ? 0.18 : 0.5, ease }}
        >
          {prev && (
            <span className="gift-progress-side is-past" aria-hidden="true">
              {ACT_LABELS[prev]}
            </span>
          )}
          <span className="gift-progress-now">
            {word}
            <svg
              className="gift-progress-curl"
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path className="wash" d={WORD_UNDERLINE} vectorEffect="nonScalingStroke" />
              <path
                className={reduceMotion ? 'ink is-still' : 'ink'}
                d={WORD_UNDERLINE}
                pathLength="1"
                vectorEffect="nonScalingStroke"
              />
            </svg>
          </span>
          {next && (
            <span className="gift-progress-side is-next" aria-hidden="true">
              {ACT_LABELS[next]}
            </span>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

/**
 * Long-form gift journey for Srishti — paced scenes, then the notebook, then an epilogue.
 * Opened from /.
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
    <main className="gift-room relative min-h-[100dvh] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 z-0">
        <Atmosphere />
      </div>
      <Progress act={act} reduceMotion={reduceMotion} />

      <AnimatePresence mode="wait">
        {act === 'arrive' && (
          <Shell key="arrive" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-love/70">hey. sit with me a minute.</p>
            </FadeIn>
            <FadeIn delay={0.35} className="overflow-visible" reduceMotion={reduceMotion}>
              <h1 className="scene-title overflow-visible font-hand text-ink">
                I made you a place
                <br />
                <CurlUnderline className="text-love">to come back to.</CurlUnderline>
              </h1>
            </FadeIn>
            <FadeIn delay={0.85} reduceMotion={reduceMotion}>
              <p className="scene-copy font-serif italic text-ink-soft">
                For the nights Canada gets too quiet, and you want a voice that knows you.
              </p>
            </FadeIn>
            <Continue onClick={next} hint="there’s no hurry" delay={1.15}>
              I’m here
            </Continue>
          </Shell>
        )}

        {act === 'hello' && (
          <Shell key="hello" reduceMotion={reduceMotion}>
            <motion.div
              className="scene-portrait-wrap relative mb-5"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'tween', duration: 1.1, ease }}
            >
              <div className="portrait-halo absolute -inset-6 rounded-full bg-love/35 blur-3xl" />
              <img
                src="/srishti-cover.jpg"
                alt=""
                className="scene-portrait relative h-36 w-36 rounded-[2rem] object-cover shadow-[0_28px_70px_rgb(232_58_79/0.32)] ring-[5px] ring-white/90 sm:h-44 sm:w-44"
              />
            </motion.div>
            <FadeIn delay={0.25} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-rose/70">my wife</p>
            </FadeIn>
            <FadeIn delay={0.4} reduceMotion={reduceMotion}>
              <h1 className="scene-title font-hand text-ink">Twinkle</h1>
            </FadeIn>
            <FadeIn delay={0.75} reduceMotion={reduceMotion}>
              <p className="scene-copy font-serif italic text-ink-soft">
                I love this face. Behind it, the people who love you wrote things they don’t always
                say out loud.
              </p>
            </FadeIn>
            <Continue onClick={next} delay={1.05}>
              Tell me
            </Continue>
          </Shell>
        )}

        {act === 'why' && (
          <Shell key="why" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-rose/70">why I made it</p>
            </FadeIn>
            <FadeIn delay={0.2} className="overflow-visible" reduceMotion={reduceMotion}>
              <h2 className="scene-title overflow-visible font-hand text-ink">
                Chats get buried.
                <br />
                <CurlUnderline className="text-love">This won’t.</CurlUnderline>
              </h2>
            </FadeIn>
            <div className="scene-blocks space-y-4 text-left font-serif italic text-ink-soft">
              <FadeIn delay={0.45} reduceMotion={reduceMotion}>
                <p>
                  I kept thinking about your first morning there. New kitchen. Nobody in the next
                  room. I didn’t want a thread of messages to be all you had of us.
                </p>
              </FadeIn>
              <FadeIn delay={0.7} reduceMotion={reduceMotion}>
                <SoftDivider className="my-0" />
              </FadeIn>
              <FadeIn delay={0.85} reduceMotion={reduceMotion}>
                <p>
                  So I asked them what you’re like when you’re just you. A day with you they still
                  see. One thing you should carry there. What they want you to remember when Canada
                  gets quiet. And the longer thing — about you, or for you.
                </p>
              </FadeIn>
            </div>
            <Continue onClick={next} delay={1.15}>
              Who wrote?
            </Continue>
          </Shell>
        )}

        {act === 'faces' && (
          <Shell
            key="faces"
            className="gift-scene-faces justify-start sm:justify-center"
            reduceMotion={reduceMotion}
          >
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-rose/70">they showed up</p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="scene-title font-hand text-ink">
                Look who sat down for you
              </h2>
            </FadeIn>
            <FadeIn delay={0.35} reduceMotion={reduceMotion}>
              <p className="scene-copy font-letter text-ink-soft">
                {writers.length} {writers.length === 1 ? 'person' : 'people'}. Real pages. Open a name
                when you miss that voice.
              </p>
            </FadeIn>

            <div className="faces-garden mt-6 w-full">
              {writers.map((w, i) => {
                const photo = photoUrl(facePhotoPath(w.entry))
                const tilt = [-2.8, 2.1, -1.2, 2.6, -1.7, 1.4][i % 6]
                const tape = [-8, 6, -3, 9, -5, 4][i % 6]
                return (
                  <motion.div
                    key={w.id}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 + i * 0.08, duration: 0.6, ease }}
                  >
                    <article
                      className="polaroid-float"
                      style={{
                        '--tilt': `${tilt}deg`,
                        '--tape': `${tape}deg`,
                        '--delay': `${(i % 5) * 0.55}s`,
                        '--float-dur': `${6.4 + (i % 4) * 0.8}s`,
                      }}
                    >
                      <div className="polaroid">
                        <span
                          className="polaroid-tape"
                          style={{
                            background:
                              i % 2 === 0 ? 'rgb(255 206 176 / 0.78)' : 'rgb(255 214 224 / 0.82)',
                          }}
                        />
                        <div className="polaroid-photo">
                          {photo ? (
                            <img src={photo} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose/20 to-[#fff1e4] font-hand text-3xl text-rose">
                              {w.name.slice(0, 1)}
                            </div>
                          )}
                        </div>
                        <div className="polaroid-caption">
                          <p className="polaroid-name font-hand text-ink">{w.name}</p>
                          <p className="mt-1 font-letter text-sm leading-snug text-ink-faint">
                            {relationToHer(w.entry) || 'with love'}
                          </p>
                        </div>
                      </div>
                      {i % 2 === 0 ? (
                        <span className="polaroid-bloom left-1.5 top-1.5 text-rose/75" aria-hidden="true">
                          <svg viewBox="0 0 24 24" className="h-7 w-7">
                            <g fill="currentColor">
                              <circle cx="12" cy="5" r="3" />
                              <circle cx="17.6" cy="9.2" r="3" />
                              <circle cx="15.4" cy="15.6" r="3" />
                              <circle cx="8.6" cy="15.6" r="3" />
                              <circle cx="6.4" cy="9.2" r="3" />
                            </g>
                            <circle cx="12" cy="11" r="1.9" fill="#fff7f2" />
                          </svg>
                        </span>
                      ) : (
                        <span className="polaroid-bloom right-1.5 bottom-12 text-love/55" aria-hidden="true">
                          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                            <path
                              d="M12 19.4s-5.4-3.5-7.6-6.6C2.6 10.4 2.9 7.8 4.8 6.6c1.6-1 3.6-.45 4.7.95.85-1.15 2.85-1.7 4.45-.7 1.9 1.2 2.2 3.8.5 6-2.2 3.1-2.45 6.55-2.45 6.55Z"
                              stroke="currentColor"
                              strokeWidth="1.4"
                            />
                          </svg>
                        </span>
                      )}
                    </article>
                  </motion.div>
                )
              })}
            </div>

            <motion.div
              className="scene-continue flex w-full max-w-md flex-col items-center gap-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + writers.length * 0.06, duration: 0.65, ease }}
            >
              <button type="button" className="btn-letter" onClick={openBook}>
                Open the book
              </button>
              <button type="button" className="btn-quiet" onClick={next}>
                read my note first
              </button>
            </motion.div>
          </Shell>
        )}

        {act === 'dedication' && (
          <Shell key="dedication" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-rose/70">from me</p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="scene-title font-hand text-ink">Before you go</h2>
            </FadeIn>
            <motion.div
              className="dedication-sheet love-sheet rounded-[1.75rem] p-5 text-left sm:p-7"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.85, ease }}
            >
              {facePhotoPath(husband?.entry) && (
                <div className="mb-5 flex items-center gap-3">
                  <img
                    src={photoUrl(facePhotoPath(husband.entry))}
                    alt=""
                    className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white"
                  />
                  <div>
                    <p className="font-hand text-xl text-ink">{husband.name}</p>
                    <p className="font-serif text-sm italic text-ink-faint">
                      {relationToHer(husband.entry)}
                    </p>
                  </div>
                </div>
              )}
              <p className="dedication-copy font-serif italic text-ink-soft">
                I kept rewriting this. None of the pretty versions sounded like me. You’re getting on
                a plane and I hate that I can’t sit next to you for all of it. So I did the next
                thing. I asked the people who know your laugh to write it down. Some of these pages
                will undo you. That’s alright. I’m proud of you. Call me when you land. Call me
                before that if you want.
              </p>
              <SoftDivider className="my-4" />
              <div className="flex items-center justify-between gap-4">
                <p className="dedication-sign font-hand text-love">— yours, {husband?.name || 'Shankar'}</p>
                <span className="love-seal shrink-0" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
                    <path d="M12 20.2s-6.2-4-8.6-7.4C1.4 10.2 1.8 7 4.2 5.5c1.9-1.2 4.3-.55 5.5 1.15C10.9 5 13.3 4.3 15.2 5.5c2.4 1.5 2.8 4.7.8 7.3-2.4 3.4-4 7.4-4 7.4Z" />
                  </svg>
                </span>
              </div>
            </motion.div>
            <Continue onClick={next} delay={0.95}>
              How do I turn it?
            </Continue>
          </Shell>
        )}

        {act === 'howto' && (
          <Shell key="howto" reduceMotion={reduceMotion}>
            <FadeIn delay={0.05} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-rose/70">nothing fancy</p>
            </FadeIn>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <h2 className="scene-title font-hand text-ink">It’s just paper</h2>
            </FadeIn>
            <ul className="love-steps mt-6">
              {[
                ['01', 'Stay', 'No timer. If a page gets you, sit there.'],
                ['02', 'Turn it', 'Swipe, or the arrows. Like a real page.'],
                ['03', 'Come back', 'This link stays. Bad days and good ones.'],
                ['04', 'Call me', 'If the paper isn’t enough, I’m one ring away.'],
              ].map(([num, title, body], i) => (
                <motion.li
                  key={title}
                  className="love-step"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ type: 'tween', delay: 0.3 + i * 0.14, duration: 0.66, ease }}
                >
                  <span className="love-step-num">{num}</span>
                  <div className="pt-0.5">
                    <p className="font-hand text-[1.65rem] leading-none text-ink sm:text-[1.8rem]">{title}</p>
                    <p className="mt-1.5 font-serif text-base italic leading-relaxed text-ink-soft">
                      {body}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ul>
            <Continue onClick={openBook} delay={1.05} hint="they’re in there">
              Open it
            </Continue>
          </Shell>
        )}

        {act === 'book' && (
          <motion.div
            key="book"
            className="gift-book-frame relative z-10 flex min-h-[100dvh] w-full flex-col items-center pb-8 pt-14 safe-pad"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'tween', duration: 0.45, ease }}
          >
            <div className={`gift-book-head shrink-0 text-center${reduceMotion ? '' : ' is-rising'}`}>
              <p className="font-hand text-[1.15rem] tracking-wide text-love/70">your book</p>
              <p className="gift-book-title font-hand text-ink-soft">From all of us</p>
            </div>
            <div className={`gift-book-slot flex w-full items-center justify-center${reduceMotion ? '' : ' is-rising'}`}>
              <GiftBook key="gift-book" people={people} onReachEnd={() => setAct('epilogue')} />
            </div>
            <button
              type="button"
              className={`gift-book-skip ink-link mt-4 shrink-0 font-hand text-[1.15rem] text-rose/65${reduceMotion ? '' : ' is-rising'}`}
              onClick={() => setAct('epilogue')}
            >
              skip to the end
            </button>
          </motion.div>
        )}

        {act === 'epilogue' && (
          <Shell key="epilogue" reduceMotion={reduceMotion}>
            <motion.div
              className="scene-portrait-wrap relative mb-5"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'tween', duration: 1, ease }}
            >
              <div className="portrait-halo absolute -inset-5 rounded-full bg-love/30 blur-2xl" />
              <img
                src="/srishti-cover.jpg"
                alt=""
                className="scene-portrait scene-portrait-sm relative h-28 w-28 rounded-[1.5rem] object-cover ring-[4px] ring-white/85 sm:h-32 sm:w-32"
              />
            </motion.div>
            <FadeIn delay={0.2} reduceMotion={reduceMotion}>
              <p className="scene-kicker font-hand tracking-wide text-rose/70">I’m still here</p>
            </FadeIn>
            <FadeIn delay={0.35} className="overflow-visible" reduceMotion={reduceMotion}>
              <h2 className="scene-title overflow-visible font-hand text-ink">
                The pages stop.
                <br />
                <CurlUnderline className="text-love">I don’t.</CurlUnderline>
              </h2>
            </FadeIn>
            <FadeIn delay={0.7} reduceMotion={reduceMotion}>
              <p className="scene-copy font-serif italic text-ink-soft">
                If someone in there makes you cry, call me. If they make you laugh, call me anyway.
              </p>
            </FadeIn>
            <motion.div
              className="scene-continue flex flex-col gap-3 sm:flex-row"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.65, ease }}
            >
              <button type="button" className="btn-letter" onClick={openBook}>
                Read it again
              </button>
              <button type="button" className="btn-quiet" onClick={() => setAct('faces')}>
                see their faces
              </button>
            </motion.div>
          </Shell>
        )}
      </AnimatePresence>
    </main>
  )
}
