/**
 * Window Seat • an original sixteen-bar miniature in D major.
 * A quiet electric piano carries the melody over long, slightly detuned chords.
 * All voices are generated locally and the graph is built only on opt-in.
 */
const bpm = 68
const beat = 60 / bpm
// Bass, upper voicing, then pairs of [beat, melodic note]. Empty measures breathe.
const score: [number, number[], number[]][] = [
  [43, [54, 59, 62, 69], [1.5, 66, 2.5, 69, 3, 71]],
  [43, [54, 57, 62, 66], [1, 69, 2.75, 62]],
  [42, [52, 57, 61, 66], [0.5, 64, 1.5, 66, 3, 61]],
  [35, [50, 57, 61, 66], []],
  [40, [50, 55, 59, 66], [1, 62, 2, 64, 3.5, 66]],
  [45, [52, 55, 59, 62], [1, 64, 2.75, 59]],
  [38, [54, 57, 61, 64], [0, 57, 2, 61, 2.5, 62]],
  [38, [54, 57, 59, 64], []],
  [43, [54, 59, 62, 69], [0.5, 62, 1.5, 66, 2.5, 69, 3, 71]],
  [43, [54, 57, 62, 66], [0.5, 74, 2.5, 69]],
  [42, [52, 57, 61, 66], [1, 68, 1.5, 69, 3, 64]],
  [35, [50, 57, 61, 66], [1, 62, 2, 61, 3, 59]],
  [40, [50, 55, 59, 66], [1.5, 59, 2.5, 62, 3, 64]],
  [45, [52, 55, 59, 62], [0.5, 66, 1.5, 64]],
  [38, [54, 57, 59, 64], [0, 62, 2, 57]],
  [45, [52, 57, 61, 64], [2.5, 61]],
]

export type Cue =
  | 'hover'
  | 'press'
  | 'previous'
  | 'next'
  | 'powerOn'
  | 'powerOff'
  | 'insert'
  | 'back'
  | 'lamp'
  | 'route'
  | 'launch'
  | 'jumpLeft'
  | 'jumpRight'
  | 'land'
  | 'pickup'
  | 'shield'
  | 'crash'
  | 'passLeft'
  | 'passRight'
  | 'deal'
  | 'win'
  | 'loss'
  | 'draw'

