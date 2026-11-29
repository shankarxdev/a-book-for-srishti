import { isDemo, supabase } from './supabase'
import { loadDemo, newToken, saveDemo } from './demo'

function herPhotoRecords(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((photo, index) => {
      if (typeof photo === 'string') return { storage_path: photo, sort_order: index }
      if (!photo?.storage_path) return null
      return {
        id: photo.id || null,
        entry_id: photo.entry_id || null,
        contributor_id: photo.contributor_id || null,
        storage_path: photo.storage_path,
        sort_order: Number.isFinite(photo.sort_order) ? photo.sort_order : index,
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.sort_order - b.sort_order || String(a.id || '').localeCompare(String(b.id || '')))
}

function groupHerPhotos(rows) {
  const byEntry = new Map()
  const byContributor = new Map()
  for (const row of herPhotoRecords(rows)) {
    if (row.entry_id) {
      const list = byEntry.get(row.entry_id) || []
      list.push(row)
      byEntry.set(row.entry_id, list)
    }
    if (row.contributor_id) {
      const list = byContributor.get(row.contributor_id) || []
      list.push(row)
      byContributor.set(row.contributor_id, list)
    }
  }
  return { byEntry, byContributor }
}

function herPhotosForEntry(entry, grouped) {
  const embedded = herPhotoRecords(entry?.her_photos)
  if (embedded.length) return embedded
  if (!entry) return []
  const fromEntry = entry.id ? grouped.byEntry.get(entry.id) : null
  if (fromEntry?.length) return fromEntry
  return grouped.byContributor.get(entry.contributor_id) || []
}

function joinRows(contributors, entries, herPhotos = []) {
  const byContributor = Object.fromEntries((entries || []).map((e) => [e.contributor_id, e]))
  const grouped = groupHerPhotos(herPhotos)
  return (contributors || [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
    .map((c) => {
      const entry = byContributor[c.id] || null
      if (!entry) return { ...c, entry: null }
      return { ...c, entry: { ...entry, her_photos: herPhotosForEntry(entry, grouped) } }
    })
}

function isMissingEntryPhotos(error) {
  if (!error) return false
  const message = String(error.message || '').toLowerCase()
  const code = String(error.code || '')
  if (code === '42P01' || code === 'PGRST205') return true
  if (!message.includes('entry_photos')) return false
  return message.includes('does not exist') || message.includes('schema cache') || message.includes('could not find')
}

/** Reads every row. The API returns pages, and a writer may add as many photos as they want. */
async function eachRange(load) {
  const size = 1000
  const rows = []
  const seen = new Set()
  for (let from = 0; ; from += size) {
    const { data, error } = await load(from, from + size - 1)
    if (error) return { error, data: null }
    const chunk = data || []
    let fresh = 0
    for (const row of chunk) {
      const key = row?.id || `${row?.storage_path || ''}:${rows.length}`
      if (seen.has(key)) continue
      seen.add(key)
      rows.push(row)
      fresh += 1
    }
    if (!chunk.length || chunk.length < size || !fresh) return { error: null, data: rows }
  }
}

async function listHerPhotos() {
  const { data, error } = await eachRange((from, to) =>
    supabase
      .from('entry_photos')
      .select('id, entry_id, contributor_id, storage_path, sort_order')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to),
  )
  if (error) {
    if (isMissingEntryPhotos(error)) return []
    throw error
  }
  return data || []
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
  const photos = await listHerPhotos()
  return joinRows(contributors, entries, photos)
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

/**
 * Book-page titles for each answer column.
 * `legacy` headings stay recognizable so a letter still packed in `body` can be split.
 */
export const LETTER_SECTIONS = [
  {
    key: 'herself',
    title: 'When you’re yourself',
    legacy: ['What I’ve learned from you'],
  },
  {
    key: 'memory',
    title: 'A day I still think about',
    legacy: ['A memory I keep'],
  },
  {
    key: 'carry',
    title: 'One thing to carry',
    legacy: ['What I want you to carry'],
  },
  {
    key: 'quiet',
    title: 'When Canada gets quiet',
    legacy: [],
  },
  {
    key: 'note',
    title: 'Something I need you to know',
    legacy: [],
  },
]

/** Whole letter, including a long closing note. Matches the old entries.body check. */
export const LETTER_BODY_MAX = 16000

/** Answer columns on entries. Relation is separate from these page answers. */
export const ANSWER_COLUMNS = [
  'when_she_is_herself',
  'a_day_with_her',
  'one_thing_to_carry',
  'when_canada_is_quiet',
  'message_for_her',
]

const ANSWER_FIELD = {
  herself: 'when_she_is_herself',
  memory: 'a_day_with_her',
  carry: 'one_thing_to_carry',
  quiet: 'when_canada_is_quiet',
  note: 'message_for_her',
}

function headingKey(value) {
  return String(value || '')
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
}

function sectionForTitle(title) {
  const heading = headingKey(title)
  return LETTER_SECTIONS.find(
    (section) => headingKey(section.title) === heading || section.legacy.some((item) => headingKey(item) === heading),
  )
}

/** Split a saved letter on its headings. Blank lines inside an answer stay with that answer. */
export function splitLetterSections(body = '') {
  const text = String(body || '').replace(/\r\n/g, '\n').trim()
  if (!text) return []
  const lines = text.split('\n')
  const marks = []
  for (let i = 0; i < lines.length; i++) {
    const prevBlank = i === 0 || lines[i - 1].trim() === ''
    if (!prevBlank) continue
    const section = sectionForTitle(lines[i])
    if (section) marks.push({ index: i, section, title: lines[i].trim() })
  }
  if (!marks.length) return null
  return marks.map((mark, m) => {
    const start = mark.index + 1
    const end = m + 1 < marks.length ? marks[m + 1].index : lines.length
    return {
      key: mark.section.key,
      title: mark.title,
      body: lines.slice(start, end).join('\n').trim(),
    }
  })
}

/**
 * Joins answers only so the form can check length.
 * A save does not write this string. Each answer goes to its own column.
 */
export function composeLetterBody(answers = {}) {
  const values = {
    herself: answers.herself ?? answers.learned,
    memory: answers.memory,
    carry: answers.carry,
    quiet: answers.quiet,
    note: answers.note,
  }
  return LETTER_SECTIONS.filter((section) => section.key === 'note' || String(values[section.key] || '').trim())
    .map((section) => {
      const text = String(values[section.key] || '').trim()
      return text ? `${section.title}\n${text}` : section.title
    })
    .join('\n\n')
}

/** Pull saved answers back into the form. Old headings map onto the new questions. */
export function parseLetterBody(body = '') {
  const found = { herself: '', memory: '', carry: '', quiet: '', note: '' }
  const text = String(body || '').trim()
  if (!text) return found
  const sections = splitLetterSections(text)
  if (!sections) {
    found.memory = text
    return found
  }
  for (const section of sections) {
    if (!section.body) continue
    found[section.key] = found[section.key] ? `${found[section.key]}\n\n${section.body}` : section.body
  }
  return found
}

function storedAnswer(value) {
  const text = String(value ?? '').trim()
  return text || null
}

/** True when this row already stores answers in their own columns. Null means "still packed in body". */
export function hasSplitAnswers(entry) {
  if (!entry) return false
  return ANSWER_COLUMNS.some((key) => entry[key] != null)
}

/** What they are to her. The new column wins. Older rows only have relation_note. */
export function relationToHer(entry) {
  if (!entry) return ''
  return String(entry.relation_to_her ?? entry.relation_note ?? '').trim()
}

/**
 * Answers for the form.
 * Columns are used when any of them is set. Otherwise the old packed body is parsed.
 */
export function answersFromEntry(entry) {
  const blank = { herself: '', memory: '', carry: '', quiet: '', note: '', relation: '' }
  if (!entry) return blank
  const relation = relationToHer(entry)
  if (!hasSplitAnswers(entry)) {
    return { ...parseLetterBody(entry.body || ''), relation }
  }
  const found = { relation }
  for (const [key, column] of Object.entries(ANSWER_FIELD)) {
    found[key] = String(entry[column] || '').trim()
  }
  return found
}

/**
 * One book section per saved answer, using the column text.
 * Returns null when the new columns are null so the caller can parse body instead.
 */
export function entryAnswerSections(entry) {
  if (!hasSplitAnswers(entry)) return null
  const answers = answersFromEntry(entry)
  return LETTER_SECTIONS.map((section) => ({
    key: section.key,
    title: section.title,
    body: String(answers[section.key] || '').trim(),
  })).filter((section) => section.body)
}

/** Letter text for the admin preview and the contributor list. Columns first, then the old body. */
export function displayLetter(entry) {
  if (!entry) return ''
  const sections = entryAnswerSections(entry)
  if (!sections) return String(entry.body || '')
  return sections.map((section) => `${section.title}\n${section.body}`).join('\n\n')
}

export function photoUrl(path) {
  if (!path) return null
  if (path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('http')) return path
  if (isDemo) return path
  const { data } = supabase.storage.from('memory-photos').getPublicUrl(path)
  return data?.publicUrl || null
}

/** Face on the names wall, polaroids, contributor cards, and the book’s name list. */
export function facePhotoPath(entry) {
  if (!entry) return null
  return entry.photo_path || entry.with_photo_path || null
}

/** Photo with Srishti on their page. An old row that only has photo_path uses that. */
export function pagePhotoPath(entry) {
  if (!entry) return null
  return entry.with_photo_path || entry.photo_path || null
}

/**
 * Further photos of her, in the order they were saved.
 * The first photo with her stays on with_photo_path and is not repeated here.
 */
export function herPhotoPaths(entry) {
  return herPhotoRecords(entry?.her_photos).map((photo) => photo.storage_path)
}

async function storedPhotoPath(contributorId, file, kind = 'photo') {
  if (isDemo) return fileToDataUrl(file)
  const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const ext = /^[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : 'jpg'
  const path = `${contributorId}/${kind}-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('memory-photos').upload(path, file, {
    upsert: true,
    contentType: file.type || 'image/jpeg',
  })
  if (error) throw error
  return path
}

const ANSWER_MIGRATION = 'supabase/split_entry_answers.sql'
const PHOTO_MIGRATION = 'supabase/entry_photos.sql'

function columnMissing(error) {
  if (!error) return null
  const message = String(error.message || '')
  const missing =
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    message.includes('schema cache') ||
    message.includes('does not exist')
  if (!missing) return null
  const names = ['relation_to_her', ...ANSWER_COLUMNS, 'with_photo_path']
  return names.find((name) => message.includes(name)) || 'unknown'
}

function oldLetterColumnBlocksSave(error) {
  if (!error) return false
  const message = String(error.message || '')
  return (error.code === '23502' || error.code === '23514') && message.includes('body')
}

/** A missing answer column is an error. The letter is never packed back into body. */
function explainSaveError(error) {
  const missing = columnMissing(error)
  if (missing) {
    const name = missing === 'unknown' ? 'the answer columns' : `the ${missing} column`
    return new Error(
      `Could not save this page. The database is missing ${name}. Open the Supabase SQL editor, run ${ANSWER_MIGRATION}, then save again.`,
    )
  }
  if (oldLetterColumnBlocksSave(error)) {
    return new Error(
      `Could not save this page. The old letter column is still required, so the answers were not stored. Open the Supabase SQL editor, run ${ANSWER_MIGRATION}, then save again.`,
    )
  }
  return error
}

function explainPhotoSaveError(error) {
  if (isMissingEntryPhotos(error)) {
    return new Error(
      `Could not save the extra photos of her. The database is missing the entry_photos table. Open the Supabase SQL editor, run ${PHOTO_MIGRATION}, then save again.`,
    )
  }
  return error
}

/**
 * Uploads every new file and keeps already-stored paths, in the order they were given.
 * These rows are the only place extra photos of her are saved.
 */
async function buildHerPhotoRows(contributorId, items, entryId) {
  const rows = []
  for (const item of items || []) {
    const storage_path = item?.file
      ? await storedPhotoPath(contributorId, item.file, `her-${rows.length}`)
      : item?.path || null
    if (!storage_path) continue
    rows.push({
      id: item?.id || null,
      entry_id: entryId || null,
      contributor_id: contributorId,
      storage_path,
      sort_order: rows.length,
    })
  }
  return rows
}

function sortHerPhotoRows(rows) {
  return rows.slice().sort((a, b) => a.sort_order - b.sort_order || String(a.id || '').localeCompare(String(b.id || '')))
}

async function forEachChunk(items, size, run) {
  for (let index = 0; index < items.length; index += size) {
    await run(items.slice(index, index + size))
  }
}

async function readHerPhotoIds(column, value) {
  if (!value) return []
  const { data, error } = await eachRange((from, to) =>
    supabase
      .from('entry_photos')
      .select('id, storage_path')
      .eq(column, value)
      .order('id', { ascending: true })
      .range(from, to),
  )
  if (error) throw explainPhotoSaveError(error)
  return data || []
}

async function replaceHerPhotos(entryId, contributorId, items, protectedPaths) {
  const [byEntry, byPerson] = await Promise.all([
    readHerPhotoIds('entry_id', entryId),
    readHerPhotoIds('contributor_id', contributorId),
  ])
  const existing = []
  const seen = new Set()
  for (const row of [...byEntry, ...byPerson]) {
    if (!row?.id || seen.has(row.id)) continue
    seen.add(row.id)
    existing.push(row)
  }

  const rows = await buildHerPhotoRows(contributorId, items, entryId)
  const saved = []
  await forEachChunk(rows, 100, async (slice) => {
    const { data, error } = await supabase
      .from('entry_photos')
      .insert(
        slice.map((row) => ({
          entry_id: entryId,
          contributor_id: contributorId,
          storage_path: row.storage_path,
          sort_order: row.sort_order,
        })),
      )
      .select('id, entry_id, contributor_id, storage_path, sort_order')
    if (error) throw explainPhotoSaveError(error)
    saved.push(...(data || []))
  })

  const oldIds = existing.map((row) => row.id).filter(Boolean)
  await forEachChunk(oldIds, 100, async (ids) => {
    const { error } = await supabase.from('entry_photos').delete().in('id', ids)
    if (error) throw explainPhotoSaveError(error)
  })

  const keep = new Set(rows.map((row) => storageObjectPath(row.storage_path)).filter(Boolean))
  const removed = []
  for (const row of existing) {
    const path = storageObjectPath(row.storage_path)
    if (path && !keep.has(path) && !protectedPaths.has(path)) removed.push(path)
  }
  await removeMemoryPhotos(removed)
  return sortHerPhotoRows(saved)
}

export async function upsertEntry(contributorId, input = {}) {
  let photo_path = input.existingPhotoPath || null
  let with_photo_path = input.existingWithPhotoPath || null

  if (input.photoFile) photo_path = await storedPhotoPath(contributorId, input.photoFile, 'face')
  if (input.withPhotoFile) with_photo_path = await storedPhotoPath(contributorId, input.withPhotoFile, 'with')

  const relation = storedAnswer(input.relation_to_her ?? input.relation_note)
  const answers = {
    herself: storedAnswer(input.when_she_is_herself ?? input.herself),
    memory: storedAnswer(input.a_day_with_her ?? input.memory),
    carry: storedAnswer(input.one_thing_to_carry ?? input.carry),
    quiet: storedAnswer(input.when_canada_is_quiet ?? input.quiet),
    note: storedAnswer(input.message_for_her ?? input.note),
  }
  // relation_note mirrors relation_to_her so an older read still finds it.
  // body is cleared. The answers are not concatenated into it.
  const payload = {
    contributor_id: contributorId,
    relation_note: relation,
    relation_to_her: relation,
    when_she_is_herself: answers.herself,
    a_day_with_her: answers.memory,
    one_thing_to_carry: answers.carry,
    when_canada_is_quiet: answers.quiet,
    message_for_her: answers.note,
    photo_path,
    with_photo_path,
    body: null,
    updated_at: new Date().toISOString(),
  }

  const protectedPaths = new Set(
    [storageObjectPath(photo_path), storageObjectPath(with_photo_path)].filter(Boolean),
  )

  if (isDemo) {
    const data = loadDemo()
    const existing = data.entries.find((e) => e.contributor_id === contributorId)
    const entryId = existing?.id || `e-${Date.now()}`
    const row = {
      id: entryId,
      created_at: existing?.created_at || new Date().toISOString(),
      ...payload,
    }
    if (Array.isArray(input.herPhotos)) {
      const photos = await buildHerPhotoRows(contributorId, input.herPhotos, entryId)
      row.her_photos = sortHerPhotoRows(
        photos.map((photo, index) => ({
          ...photo,
          id: photo.id || `hp-${entryId}-${index}`,
        })),
      )
    } else if (existing?.her_photos) {
      row.her_photos = existing.her_photos
    }
    if (existing) Object.assign(existing, row)
    else data.entries.push(row)
    saveDemo(data)
    return row
  }

  const { data, error } = await supabase
    .from('entries')
    .upsert(payload, { onConflict: 'contributor_id', defaultToNull: false })
    .select()
    .single()
  if (error) throw explainSaveError(error)
  if (!Array.isArray(input.herPhotos)) return data
  if (!data?.id) {
    throw new Error('Could not save the extra photos of her. The page did not come back with an id.')
  }
  const her_photos = await replaceHerPhotos(data.id, contributorId, input.herPhotos, protectedPaths)
  return { ...data, her_photos }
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

/** A storage object path. Full web addresses that are not in the photo bucket stay out. */
function storageObjectPath(path) {
  if (!path || typeof path !== 'string') return null
  if (path.startsWith('data:') || path.startsWith('blob:')) return null
  if (path.startsWith('http://') || path.startsWith('https://')) {
    const marker = '/storage/v1/object/public/memory-photos/'
    const index = path.indexOf(marker)
    if (index === -1) return null
    return decodeURIComponent(path.slice(index + marker.length).split('?')[0])
  }
  return path
}

async function entryPhotoRow(contributorId) {
  const withBoth = await supabase
    .from('entries')
    .select('photo_path, with_photo_path')
    .eq('contributor_id', contributorId)
    .maybeSingle()
  if (!withBoth.error) return withBoth.data
  if (withBoth.error.code !== '42703') throw withBoth.error
  const faceOnly = await supabase.from('entries').select('photo_path').eq('contributor_id', contributorId).maybeSingle()
  if (faceOnly.error) throw faceOnly.error
  return faceOnly.data
}

async function entryPhotoRows() {
  const withBoth = await supabase.from('entries').select('contributor_id, photo_path, with_photo_path')
  if (!withBoth.error) return withBoth.data || []
  if (withBoth.error.code !== '42703') throw withBoth.error
  const faceOnly = await supabase.from('entries').select('contributor_id, photo_path')
  if (faceOnly.error) throw faceOnly.error
  return faceOnly.data || []
}

async function listStorageItems(folder) {
  const items = []
  const seen = new Set()
  const size = 1000
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabase.storage.from('memory-photos').list(folder, {
      limit: size,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    })
    if (error) throw error
    const chunk = data || []
    let fresh = 0
    for (const item of chunk) {
      const key = item?.id || item?.name
      if (!key || seen.has(key)) continue
      seen.add(key)
      items.push(item)
      fresh += 1
    }
    if (!chunk.length || chunk.length < size || !fresh) break
  }
  return items
}

async function pathsInFolder(folder) {
  const items = await listStorageItems(folder)
  return items.flatMap((file) => (file?.name && file.id ? [`${folder}/${file.name}`] : []))
}

async function herStoragePaths(contributorId) {
  const { data, error } = await eachRange((from, to) => {
    let query = supabase.from('entry_photos').select('id, storage_path').order('id', { ascending: true })
    if (contributorId) query = query.eq('contributor_id', contributorId)
    return query.range(from, to)
  })
  if (error) {
    if (isMissingEntryPhotos(error)) return []
    throw error
  }
  return (data || []).map((row) => storageObjectPath(row.storage_path))
}

async function removeMemoryPhotos(paths) {
  const unique = [...new Set(paths.filter(Boolean))]
  await forEachChunk(unique, 100, async (slice) => {
    const { error } = await supabase.storage.from('memory-photos').remove(slice)
    if (error) throw error
  })
}

/**
 * Deletes that person, their letter, and their photos.
 * The letter row also goes when the person row goes (on delete cascade).
 */
export async function deleteContributor(id) {
  if (isDemo) {
    const data = loadDemo()
    data.contributors = data.contributors.filter((c) => c.id !== id)
    data.entries = data.entries.filter((e) => e.contributor_id !== id)
    saveDemo(data)
    return
  }
  const entry = await entryPhotoRow(id)
  const paths = [
    storageObjectPath(entry?.photo_path),
    storageObjectPath(entry?.with_photo_path),
    ...(await herStoragePaths(id)),
    ...(await pathsInFolder(String(id))),
  ]
  await removeMemoryPhotos(paths)
  const { error: entryError } = await supabase.from('entries').delete().eq('contributor_id', id)
  if (entryError) throw entryError
  const { error } = await supabase.from('contributors').delete().eq('id', id)
  if (error) throw error
}

/** Deletes every person, letter, and photo. Leaves the tables and sign-in alone. */
export async function clearAllDetails() {
  if (isDemo) {
    saveDemo({ contributors: [], entries: [] })
    return
  }
  const entries = await entryPhotoRows()
  const { data: contributors, error: listError } = await supabase.from('contributors').select('id')
  if (listError) throw listError

  const paths = [...(await herStoragePaths())]
  for (const entry of entries) {
    paths.push(storageObjectPath(entry.photo_path), storageObjectPath(entry.with_photo_path))
  }
  const root = await listStorageItems('')
  for (const item of root) {
    if (!item?.name) continue
    if (item.id) paths.push(item.name)
    else paths.push(...(await pathsInFolder(item.name)))
  }
  for (const person of contributors || []) {
    paths.push(...(await pathsInFolder(String(person.id))))
  }
  await removeMemoryPhotos(paths)

  const { error: entryError } = await supabase.from('entries').delete().not('id', 'is', null)
  if (entryError) throw entryError
  const { error: peopleError } = await supabase.from('contributors').delete().not('id', 'is', null)
  if (peopleError) throw peopleError
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
