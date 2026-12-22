let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = false
export function beep(freq = 520) {
  if (!enabled || !ctx || !master) return
  const t = ctx.currentTime,
    tone = ctx.createOscillator(),
    volume = ctx.createGain()
  tone.frequency.value = freq
  tone.type = 'sine'
  tone.frequency.exponentialRampToValueAtTime(freq * 0.68, t + 0.095)
  volume.gain.setValueAtTime(0, t)
  volume.gain.linearRampToValueAtTime(0.082, t + 0.006)
  volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
  tone.connect(volume).connect(master)
  tone.start(t)
  tone.stop(t + 0.18)
}
export function audio(on: boolean) {
  if (!window.AudioContext) return false
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    // Seamless stereo filtered noise for the rainy window.
    const noise = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const channel = noise.getChannelData(c)
      let last = 0
      for (let i = 0; i < channel.length; i++) {
        last = (last + (Math.random() - 0.5) * 0.006) * 0.973
        channel[i] = last + (Math.random() - 0.5) * 0.011
      }
    }
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    source.connect(master)
    source.start()
  }
  enabled = on
  if (on) void ctx.resume()
  master!.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.074)
  if (on) beep(680)
  return on
}
