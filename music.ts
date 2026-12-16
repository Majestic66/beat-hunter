// Each pattern occupies one bar in sixteenth notes. Rows are editable in the studio.
type Voice = 'keys' | 'pluck' | 'guitar' | 'brass' | 'bell' | 'organ' | 'lead' | 'strings' | 'reed'
function style(
  min: number,
  max: number,
  swing: number,
  voice: Voice,
  kit: 'live' | 'club' | '808' | 'soft' | 'latin',
  ...steps: string[]
) {
  return { min, max, swing, voice, kit, steps }
}
export const profiles = {
  'R&B': style(70, 91, 0.16, 'keys', 'soft', '06ab', '4c', '02468ace', '037ab', '269de'),
  'Hip-Hop': style(81, 102, 0.21, 'keys', '808', '036ab', '4c', '02468ace', '06ab', '259e'),
  Trap: style(129, 153, 0.05, 'bell', '808', '079d', '8', '024678acdef', '079de', '036ab'),
  Drill: style(136, 148, 0.11, 'strings', '808', '05ad', '48e', '0368abdf', '057ade', '269d'),
  Pop: style(98, 121, 0.03, 'pluck', 'live', '068a', '4c', '02468ace', '0478ab', '0358abd'),
  'K-Pop': style(112, 132, 0.03, 'lead', 'club', '0468c', '4c', '024678ace', '02689e', '1368bde'),
  'J-Pop': style(122, 156, 0.02, 'bell', 'live', '068be', '4c', '02468ace', '0378abce', '025679be'),
  Rock: style(113, 153, 0, 'guitar', 'live', '0268ab', '4c', '02468ace', '024678ace', '0378ae'),
  Metal: style(139, 174, 0, 'guitar', 'live', '0236789abe', '4c', '02468ace', '023689ae', '048c'),
  House: style(118, 128, 0.08, 'organ', 'club', '048c', '4c', '26ae', '267ae', '369e'),
  Techno: style(129, 151, 0, 'lead', 'club', '048c', '4c', '0268ace', '2367abef', '036ade'),
  Électro: style(104, 132, 0.02, 'lead', 'club', '048c', '4c', '026ace', '0368bc', '1479be'),
  'Drum & Bass': style(160, 177, 0.04, 'strings', 'club', '0a', '4c', '024678acef', '036ab', '258d'),
  Jazz: style(84, 118, 0.3, 'keys', 'soft', '08', '4c', '0478cf', '048c', '2369ef'),
  Folk: style(79, 107, 0.1, 'guitar', 'soft', '08a', '4c', '0268ae', '048c', '02578bde'),
  Afrobeat: style(97, 116, 0.1, 'pluck', 'latin', '036ac', '38c', '02578adf', '0358be', '1479ad'),
  Amapiano: style(107, 116, 0.12, 'keys', 'club', '048c', '4c', '2367abe', '36aef', '0259c'),
  Reggaeton: style(85, 104, 0.04, 'pluck', 'latin', '048c', '36be', '02468ace', '0368be', '257ad'),
  Cumbia: style(87, 110, 0.12, 'reed', 'latin', '08', '26ae', '02367abef', '0368be', '1469ce'),
  Flamenco: style(92, 118, 0.07, 'guitar', 'latin', '06a', '38c', '0368ac', '058b', '02367acf'),
  'Funk BR': style(126, 154, 0.06, 'brass', '808', '0368b', '27ae', '0368be', '068b', '147ad'),
  Bossa: style(82, 110, 0.06, 'guitar', 'soft', '078f', '36ac', '02468ace', '078f', '0269be'),
  Corridos: style(96, 129, 0.12, 'guitar', 'latin', '06ac', '48e', '0368be', '068c', '02469be'),
  Indien: style(86, 118, 0.08, 'reed', 'latin', '038b', '69c', '02568abe', '068b', '02579bde'),
  'Lo-fi': style(68, 88, 0.23, 'keys', 'soft', '06b', '4c', '0268ace', '06a', '259c'),
  Ambient: style(68, 90, 0.06, 'strings', 'soft', '08', 'c', '26ae', '08', '0369e'),
}
export type Style = keyof typeof profiles
export type Beat = {
  duet?: number
  bpm: number
  rows: boolean[][]
  key: number
  style?: Style
  seed?: number
}
const tags: [RegExp, Style][] = [
  [/drum *(?:&|and|n) *bass|dnb|jungle|breakcore/, 'Drum & Bass'],
  [/k[ -]?pop|k-electro|boy group|girl group/, 'K-Pop'],
  [/j[ -]?pop|vocaloid|shibuya|j-core|kawaii|nightcore|utaite/, 'J-Pop'],
  [/lo[ -]?fi|chillhop/, 'Lo-fi'],
  [/amapiano|trapiano|gqom|kwaito|3.step|lekompo|log drum|bacardi/, 'Amapiano'],
  [
    /cumbia|salsa|vallenato|champeta|currulao|guaracha|chirimia|joropo|gaita|tambora|bullerengue|bambuco|mapale|porro |pacifico/,
    'Cumbia',
  ],
  [/corrid|sierra|sierreno|regional|norteno|gruper|mariachi|banda |ranchera|huapango/, 'Corridos'],
  [/reggaeton|perreo|dembow|bachata|dancehall|moombahton/, 'Reggaeton'],
  [/flamenc|rumba|copla/, 'Flamenco'],
  [/bossa|pagode|samba|mpb|sertanejo|forro|piseiro|pisadinha|tropicalia|choro/, 'Bossa'],
  [/baile funk|funk carioca|pancadao|mandelao|phonk|funk 1[35]0/, 'Funk BR'],
  [/drill|grime/, 'Drill'],
  [/trap|rage music/, 'Trap'],
  [/neo.?soul|r[ &’'n]+b\b|soul|quiet storm/, 'R&B'],
  [/hip[ -]?hop|\brap\b|boom bap|soundcloud rap/, 'Hip-Hop'],
  [/house|garage 2|uk garage|disco|french touch|jersey club/, 'House'],
  [/afro|highlife|fuji|alte |maskandi|street.?hop|azonto|naija|makossa/, 'Afrobeat'],
  [/techno|trance|hardstyle|industrial|rave|schranz|ebm\b/, 'Techno'],
  [/metal|hardcore|screamo/, 'Metal'],
  [/rock|punk|grunge|shoegaze|visual kei|psyche|garage band/, 'Rock'],
  [/jazz|swing|blues/, 'Jazz'],
  [/folk|country|americana|acousti|singer.songwriter|cantautor|bluegrass|chanson|celtic/, 'Folk'],
  [/ambient|drone|neoclass|chillout|soundscape/, 'Ambient'],
  [
    /synthwave|darkwave|coldwave|electro|retrowave|glitch|future bass|idm\b|edm\b|vaporwave|dubstep|darksynth/,
    'Électro',
  ],
  [/pop|variete|ballad/, 'Pop'],
  [/raga|bolly|sitar|sufi|punjab|desi|indian|bhangra|hindustani|carnatic|qawwali/, 'Indien'],
]
function match(text: string) {
  const key = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  return tags.find(([rule]) => rule.test(key))?.[1]
}
export function identify(genre: string, bio = '', country = ''): Style {
  // Specific sub-genres in the artist notes disambiguate older broad genre labels.
  const main = bio.split(/\s+[/+]\s+/)[0]
  if (country === 'Brésil' && /funk/i.test(main)) return 'Funk BR'
  if (genre === 'K-Pop' || genre === 'J-Pop') return genre
  return (
    match(main) ||
    match(bio) ||
    (Object.hasOwn(profiles, genre) ? (genre as Style) : match(genre)) ||
    (
      {
        Inde: 'Indien',
        Mexique: 'Corridos',
        Colombie: 'Cumbia',
        Brésil: 'Funk BR',
        Nigeria: 'Afrobeat',
        Japon: 'J-Pop',
        'Corée du Sud': 'K-Pop',
        'Afrique du Sud': 'Amapiano',
      } as Record<string, Style>
    )[country] ||
    'Électro'
  )
}
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
export function compose(style: Style, seed: number): Beat {
  const rng = random(seed),
    p = profiles[style]
  const bpm = p.min + Math.floor(rng() * (p.max - p.min + 1)),
    key = Math.floor(rng() * 12)
  const rows = p.steps.map((s, row) => {
    const cells = Array.from({ length: 16 }, (_, i) => s.includes(i.toString(16)))
    if (row > 1 || (row === 0 && p.kit !== 'club')) {
      const picks = [...Array(16).keys()].filter((i) => !cells[i] && (row > 1 || i % 4 !== 0))
      cells[picks[Math.floor(rng() * picks.length)]] = true
      if (row === 4 || rng() < 0.35) cells[parseInt(s[1 + Math.floor(rng() * (s.length - 1))], 16)] = false
    }
    return cells
  })
  return { style, bpm, key, rows, seed }
}

export const rate = 24000
export type Note = {
  voice: Voice | 'kick' | 'snare' | 'hat' | 'bass'
  midi: number
  length: number
  gain: number
  delay: number
}
export const styleOf = (beat: Beat): Style =>
  beat.style && Object.hasOwn(profiles, beat.style) ? beat.style : 'Pop'
const minor = [
  [0, 5, 3, 6],
  [0, 3, 5, 4],
  [0, 6, 5, 6],
  [0, 2, 6, 3],
  [0, 5, 1, 4],
]
const major = [
  [0, 4, 5, 3],
  [0, 3, 5, 4],
  [0, 5, 1, 4],
  [0, 2, 3, 4],
]
const warm = new Set<Style>(['Pop', 'J-Pop', 'Folk', 'Afrobeat', 'Cumbia', 'Corridos', 'Bossa', 'K-Pop'])
export function arrangement(beat: Beat) {
  const name = styleOf(beat),
    p = profiles[name]
  const seed = (beat.seed ?? beat.key * 1151) >>> 0,
    rng = random(seed ^ 0x335ca6d)
  const bright = warm.has(name)
  const changes = bright ? major : minor
  const progression = changes[Math.floor(rng() * changes.length)]
  const scale = bright
    ? [0, 2, 4, 5, 7, 9, 11]
    : name === 'Flamenco'
      ? [0, 1, 3, 5, 7, 8, 10]
      : name === 'Indien'
        ? [0, 1, 4, 5, 7, 8, 11]
        : [0, 2, 3, 5, 7, 8, 10]
  const interval = (n: number) => scale[n % 7] + 12 * Math.floor(n / 7)
  const motif = Array.from({ length: 8 }, () => [0, 2, 4, 4, 5, 7, 8][Math.floor(rng() * 7)])
  // In a minor key, degrees 0, 2 and 4 form the tonic triad.
  const seventh = ['Jazz', 'Lo-fi', 'R&B', 'Bossa', 'Amapiano'].includes(name)
  const samples = new Map<string, Float32Array>()
  const root = 33 + beat.key
  const step = 15 / beat.bpm
  function notes(bar: number, i: number, variation = false) {
    const events: Note[] = []
    const add = (voice: Note['voice'], midi: number, length: number, gain: number, delay = 0) =>
      events.push({ voice, midi, length, gain, delay })
    const active = (r: number) => beat.rows[r][i]
    const deg = progression[bar % 4],
      base = interval(deg)
    const lift = bar % 8 >= 4
    const soft = p.kit === 'soft'
    if (active(0)) add('kick', 0, soft ? 0.27 : 0.34, soft ? 0.58 : 0.79)
    if (active(1)) add('snare', 0, 0.19, soft ? 0.34 : 0.53)
    if (active(2)) add('hat', 0, i % 4 === 2 ? 0.106 : 0.054, (soft ? 0.085 : 0.14) * (i % 2 ? 0.63 : 1))
    if (variation && bar % 4 === 3 && i >= 14) {
      add('snare', 0, 0.12, 0.19)
      if (p.kit === '808') add('hat', 0, 0.055, 0.12, step / 2)
    }
    if (beat.duet && lift && i % 4 === 2) {
      const voices = ['guitar', 'keys', 'bell', 'organ'] as const
      const accent = [0, 2, 4, 2, 0, 4, 2, 4][(beat.duet + Math.floor(i / 4) + bar) % 8]
      add(voices[beat.duet % 4], root + 24 + interval(deg + accent), step * 1.9, 0.13)
    }
    if (active(3)) {
      const bass = root + base + (i % 8 >= 5 && p.kit !== '808' ? 7 : 0)
      let ticks = 1
      while (ticks < 5 && i + ticks < 16 && !beat.rows[3][i + ticks]) ticks++
      add('bass', bass > 48 ? bass - 12 : bass, Math.min(0.67, ticks * step * 0.95), 0.39)
    }
    if (active(4)) {
      const idx = beat.rows[4].slice(0, i).filter(Boolean).length
      const phrase = bar % 4 === 3 ? [4, 2, 5, 4, 2, 0, 2, 0] : motif
      const d = phrase[idx % 8]
      const note = root + 24 + interval(deg + d)
      const accented = idx === 0 || idx === 3
      const len = Math.min(0.92, step * (accented ? 4 : 2.6))
      const lead = note > 83 ? note - 12 : note
      add(p.voice, lead, len, accented ? 0.225 : 0.17)
      add(p.voice, lead, len * 0.81, 0.045, step * 3)
      if (variation && lift && idx % 2 === 0) add('bell', lead + 12, 0.35, 0.055)
      if (accented) {
        const tones = name === 'Metal' || name === 'Rock' ? [0, 4, 7] : seventh ? [0, 2, 4, 6] : [0, 2, 4]
        const voice =
          p.voice === 'guitar'
            ? 'guitar'
            : p.voice === 'strings'
              ? 'strings'
              : p.kit === 'club'
                ? 'organ'
                : 'keys'
        tones.forEach((v, j) =>
          add(
            voice,
            root + 12 + interval(deg + v),
            step * (p.kit === 'club' ? 2.9 : 6),
            0.089,
            j * (voice === 'guitar' ? 0.013 : 0.003),
          ),
        )
      }
    }
    return events
  }
  function sample(n: Note) {
    const key = n.voice + ':' + n.midi + ':' + n.length
    if (!samples.has(key)) {
      if (samples.size >= 160) samples.clear()
      samples.set(key, voiceSample(n, p.kit, name, seed))
    }
    return samples.get(key)!
  }
  return { notes, sample, step, offset: (i: number) => (i % 2 ? p.swing * step : 0) }
}

// Synthesize each distinct timbre/pitch once per performance. No remote sample requests.
const tau = 2 * Math.PI
const sineTable = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((tau * i) / 4096))
const sin = (phase: number) => sineTable[(phase * 4096) & 4095]
function voiceSample(
  { voice, midi, length }: Note,
  kit: 'live' | 'club' | '808' | 'soft' | 'latin',
  name: Style,
  seed: number,
) {
  const out = new Float32Array(Math.ceil(length * rate))
  const f = 440 * 2 ** ((midi - 69) / 12)
  const rand = random(seed ^ midi ^ 0xbbeef)
  const decay =
    voice === 'strings'
      ? 1.5
      : voice === 'bass'
        ? 2
        : voice === 'kick'
          ? 5
          : voice === 'snare' || voice === 'hat'
            ? 6
            : 3.5
  const a = Math.exp(-decay / out.length)
  let env = 1,
    previous = 0
  for (let j = 0; j < out.length; j++) {
    const t = j / rate,
      x = t * f
    let v = 0
    switch (voice) {
      case 'kick': {
        const phase = t * (kit === '808' ? 47 : kit === 'soft' ? 63 : 54) + 2.4 * (1 - Math.exp(-45 * t))
        v = sin(phase) + 0.19 * sin(phase * 2) + 0.18 * (rand() - 0.5) * env ** 8
        break
      }
      case 'snare':
      case 'hat': {
        const r = rand() * 2 - 1,
          high = r - previous
        previous = r
        v =
          voice === 'hat'
            ? high * 0.76
            : kit === 'latin'
              ? high * 0.4 + 0.76 * sin(376 * t)
              : 0.82 * r + 0.41 * sin(185 * t) + 0.18 * sin(337 * t)
        if (voice === 'snare' && kit === 'club' && j < 950) v *= j % 295 < 174 ? 1 : 0.2
        break
      }
      case 'bass':
        v = sin(x) + 0.4 * sin(2 * x) + 0.21 * sin(3 * x) + (kit === '808' ? 0.2 * sin(4 * x) : 0)
        if (name === 'Amapiano') v += 0.62 * sin(x * 2 + env * 0.9)
        break
      case 'keys':
        v = sin(x + 0.18 * sin(2 * x) * env) + 0.36 * env * sin(2.004 * x) + 0.16 * sin(3 * x)
        break
      case 'pluck':
        v = sin(x) + env * (0.52 * sin(2 * x) + 0.28 * sin(3 * x) + 0.22 * sin(4 * x))
        break
      case 'bell':
        v = sin(x + 0.42 * env * sin(3.008 * x)) + 0.31 * sin(x * 2.002) + 0.22 * env * sin(x * 4.18)
        break
      case 'lead':
        v = 0.65 * sin(x) + 0.45 * sin(x * 1.006) + 0.38 * sin(x * 2) + 0.28 * sin(x * 3) + 0.2 * sin(x * 4)
        break
      case 'organ':
        v = 0.83 * sin(x) + 0.42 * sin(x * 2) + 0.2 * sin(x * 3) + 0.35 * sin(x * 4)
        break
      case 'strings':
        v =
          0.46 * sin(x) + 0.38 * sin(x * 0.994) + 0.4 * sin(x * 1.006) + 0.27 * sin(x * 2) + 0.18 * sin(x * 3)
        break
      case 'brass':
        v = sin(x) + 0.46 * sin(x * 2) + 0.46 * sin(3 * x) + 0.24 * sin(4 * x)
        break
      case 'reed':
        v = sin(x + 0.036 * sin(5 * t)) + 0.48 * sin(x * 3) + 0.23 * sin(x * 5)
        break
      case 'guitar':
        v =
          sin(x) + 0.56 * sin(2.002 * x) + 0.34 * sin(x * 3) + 0.27 * sin(x * 4.005) * env + 0.17 * sin(x * 5)
        if (name === 'Metal' || name === 'Rock') v = Math.tanh(v * (name === 'Metal' ? 3.6 : 1.55))
        break
    }
    const attack =
      voice === 'strings'
        ? 1450
        : voice === 'kick' || voice === 'hat' || voice === 'snare'
          ? 15
          : voice === 'brass'
            ? 340
            : 88
    out[j] = v * env * Math.min(1, j / attack, (out.length - j) / 370)
    env *= a
  }
  return out
}
export function render(beat: Beat, bars = 8, variation = true) {
  const band = arrangement(beat)
  const samples = new Float32Array(Math.ceil((bars * 16 * band.step + 0.33) * rate))
  for (let b = 0; b < bars; b++)
    for (let i = 0; i < 16; i++) {
      const time = (b * 16 + i) * band.step + band.offset(i)
      for (const n of band.notes(b, i, variation)) {
        const pcm = band.sample(n),
          start = Math.round((time + n.delay) * rate)
        const end = Math.min(pcm.length, samples.length - start)
        for (let j = 0; j < end; j++) samples[start + j] += pcm[j] * n.gain
      }
    }
  for (let j = 0; j < samples.length; j++) {
    const s = samples[j] * Math.min(1, (samples.length - j) / (rate * 0.35))
    samples[j] = s / (0.6 + Math.abs(s))
  }
  return samples
}
export function wav(pcm: Float32Array) {
  const data = new ArrayBuffer(44 + 2 * pcm.length)
  const view = new DataView(data)
  const str = (i: number, s: string) => {
    for (const c of s) view.setUint8(i++, c.charCodeAt(0))
  }
  str(0, 'RIFF')
  view.setUint32(4, data.byteLength - 8, true)
  str(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  str(36, 'data')
  view.setUint32(40, pcm.length * 2, true)
  for (let i = 0; i < pcm.length; i++) view.setInt16(44 + i * 2, Math.round(pcm[i] * 32767), true)
  return data
}
