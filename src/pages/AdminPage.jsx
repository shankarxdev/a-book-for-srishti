import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { whatsAppInvite, writingStatus } from '../lib/invite'
import {
  clearAllDetails,
  createContributor,
  deleteContributor,
  displayLetter,
  listBook,
  relationToHer,
} from '../lib/store'
import { isDemo } from '../lib/supabase'
import './AdminPage.css'

const ADMIN_KEY = 'for-srishti-admin'

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return
    }
  } catch {
    /* fall through to the older copy path */
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.appendChild(area)
  area.focus()
  area.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(area)
  if (!ok) throw new Error('Could not copy that link.')
}

/**
 * Shankar’s list — who still owes her a page, and the link to send them.
 */
export default function AdminPage() {
  const expected = import.meta.env.VITE_ADMIN_PASSWORD || 'srishti'
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(ADMIN_KEY) === '1')
  const [password, setPassword] = useState('')
  const [people, setPeople] = useState([])
  const [name, setName] = useState('')
  const [role, setRole] = useState('contributor')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [ready, setReady] = useState(false)
  const copiedTimer = useRef(null)
  const pauseRefresh = useRef(false)

  useEffect(() => {
    if (!authed) return undefined
    let alive = true
    const load = () => {
      if (pauseRefresh.current) return
      listBook()
        .then((rows) => {
          if (!alive) return
          setPeople(rows)
          setReady(true)
        })
        .catch((err) => {
          if (!alive) return
          setReady(true)
          setError(err.message || 'Could not load the list.')
        })
    }
    load()
    const onWake = () => {
      if (document.visibilityState === 'hidden') return
      load()
    }
    window.addEventListener('focus', onWake)
    window.addEventListener('pageshow', onWake)
    document.addEventListener('visibilitychange', onWake)
    return () => {
      alive = false
      window.removeEventListener('focus', onWake)
      window.removeEventListener('pageshow', onWake)
      document.removeEventListener('visibilitychange', onWake)
    }
  }, [authed])

  useEffect(() => () => clearTimeout(copiedTimer.current), [])

  const login = (e) => {
    e.preventDefault()
    if (password === expected) {
      sessionStorage.setItem(ADMIN_KEY, '1')
      setAuthed(true)
      setError('')
    } else setError('That password isn’t it.')
  }

  const invite = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    setMessage('')
    pauseRefresh.current = true
    try {
      const row = await createContributor({ name: name.trim(), role })
      setName('')
      setRole('contributor')
      const rows = await listBook()
      setPeople(rows)
      setMessage(`Added ${row.name}. Send them their page when you’re ready.`)
    } catch (err) {
      setError(err.message || 'Could not add them.')
    } finally {
      pauseRefresh.current = false
      setBusy(false)
    }
  }

  const copyLink = async (person) => {
    const { url } = whatsAppInvite(person)
    setError('')
    try {
      await copyText(url)
      setCopiedId(person.id)
      setMessage(`Copied ${person.name}’s link.`)
      clearTimeout(copiedTimer.current)
      copiedTimer.current = setTimeout(() => setCopiedId(null), 2000)
    } catch (err) {
      setError(err.message || 'Could not copy that link.')
    }
  }

  const remove = async (person) => {
    pauseRefresh.current = true
    const ok = confirm(`Delete ${person.name}, their writing, and their photos from the database?`)
    if (!ok) {
      pauseRefresh.current = false
      return
    }
    setError('')
    setMessage('')
    try {
      await deleteContributor(person.id)
      setPeople(await listBook())
      setMessage(`Removed ${person.name}.`)
    } catch (err) {
      setError(err.message || 'Could not remove them.')
    } finally {
      pauseRefresh.current = false
    }
  }

  const clearAll = async () => {
    pauseRefresh.current = true
    const ok = confirm('Delete every person, their writing, and their photos from the database?')
    if (!ok) {
      pauseRefresh.current = false
      return
    }
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await clearAllDetails()
      setPeople(await listBook())
      setMessage('Deleted every person, entry, and photo from the database.')
    } catch (err) {
      setError(err.message || 'Could not delete everything.')
    } finally {
      pauseRefresh.current = false
      setBusy(false)
    }
  }

  const writers = people.filter((p) => p.role !== 'srishti')
  const written = writers.filter((p) => writingStatus(p) === 'written').length
  const waiting = writers.filter((p) => writingStatus(p) === 'waiting').length

  if (!authed) {
    return (
      <main className="admin-desk mx-auto flex min-h-[100dvh] w-full max-w-sm flex-col justify-center px-5 py-8">
        <p className="font-hand text-[1.15rem] leading-none text-rose/75">just for you</p>
        <h1 className="mt-2 font-hand text-[2rem] leading-[1.05] text-ink sm:text-[2.15rem]">The people you asked</h1>
        <p className="mt-3 font-serif text-base italic leading-snug text-ink-soft">
          The list of who still needs to write for her.
        </p>
        <form onSubmit={login} className="mt-5 space-y-3">
          <input
            type="password"
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
          />
          {error && (
            <p role="alert" className="font-serif text-base italic leading-relaxed text-love">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full">
            Open the list
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="admin-desk mx-auto w-full max-w-[42rem] px-5 pb-8 pt-5 sm:px-8 sm:pt-6">
      <header className="text-center">
        <p className="font-hand text-[1.15rem] leading-none text-rose/75">for Srishti</p>
        <h1 className="mt-2 font-hand text-[2rem] leading-[1.05] text-ink sm:text-[2.15rem]">The people you asked</h1>
        <p className="quiet-copy mx-auto mt-3 font-serif italic text-ink-soft">
          {!ready
            ? 'One second…'
            : people.length === 0
              ? 'Nobody on the list yet.'
              : waiting === 0
                ? 'Everyone you asked has written.'
                : `${written} have written. ${waiting} still waiting.`}
        </p>
        <p className="mt-2 font-serif text-sm italic text-ink-faint">
          {isDemo
            ? 'Saved in this browser until a database is configured.'
            : 'Loaded from the database. Removing someone deletes them there.'}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <Link to="/" className="btn btn-ghost">
            Her book
          </Link>
          <Link to="/write" className="btn btn-ghost">
            Home
          </Link>
          <button type="button" className="btn btn-ghost text-rose" onClick={clearAll} disabled={busy}>
            Delete all details
          </button>
        </div>
      </header>

      <form onSubmit={invite} className="paper-sheet mt-5 rounded-2xl px-3.5 py-3 sm:px-4">
        <p className="font-serif text-base italic leading-snug text-ink-soft">
          Someone missing? Add their name, then send them their page.
        </p>
        <div className="mt-2.5 grid gap-1.5 sm:grid-cols-[1fr_9.75rem_auto] sm:items-center">
          <input
            className="field font-hand"
            placeholder="Their name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="off"
          />
          <select className="field" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="contributor">Writing for her</option>
            <option value="admin">Shankar</option>
            <option value="srishti">Srishti</option>
          </select>
          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Add them
          </button>
        </div>
        {message && <p className="mt-2 font-serif text-base italic leading-relaxed text-ink">{message}</p>}
        {error && (
          <p role="alert" className="mt-2 font-serif text-base italic leading-relaxed text-love">
            {error}
          </p>
        )}
      </form>

      <ul className="paper-sheet mt-3 divide-y divide-rose/15 overflow-hidden rounded-2xl">
        {people.map((p) => {
          const status = writingStatus(p)
          const ask = whatsAppInvite(p)
          return (
            <li key={p.id} className="px-3.5 py-1.5 sm:px-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 font-hand text-[1.5rem] leading-none text-ink">{p.name}</p>
                {status && (
                  <p className={`shrink-0 font-hand text-[1.15rem] leading-none ${status === 'written' ? 'text-sage' : 'text-rose'}`}>
                    {status}
                  </p>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {p.role !== 'srishti' && (
                  <a className="btn btn-primary" href={ask.href} target="_blank" rel="noreferrer">
                    WhatsApp
                  </a>
                )}
                <button type="button" className="btn btn-ghost" onClick={() => copyLink(p)}>
                  {copiedId === p.id ? 'Copied' : 'Copy link'}
                </button>
                <Link className="btn btn-ghost" to={`/p/${p.token}`} target="_blank" rel="noreferrer">
                  Open
                </Link>
                {p.entry && (
                  <button type="button" className="btn btn-ghost" onClick={() => setPreview(p)}>
                    Read
                  </button>
                )}
                <button type="button" className="btn btn-ghost text-rose" onClick={() => remove(p)}>
                  Remove
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-4 sm:items-center"
          onClick={() => setPreview(null)}
        >
          <article
            className="paper-sheet max-h-[85dvh] w-full max-w-[38rem] overflow-y-auto rounded-2xl px-5 py-4 sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-hand text-[1.85rem] leading-none text-ink">{preview.name}</h2>
            {relationToHer(preview.entry) && (
              <p className="mt-1 font-serif text-base italic text-ink-soft">{relationToHer(preview.entry)}</p>
            )}
            <div className="ink-rule my-3" />
            <p className="whitespace-pre-wrap font-serif text-base leading-[1.65] text-ink">
              {displayLetter(preview.entry)}
            </p>
            <button type="button" className="btn btn-primary mt-4" onClick={() => setPreview(null)}>
              Close
            </button>
          </article>
        </div>
      )}
    </main>
  )
}
