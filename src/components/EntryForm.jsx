import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Camera, Loader2, X } from 'lucide-react'
import { LETTER_BODY_MAX, answersFromEntry, composeLetterBody, photoUrl, upsertEntry } from '../lib/store'

const ease = [0.22, 1, 0.36, 1]
const NOTE_MIN = 100
const PHOTO_BYTES = 6 * 1024 * 1024

/** Soft rose place-line under the current step — same path as gift-progress. */
const WORD_UNDERLINE =
  'M 2 8.4 C 24 8.8, 40 4.4, 62 6.5 C 78 7.8, 88 5, 98 2.4'

function herItemsFromEntry(entry) {
  const list = Array.isArray(entry?.her_photos) ? [...entry.her_photos] : []
  list.sort((a, b) => {
    const aOrder = typeof a === 'object' && Number.isFinite(a?.sort_order) ? a.sort_order : 0
    const bOrder = typeof b === 'object' && Number.isFinite(b?.sort_order) ? b.sort_order : 0
    return aOrder - bOrder
  })
  return list
    .map((photo, index) => {
      const path = typeof photo === 'string' ? photo : photo?.storage_path
      if (!path) return null
      return {
        key: (typeof photo === 'object' && photo.id) || `${path}-${index}`,
        id: typeof photo === 'object' ? photo.id || null : null,
        file: null,
        path,
        preview: photoUrl(path),
      }
    })
    .filter(Boolean)
}

const STEPS = [
  {
    id: 'photo',
    kicker: 'your face',
    title: 'A photo of you. This is the face on her wall.',
    hint: 'Just you. She sees this on the wall, the polaroids, and the list of names.',
  },
  {
    id: 'with',
    kicker: 'the two of you',
    title: 'A memorable photo of you with Twinkle. The two of you. This one stays on your page.',
    hint: 'One picture of you together. It stays on your page in the book.',
  },
  {
    id: 'hers',
    kicker: 'photos of her',
    title: 'As many photos of her as you want.',
    hint: 'Every picture of Twinkle you want her to have. Add as many as you want.',
  },
  {
    id: 'relation',
    kicker: 'who you are',
    title: 'What are you to her?',
    hint: 'Sister. Friend. The one who calls at midnight. A few words.',
  },
  {
    id: 'herself',
    kicker: 'how she is',
    title: 'What is she like when she’s herself?',
    hint: 'The habit. The face. The thing she does that you love, when she’s just Twinkle.',
  },
  {
    id: 'memory',
    kicker: 'a day with her',
    title: 'A day with her you still think about',
    hint: 'Where you were. What she did. Why that one stayed.',
  },
  {
    id: 'carry',
    kicker: 'one true thing',
    title: 'One thing she should carry to Canada',
    hint: 'Not a packing list. One true thing you want with her when she gets there.',
  },
  {
    id: 'quiet',
    kicker: 'for the quiet',
    title: 'When Canada gets quiet, what should she remember?',
    hint: 'One thing from you. Not a speech. Something still true when the apartment is empty.',
  },
  {
    id: 'note',
    kicker: 'the long one',
    title: 'What do you want to say about her, or to her?',
    hint: 'At least a few sentences. Say the thing you’d actually tell her.',
  },
]

