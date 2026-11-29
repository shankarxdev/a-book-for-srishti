import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ContributorHub from './ContributorHub'
import SrishtiGiftPage from './SrishtiGiftPage'
import { getByToken, listBook, rememberViewer } from '../lib/store'

/**
 * Magic-link router:
 * - Srishti → immersive gift notebook
 * - Everyone else → contributor hub (write + browse)
 * Admin tooling lives only at /admin
 */
export default function PortalPage() {
  const { token } = useParams()
  const [viewer, setViewer] = useState(null)
  const [people, setPeople] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [book, me] = await Promise.all([listBook(), getByToken(token)])
      if (!me) {
        setError('This link isn’t valid. Ask Shankar for your personal invitation.')
        setViewer(null)
        setPeople([])
        return
      }
      setViewer(me)
      setPeople(book)
      rememberViewer(me)
    } catch (err) {
      setError(err.message || 'Could not open this link.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    refresh()
  }, [refresh])

  if (loading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#f3ebe0] px-6">
        <p className="font-hand text-3xl text-ink-soft">One moment…</p>
      </main>
    )
  }

  if (error || !viewer) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-lg flex-col items-center justify-center px-6 text-center">
        <p className="font-hand text-5xl text-ink">Hmm</p>
        <p className="mt-3 font-serif text-sm italic text-ink-soft">{error}</p>
        <Link to="/" className="btn btn-ghost mt-8">
          Home
        </Link>
      </main>
    )
  }

  if (viewer.role === 'srishti') {
    return <SrishtiGiftPage people={people} />
  }

  return <ContributorHub viewer={viewer} people={people} onRefresh={refresh} />
}
