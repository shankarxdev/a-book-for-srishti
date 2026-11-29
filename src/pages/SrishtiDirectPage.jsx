import { useEffect, useState } from 'react'
import Atmosphere from '../components/Atmosphere'
import SrishtiGiftPage from './SrishtiGiftPage'
import { listBook } from '../lib/store'

/**
 * Srishti's private gift URL — no name gate.
 * Share only: /for-you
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
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere density={22} motes={40} softHearts />
        </div>
        <p className="relative z-10 animate-pulse font-hand text-3xl text-ink-soft sm:text-4xl">
          Opening something soft…
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-6 text-center">
        <div className="pointer-events-none absolute inset-0">
          <Atmosphere density={14} motes={24} />
        </div>
        <p className="relative z-10 font-serif italic text-ink-soft">{error}</p>
      </main>
    )
  }

  return <SrishtiGiftPage people={people} />
}
