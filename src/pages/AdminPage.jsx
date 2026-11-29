import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Loader2, MessageCircle, Trash2 } from 'lucide-react'
import { whatsAppInvite, writingStatus } from '../lib/invite'
import {
  answersFromEntry,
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

// iOS and Android often submit "Admin" or "admin " from a password field.
// The stored word stays lowercase admin. Accept only that word, trimmed, in any case.
function acceptsAdminPassword(typed, stored) {
  const entered = String(typed ?? '').trim()
  const expectedWord = String(stored ?? '').trim()
  if (expectedWord.toLowerCase() === 'admin') return entered.toLowerCase() === 'admin'
  return entered === expectedWord
}

const PAGE_MARKS = [
  { key: 'herself', label: 'herself' },
  { key: 'memory', label: 'a day' },
  { key: 'carry', label: 'carry' },
  { key: 'quiet', label: 'quiet' },
  { key: 'note', label: 'a note' },
]

function roleWord(person) {
  const label = person.role === 'admin' ? 'Shankar' : person.role === 'srishti' ? 'Twinkle' : ''
  if (!label) return ''
  const name = String(person.name || '').trim().toLocaleLowerCase()
  if (name === label.toLocaleLowerCase()) return ''
  return label
}

function dayLabel(stamp) {
  if (!stamp) return ''
  const date = new Date(stamp)
  if (Number.isNaN(date.getTime())) return ''
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  })
}

function pageMarks(person) {
  const answers = answersFromEntry(person.entry)
  const marks = PAGE_MARKS.map((page) => ({
    ...page,
    filled: Boolean(String(answers[page.key] || '').trim()),
  }))
  const filled = marks.filter((mark) => mark.filled).length
  if (!filled && writingStatus(person) === 'written') return { kind: 'letter' }
  return { kind: 'pages', marks, filled }
}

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

function PageLine({ person }) {
  const pages = pageMarks(person)
  if (pages.kind === 'letter') return <p className="admin-page-line font-hand text-ink">a letter</p>
  return (
    <p className="admin-page-line font-hand">
      <span className="admin-page-count">
        {pages.filled} of {pages.marks.length}
      </span>
      {pages.marks.map((mark, index) => (
        <span key={mark.key} className={mark.filled ? 'is-filled' : 'is-open'}>
          {index > 0 ? <span className="admin-page-dot"> · </span> : null}
          {mark.label}
        </span>
      ))}
    </p>
  )
}

