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

function build(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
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
  room.connect(wet).connect(master)
  const piano = ctx.createPeriodicWave([0, 0, 0, 0, 0, 0], [0, 1, 0.19, 0.098, 0.023, 0.013])
  const velvet = ctx.createPeriodicWave([0, 0, 0, 0], [0, 1, 0.092, 0.026])

  function note(midi: number, when: number, gain: number, attack: number, duration: number, stereo = 0) {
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
    pan.connect(master)
    pan.connect(room)
    voice.start(when)
    voice.stop(when + duration + 0.01)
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
  let last = -1
  function cue(id: number) {
    if (!playing || id === 410) return
    const t = ctx.currentTime
    if (t - last < 0.09 && id !== 108 && id !== 990) return
    last = t
    // Quiet, pitched foley shares the score's scale. No high sweeps on hover.
    if (id === 275) note(38, t, 0.038, 0.009, 0.18)
    else if (id === 590 || id === 690)
      note(id === 590 ? 54 : 57, t, 0.037, 0.019, 0.42, id === 590 ? -0.22 : 0.22)
    else if (id === 108) {
      note(50, t, 0.041, 0.027, 0.73)
      note(45, t + 0.14, 0.04, 0.035, 0.91)
    } else if (id === 990 || id === 720) {
      note(69, t, 0.032, 0.019, 0.8)
      if (id === 990) note(74, t + 0.13, 0.033, 0.028, 1.35)
    } else if (id === 620 || id === 870) {
      note(57, t, 0.028, 0.018, 0.47)
      note(64, t + 0.07, 0.018, 0.022, 0.72)
    } else {
      note(id < 300 ? 43 : 50, t, 0.034, 0.011, 0.23)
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
export function beep(freq = 520) {
  player?.cue(freq)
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