function build(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const music = ctx.createGain()
  music.gain.value = 10 ** (4 / 20) // +4 dB for the score, independent of the buttons.
  music.connect(master)
  const room = ctx.createConvolver()
  const decay = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.65), ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = decay.getChannelData(ch)
    let sample = 0
    for (let i = 0; i < data.length; i++) {
      sample = sample * 0.88 + 0.12 * (Math.random() - 0.5)
      data[i] = sample * (1 - i / data.length) ** 4
    }
  }
  room.buffer = decay
  const wet = ctx.createGain()
  wet.gain.value = 0.19
  music.connect(room).connect(wet).connect(master)
  const piano = ctx.createPeriodicWave([0, 0, 0, 0, 0, 0], [0, 1, 0.19, 0.098, 0.023, 0.013])
  const velvet = ctx.createPeriodicWave([0, 0, 0, 0], [0, 1, 0.092, 0.026])

  function note(
    midi: number,
    when: number,
    gain: number,
    attack: number,
    duration: number,
    stereo = 0,
    bus = music,
  ) {
    const voice = ctx.createOscillator()
    const volume = ctx.createGain()
    const pan = ctx.createStereoPanner()
    voice.setPeriodicWave(attack < 0.1 ? piano : velvet)
    voice.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    volume.gain.setValueAtTime(0, when)
    volume.gain.linearRampToValueAtTime(gain, when + attack)
    volume.gain.exponentialRampToValueAtTime(gain * 0.28, when + attack + (duration - attack) * 0.38)
    volume.gain.exponentialRampToValueAtTime(0.00001, when + duration)
    pan.pan.value = stereo
    voice.connect(volume).connect(pan)
    pan.connect(bus)
    voice.start(when)
    voice.stop(when + duration + 0.01)
  }

  // A shared, softened noise burst supplies key travel, paper and passing air.
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.24), ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 1; i < samples.length; i++)
    samples[i] = samples[i - 1] * 0.72 + (Math.random() - 0.5) * 0.5

  function rustle(at: number, length: number, level: number, stereo = 0) {
    const voice = ctx.createBufferSource()
    const env = ctx.createGain()
    const pan = ctx.createStereoPanner()
    voice.buffer = noise
    pan.pan.value = stereo
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + length * 0.18)
    env.gain.exponentialRampToValueAtTime(0.00001, at + length)
    voice.connect(env).connect(pan).connect(master)
    voice.start(at, 0, length)
  }

  let next = 0
  let bar = 0
  let timer: number | undefined
  let suspended: number | undefined
  let enabled = false
  let playing = false
  function schedule() {
    const now = ctx.currentTime
    if (next < now - 0.1) next = now + 0.04
    if (next > now + 0.35) return
    const [bass, chord, melody] = score[bar++ % score.length]
    note(bass, next, 0.041, 0.17, beat * 4.7)
    chord.forEach((pitch, index) => {
      const pan = (index % 2 ? 1 : -1) * (0.2 + 0.09 * index)
      note(pitch - 0.03, next + index * 0.035, 0.013, 0.48, beat * 6.1, pan)
      note(pitch + 0.03, next + index * 0.035, 0.011, 0.61, beat * 6.4, -pan)
    })
    note(chord[1], next + 0.07, 0.021, 0.024, beat * 2.8, -0.26)
    note(chord[2], next + 0.12, 0.018, 0.026, beat * 2.5, -0.2)
    for (let i = 0; i < melody.length; i += 2) {
      const t = next + beat * melody[i] + (i % 4 ? 0.018 : 0)
      note(melody[i + 1], t, i ? 0.032 : 0.042, 0.031, beat * 3, 0.18)
    }
    next += beat * 4
  }

  // Pause the audio clock between pages so sustained notes fade back in naturally.
  function sync() {
    const route = location.hash.slice(1).split('/')[0]
    const audible = enabled && !document.hidden && ['', 'studio', 'featured', 'arcade'].includes(route)
    if (audible === playing) return
    playing = audible
    window.clearTimeout(suspended)
    window.clearInterval(timer)
    const at = ctx.currentTime
    master.gain.cancelScheduledValues(at)
    master.gain.setTargetAtTime(playing ? 0.83 : 0, at, playing ? 0.18 : 0.025)
    if (playing) {
      void ctx.resume().catch(() => {})
      schedule()
      timer = window.setInterval(schedule, 175)
    } else {
      suspended = window.setTimeout(() => {
        void ctx.suspend().catch(() => {})
      }, 175)
    }
  }
  window.addEventListener('hashchange', sync)
  document.addEventListener('visibilitychange', sync)
  let lastAction = -1
  let lastHover = -1
  let lastCue: Cue | undefined
  function cue(id: Cue) {
    if (!playing || document.hidden || !document.hasFocus()) return
    const t = ctx.currentTime
    const tone = (pitch: number, level: number, length: number, pan = 0, delay = 0) =>
      note(pitch, t + delay, level, 0.006, length, pan, master)
    // Sweeping across objects should never swallow the following click.
    if (id === 'hover') {
      if (t - Math.max(lastAction, lastHover) < 0.14) return
      lastHover = t
      rustle(t, 0.036, 0.065)
      tone(66, 0.019, 0.08)
      return
    }
    const elapsed = t - lastAction
    if (elapsed < 0.1 && (id === lastCue || id === 'route')) return
    // One selection may also wake the monitor or navigate to a different view.
    if (elapsed < 0.055 && ['press', 'previous', 'next', 'powerOn', 'back'].includes(id)) return
    lastAction = t
    lastCue = id
    switch (id) {
      case 'previous':
      case 'next': {
        const side = id === 'previous' ? -0.35 : 0.35
        rustle(t, 0.048, 0.12, side)
        tone(side < 0 ? 54 : 57, 0.05, 0.19, side)
        return
      }
      case 'powerOn':
      case 'powerOff':
        rustle(t, 0.085, 0.16)
        tone(id === 'powerOn' ? 57 : 50, 0.05, 0.25)
        tone(id === 'powerOn' ? 64 : 43, 0.038, 0.53, 0, 0.07)
        return
      case 'insert':
        rustle(t, 0.22, 0.14)
        rustle(t + 0.2, 0.07, 0.2)
        tone(43, 0.065, 0.2, 0, 0.2)
        return
      case 'jumpLeft':
      case 'jumpRight':
        tone(id === 'jumpLeft' ? 54 : 57, 0.058, 0.34, id === 'jumpLeft' ? -0.32 : 0.32)
        return
      case 'land':
      case 'crash':
        rustle(t, id === 'land' ? 0.06 : 0.21, id === 'land' ? 0.1 : 0.22)
        tone(38, 0.065, id === 'land' ? 0.16 : 0.48)
        return
      case 'passLeft':
      case 'passRight':
        rustle(t, 0.23, 0.12, id === 'passLeft' ? -0.58 : 0.58)
        return
      case 'deal':
        rustle(t, 0.12, 0.13)
        tone(50, 0.027, 0.085, 0, 0.05)
        return
      case 'loss':
        tone(50, 0.052, 0.48)
        tone(45, 0.048, 0.62, 0, 0.12)
        return
      case 'shield':
      case 'win':
      case 'pickup':
        tone(69, 0.043, 0.45)
        if (id !== 'pickup') tone(74, 0.036, 0.71, 0, 0.11)
        return
      case 'launch':
      case 'route':
        tone(57, 0.042, 0.29)
        tone(64, 0.029, 0.41, 0, 0.06)
        return
      case 'back':
      case 'lamp':
      case 'draw':
      case 'press':
        rustle(t, 0.05, 0.12)
        tone(id === 'back' ? 43 : id === 'lamp' ? 62 : 50, 0.046, 0.18)
    }
  }
  return {
    cue,
    toggle(on: boolean) {
      enabled = on
      sync()
      return enabled
    },
  }
}

let player: ReturnType<typeof build> | undefined
export function cue(name: Cue) {
  player?.cue(name)
}
export function audio(on: boolean) {
  if (!window.AudioContext || (!player && !on)) return false
  try {
    player ??= build(new AudioContext())
    return player.toggle(on)
  } catch {
    return false
  }
}