function PersonActions({ person, copiedId, onCopy, onRead, onRemove }) {
  const ask = whatsAppInvite(person)
  return (
    <div className="admin-actions">
      {person.role !== 'srishti' && (
        <a
          className="admin-icon"
          href={ask.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp ${person.name}`}
          title={`WhatsApp ${person.name}`}
        >
          <MessageCircle aria-hidden="true" strokeWidth={1.75} />
        </a>
      )}
      <button type="button" className="admin-chip font-hand" onClick={() => onCopy(person)}>
        {copiedId === person.id ? 'Copied' : 'Copy link'}
      </button>
      <Link className="admin-chip font-hand" to={`/p/${person.token}`} target="_blank" rel="noreferrer">
        Open
      </Link>
      {person.entry && (
        <button type="button" className="admin-chip font-hand" onClick={() => onRead(person)}>
          Read
        </button>
      )}
      <button
        type="button"
        className="admin-icon admin-icon-remove"
        onClick={() => onRemove(person)}
        aria-label={`Remove ${person.name}`}
        title={`Remove ${person.name}`}
      >
        <Trash2 aria-hidden="true" strokeWidth={1.75} />
      </button>
    </div>
  )
}

function PersonRow({ person, copiedId, onCopy, onRead, onRemove }) {
  const status = writingStatus(person)
  const relation = relationToHer(person.entry)
  const wroteAt = person.entry?.updated_at || person.entry?.created_at
  const when = status === 'written' ? dayLabel(wroteAt) : dayLabel(person.created_at)
  const whenWord = status === 'written' ? 'wrote' : 'added'
  const role = roleWord(person)

  return (
    <tr className="admin-person">
      <td className="admin-cell admin-cell-who">
        <div className="admin-who">
          <p className="admin-name font-hand text-ink">{person.name}</p>
          {role && <p className="admin-role font-hand">{role}</p>}
        </div>
      </td>
      <td className="admin-cell admin-cell-relation">
        <p className="admin-relation font-serif italic text-ink-soft">{relation || '—'}</p>
      </td>
      <td className="admin-cell admin-cell-pages">
        <div className="admin-pages">
          {status === 'written' ? (
            <PageLine person={person} />
          ) : status === 'waiting' ? (
            <p className="admin-page-line font-hand text-rose">no page yet</p>
          ) : (
            <p className="admin-page-line font-hand text-love">her book</p>
          )}
        </div>
      </td>
      <td className="admin-cell admin-cell-when">
        <p className="admin-when" title={when ? `${whenWord} ${when}` : undefined}>
          <span className="font-hand text-ink">{when || '—'}</span>
          {when && <span className="font-serif italic text-ink-faint">{whenWord}</span>}
        </p>
      </td>
      <td className="admin-cell admin-cell-actions">
        <PersonActions
          person={person}
          copiedId={copiedId}
          onCopy={onCopy}
          onRead={onRead}
          onRemove={onRemove}
        />
      </td>
    </tr>
  )
}

function LedgerGroup({ title, count, tone, people, empty, rowProps }) {
  return (
    <tbody>
      <tr className="admin-band">
        <td colSpan={5} className={`admin-band-cell ${tone}`}>
          <div className="admin-band-row">
            <h2 className="font-hand">{title}</h2>
            <p className="font-hand">{count}</p>
          </div>
        </td>
      </tr>
      {people.length === 0 && empty ? (
        <tr className="admin-empty-row">
          <td colSpan={5} className="admin-empty font-serif italic text-ink-soft">
            {empty}
          </td>
        </tr>
      ) : (
        people.map((person) => <PersonRow key={person.id} person={person} {...rowProps} />)
      )}
    </tbody>
  )
}

/**
 * Shankar’s list — who still owes her a page, and the link to send them.
 */
export default function AdminPage() {
  const expected = import.meta.env.VITE_ADMIN_PASSWORD || 'srishti'
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(ADMIN_KEY) === '1')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
    if (acceptsAdminPassword(password, expected)) {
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
  const writtenPeople = writers.filter((p) => writingStatus(p) === 'written')
  const waitingPeople = writers.filter((p) => writingStatus(p) === 'waiting')
  const hers = people.filter((p) => p.role === 'srishti')
  const written = writtenPeople.length
  const waiting = waitingPeople.length

  if (!authed) {
    return (
      <main className="admin-desk mx-auto flex min-h-[100dvh] w-full max-w-sm flex-col justify-center px-5 py-8">
        <p className="font-hand text-[1.15rem] text-rose/75">just for you</p>
        <h1 className="mt-2 font-hand text-[2rem] text-ink sm:text-[2.15rem]">The people you asked</h1>
        <p className="mt-3 font-serif text-base italic leading-snug text-ink-soft">
          The list of who still needs to write for her.
        </p>
        <form onSubmit={login} className="mt-5 space-y-3" autoComplete="off">
          <div className="admin-password">
            <input
              type={showPassword ? 'text' : 'password'}
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button
              type="button"
              className="admin-eye"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setShowPassword((open) => !open)}
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" strokeWidth={1.75} />
              ) : (
                <Eye aria-hidden="true" strokeWidth={1.75} />
              )}
            </button>
          </div>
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

  const statusLine = !ready
    ? 'One second…'
    : people.length === 0
      ? 'Nobody on the list yet.'
      : waiting === 0
        ? 'Everyone you asked has written.'
        : 'Send a page to anyone still waiting. Read the ones already in the book.'

  const rowProps = {
    copiedId,
    onCopy: copyLink,
    onRead: setPreview,
    onRemove: remove,
  }

  return (
    <main className="admin-desk mx-auto w-full max-w-[120rem] px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <header className="admin-head">
        <div className="admin-head-copy">
          <p className="font-hand text-[1.15rem] text-rose/75">for Twinkle</p>
          <h1 className="mt-1 font-hand text-[2rem] text-ink sm:text-[2.35rem]">The people you asked</h1>
          <p className="mt-1 max-w-[36rem] font-serif text-[0.98rem] italic leading-snug text-ink-soft">{statusLine}</p>
          <p className="mt-1 font-serif text-sm italic text-ink-faint">
            {isDemo
              ? 'Saved in this browser until a database is configured.'
              : 'Loaded from the database. Removing someone deletes them there.'}
          </p>
        </div>
        {ready && (
          <p className="admin-tally">
            <span className="font-hand text-rose">{waiting}</span>
            <span className="font-serif italic">still waiting</span>
            <span className="admin-tally-dot" aria-hidden="true" />
            <span className="font-hand text-sage">{written}</span>
            <span className="font-serif italic">have written</span>
            <span className="admin-tally-dot" aria-hidden="true" />
            <span className="font-hand text-ink">{people.length}</span>
            <span className="font-serif italic">on the list</span>
          </p>
        )}
        <nav className="admin-nav" aria-label="Admin">
          <Link to="/" className="admin-chip font-hand">
            Her book
          </Link>
          <Link to="/write" className="admin-chip font-hand">
            Home
          </Link>
          <button type="button" className="admin-chip admin-chip-danger font-hand" onClick={clearAll} disabled={busy}>
            Delete all details
          </button>
        </nav>
      </header>

      <form onSubmit={invite} className="paper-sheet admin-add mt-4 rounded-2xl">
        <div className="admin-add-row">
          <p className="font-serif text-[0.98rem] italic leading-snug text-ink-soft">
            Someone missing? Add their name, then send them their page.
          </p>
          <input
            className="field font-hand"
            placeholder="Their name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="off"
          />
          <select className="field" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Who they are">
            <option value="contributor">Writing for her</option>
            <option value="admin">Shankar</option>
            <option value="srishti">Twinkle</option>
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

      {ready && people.length > 0 && (
        <div className="paper-sheet admin-ledger mt-3 rounded-2xl">
          <table className="admin-table">
            <colgroup>
              <col className="admin-col-name" />
              <col className="admin-col-relation" />
              <col className="admin-col-pages" />
              <col className="admin-col-when" />
              <col className="admin-col-actions" />
            </colgroup>
            <thead className="admin-cols font-serif italic text-ink-faint">
              <tr>
                <th scope="col" className="admin-col-name">
                  name
                </th>
                <th scope="col" className="admin-col-relation">
                  to her
                </th>
                <th scope="col" className="admin-col-pages">
                  pages
                </th>
                <th scope="col" className="admin-col-when">
                  when
                </th>
                <th scope="col" className="admin-col-actions">
                  actions
                </th>
              </tr>
            </thead>
            <LedgerGroup
              title="Still waiting"
              count={waiting}
              tone="is-wait"
              people={waitingPeople}
              empty="No one left to nudge."
              rowProps={rowProps}
            />
            <LedgerGroup
              title="Have written"
              count={written}
              tone="is-written"
              people={writtenPeople}
              empty="No pages in the book yet."
              rowProps={rowProps}
            />
            {hers.length > 0 && (
              <LedgerGroup title="Twinkle" count={hers.length} tone="is-hers" people={hers} rowProps={rowProps} />
            )}
          </table>
        </div>
      )}

      {preview && (
        <div className="admin-read" onClick={() => setPreview(null)}>
          <article
            className="paper-sheet admin-preview"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-read-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="admin-read-title" className="font-hand text-[1.85rem] text-ink">
              {preview.name}
            </h2>
            {relationToHer(preview.entry) && (
              <p className="mt-1 font-serif text-base italic text-ink-soft">{relationToHer(preview.entry)}</p>
            )}
            {writingStatus(preview) === 'written' && (
              <div className="mt-2">
                <PageLine person={preview} />
              </div>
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
