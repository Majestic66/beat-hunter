import { Genre, Personality, SkillType, Talent } from './types'
import { COUNTRIES } from './constants'
import { frenchArtistPhotos } from './utils/artistPhotos'
import { frenchArtists } from './utils/randomArtistSelector'
import { usArtists } from './utils/randomArtistSelectorUS'
import { japanArtists } from './utils/randomArtistSelectorJapan'
import { brazilArtists } from './utils/randomArtistSelectorBrazil'
import { nigeriaArtists } from './utils/randomArtistSelectorNigeria'
import { southKoreaArtists } from './utils/randomArtistSelectorSouthKorea'
import { ukArtists } from './utils/randomArtistSelectorUK'
import { colombiaArtists } from './utils/randomArtistSelectorColombia'
import { germanyArtists } from './utils/randomArtistSelectorGermany'
import { southAfricaArtists } from './utils/randomArtistSelectorSouthAfrica'
import { canadaArtists } from './utils/randomArtistSelectorCanada'
import { australiaArtists } from './utils/randomArtistSelectorAustralia'
import { indiaArtists } from './utils/randomArtistSelectorIndia'
import { mexicoArtists } from './utils/randomArtistSelectorMexico'
import { italyArtists } from './utils/randomArtistSelectorItaly'
import { spainArtists } from './utils/randomArtistSelectorSpain'

export const markets = [
  'États-Unis',
  'France',
  'Japon',
  'Brésil',
  'Nigeria',
  'Corée du Sud',
  'Royaume-Uni',
  'Colombie',
  'Allemagne',
  'Afrique du Sud',
  'Canada',
  'Australie',
  'Inde',
  'Mexique',
  'Italie',
  'Espagne',
]
const catalog = [
  usArtists,
  frenchArtists,
  japanArtists,
  brazilArtists,
  nigeriaArtists,
  southKoreaArtists,
  ukArtists,
  colombiaArtists,
  germanyArtists,
  southAfricaArtists,
  canadaArtists,
  australiaArtists,
  indiaArtists,
  mexicoArtists,
  italyArtists,
  spainArtists,
]
const highlights: [string, number, string, string, number][] = [
  ['Naya Sol', 1, 'R&B', 'Soul française et harmonies nocturnes', 94],
  ['Axel Vane', 0, 'Hip-Hop', 'Rap alternatif aux basses saturées', 88],
  ['Mika Rei', 2, 'Pop', 'J-pop et synthés acidulés', 91],
  ['Kairo B', 4, 'Afrobeat', 'Grooves dansants de Lagos', 86],
  ['Ruby Ash', 6, 'Rock', 'Indie rock et refrains brumeux', 89],
  ['Santo Cruz', 3, 'Trap', 'Trap brésilienne aux textures métalliques', 93],
  ['Ayana', 9, 'House', 'Amapiano et deep house', 90],
  ['Juno K', 5, 'K-Pop', 'Électro et pop de Séoul', 96],
  ['Dario Lux', 7, 'Reggaeton', 'Rythmes latins et guitare', 85],
  ['Vega Rosa', 15, 'Pop', 'Pop ibérique et flamenco', 90],
  ['Eden Cole', 10, 'Hip-Hop', 'Rap mélodique de Toronto', 87],
  ['Liv Zero', 8, 'Électro', 'Techno berlinoise et synthwave', 92],
]
export function hash(str: string) {
  let h = 2166136261
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
export function flag(country: string) {
  const key = COUNTRIES[markets.indexOf(country)]?.id
  const iso: Record<string, string> = {
    USA: 'US',
    FRA: 'FR',
    JPN: 'JP',
    BRA: 'BR',
    NGA: 'NG',
    KOR: 'KR',
    GBR: 'GB',
    COL: 'CO',
    DEU: 'DE',
    ZAF: 'ZA',
    CAN: 'CA',
    AUS: 'AU',
    IND: 'IN',
    MEX: 'MX',
    ITA: 'IT',
    ESP: 'ES',
  }
  return key ? [...iso[key]].map((c) => String.fromCodePoint(c.charCodeAt(0) + 127397)).join('') : ''
}
const styles: [RegExp, string][] = [
  [/trap/i, 'Trap'],
  [/rap|drill|hip.hop|boom bap/i, 'Hip-Hop'],
  [/house|amapiano/i, 'House'],
  [/afro/i, 'Afrobeat'],
  [/rock|punk|metal/i, 'Rock'],
  [/reggaet|latino/i, 'Reggaeton'],
  [/soul|r&b/i, 'R&B'],
  [/jazz/i, 'Jazz'],
  [/pop/i, 'Pop'],
  [/folk|country/i, 'Folk'],
]
export const skills = Object.values(SkillType)
export const skillLabels = ['Production', 'Écriture', 'Scène', 'Promotion', 'Réseau', 'Créativité']
export type Artist = Talent & { portrait?: number; fans: number; until: number; shows: number }
function profile(
  name: string,
  market: number,
  style: string,
  bio: string,
  potential: number,
  portrait?: number,
): Artist {
  const seed = hash(name),
    fame = 6 + (seed % 21)
  const id = 'a' + seed
  return {
    id,
    name,
    portrait,
    genre: style as Genre,
    bio,
    country: markets[market],
    age: 19 + (((seed >> 8) & 15) % 12),
    potential,
    fame,
    personality: Object.values(Personality)[seed % 10],
    charisma: 58 + (seed % 40),
    avatar: frenchArtistPhotos[name] || '',
    relationship: 60,
    requestedAdvance: Math.ceil((potential * 6 + fame * 9 - 345) / 2) * 500,
    requestedRoyalty: 10 + (seed % 11),
    level: 1,
    experience: 0,
    mood: 90,
    energy: 100,
    popularity: fame,
    skills: skills.map((type) => ({ type, level: 1, experience: 0 })),
    fans: fame * 147 + (seed % 1210),
    releaseHistory: [],
    achievements: [],
    collaborations: [],
    totalRevenue: 0,
    shows: 0,
    until: 0,
    currentContract: { artistId: id, advance: 0, royalty: 0, duration: 0, status: 'expired' },
  }
}
export const featured = highlights.map((row, i) => profile(...row, i))
const list = catalog.flatMap((entries, country) =>
  entries.map((entry) => {
    const [name, bio] = entry.split(/\s+[–→—-]\s+/)
    const sound = bio || 'Pop alternative'
    return profile(
      name.trim(),
      country,
      styles.find(([r]) => r.test(sound))?.[1] || 'Électro',
      sound,
      65 + (hash(name) % 30),
    )
  }),
)
export const artists = [...new Map([...featured, ...list].map((a) => [a.id, a])).values()]
export const countries = COUNTRIES.map((c) => c.name)
