import { ANSWER_COLUMNS } from './store'

/** Personal portal. Copy and WhatsApp both use this address. */
export function portalUrl(token, origin) {
  const root = origin || (typeof window !== 'undefined' ? window.location.origin : '')
  return `${root}/p/${token}`
}

/**
 * Spoken note from Shankar. The page address is that person’s own portal.
 * @returns {{ url: string, text: string, href: string }}
 */
export function whatsAppInvite(person, origin) {
  const url = portalUrl(person?.token, origin)
  const first = String(person?.name || '')
    .trim()
    .split(/\s+/)[0]
  const hello = first ? `Hey ${first}.` : 'Hey.'
  const text = `${hello} I made a few pages for Twinkle, before she leaves. If you have a little while, would you write something about her? ${url}`
  return { url, text, href: `https://wa.me/?text=${encodeURIComponent(text)}` }
}

/** Written when any answer column has text. An older row that only has body still counts. */
export function writingStatus(person) {
  if (!person || person.role === 'srishti') return null
  const entry = person.entry
  if (!entry) return 'waiting'
  const pieces = ANSWER_COLUMNS.map((key) => entry[key])
  pieces.push(entry.body)
  return pieces.some((value) => String(value || '').trim()) ? 'written' : 'waiting'
}
