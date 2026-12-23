// One gapless mono MP3 for the physical controls. Offsets and lengths are
// in seconds, with a short silent guard between clips for mobile decoders.
const clips = {
  powerOn: [0, 2.242, 0.36],
  powerOff: [2.311, 1.481, 0.36],
  book: [3.861, 1.026, 0.39],
  take: [4.956, 0.593, 0.33],
  insert: [5.618, 0.826, 0.34],
  lampOn: [6.514, 0.275, 0.31],
  lampOff: [6.857, 0.334, 0.31],
  camera: [7.26, 0.438, 0.3],
  previous: [7.767, 0.224, 0.26],
  next: [8.059, 0.266, 0.26],
} as const
export type DeskCue = keyof typeof clips

export function deskSounds(context: AudioContext, output: AudioNode) {
  let bank: Promise<AudioBuffer | undefined> | undefined
  let playing: { voice: AudioBufferSourceNode; level: GainNode } | undefined
  let ticket = 0
  function load() {
    return (bank ??= fetch('desk.mp3')
      .then((response) => {
        if (!response.ok) throw Error('Audio unavailable')
        return response.arrayBuffer()
      })
      .then((data) => context.decodeAudioData(data))
      .catch(() => {
        bank = undefined
        return undefined
      }))
  }
  function fadeOut() {
    if (!playing) return
    const now = context.currentTime
    const { level, voice } = playing
    level.gain.setValueAtTime(level.gain.value, now)
    level.gain.linearRampToValueAtTime(0, now + 0.016)
    voice.stop(now + 0.018)
    playing = undefined
  }
  async function play(name: DeskCue) {
    const id = ++ticket
    const requested = performance.now()
    const buffer = await load()
    if (!buffer || id !== ticket || performance.now() - requested > 280 || document.hidden) return
    const [offset, duration, volume] = clips[name]
    const now = context.currentTime
    const voice = context.createBufferSource()
    const level = context.createGain()
    level.gain.value = volume
    voice.buffer = buffer
    voice.connect(level).connect(output)
    fadeOut()
    playing = { voice, level }
    voice.onended = () => {
      if (playing?.voice === voice) playing = undefined
    }
    voice.start(now, offset, duration)
  }
  return {
    load,
    play,
    stop() {
      ticket++
      fadeOut()
    },
  }
}
