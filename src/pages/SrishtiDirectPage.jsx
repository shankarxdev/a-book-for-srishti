import { useEffect, useState } from 'react'
import Atmosphere from '../components/Atmosphere'
import SrishtiGiftPage from './SrishtiGiftPage'
import { listBook } from '../lib/store'

/**
 * Srishti's private gift — no name gate.
 * Share: /  (/for-you still redirects here.)
 */
export default function SrishtiDirectPage() {
  const [people, setPeople] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    listBook()
      .then((book) => {
        if (!cancelled) setPeople(book)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not open the notebook.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 sm:px-8">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere intensity="light" />
        </div>
        <p className="status-line soft-wait relative z-10 font-hand text-ink-soft">
          Opening your book…
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 text-center sm:px-8">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere intensity="light" />
        </div>
        <p className="quiet-copy relative z-10 font-serif italic text-ink-soft">{error}</p>
      </main>
    )
  }

  return <SrishtiGiftPage people={people} />
}
