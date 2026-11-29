import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Atmosphere from '../components/Atmosphere'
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
        setError('This link isn’t yours. Ask Shankar for the one with your name on it.')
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
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 sm:px-8">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere intensity="light" mood="warm" />
        </div>
        <p className="status-line soft-wait relative z-10 font-hand text-ink-soft">One second…</p>
      </main>
    )
  }

  if (error || !viewer) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 text-center sm:px-8">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere intensity="light" mood="warm" />
        </div>
        <div className="relative z-10 max-w-[38rem]">
          <p className="panel-title font-hand text-ink">That link doesn’t open</p>
          <p className="quiet-copy mx-auto mt-4 font-serif italic text-ink-soft">{error}</p>
          <Link to="/write" className="btn btn-ghost mt-6">
            Home
          </Link>
        </div>
      </main>
    )
  }

  if (viewer.role === 'srishti') {
    return <SrishtiGiftPage people={people} />
  }

  return <ContributorHub viewer={viewer} people={people} onRefresh={refresh} />
}
