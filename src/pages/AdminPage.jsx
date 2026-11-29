import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, Eye, Loader2, Plus, Trash2 } from 'lucide-react'
import {
  createContributor,
  deleteContributor,
  listBook,
  updateSortOrder,
} from '../lib/store'

const ADMIN_KEY = 'for-srishti-admin'

/**
 * Separate host tool — not part of the gift experience.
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

  const refresh = async () => setPeople(await listBook())

  useEffect(() => {
    if (!authed) return
    refresh().catch((err) => setError(err.message))
  }, [authed])

  const login = (e) => {
    e.preventDefault()
    if (password === expected) {
      sessionStorage.setItem(ADMIN_KEY, '1')
      setAuthed(true)
      setError('')
    } else setError('Wrong password.')
  }

  const invite = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const row = await createContributor({ name: name.trim(), role })
      setName('')
      setRole('contributor')
      await refresh()
      setMessage(`Created. Link: ${window.location.origin}/p/${row.token}`)
    } catch (err) {
      setError(err.message || 'Could not create invite.')
    } finally {
      setBusy(false)
    }
  }

  const copyLink = async (token) => {
    const url = `${window.location.origin}/p/${token}`
    await navigator.clipboard.writeText(url)
    setMessage(`Copied ${url}`)
  }

  const remove = async (person) => {
    if (!confirm(`Remove ${person.name} and their page?`)) return
    await deleteContributor(person.id)
    await refresh()
  }

  const move = async (id, dir) => {
    const list = people.filter((p) => p.role !== 'srishti')
    const idx = list.findIndex((p) => p.id === id)
    const swap = idx + dir
    if (idx < 0 || swap < 0 || swap >= list.length) return
    const next = list.slice()
    ;[next[idx], next[swap]] = [next[swap], next[idx]]
    await updateSortOrder(next.map((p, i) => ({ id: p.id, sort_order: i + 1 })))
    await refresh()
  }

  const written = people.filter((p) => p.entry && p.role !== 'srishti').length
  const waiting = people.filter((p) => !p.entry && p.role === 'contributor').length

  if (!authed) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-sm flex-col justify-center px-6 font-sans">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">Host tools</p>
        <h1 className="mt-2 text-3xl font-semibold text-stone-900">Admin</h1>
        <p className="mt-2 text-sm text-stone-500">Separate from Srishti’s gift notebook.</p>
        <form onSubmit={login} className="mt-8 space-y-4">
          <input
            type="password"
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-stone-900"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white">
            Enter
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="min-h-[100dvh] bg-stone-100 font-sans text-stone-900">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">Host tools</p>
            <h1 className="mt-1 text-3xl font-semibold">Notebook admin</h1>
          </div>
          <div className="flex gap-2">
            <Link to="/for-you" className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm">
              Preview Srishti (/for-you)
            </Link>
            <Link to="/" className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm">
              Home
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            ['People', people.length],
            ['Written', written],
            ['Waiting', waiting],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">{label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>

        <form onSubmit={invite} className="mt-6 space-y-3 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <p className="text-sm text-stone-600">
            Add invited names for the home name-gate. Srishti’s gift opens at{' '}
            <span className="font-medium text-stone-800">/for-you</span> (no typing). Contributors
            still use the home page.
          </p>
          <div className="grid gap-2 sm:grid-cols-[1fr_160px_auto]">
            <input
              className="rounded-xl border border-stone-200 px-3 py-2.5"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <select
              className="rounded-xl border border-stone-200 px-3 py-2.5"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="contributor">Contributor</option>
              <option value="admin">Admin (Shankar)</option>
              <option value="srishti">Srishti (gift view)</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add
            </button>
          </div>
          {message && <p className="break-all text-sm text-emerald-700">{message}</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>

        <ul className="mt-6 space-y-2">
          {people.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold">{p.name}</p>
                <p className="text-xs text-stone-500">
                  {p.role}
                  {p.entry ? ' · written' : ' · waiting'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {p.role !== 'srishti' && (
                  <>
                    <button type="button" className="rounded-lg border border-stone-200 px-2 py-1 text-sm" onClick={() => move(p.id, -1)}>
                      ↑
                    </button>
                    <button type="button" className="rounded-lg border border-stone-200 px-2 py-1 text-sm" onClick={() => move(p.id, 1)}>
                      ↓
                    </button>
                  </>
                )}
                {p.entry && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-sm"
                    onClick={() => setPreview(p)}
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                )}
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-sm"
                  onClick={() => copyLink(p.token)}
                >
                  <Copy className="h-3.5 w-3.5" /> Link
                </button>
                <Link to={`/p/${p.token}`} className="rounded-lg border border-stone-200 px-2 py-1 text-sm">
                  Open
                </Link>
                <button
                  type="button"
                  className="rounded-lg border border-red-200 px-2 py-1 text-sm text-red-700"
                  onClick={() => remove(p)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="max-h-[80dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-semibold">{preview.name}</h2>
            <p className="mt-1 text-sm text-stone-500">{preview.entry?.relation_note}</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
              {preview.entry?.body}
            </p>
            <button
              type="button"
              className="mt-6 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white"
              onClick={() => setPreview(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
