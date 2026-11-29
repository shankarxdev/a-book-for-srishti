const KEY = 'for-srishti-demo-v4'

/** Soft portrait placeholders (picsum) — swap later for real photos */
const photo = (seed) => `https://picsum.photos/seed/${seed}/640/640`

function seed() {
  return {
    contributors: [
      {
        id: 'c-shankar',
        token: 'shankar-demo',
        name: 'Shankar',
        role: 'admin',
        sort_order: 0,
        created_at: '2026-11-01T10:00:00.000Z',
      },
      {
        id: 'c-dishaani',
        token: 'dishaani-demo',
        name: 'Dishani',
        role: 'contributor',
        sort_order: 1,
        created_at: '2026-11-02T10:00:00.000Z',
      },
      {
        id: 'c-srijoni',
        token: 'srijoni-demo',
        name: 'Srijani',
        role: 'contributor',
        sort_order: 2,
        created_at: '2026-11-03T10:00:00.000Z',
      },
      {
        id: 'c-sancharina',
        token: 'sancharina-demo',
        name: 'Sancharina',
        role: 'contributor',
        sort_order: 4,
        created_at: '2026-11-05T10:00:00.000Z',
      },
      {
        id: 'c-srishti',
        token: 'srishti-demo',
        name: 'Srishti',
        role: 'srishti',
        sort_order: 999,
        created_at: '2026-11-01T09:00:00.000Z',
      },
    ],
    entries: [
      {
        id: 'e-dishaani',
        contributor_id: 'c-dishaani',
        body: 'What I’ve learned from you\nKindness is not soft — it is brave. You make people feel chosen.\n\nA memory I keep\nLate-night talks where you somehow turned my worries into something lighter.\n\nWhat I want you to carry\nWe will be right here, cheering for every ordinary Tuesday you make beautiful.',
        photo_path: photo('dishaani-for-srishti'),
        relation_note: 'Friend',
        updated_at: '2026-11-21T12:00:00.000Z',
        created_at: '2026-11-21T12:00:00.000Z',
      },
      {
        id: 'e-srijoni',
        contributor_id: 'c-srijoni',
        body: 'What I’ve learned from you\nHow to celebrate small wins, and how to show up even when life is messy.\n\nA memory I keep\nYour laugh in the room — the loud one that starts everyone else laughing too.\n\nWhat I want you to carry\nA piece of home is always waiting for you. Write to us. Visit in stories.',
        photo_path: photo('srijoni-for-srishti'),
        relation_note: 'Sister-friend',
        updated_at: '2026-11-22T12:00:00.000Z',
        created_at: '2026-11-22T12:00:00.000Z',
      },
      {
        id: 'e-sancharina',
        contributor_id: 'c-sancharina',
        body: 'What I’ve learned from you\nLove is noticing someone a little every day.\n\nA memory I keep\nYour laugh filling the whole house.\n\nWhat I want you to carry\nWhen a new morning begins in Canada, remember — there will always be a place for you here.',
        photo_path: photo('sancharina-for-srishti'),
        relation_note: 'Family',
        updated_at: '2026-11-24T12:00:00.000Z',
        created_at: '2026-11-24T12:00:00.000Z',
      },
    ],
  }
}

export function loadDemo() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      // Refresh seed when demo roster changes
      if (parsed?.contributors?.length >= 5 && parsed.entries?.some((e) => e.photo_path)) {
        const names = parsed.contributors.map((c) => c.name).join('|')
        if ((names.includes('Dishani') || names.includes('Dishaani')) && names.includes('Shankar'))
          return parsed
      }
    }
  } catch {
    /* ignore */
  }
  const data = seed()
  saveDemo(data)
  return data
}

export function saveDemo(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

export function newToken() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 16)
}

/** Force-reset demo data (useful while designing) */
export function resetDemo() {
  localStorage.removeItem(KEY)
  return seed()
}