export default function EntryForm({ person, onSaved }) {
  const existing = person?.entry
  const parsed = useMemo(() => answersFromEntry(existing), [existing])
  const reduceMotion = useReducedMotion()

  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [photoFile, setPhotoFile] = useState(null)
  const [withPhotoFile, setWithPhotoFile] = useState(null)
  const [facePreview, setFacePreview] = useState(
    photoUrl(existing?.photo_path) || photoUrl(existing?.with_photo_path),
  )
  const [withPreview, setWithPreview] = useState(
    photoUrl(existing?.with_photo_path) || photoUrl(existing?.photo_path),
  )
  const [herPhotos, setHerPhotos] = useState(() => herItemsFromEntry(existing))
  const [relationNote, setRelationNote] = useState(parsed.relation || '')
  const [herself, setHerself] = useState(parsed.herself)
  const [memory, setMemory] = useState(parsed.memory)
  const [carry, setCarry] = useState(parsed.carry)
  const [quiet, setQuiet] = useState(parsed.quiet)
  const [note, setNote] = useState(parsed.note)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const current = STEPS[step]
  const prevStep = step > 0 ? STEPS[step - 1] : null
  const nextStep = step < STEPS.length - 1 ? STEPS[step + 1] : null
  const stepMotion = {
    initial: { opacity: 0, x: dir * 36, rotateY: dir * 6, filter: 'blur(2px)' },
    animate: { opacity: 1, x: 0, rotateY: 0, filter: 'blur(0px)' },
    exit: { opacity: 0, x: dir * -28, rotateY: dir * -4, filter: 'blur(1.5px)' },
    transition: { type: 'tween', duration: 0.68, ease },
  }

  const onPickPhoto = (which) => (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose a photo image.')
      return
    }
    if (file.size > PHOTO_BYTES) {
      setError('Please use a photo under 6MB.')
      return
    }
    const url = URL.createObjectURL(file)
    if (which === 'with') {
      setWithPhotoFile(file)
      setWithPreview(url)
    } else {
      setPhotoFile(file)
      setFacePreview(url)
    }
    setError('')
  }

  const onPickHerPhotos = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    const images = files.filter((file) => file.type.startsWith('image/') && file.size <= PHOTO_BYTES)
    if (!images.length) {
      const tooBig = files.some((file) => file.type.startsWith('image/') && file.size > PHOTO_BYTES)
      setError(tooBig ? 'Please use photos under 6MB each.' : 'Please choose photo images.')
      return
    }
    if (images.length < files.length) {
      setError('Some files were left out. Each one needs to be a photo under 6MB.')
    } else {
      setError('')
    }
    setHerPhotos((prev) => [
      ...prev,
      ...images.map((file) => ({
        key: globalThis.crypto?.randomUUID?.() || `her-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        id: null,
        file,
        path: null,
        preview: URL.createObjectURL(file),
      })),
    ])
  }

  const removeHerPhoto = (key) => {
    setHerPhotos((prev) => {
      const found = prev.find((photo) => photo.key === key)
      if (found?.preview?.startsWith('blob:')) URL.revokeObjectURL(found.preview)
      return prev.filter((photo) => photo.key !== key)
    })
    setError('')
  }

  const validateStep = () => {
    if (current.id === 'photo' && !facePreview) {
      setError('Add a photo of you. This is the face on her wall.')
      return false
    }
    if (current.id === 'with' && !withPreview) {
      setError('Add a memorable photo of you with Twinkle.')
      return false
    }
    if (current.id === 'relation' && relationNote.trim().length < 2) {
      setError('Tell her who you are to her — even briefly.')
      return false
    }
    if (current.id === 'herself' && herself.trim().length < 12) {
      setError('Tell her a little more. What is she like when it’s just her?')
      return false
    }
    if (current.id === 'memory' && memory.trim().length < 12) {
      setError('Give her the day. Even a small piece of it.')
      return false
    }
    if (current.id === 'carry' && carry.trim().length < 8) {
      setError('Tell her the one thing. Not a list.')
      return false
    }
    if (current.id === 'quiet' && quiet.trim().length < 8) {
      setError('Leave her one thing to remember.')
      return false
    }
    if (current.id === 'note' && note.trim().length < NOTE_MIN) {
      setError('A few more sentences. Say the thing you’d actually tell her.')
      return false
    }
    setError('')
    return true
  }

  const goNext = () => {
    if (!validateStep()) return
    if (step < STEPS.length - 1) {
      setDir(1)
      setStep((s) => s + 1)
    } else {
      void submit()
    }
  }

  const goBack = () => {
    if (saving || step <= 0) return
    setDir(-1)
    setStep((s) => s - 1)
    setError('')
  }

  const submit = async () => {
    if (!validateStep()) return
    setSaving(true)
    setError('')
    try {
      const combinedLength = composeLetterBody({ herself, memory, carry, quiet, note }).length
      if (combinedLength > LETTER_BODY_MAX) {
        setError('That’s more than the book can hold. Leave a little out so the rest can stay.')
        setSaving(false)
        return
      }
      const saved = await upsertEntry(person.id, {
        relation_to_her: relationNote,
        when_she_is_herself: herself,
        a_day_with_her: memory,
        one_thing_to_carry: carry,
        when_canada_is_quiet: quiet,
        message_for_her: note,
        photoFile,
        existingPhotoPath: existing?.photo_path || null,
        withPhotoFile,
        existingWithPhotoPath: existing?.with_photo_path || null,
        herPhotos: herPhotos.map((photo) => ({
          file: photo.file,
          path: photo.path,
          id: photo.id || null,
        })),
      })
      setHerPhotos((prev) => {
        for (const photo of prev) {
          if (photo.preview?.startsWith('blob:')) URL.revokeObjectURL(photo.preview)
        }
        return herItemsFromEntry(saved)
      })
      onSaved?.()
    } catch (err) {
      setError(err.message || 'Could not save your page. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="entry-sheet paper-sheet mx-auto max-w-[38rem] rounded-[1.75rem] p-5 sm:p-6">
      <div className="entry-progress mb-4" aria-live="polite">
        <span className="sr-only">
          Step {step + 1} of {STEPS.length}: {current.kicker}
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            className="entry-progress-line"
            initial={{ opacity: 0, y: reduceMotion ? 0 : dir > 0 ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : dir > 0 ? -3 : 3 }}
            transition={{ type: 'tween', duration: reduceMotion ? 0.18 : 0.5, ease }}
          >
            {prevStep && (
              <span className="entry-progress-side is-past" aria-hidden="true">
                {prevStep.kicker}
              </span>
            )}
            <span className="entry-progress-now">
              {current.kicker}
              <svg
                className="entry-progress-curl"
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
            {nextStep && (
              <span className="entry-progress-side is-next" aria-hidden="true">
                {nextStep.kicker}
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="entry-step-stage" style={{ perspective: '1200px' }}>
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={current.id}
          initial={stepMotion.initial}
          animate={stepMotion.animate}
          exit={stepMotion.exit}
          transition={stepMotion.transition}
          className="entry-step space-y-3"
          style={{ transformOrigin: dir > 0 ? 'left center' : 'right center' }}
        >
          <h2 className="font-hand text-ink">{current.title}</h2>
          <p className="font-serif text-base italic leading-relaxed text-ink-soft">{current.hint}</p>

          {(current.id === 'photo' || current.id === 'with') && (
            <div className="flex flex-col items-center gap-4 pt-2">
              <div
                className={`entry-polaroid overflow-hidden ${
                  current.id === 'with' ? 'entry-photo-together h-40 w-56' : 'entry-photo-face h-44 w-36'
                }`}
              >
                {(current.id === 'with' ? withPreview : facePreview) ? (
                  <img
                    src={current.id === 'with' ? withPreview : facePreview}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-faint">
                    <Camera className="h-8 w-8" strokeWidth={1.5} />
                  </div>
                )}
              </div>
              <label className="btn hub-tab btn-ghost cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                {(current.id === 'with' ? withPreview : facePreview) ? 'Change photo' : 'Upload the photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={onPickPhoto(current.id === 'with' ? 'with' : 'face')}
                />
              </label>
            </div>
          )}

          {current.id === 'hers' && (
            <div className="flex flex-col items-center gap-4 pt-2">
              {herPhotos.length > 0 ? (
                <ul className="flex w-full flex-wrap justify-center gap-2 pb-1">
                  {herPhotos.map((photo, index) => (
                    <li key={photo.key} className="entry-her-photo relative shrink-0">
                      <div className="entry-polaroid entry-polaroid-sm flex h-full w-full items-center justify-center overflow-hidden">
                        {photo.preview ? (
                          <img src={photo.preview} alt="" className="h-full w-full object-contain" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-ink-faint">
                            <Camera className="h-5 w-5" strokeWidth={1.5} />
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="entry-her-remove"
                        onClick={() => removeHerPhoto(photo.key)}
                        aria-label={`Remove photo ${index + 1}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="entry-polaroid entry-photo-together flex h-40 w-56 items-center justify-center overflow-hidden text-ink-faint">
                  <Camera className="h-8 w-8" strokeWidth={1.5} />
                </div>
              )}
              <label className="btn hub-tab btn-ghost cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                {herPhotos.length ? 'Add more photos' : 'Add photos of her'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={onPickHerPhotos}
                />
              </label>
              <p className="text-center font-serif text-base italic leading-relaxed text-ink-soft">
                {herPhotos.length === 0
                  ? 'As many as you want. You can also leave this for later.'
                  : herPhotos.length === 1
                    ? '1 photo of her'
                    : `${herPhotos.length} photos of her`}
              </p>
            </div>
          )}

          {current.id === 'relation' && (
            <input
              className="field entry-field"
              value={relationNote}
              onChange={(e) => setRelationNote(e.target.value)}
              placeholder="sister, friend, the midnight caller"
              maxLength={120}
              autoFocus
            />
          )}

          {current.id === 'herself' && (
            <textarea
              className="field entry-field min-h-32 resize-y"
              value={herself}
              onChange={(e) => setHerself(e.target.value)}
              placeholder="When it’s just her, she…"
              autoFocus
            />
          )}

          {current.id === 'memory' && (
            <textarea
              className="field entry-field min-h-32 resize-y"
              value={memory}
              onChange={(e) => setMemory(e.target.value)}
              placeholder="I still see the day we…"
              autoFocus
            />
          )}

          {current.id === 'carry' && (
            <textarea
              className="field entry-field min-h-32 resize-y"
              value={carry}
              onChange={(e) => setCarry(e.target.value)}
              placeholder="The one thing I’d put in her hands is…"
              autoFocus
            />
          )}

          {current.id === 'quiet' && (
            <textarea
              className="field entry-field min-h-32 resize-y"
              value={quiet}
              onChange={(e) => setQuiet(e.target.value)}
              placeholder="When it’s quiet, remember…"
              autoFocus
            />
          )}

          {current.id === 'note' && (
            <>
              <textarea
                className="field entry-field entry-note min-h-44 resize-y sm:min-h-52"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value)
                  if (e.target.value.trim().length >= NOTE_MIN) setError('')
                }}
                placeholder="Twinkle, I don’t know if I ever told you…"
                maxLength={4000}
                autoFocus
              />
              {note.trim().length < NOTE_MIN ? (
                <p className="font-serif text-base italic leading-relaxed text-ink-soft">
                  {note.trim().length} of {NOTE_MIN}. A little more, if you can.
                </p>
              ) : null}
            </>
          )}
        </motion.div>
      </AnimatePresence>
      </div>

      {error && (
        <p role="alert" className="entry-error mt-4 px-4 py-3 text-base leading-relaxed text-ink">
          {error}
        </p>
      )}

      <div className="entry-actions mt-5 flex gap-2">
        {step > 0 && (
          <button
            type="button"
            className="btn hub-tab btn-ghost flex-1"
            onClick={goBack}
            disabled={saving}
          >
            Back
          </button>
        )}
        <button
          type="button"
          className="btn hub-tab btn-primary flex-[1.4]"
          onClick={goNext}
          disabled={saving}
        >
          {saving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving
            </>
          ) : step === STEPS.length - 1 ? (
            'Put this in her book'
          ) : (
            'Continue'
          )}
        </button>
      </div>
    </div>
  )
}
