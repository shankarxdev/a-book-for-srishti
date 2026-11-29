import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, Loader2 } from 'lucide-react'
import { composeLetterBody, photoUrl, upsertEntry } from '../lib/store'

const ease = [0.16, 1, 0.3, 1]

const STEPS = [
  {
    id: 'photo',
    title: 'A photo of you',
    hint: 'Pick a warm, clear picture — this is how Srishti will see you on your page.',
  },
  {
    id: 'relation',
    title: 'Who are you to Srishti?',
    hint: 'Friend, sister, brother, maa, college roommate… a few words are enough.',
  },
  {
    id: 'learned',
    title: 'What have you learned from her?',
    hint: 'A quality, a habit, a way she made you braver or kinder.',
  },
  {
    id: 'memory',
    title: 'A favorite memory together',
    hint: 'One small scene she can revisit — a laugh, a trip, an ordinary evening.',
  },
  {
    id: 'carry',
    title: 'What should she carry to Canada?',
    hint: 'A wish, a reminder, or something you never want her to forget.',
  },
]

function parseExisting(body = '') {
  const learned = body.match(/What I’ve learned from you\n([\s\S]*?)(?=\n\n[A-Z]|$)/)?.[1]?.trim() || ''
  const memory = body.match(/A memory I keep\n([\s\S]*?)(?=\n\n[A-Z]|$)/)?.[1]?.trim() || ''
  const carry = body.match(/What I want you to carry\n([\s\S]*?)$/)?.[1]?.trim() || ''
  return { learned, memory, carry }
}

export default function EntryForm({ person, onSaved }) {
  const existing = person?.entry
  const parsed = useMemo(() => parseExisting(existing?.body || ''), [existing?.body])

  const [step, setStep] = useState(0)
  const [photoFile, setPhotoFile] = useState(null)
  const [preview, setPreview] = useState(photoUrl(existing?.photo_path))
  const [relationNote, setRelationNote] = useState(existing?.relation_note || '')
  const [learned, setLearned] = useState(parsed.learned)
  const [memory, setMemory] = useState(parsed.memory || (existing?.body && !parsed.learned ? existing.body : ''))
  const [carry, setCarry] = useState(parsed.carry)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const current = STEPS[step]

  const onPickPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose a photo image.')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please use a photo under 6MB.')
      return
    }
    setPhotoFile(file)
    setPreview(URL.createObjectURL(file))
    setError('')
  }

  const validateStep = () => {
    if (current.id === 'photo' && !preview) {
      setError('Please add a photo of yourself for Srishti’s page.')
      return false
    }
    if (current.id === 'relation' && relationNote.trim().length < 2) {
      setError('Tell her who you are to her — even briefly.')
      return false
    }
    if (current.id === 'learned' && learned.trim().length < 12) {
      setError('Share a little more about what you’ve learned from her.')
      return false
    }
    if (current.id === 'memory' && memory.trim().length < 12) {
      setError('Add a small memory she can hold onto.')
      return false
    }
    if (current.id === 'carry' && carry.trim().length < 8) {
      setError('Leave her one wish or reminder to carry.')
      return false
    }
    setError('')
    return true
  }

  const next = () => {
    if (!validateStep()) return
    if (step < STEPS.length - 1) setStep((s) => s + 1)
    else void submit()
  }

  const submit = async () => {
    if (!validateStep()) return
    setSaving(true)
    setError('')
    try {
      await upsertEntry(person.id, {
        body: composeLetterBody({ learned, memory, carry }),
        relation_note: relationNote,
        photoFile,
        existingPhotoPath: existing?.photo_path || null,
      })
      onSaved?.()
    } catch (err) {
      setError(err.message || 'Could not save your page. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="paper-sheet mx-auto max-w-xl rounded-[1.75rem] p-6 sm:p-8">
      <div className="mb-6">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-ink-faint">
          Step {step + 1} of {STEPS.length}
        </p>
        <div className="mt-3 flex gap-1.5">
          {STEPS.map((s, i) => (
            <span
              key={s.id}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-blush' : 'bg-ink/10'}`}
            />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.4, ease }}
          className="space-y-4"
        >
          <h2 className="font-hand text-4xl text-ink sm:text-5xl">{current.title}</h2>
          <p className="font-serif text-sm italic leading-relaxed text-ink-soft">{current.hint}</p>

          {current.id === 'photo' && (
            <div className="flex flex-col items-center gap-4 pt-2">
              <div className="h-36 w-36 overflow-hidden rounded-full bg-paper-2 shadow-[0_12px_30px_rgb(42_35_28/0.12)] ring-2 ring-white">
                {preview ? (
                  <img src={preview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-faint">
                    <Camera className="h-8 w-8" strokeWidth={1.5} />
                  </div>
                )}
              </div>
              <label className="btn btn-ghost cursor-pointer">
                <Camera className="h-4 w-4" />
                {preview ? 'Change photo' : 'Upload your photo'}
                <input type="file" accept="image/*" className="sr-only" onChange={onPickPhoto} />
              </label>
            </div>
          )}

          {current.id === 'relation' && (
            <input
              className="field"
              value={relationNote}
              onChange={(e) => setRelationNote(e.target.value)}
              placeholder="e.g. Friend · Sister · College roommate"
              maxLength={120}
              autoFocus
            />
          )}

          {current.id === 'learned' && (
            <textarea
              className="field min-h-36 resize-y"
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              placeholder="From you I learned…"
              autoFocus
            />
          )}

          {current.id === 'memory' && (
            <textarea
              className="field min-h-36 resize-y"
              value={memory}
              onChange={(e) => setMemory(e.target.value)}
              placeholder="I still remember when…"
              autoFocus
            />
          )}

          {current.id === 'carry' && (
            <textarea
              className="field min-h-36 resize-y"
              value={carry}
              onChange={(e) => setCarry(e.target.value)}
              placeholder="Please carry this with you…"
              autoFocus
            />
          )}
        </motion.div>
      </AnimatePresence>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-blush/30 bg-blush/10 px-4 py-3 text-sm text-ink">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-2">
        {step > 0 && (
          <button type="button" className="btn btn-ghost flex-1" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
        <button type="button" className="btn btn-primary flex-[1.4]" onClick={next} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving
            </>
          ) : step === STEPS.length - 1 ? (
            'Place my page in her book'
          ) : (
            'Continue'
          )}
        </button>
      </div>
    </div>
  )
}
