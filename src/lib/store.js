import { isDemo, supabase } from './supabase'
import { loadDemo, newToken, saveDemo } from './demo'

function joinRows(contributors, entries) {
  const byContributor = Object.fromEntries((entries || []).map((e) => [e.contributor_id, e]))
  return (contributors || [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
    .map((c) => ({
      ...c,
      entry: byContributor[c.id] || null,
    }))
}

export async function listBook() {
  if (isDemo) {
    const data = loadDemo()
    return joinRows(data.contributors, data.entries)
  }

  const [{ data: contributors, error: cErr }, { data: entries, error: eErr }] = await Promise.all([
    supabase.from('contributors').select('*').order('sort_order').order('created_at'),
    supabase.from('entries').select('*'),
  ])
  if (cErr) throw cErr
  if (eErr) throw eErr
  return joinRows(contributors, entries)
}

export async function getByToken(token) {
  const people = await listBook()
  return people.find((p) => p.token === token) || null
}

/** Soft name match for the welcome gate (spaces/case; common aliases). */
export function normalizePersonName(value) {
  return String(value || '')
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, '')
}

const NAME_ALIASES = {
  shankar: ['shankar'],
  srishti: ['srishti', 'sristhi'],
  sancharina: ['sancharina'],
  dishani: ['dishani', 'dishaani', 'disha'],
  srijani: ['srijani', 'srijoni'],
  srijonee: ['srijonee'],
  srimoyee: ['srimoyee'],
  sandesh: ['sandesh'],
  gulluri: ['gulluri'],
  susmit: ['susmit'],
}

function aliasKeysFor(input) {
  const key = normalizePersonName(input)
  if (!key) return []
  const keys = [key]
  for (const [canon, list] of Object.entries(NAME_ALIASES)) {
    if (list.some((a) => normalizePersonName(a) === key) || canon === key) {
      keys.push(canon, ...list.map(normalizePersonName))
    }
  }
  return [...new Set(keys)]
}

export async function findByName(input) {
  const people = await listBook()
  const keys = aliasKeysFor(input)
  if (!keys.length) return null
  return (
    people.find((p) => {
      const nameKey = normalizePersonName(p.name)
      return keys.includes(nameKey) || aliasKeysFor(p.name).some((k) => keys.includes(k))
    }) || null
  )
}

export const SESSION_VIEWER_KEY = 'for-srishti-viewer-id'

export function rememberViewer(person) {
  if (person?.id) sessionStorage.setItem(SESSION_VIEWER_KEY, person.id)
}

export function forgetViewer() {
  sessionStorage.removeItem(SESSION_VIEWER_KEY)
}

export async function getRememberedViewer() {
  const id = sessionStorage.getItem(SESSION_VIEWER_KEY)
  if (!id) return null
  const people = await listBook()
  return people.find((p) => p.id === id) || null
}

/** Build a soft letter body from guided answers (shown in Srishti's book). */
export function composeLetterBody({ learned, memory, carry }) {
  const parts = []
  if (learned?.trim()) {
    parts.push(`What I’ve learned from you\n${learned.trim()}`)
  }
  if (memory?.trim()) {
    parts.push(`A memory I keep\n${memory.trim()}`)
  }
  if (carry?.trim()) {
    parts.push(`What I want you to carry\n${carry.trim()}`)
  }
  return parts.join('\n\n')
}

export function photoUrl(path) {
  if (!path) return null
  if (path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('http')) return path
  if (isDemo) return path
  const { data } = supabase.storage.from('memory-photos').getPublicUrl(path)
  return data?.publicUrl || null
}

export async function upsertEntry(contributorId, { body, relation_note, photoFile, existingPhotoPath }) {
  let photo_path = existingPhotoPath || null

  if (photoFile) {
    if (isDemo) {
      photo_path = await fileToDataUrl(photoFile)
    } else {
      const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase()
      const path = `${contributorId}/${Date.now()}.${ext}`
      const { error } = await supabase.storage.from('memory-photos').upload(path, photoFile, {
        upsert: true,
        contentType: photoFile.type || 'image/jpeg',
      })
      if (error) throw error
      photo_path = path
    }
  }

  const payload = {
    contributor_id: contributorId,
    body: String(body || '').trim(),
    relation_note: String(relation_note || '').trim() || null,
    photo_path,
    updated_at: new Date().toISOString(),
  }

  if (isDemo) {
    const data = loadDemo()
    const existing = data.entries.find((e) => e.contributor_id === contributorId)
    if (existing) {
      Object.assign(existing, payload)
    } else {
      data.entries.push({
        id: `e-${Date.now()}`,
        created_at: new Date().toISOString(),
        ...payload,
      })
    }
    saveDemo(data)
    return payload
  }

  const { data, error } = await supabase
    .from('entries')
    .upsert(payload, { onConflict: 'contributor_id' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function createContributor({ name, role = 'contributor' }) {
  const token = newToken()
  if (isDemo) {
    const data = loadDemo()
    const maxSort = Math.max(0, ...data.contributors.map((c) => c.sort_order || 0))
    const row = {
      id: `c-${Date.now()}`,
      token,
      name: name.trim(),
      role,
      sort_order: role === 'srishti' ? 999 : maxSort + 1,
      created_at: new Date().toISOString(),
    }
    data.contributors.push(row)
    saveDemo(data)
    return row
  }

  const { count } = await supabase.from('contributors').select('*', { count: 'exact', head: true })
  const { data, error } = await supabase
    .from('contributors')
    .insert({
      token,
      name: name.trim(),
      role,
      sort_order: role === 'srishti' ? 999 : (count || 0) + 1,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteContributor(id) {
  if (isDemo) {
    const data = loadDemo()
    data.contributors = data.contributors.filter((c) => c.id !== id)
    data.entries = data.entries.filter((e) => e.contributor_id !== id)
    saveDemo(data)
    return
  }
  const { error } = await supabase.from('contributors').delete().eq('id', id)
  if (error) throw error
}

export async function updateSortOrder(items) {
  if (isDemo) {
    const data = loadDemo()
    for (const item of items) {
      const row = data.contributors.find((c) => c.id === item.id)
      if (row) row.sort_order = item.sort_order
    }
    saveDemo(data)
    return
  }
  await Promise.all(
    items.map((item) =>
      supabase.from('contributors').update({ sort_order: item.sort_order }).eq('id', item.id),
    ),
  )
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function canEdit(person, viewer) {
  if (!viewer || !person) return false
  if (viewer.role === 'admin') return true
  if (viewer.role === 'srishti') return false
  return viewer.id === person.id
}

export function isReadOnlyViewer(viewer) {
  return !viewer || viewer.role === 'srishti'
}
