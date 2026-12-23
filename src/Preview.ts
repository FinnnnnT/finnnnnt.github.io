import { cue } from './sound'

// Keep one inline media element mounted for the lifetime of the CRT. The play
// request can run in the user's tap handler, before the next animation frame.
export function createPreview(video: HTMLVideoElement, button: HTMLButtonElement) {
  const events = new AbortController()
  const opts = { signal: events.signal }
  let src = ''
  let request = 0
  let lastTime = -1
  let progressAt = 0
  let active = true
  let automatic = false
  let retry = false
  video.defaultMuted = video.muted = true
  video.playsInline = video.loop = true
  video.setAttribute('webkit-playsinline', '')
  video.setAttribute('x5-playsinline', 'true')
  video.preload = 'auto'

  function offer(reload = false) {
    if (!src || !active || document.hidden) return
    retry = reload
    button.lastElementChild!.textContent = reload ? 'Retry preview' : 'Play preview'
    button.hidden = false
  }
  function play() {
    if (!src || !active || document.hidden) return
    const ticket = ++request
    automatic = true
    progressAt = performance.now()
    button.hidden = true
    if (video.error || retry) {
      retry = false
      lastTime = -1
      video.load()
    }
    video.muted = true
    void video.play()?.catch((error) => {
      if (ticket === request) offer(error.name !== 'NotAllowedError')
    })
  }
  function manual() {
    if (!src) return
    cue('press')
    play()
  }
  function set(url: string, reduced: boolean) {
    if (src === url) return
    request++
    video.pause()
    button.hidden = true
    automatic = !reduced
    retry = false
    lastTime = -1
    src = url
    if (!src) {
      video.removeAttribute('src')
      video.load()
      return
    }
    video.src = src
    if (automatic) play()
    else offer()
  }
  function visibility() {
    if (!src) return
    if (document.hidden || !active) {
      request++
      video.pause()
    } else if (automatic) play()
    else offer()
  }
  document.addEventListener('visibilitychange', visibility, opts)
  window.addEventListener('pageshow', visibility, opts)
  document.addEventListener('WeixinJSBridgeReady', visibility, opts)
  button.addEventListener('click', manual, opts)
  video.addEventListener(
    'error',
    () => {
      if (video.error) offer(true)
    },
    opts,
  )
  video.addEventListener(
    'pause',
    () => {
      if (video.paused && button.hidden) offer()
    },
    opts,
  )

  // Check the actual playhead, independent of loadeddata / frame callback support.
  function frame() {
    if (!src || !active || document.hidden) return false
    const now = performance.now()
    const ready = video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0
    if (ready && lastTime !== video.currentTime) {
      if (!video.paused && video.currentTime > 0) button.hidden = true
      progressAt = now
      lastTime = video.currentTime
      return true
    }
    if (button.hidden && now - progressAt > 4500) offer(!video.paused)
    return false
  }
  return {
    frame,
    set,
    manual,
    setActive(next: boolean) {
      active = next
      visibility()
    },
    blocked: () => !!src && !button.hidden,
    dispose() {
      events.abort()
      set('', true)
    },
  }
}
