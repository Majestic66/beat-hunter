import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { artists } from './roster'
import { profiles, compose, identify, render, wav, rate, Style } from './music'
import { portraitIds } from './portraits'
import { demoFor } from './sound'
describe('Artist previews', () => {
  it('gives every artist a distinct portrait on a local sheet', () => {
    const keys = artists.map((a) =>
      a.portrait != null ? 'roster:' + a.portrait : 'tile:' + portraitIds.indexOf(a.id),
    )
    expect(keys.includes('tile:-1')).toBe(false)
    expect(new Set(keys).size).toBe(artists.length)
    expect(existsSync('public/art/roster.webp')).toBe(true)
    for (let i = 0; i < Math.ceil(portraitIds.length / 24); i++)
      expect(existsSync('public/art/faces-' + i + '.webp')).toBe(true)
  })
  it('keeps individual previews in the artist genre and creates a new take', () => {
    for (const a of artists) {
      const first = demoFor(a),
        next = demoFor(a)
      expect(first.style).toBe(a.genre)
      expect(next.style).toBe(a.genre)
      expect(first.key !== next.key || first.bpm !== next.bpm).toBe(true)
    }
  })
  it('recognises specialised styles even in older artist descriptions', () => {
    expect(identify('Électro', 'Drum & Bass / Garage')).toBe('Drum & Bass')
    expect(identify('House', 'Amapiano et deep house')).toBe('Amapiano')
    expect(identify('Pop', 'Reggaetón canario')).toBe('Reggaeton')
    expect(identify('Hip-Hop', 'Drill / Chicago Drill')).toBe('Drill')
    expect(identify('Électro', 'Funk melody', 'Brésil')).toBe('Funk BR')
  })
  it('renders audible, finite audio with a valid WAV header in all styles', () => {
    for (const style of Object.keys(profiles) as Style[]) {
      const beat = compose(style, 133742)
      const audio = render(beat, 2)
      const header = new DataView(wav(audio))
      expect(header.getUint32(24, true)).toBe(rate)
      expect(header.getUint32(40, true)).toBe(audio.length * 2)
      expect(audio.every((x) => Number.isFinite(x) && Math.abs(x) < 1)).toBe(true)
      expect(audio.reduce((power, x) => power + x * x, 0) / audio.length).toBeGreaterThan(0.001)
    }
  })
  it('keeps the published composition reproducible after a save / load', () => {
    const beat = compose('Afrobeat', 893493)
    const before = render(beat, 4, false)
    const after = render(JSON.parse(JSON.stringify(beat)), 4, false)
    expect(Buffer.from(before.buffer).equals(Buffer.from(after.buffer))).toBe(true)
  })
})
