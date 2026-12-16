import { hash } from './roster'
import { Beat, arrangement, compose, identify, rate, render, wav } from './music'
export type { Beat } from './music'
export const lanes = ['Kick', 'Clap', 'Charleston', 'Basse', 'Mélodie']
export function beatFor(name: string, genre: string, bio = '', country = ''): Beat {
  return compose(identify(genre, bio, country), hash(name))
}
let previous: Beat | undefined
export function demoFor(artist: { name: string; genre: string; bio: string; country: string }) {
  const style = identify(artist.genre, artist.bio, artist.country)
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] ^ hash(artist.name)
  const demo = compose(style, seed >>> 0)
  if (previous && previous.style === style && previous.key === demo.key && previous.bpm === demo.bpm)
    demo.key = (demo.key + 5) % 12
  previous = demo
  return demo
}
let ctx: AudioContext, master: GainNode, bus: GainNode
let timer = 0,
  frame = 0,
  timeout = 0,
  session = 0,
  media: HTMLAudioElement | undefined,
  url = '',
  active: Beat | undefined
type Hooks = {
  step: (i: number, progress: number) => void
  ready: () => void
  end: () => void
  fail: () => void
}
function playbackSession() {
  try {
    const audioSession = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (audioSession) audioSession.type = 'playback'
  } catch {}
}
function setup() {
  playbackSession()
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.84
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 4
    master.connect(comp)
    comp.connect(ctx.destination)
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
}
function tone(out: GainNode, t: number, f: number, length: number, volume: number) {
  const oscillator = ctx.createOscillator(),
    gain = ctx.createGain()
  oscillator.frequency.setValueAtTime(f, t)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  oscillator.connect(gain)
  gain.connect(out)
  oscillator.start(t)
  oscillator.stop(t + length + 0.01)
}
function releaseMedia() {
  if (media && media.hasAttribute('src')) {
    media.onended = media.onpause = media.onerror = media.onplaying = null
    media.pause()
    media.removeAttribute('src')
    media.load()
  }
  if (url) {
    URL.revokeObjectURL(url)
    url = ''
  }
}
export function stop() {
  session++
  clearInterval(timer)
  clearTimeout(timeout)
  cancelAnimationFrame(frame)
  releaseMedia()
  if (bus) bus.disconnect()
  active = undefined
}
export function play(pattern: Beat, mode: 'studio' | 'demo' | 'track', hooks: Hooks) {
  stop()
  const token = session
  const current = () => session === token
  const fail = () => {
    if (current()) {
      stop()
      hooks.fail()
    }
  }
  const finish = () => {
    if (current()) {
      stop()
      hooks.end()
    }
  }
  playbackSession()
  active = pattern
  // Studio changes must take effect on the next step. Audio is scheduled against
  // the device clock, independent of animation frames and React re-renders.
  if (mode === 'studio') {
    try {
      setup()
      bus = ctx.createGain()
      bus.connect(master)
      let band = arrangement(pattern),
        last = pattern,
        bar = 0,
        i = 0,
        next = ctx.currentTime + 0.035
      const buffers = new WeakMap<Float32Array, AudioBuffer>()
      const ticks: { time: number; i: number }[] = []
      function schedule() {
        if (!current() || !active) return
        if (ctx.state !== 'running') return fail()
        if (next < ctx.currentTime - 0.07) next = ctx.currentTime + 0.02
        while (next < ctx.currentTime + 0.11) {
          if (last !== active) {
            band = arrangement(active)
            last = active
          }
          const time = next + band.offset(i)
          for (const n of band.notes(bar, i)) {
            const pcm = band.sample(n)
            let buffer = buffers.get(pcm)
            if (!buffer) {
              buffer = ctx.createBuffer(1, pcm.length, rate)
              buffer.getChannelData(0).set(pcm)
              buffers.set(pcm, buffer)
            }
            const src = ctx.createBufferSource(),
              gain = ctx.createGain()
            src.buffer = buffer
            gain.gain.value = n.gain
            src.connect(gain)
            gain.connect(bus)
            src.start(time + n.delay)
          }
          ticks.push({ time, i })
          next += band.step
          i = (i + 1) % 16
          if (i === 0) bar++
        }
      }
      function paint() {
        if (!current()) return
        while (ticks.length && ticks[0].time <= ctx.currentTime) {
          const { i } = ticks.shift()!
          hooks.step(i, (i + 1) / 16)
        }
        frame = requestAnimationFrame(paint)
      }
      const start = () => {
        if (!current()) return
        if (ctx.state !== 'running') return fail()
        next = ctx.currentTime + 0.03
        clearTimeout(timeout)
        schedule()
        timer = window.setInterval(schedule, 25)
        paint()
        hooks.ready()
      }
      timeout = window.setTimeout(fail, 2800)
      if (ctx.state === 'running') start()
      else void ctx.resume().then(start, fail)
    } catch {
      fail()
    }
    return
  }
  // A real media element is the main path for iOS. Start inside the click event,
  // with local PCM, so listening never depends on a sample server or autoplay.
  let pcm: Float32Array
  const variation = mode === 'demo'
  try {
    pcm = render(pattern, 8, variation)
  } catch {
    fail()
    return
  }
  let fallback = false,
    started = false
  function backup() {
    if (!current() || fallback) return
    fallback = true
    releaseMedia()
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    try {
      setup()
      const src = ctx.createBufferSource()
      bus = ctx.createGain()
      bus.connect(master)
      src.buffer = ctx.createBuffer(1, pcm.length, rate)
      src.buffer.getChannelData(0).set(pcm)
      src.connect(bus)
      function start() {
        if (!current()) return
        if (ctx.state !== 'running') return fail()
        clearTimeout(timeout)
        const now = ctx.currentTime
        src.start(now)
        src.onended = finish
        hooks.ready()
        const progress = () => {
          if (!current()) return
          if (ctx.state !== 'running') return fail()
          const elapsed = ctx.currentTime - now
          hooks.step(
            Math.floor((elapsed * pattern.bpm) / 15) % 16,
            Math.min(1, (elapsed * rate) / pcm.length),
          )
          frame = requestAnimationFrame(progress)
        }
        progress()
      }
      timeout = window.setTimeout(fail, 2600)
      if (ctx.state === 'running') start()
      else void ctx.resume().then(start, fail)
    } catch {
      fail()
    }
  }
  try {
    const player = media ?? (media = new Audio())
    player.muted = false
    player.preload = 'auto'
    player.loop = false
    player.onended = finish
    player.onerror = backup
    player.onpause = () => {
      if (current() && started && !player.ended && player.paused) finish()
    }
    let lastTime = 0,
      changed = performance.now()
    function paint() {
      if (!current() || fallback) return
      const t = player.currentTime
      if (t > lastTime) {
        if (!started) {
          started = true
          clearTimeout(timeout)
          hooks.ready()
        }
        hooks.step(Math.floor((t * pattern.bpm) / 15) % 16, Math.min(1, (t * rate) / pcm.length))
        changed = performance.now()
        lastTime = t
      } else if (started && performance.now() - changed > 1800) {
        backup()
        return
      }
      frame = requestAnimationFrame(paint)
    }
    url = URL.createObjectURL(new Blob([wav(pcm)], { type: 'audio/wav' }))
    player.src = url
    timeout = window.setTimeout(backup, 2500)
    void player.play().catch(backup)
    paint()
  } catch {
    backup()
  }
}
export function updateBeat(b: Beat) {
  active = b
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
