import { hash } from './roster'
export type Beat = { bpm: number; rows: boolean[][]; key: number }
export const lanes = ['Kick', 'Clap', 'Charleston', 'Basse', 'Synthé']
export function beatFor(name: string, genre: string): Beat {
  const seed = hash(name)
  const dance = /house|électro|techno|edm/i.test(genre)
  const active = [
    dance ? [0, 4, 8, 12] : [0, 6, 8, 11 + (seed % 3)],
    [4, 12],
    Array.from({ length: 8 }, (_, n) => n * 2),
    [0, 3, 7, 8, 10, 14],
    [2, 5, 9, 13, 15],
  ]
  return {
    bpm: (dance ? 118 : /trap/i.test(genre) ? 135 : /r&b|hip-hop/i.test(genre) ? 80 : 96) + (seed % 16),
    key: seed % 12,
    rows: active.map((row, r) =>
      Array.from({ length: 16 }, (_, i) => row.includes(i) || (r > 1 && hash(name + r + i) % 9 === 0)),
    ),
  }
}
let ctx: AudioContext, master: GainNode, bus: GainNode, noise: AudioBuffer
let timer = 0,
  frame = 0,
  beat: Beat,
  bar = 0
function setup() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.64
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp)
    comp.connect(ctx.destination)
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
}
function tone(
  out: GainNode,
  t: number,
  f: number,
  length: number,
  volume: number,
  type: OscillatorType = 'sine',
  end?: number,
) {
  const oscillator = ctx.createOscillator(),
    gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(f, t)
  if (end) oscillator.frequency.exponentialRampToValueAtTime(end, t + length * 0.43)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  oscillator.connect(gain)
  gain.connect(out)
  oscillator.start(t)
  oscillator.stop(t + length + 0.01)
}
function hit(r: number, t: number, i: number) {
  if (!r) return tone(bus, t, 164, 0.37, 0.98, 'sine', 44)
  if (r <= 2) {
    const n = ctx.createBufferSource(),
      g = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    n.buffer = noise
    filter.type = 'highpass'
    filter.frequency.value = r === 1 ? 1500 : 7000
    g.gain.setValueAtTime(r === 1 ? 0.4 : 0.13, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (r === 1 ? 0.2 : 0.07))
    n.connect(filter)
    filter.connect(g)
    g.connect(bus)
    n.start(t)
    return
  }
  const root = 55 * Math.pow(2, (beat.key + [0, -4, 3, -2][bar % 4]) / 12)
  const note = [0, 3, 7, 10, 12, 15][(i + beat.key + Math.floor(i / 4)) % 6]
  if (r === 3) tone(bus, t, root * (i % 3 === 0 ? 1 : 1.5), 0.38, 0.43, 'triangle')
  else {
    const hz = root * 4 * 2 ** (note / 12)
    tone(bus, t, hz, 0.48, 0.18, 'triangle')
    tone(bus, t + 0.165, hz * 1.5, 0.4, 0.06)
  }
}
export function stop() {
  clearInterval(timer)
  cancelAnimationFrame(frame)
  if (bus) {
    bus.disconnect()
  }
}
export function play(pattern: Beat, onStep: (n: number) => void) {
  setup()
  stop()
  beat = pattern
  bar = 0
  bus = ctx.createGain()
  bus.connect(master)
  let next = ctx.currentTime + 0.04,
    i = 0
  const queue: { t: number; i: number }[] = []
  function plan() {
    if (next < ctx.currentTime - 0.15) next = ctx.currentTime + 0.02
    while (next < ctx.currentTime + 0.11) {
      const t = next + (i % 2 ? 0.009 : 0)
      beat.rows.forEach((row, r) => {
        if (row[i]) hit(r, t, i)
      })
      queue.push({ t, i })
      next += 15 / beat.bpm
      i = (i + 1) % 16
      if (!i) bar++
    }
  }
  function paint() {
    while (queue.length && queue[0].t <= ctx.currentTime) onStep(queue.shift()!.i)
    frame = requestAnimationFrame(paint)
  }
  plan()
  paint()
  timer = window.setInterval(plan, 25)
}
export function updateBeat(b: Beat) {
  beat = b
}
export function chime(success = true) {
  setup()
  const notes = success ? [330, 494, 659] : [220, 165]
  notes.forEach((hz, i) => tone(master, ctx.currentTime + i * 0.08, hz, 0.35, 0.15))
}
export function metronome() {
  setup()
  stop()
  bus = ctx.createGain()
  bus.connect(master)
  const now = ctx.currentTime
  for (let i = 0; i < 8; i++) {
    tone(bus, now + i * 1.1, 220, 0.065, 0.22)
    tone(bus, now + i * 1.1 + 0.55, 660, 0.1, 0.23)
  }
}
