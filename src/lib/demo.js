const KEY = 'for-srishti-demo-v3'

/** Soft portrait placeholders (picsum) — swap later for real photos */
const photo = (seed) => `https://picsum.photos/seed/${seed}/640/640`

function seed() {
  return {
    contributors: [
      {
        id: 'c-shankar',
        token: 'shankar-demo',
        name: 'শঙ্কর',
        role: 'admin',
        sort_order: 0,
        created_at: '2026-11-01T10:00:00.000Z',
      },
      {
        id: 'c-dishaani',
        token: 'dishaani-demo',
        name: 'Dishaani',
        role: 'contributor',
        sort_order: 1,
        created_at: '2026-11-02T10:00:00.000Z',
      },
      {
        id: 'c-srijoni',
        token: 'srijoni-demo',
        name: 'Srijoni',
        role: 'contributor',
        sort_order: 2,
        created_at: '2026-11-03T10:00:00.000Z',
      },
      {
        id: 'c-rohit',
        token: 'rohit-demo',
        name: 'Rohit',
        role: 'contributor',
        sort_order: 3,
        created_at: '2026-11-04T10:00:00.000Z',
      },
      {
        id: 'c-sancharina',
        token: 'sancharina-demo',
        name: 'সঞ্চারিণা',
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
        id: 'e-shankar',
        contributor_id: 'c-shankar',
        body: 'What I’ve learned from you\nHow to listen without fixing, how to love without keeping score, and how to make a small flat feel like home.\n\nA memory I keep\nEvening tea after long days — your laugh turning the room warm again.\n\nWhat I want you to carry\nThat I am so proud to be your husband, and Canada will still have our jokes and our home.',
        photo_path: photo('shankar-for-srishti'),
        relation_note: 'Your husband',
        updated_at: '2026-11-20T12:00:00.000Z',
        created_at: '2026-11-20T12:00:00.000Z',
      },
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
        id: 'e-rohit',
        contributor_id: 'c-rohit',
        body: 'What I’ve learned from you\nStrength can be gentle.\n\nA memory I keep\nAdvice you never made heavy, and jokes at exactly the right time.\n\nWhat I want you to carry\nWhenever you feel far away, remember how many of us are rooting for you — loudly and proudly.',
        photo_path: photo('rohit-for-srishti'),
        relation_note: 'Friend',
        updated_at: '2026-11-23T12:00:00.000Z',
        created_at: '2026-11-23T12:00:00.000Z',
      },
      {
        id: 'e-sancharina',
        contributor_id: 'c-sancharina',
        body: 'What I’ve learned from you\nভালোবাসা মানেই প্রতিদিন একটু করে খেয়াল রাখা।\n\nA memory I keep\nতোর হাসিতে বাড়ি ভরে যায়।\n\nWhat I want you to carry\nকানাডায় যখন নতুন সকাল আসবে, মনে রেখো — এখানেও তোর জন্য একটা জায়গা সবসময় খালি থাকবে।',
        photo_path: photo('sancharina-for-srishti'),
        relation_note: 'পরিবার',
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
        if (names.includes('Dishaani') && names.includes('শঙ্কর')) return parsed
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
