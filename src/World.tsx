import * as T from 'three'
import { gsap } from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { createBaseUnit } from './BaseUnit'
import { createKeyboard } from './Keyboard'
import { createRightDesk } from './RightDesk'
import { createLeftDesk } from './LeftDesk'
import { block, createMonitor, standard } from './Monitor'
import { gameScreen } from './GameScreen'
import { cartridges, tapeY, tapes, lights, ambientShadow, interior } from './Desk'
import { models } from './media'
import type { turntable } from './Turntable'
import { projects } from './projects'
import { cue } from './sound'

const narrow = () =>
  matchMedia('(max-aspect-ratio:6/5), (max-width:849px) and (min-height:621px)').matches
type Props = {
  onFallback: (failed: boolean) => void
  view: string
  selection: number
  select: (i: number) => void
  tuner: React.RefObject<((i: number) => void) | null>
}
const hints: Record<string, string> = {
  pad: 'Play arcade games',
  camera: 'About Finn',
  lamp: 'Switch lamp',
  book: 'Open all projects',
  mug: 'Get in touch',
  card: 'About Finn',
  power: 'Power off',
  previous: 'Previous project',
  next: 'Next project',
  keyboard: 'Browse projects',
  base: 'All projects',
  monitor: 'Drag to rotate',
}
tapes.forEach((p, i) => (hints['tape' + i] = p.title))

function fallback(container: HTMLElement, props: Props) {
  props.onFallback(true)
  const hour = new Date().getHours()
  container.dataset.still = hour >= 8 && hour < 17 ? 'day' : hour >= 5 && hour < 20 ? 'dusk' : 'night'
  container.dataset.failed = 'true'
  window.dispatchEvent(new Event('studio-ready'))
}
function start(container: HTMLDivElement, props: { current: Props }) {
  const canvas = container.querySelector('canvas')!
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      preserveDrawingBuffer: true,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    })
  } catch {
    fallback(container, props.current)
    return
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32.77, 1.777, 15, 5500)
  scene.background = new T.Color(0x070707)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const manager = new T.LoadingManager()
  const assets = new Promise<void>((resolve) => {
    manager.onLoad = resolve
  })
  const loader = new T.TextureLoader(manager)
  const load = (path: string, srgb = false) => {
    const t = loader.load(path)
    if (srgb) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    return t
  }
  const plastic = standard(0xb2a28a, 0.96, 0.02)
  plastic.bumpMap = load('surface/bump.webp')
  plastic.bumpScale = 1.45
  plastic.roughnessMap = load('surface/roughness.webp')
  plastic.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor = .48 + .42*roughnessFactor;',
    )
  }
  const bg = interior(scene, load)
  const lighting = lights(scene)
  const left = createLeftDesk(),
    right = createRightDesk(),
    kb = createKeyboard(plastic),
    base = createBaseUnit(plastic)
  const rest = left.pad.position.clone(),
    restAngle = left.pad.rotation.y
  const mt = createMonitor(plastic, loader, container)
  const arcade = gameScreen(mt.screen.face)
  kb.position.set(-22, 0, 242)
  base.position.set(0, 52, 13)
  scene.add(left.group, right.group, base, kb, mt.pivot)
  block(scene, standard(0x55483a), 465, 19, 305, 7, 0, 111, -184)
  block(scene, standard(0x302924), 392, 21, 283, 7, 0, 129, -185)
  const { cassettes, rack } = cartridges(scene)
  ambientShadow(scene, 0, 1, -174, 1030, 800)
  ambientShadow(scene, 0, 2, -133, 900, 540)
  ambientShadow(scene, -454, 1, -48, 345, 325)
  ambientShadow(scene, -650, 1, 128, 225, 228)
  ambientShadow(scene, -435, 1, 265, 355, 183)
  ambientShadow(scene, 0, 1, 244, 1040, 360)
  ambientShadow(scene, 387, 1, 277, 178, 223)
  ambientShadow(scene, 0, 102, -128, 770, 478)
  const targets: Record<string, T.Object3D> = {
    base,
    monitor: mt.pivot,
    screen: mt.screen.face,
    card: mt.card,
    ...mt.keys,
    lamp: left.lamp,
    pad: left.pad,
    mug: left.mug,
    camera: right.camera,
    book: right.book,
    keyboard: kb,
  }
  cassettes.forEach((item, i) => (targets['tape' + i] = item))
  const picks: T.Mesh[] = []
  for (const [name, obj] of Object.entries(targets)) {
    obj.traverse((part) => {
      if (
        !(part instanceof T.Mesh) ||
        part.userData.ignorePick ||
        (part.material.transparent && part.material.depthWrite === false)
      )
        return
      if (!part.userData.pick) picks.push(part)
      part.userData.pick = name
    })
  }
  rack.traverse((part) => {
    if (part instanceof T.Mesh) {
      part.userData.pick = 'base'
      picks.push(part)
    }
  })
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  const mouse = { x: 0, y: 0 }
  let w = 0,
    h = 0,
    quality = 1,
    drag = false,
    dragged = false,
    downX = 0,
    downY = 0,
    initial = 0,
    hit = '',
    hot = '',
    tmp = -1,
    screenOn = true,
    lightOn = true,
    raf = 0,
    paused = false,
    acting = false
  const anim = { zoom: 0, play: 0, rotation: 0, tilt: 0, pan: 0, pitch: 0, light: 1, power: 1 }
  const tip = container.querySelector<HTMLElement>('.object-note')!
  const pins = Array.from(container.querySelectorAll<HTMLElement>('[data-pin]'))
  const shadow = () => (renderer.shadowMap.needsUpdate = true)
  // Camera motion doesn't change the desk light's view of the objects.
  // Only geometry needs a fresh shadow. Cap moving props at 30 shadow passes/s.
  let lastShadow = -Infinity
  function movingShadow() {
    const now = performance.now()
    if (now - lastShadow >= 1000 / 30) {
      lastShadow = now
      shadow()
    }
  }

  const tweens = new Set<gsap.core.Animation>()
  function move(target: object, vars: gsap.TweenVars) {
    if (still) {
      gsap.set(target, { ...vars, duration: 0, delay: 0, repeat: 0 })
      shadow()
      return
    }
    const t = gsap.to(target, {
      duration: 0.36,
      ease: 'power3.out',
      overwrite: 'auto',
      onUpdate: movingShadow,
      ...vars,
    })
    tweens.add(t)
    t.eventCallback('onInterrupt', () => tweens.delete(t))
    t.eventCallback('onComplete', () => {
      tweens.delete(t)
      shadow()
      vars.onComplete?.()
    })
  }
  function resize() {
    w = container.clientWidth
    h = container.clientHeight
    if (!w || !h) return
    const scale = Math.min(window.devicePixelRatio, 1.7, Math.sqrt(2350000 / (w * h))) * quality
    renderer.setPixelRatio(scale)
    renderer.setSize(w, h, false)
    shadow()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()
  function view() {
    const z = anim.zoom,
      play = anim.play,
      portrait = narrow()
    // Keep one viewport-sized render buffer across the mobile feed and the
    // showcase. The feed clips the studio to the top part of this viewport.
    const compact = portrait && w <= 960 && w <= h
    const homeH = compact ? Math.max(Math.min(w * 1.25, h * 0.78), Math.min(420, w * 1.15)) : h
    const span = compact ? 1150 : w / h < 1.05 ? 720 : 1410
    const height = Math.max((916 * h) / homeH, (span * h) / w)
    const homeOffset = compact ? 0.5 - (0.446 * homeH) / h : w / h < 1 ? 0.054 : 65 / height
    const targetH = portrait
      ? Math.max((550 * h) / (w * 0.78), 1340)
      : Math.max((550 * h) / (w * 0.48), 700)
    const x = anim.pan * 120 * (1 - z) * (1 - play) - z * (portrait ? 110 : 355)
    const y = 401 + (32 + anim.pitch * 52) * (1 - z - play) + z * 35
    const end = portrait ? 1220 : 1030
    const distance = 1600 + (end - 1600) * z - 700 * play
    const playHeight = Math.max((588 * h) / w, 558)
    const frameHeight = height + (targetH - height) * z + (playHeight - height) * play
    cam.position.set(x, y, distance)
    cam.aspect = w / h
    cam.fov = (2 * Math.atan(frameHeight / (2 * Math.hypot(distance, x))) * 180) / Math.PI
    cam.lookAt(0, 401, 0)
    cam.setViewOffset(
      w,
      h,
      -(portrait ? 0 : 0.18 * w * z),
      h * ((1 - z - play) * homeOffset + z * (portrait ? 0.213 : 0.023)),
      w,
      h,
    )
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  const pinCoords: Record<string, number[]> = {
    tape0: [-455, tapeY(0) + 28, 14],
    pad: [-435, 55, 244],
    camera: [479, 219, -30],
    book: [562, 59, 157],
  }
  const vec = new T.Vector3()
  type PanelKey = keyof typeof mt.keys
  const panel = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-key]'))
  const previewAction = container.querySelector<HTMLButtonElement>('.preview-action')!
  const { preview } = mt.screen
  container.dataset.power = 'on'
  function place(el: HTMLElement, object: T.Object3D, height = 0) {
    object.localToWorld(vec.set(0, height, 6)).project(cam)
    el.style.transform =
      'translate3d(' +
      Math.round((vec.x + 1) * w * 0.5) +
      'px,' +
      Math.round((1 - vec.y) * h * 0.5) +
      'px,0) translate(-50%,-50%)'
  }
  function layoutPanel() {
    for (const button of panel) {
      const key = mt.keys[button.dataset.key as PanelKey]
      place(button, key)
      const width =
        ((key === mt.keys.power ? 50 : 41) * h) /
        (cam.position.distanceTo(key.getWorldPosition(vec)) * 2 * Math.tan((cam.fov * Math.PI) / 360))
      button.style.width = Math.max(44, width + 3) + 'px'
      button.style.height = Math.max(44, width * 0.94) + 'px'
    }
    place(previewAction, mt.screen.face)
  }
  function layout() {
    for (const pin of pins) {
      const pt = pinCoords[pin.dataset.pin!]
      vec.set(pt[0], pt[1], pt[2]).project(cam)
      pin.style.transform =
        'translate3d(' +
        Math.round((vec.x + 1) * w * 0.5 - 13) +
        'px,' +
        Math.round((1 - vec.y) * h * 0.5 - 13) +
        'px,0)'
    }
  }
  function aim(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointer.x = (2 * (e.clientX - rect.left)) / rect.width - 1
    pointer.y = 1 - (2 * (e.clientY - rect.top)) / rect.height
    ray.setFromCamera(pointer, cam)
  }
  function pick(e: PointerEvent) {
    aim(e)
    return ray.intersectObjects(picks, false)[0]?.object.userData.pick || ''
  }
  const over = (name: string) => {
    if (hot === name || acting) return
    const before = hot
    hot = name
    tmp = name.startsWith('tape') ? Number(name[4]) : -1
    const changed = (target: string) => before === target || name === target
    for (const [i, tape] of cassettes.entries())
      if (changed('tape' + i)) move(tape.position, { z: tmp === i ? 12 : -41, duration: 0.26 })
    if (changed('pad')) {
      move(left.pad.rotation, { x: name === 'pad' ? 0.35 : 0.095 })
      move(left.pad.position, { y: name === 'pad' ? 16 : 3.5 })
    }
    if (changed('camera')) move(right.camera.rotation, { y: name === 'camera' ? -0.38 : -0.16 })
    if (changed('book')) move(right.cover.rotation, { z: name === 'book' ? 0.27 : 0 })
    if (changed('screen')) move(mt.screen.u.hover, { value: name === 'screen' ? 1 : 0 })
    tip.hidden = !hints[name]
    if (!tip.hidden) {
      tip.textContent =
        (tmp >= 0 ? '0' + (tmp + 1) + '  /  ' : '') +
        (name === 'power' && !screenOn ? 'Power on' : hints[name])
    }
    canvas.style.cursor = name === 'monitor' ? 'grab' : name ? 'var(--point)' : ''
    container.dataset.hover = name
  }
  function navigate(path: string) {
    location.hash = path
  }
  function press(name: PanelKey) {
    const key = mt.keys[name]
    if (still) return
    gsap.killTweensOf(key.position)
    key.position.z = -0.8
    move(key.position, { z: 3, duration: 0.18, ease: 'power2.out' })
  }
  function power(manual = false) {
    screenOn = !screenOn
    container.dataset.power = screenOn ? 'on' : 'off'
    const button = panel.find((b) => b.dataset.key === 'power')!
    const title = screenOn ? 'Power off' : 'Power on'
    button.setAttribute('aria-label', title)
    button.lastElementChild!.textContent = title
    if (manual) cue(screenOn ? 'powerOn' : 'powerOff')
    move(anim, { power: screenOn ? 1 : 0, duration: 0.45 })
    press('power')
    preview.setActive(screenOn)
  }
  props.current.tuner.current = (i) => {
    const current = props.current.selection
    if (!screenOn) power()
    const step = (i - current + projects.length) % projects.length
    if (step === 1 || step === projects.length - 1) press(step === 1 ? 'next' : 'previous')
    if (!step && preview.blocked()) preview.manual()
    if (i !== current) mt.screen.tune(i, still)
  }
  function setActing(value: boolean) {
    acting = value
    container.setAttribute('aria-busy', String(value))
  }
  function click(name: string) {
    if (acting) return
    const { view, select, selection } = props.current
    if (view === 'arcade') return
    if (name === 'power' || (!screenOn && name === 'screen')) {
      power(true)
      return
    }
    if (name === 'previous' || name === 'next') {
      const offset = name === 'next' ? 1 : -1
      const i = (selection + offset + projects.length) % projects.length
      cue(name)
      if (view === 'studio') {
        press(name)
        if (!screenOn) power()
        mt.screen.tune(i, still)
        navigate('featured')
      }
      select(i)
      return
    }
    if (view === 'featured') {
      if (name === 'screen' && preview.blocked()) preview.manual()
      else if (name === 'screen' || name === 'monitor') navigate('project/' + projects[selection].id)
      return
    }
    if (name === 'screen' || name === 'monitor') {
      mt.screen.tune(selection, still)
      navigate('featured')
      return
    }
    if (name === 'lamp') {
      lightOn = !lightOn
      move(anim, { light: lightOn ? 1 : 0, duration: 0.24 })
      cue(lightOn ? 'lampOn' : 'lampOff')
      return
    }
    if (!name) return
    over('')
    const route = (
      {
        card: 'about',
        camera: 'about',
        book: 'work',
        mug: 'contact',
        base: 'work',
        keyboard: 'work',
        pad: 'arcade',
      } as Record<string, string>
    )[name]
    if (name === 'book' || name === 'camera') cue(name)
    if (route && still) {
      navigate(route)
      return
    }
    if (name.startsWith('tape')) {
      const i = Number(name[4]),
        item = cassettes[i]
      if (!screenOn) power()
      mt.screen.tune(i, still)
      cue('take')
      if (still) {
        select(i)
        navigate('featured')
        return
      }
      setActing(true)
      tmp = i
      const tl = gsap.timeline({ onUpdate: movingShadow })
      tweens.add(tl)
      tl.eventCallback('onComplete', () => {
        setActing(false)
        tweens.delete(tl)
        shadow()
        if (props.current.view !== 'studio') return
        // Hold this channel through the hashchange, without flashing the lock screen.
        select(i)
        navigate('featured')
      })
      // The drive aperture is x=129..282, y=5.5..17 in the base unit's local coordinates.
      const mouth = base.localToWorld(new T.Vector3(205.5, 11.25, -2))
      tl.to(item.position, { z: 186, duration: 0.38, ease: 'sine.inOut', overwrite: true })
        .to(item.position, {
          x: mouth.x,
          y: mouth.y,
          z: mouth.z + 95,
          duration: 0.74,
          ease: 'sine.inOut',
        })
        .to(
          item.rotation,
          { x: 0.13, y: -0.1, duration: 0.34, ease: 'sine.inOut', yoyo: true, repeat: 1 },
          '<',
        )
        .to(item.scale, { x: 0.85, y: 0.3, duration: 0.49, ease: 'sine.inOut' }, '<0.12')
        .to(item.position, {
          z: mouth.z - 72,
          delay: 0.08,
          duration: 0.45,
          ease: 'sine.inOut',
          onStart: () => cue('insert'),
        })
      return
    }
    if (!route) return
    setActing(true)
    const finish = () => {
      setActing(false)
      if (props.current.view === 'studio') navigate(route)
    }
    if (name === 'book') {
      move(right.book.position, { y: 116, z: 350, x: 377, duration: 0.51 })
      move(right.book.rotation, { x: 0.82, y: -0.16, duration: 0.52 })
      move(right.cover.rotation, { z: 2.58, duration: 0.68, onComplete: finish })
    } else if (name === 'pad') {
      move(left.pad.rotation, { x: 1.1, y: 0.06, duration: 0.43 })
      move(left.pad.position, { x: -275, y: 165, z: 430, duration: 0.54, onComplete: finish })
    } else if (name === 'camera') {
      move(right.camera.rotation, { x: 0.23, y: -0.35, duration: 0.38 })
      move(right.camera.position, { x: 345, y: 225, z: 328, duration: 0.5, onComplete: finish })
    } else if (name === 'mug') move(left.mug.position, { y: 62, duration: 0.38, onComplete: finish })
    else finish()
  }
  let product: ReturnType<typeof turntable> | undefined
  let booth = '',
    prevX = 0,
    prevY = 0,
    disposed = false
  function loadBooth(id: string) {
    if (booth === id) return
    product?.dispose()
    product = undefined
    booth = id
    delete container.dataset.product
    if (!id) return
    void import('./Turntable')
      .then(({ turntable }) => {
        if (disposed || id !== booth || product) return
        product = turntable(renderer, id, true)
        container.dataset.product = id
        shadow()
      })
      .catch(() => {
        /* Keep the original photograph when WebGL resources are limited. */
      })
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || acting) return
    if (props.current.view === 'arcade') {
      canvas.setPointerCapture(e.pointerId)
      aim(e)
      arcade.input(e, ray)
      return
    }
    hit = pick(e)
    prevX = downX = e.clientX
    prevY = downY = e.clientY
    drag = true
    dragged = false
    initial = anim.rotation
    canvas.setPointerCapture(e.pointerId)
  }
  function travel(e: PointerEvent) {
    if (!e.isPrimary || acting) return
    if (props.current.view === 'arcade') {
      aim(e)
      arcade.input(e, ray)
      return
    }
    const home = props.current.view === 'studio'
    const dx = e.clientX - downX,
      dy = e.clientY - downY
    if (drag && Math.hypot(dx, dy) > 6) dragged = true
    if (dragged && drag && !home && product && hit === 'screen') {
      const rate = 5 / (w * (narrow() ? 0.8 : 0.43))
      product.drag((e.clientX - prevX) * rate, (e.clientY - prevY) * rate)
      prevX = e.clientX
      prevY = e.clientY
      return
    }
    if (dragged && drag && home && e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return
    if (dragged && drag && home) {
      over('')
      gsap.killTweensOf(anim, 'rotation,tilt')
      anim.rotation = T.MathUtils.clamp(initial + (dx * 2.32) / w, -0.94, 0.94)
      anim.tilt = T.MathUtils.clamp(dy * 0.0016, -0.045, 0.045)
      canvas.style.cursor = 'grabbing'
      shadow()
      return
    }
    if (!drag && home && e.pointerType === 'mouse' && anim.zoom < 0.08) {
      mouse.x = e.clientX / w - 0.5
      mouse.y = e.clientY / h - 0.5
      over(pick(e))
      tip.style.left = Math.min(w - tip.offsetWidth - 8, e.clientX + 17) + 'px'
      tip.style.top = Math.max(10, e.clientY - 47) + 'px'
    }
  }
  function up(e: PointerEvent) {
    if (props.current.view === 'arcade') {
      arcade.input(e, ray)
      return
    }
    if (!drag) return
    drag = false
    if (e.type === 'pointercancel') {
      move(anim, { rotation: 0, tilt: 0, duration: 0.5 })
      return
    }
    if (product && dragged && hit === 'screen') return
    if (!dragged) {
      click(hit)
      return
    }
    const dx = e.clientX - downX,
      dy = e.clientY - downY
    if (
      props.current.view === 'featured' &&
      e.pointerType === 'touch' &&
      dy > 75 &&
      dy > Math.abs(dx)
    ) {
      navigate('studio')
    } else if (props.current.view === 'featured' && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      props.current.select(
        (props.current.selection + (dx < 0 ? 1 : -1) + projects.length) % projects.length,
      )
    } else if (e.pointerType === 'touch' && dy < -75 && Math.abs(dx) < 45) navigate('featured')
    move(anim, { rotation: 0, tilt: 0, duration: 0.83, delay: 0.24 })
    canvas.style.cursor = 'grab'
  }
  function leave() {
    if (!drag && props.current.view === 'studio') {
      over('')
      mouse.x = mouse.y = 0
    }
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', travel)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', leave)
  const labels = [...pins, ...panel]
  const action = (e: Event) => {
    const { pin, key } = (e.currentTarget as HTMLElement).dataset
    click((pin ?? key)!)
  }
  function glow(e: PointerEvent | FocusEvent) {
    const key = (e.currentTarget as HTMLElement).dataset.key as PanelKey
    const hover = e.type === 'pointerenter' || e.type === 'focus'
    const surface = mt.keys[key].material as T.MeshStandardMaterial
    surface.emissive.setHex(hover ? 0x603410 : 0)
    shadow()
  }
  const panelEvents = ['pointerenter', 'pointerleave', 'focus', 'blur'] as const
  panel.forEach((el) => panelEvents.forEach((event) => el.addEventListener(event, glow)))
  labels.forEach((el) => el.addEventListener('click', action))
  // Freeze the static desk between interactions. Only the display needs a new frame at idle.
  const backdrop = scene.background as T.Scene['background']
  mt.pivot.traverse((o) => o.layers.enable(1))
  scene.traverse((o) => {
    if (o instanceof T.Light) o.layers.enable(1)
  })
  let onscreen = true
  let clockCheck = -Infinity
  const visibility = new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting
    if (onscreen) {
      clockCheck = -Infinity
      shadow()
    }
  })
  visibility.observe(container)
  let fullAt = -1000
  let old = '',
    last = 0,
    frames = 0,
    evalAt = 0,
    ready = false
  const u = mt.screen.u
  function timeOfDay(now: number) {
    if (now < clockCheck) return
    clockCheck = now + 15000
    const local = new Date(),
      hour = local.getHours() + local.getMinutes() / 60 + local.getSeconds() / 3600
    const ramp = (a: number, b: number) => T.MathUtils.smoothstep(hour, a, b)
    const daylight = ramp(6.5, 8.5) * (1 - ramp(16.5, 18.5))
    const dusk = Math.max(0, ramp(5, 6.5) * (1 - ramp(18.5, 20)) - daylight)
    bg.win.uniforms.day.value = daylight
    bg.win.uniforms.dusk.value = dusk
    bg.win.uniforms.dawn.value = hour < 12 ? 1 : 0
    lighting.rim.intensity = 0.65 + daylight * 1.3 + dusk * 0.85
    lighting.rim.color.set(0x92ccff).lerp(new T.Color(hour < 12 ? 0xffccaf : 0xff9f60), dusk)
    lighting.sky.intensity = 0.32 + daylight * 0.46 + dusk * 0.18
    lighting.sky.color.set(0xffedd8).lerp(new T.Color(0xb8dafe), daylight)
    lighting.front.intensity = 0.44 + daylight * 0.15
    scene.environmentIntensity = 0.13 + daylight * 0.17
    container.dataset.light =
      daylight > 0.5 ? 'day' : dusk > 0.22 ? (hour < 12 ? 'dawn' : 'dusk') : 'night'
    shadow()
  }
  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    if (!onscreen || document.hidden || !w || !h || paused) return
    const { view: page, selection } = props.current
    const playing = page === 'arcade'
    timeOfDay(now)
    const reel = page === 'featured'
    const movingCamera =
      !still && (Math.abs(mouse.x - anim.pan) > 0.002 || Math.abs(mouse.y - anim.pitch) > 0.002)
    const active =
      page !== old ||
      drag ||
      acting ||
      movingCamera ||
      tweens.size > 0 ||
      Math.abs(anim.zoom - (reel ? 1 : 0)) > 0.005 ||
      Math.abs(anim.rotation) > 0.001
    const interval = playing
      ? 15
      : reel || tmp !== -1
        ? still && !(u.signal.value instanceof T.VideoTexture)
          ? 100
          : 31
        : still
          ? 500
          : 75
    if (!active && !renderer.shadowMap.needsUpdate && now - last < interval) return
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    if (page !== old) {
      const returning = old === 'featured' && page === 'studio'
      old = page
      over('')
      tmp = -1
      shadow()
      drag = false
      mouse.x = mouse.y = 0
      canvas.style.cursor = ''
      if ((playing || reel) && !screenOn) power()
      if (playing && left.pad.position.distanceTo(rest) > 0.01) {
        move(left.pad.position, { x: rest.x, y: rest.y, z: rest.z })
        move(left.pad.rotation, { x: 0.095, y: restAngle })
      }
      if (!reel)
        for (const [i, tape] of cassettes.entries()) {
          tape.position.set(-455, tapeY(i), -41)
          tape.scale.setScalar(1)
          tape.rotation.set(0, 0, 0)
        }
      if (page !== 'studio' || anim.play || anim.zoom || anim.rotation || anim.tilt || tweens.size)
        move(anim, {
          play: +playing,
          zoom: reel ? 1 : 0,
          rotation: 0,
          tilt: 0,
          duration: returning ? 1.32 : reel ? 1.08 : 0.88,
          ease: 'sine.inOut',
          onUpdate: anim.rotation || anim.tilt || anim.play || playing ? movingShadow : undefined,
        })
    }
    if (!still) {
      anim.pan += (mouse.x - anim.pan) * dt * 5
      anim.pitch += (mouse.y - anim.pitch) * dt * 5
    }
    view()
    if (!reel && !playing && (active || renderer.shadowMap.needsUpdate)) layout()
    mt.pivot.rotation.set(anim.tilt, anim.rotation, 0)
    if (reel && (active || renderer.shadowMap.needsUpdate)) layoutPanel()
    // Slide the pinned photo clear of the game's top-right pause target.
    mt.card.position.x = 277 + 48 * anim.play
    const t = still ? 1 : now * 0.001
    const item = projects[selection]
    const retreat = page === 'studio' && screenOn && anim.zoom > 0.04 && !acting && tmp < 0
    const channel = retreat || reel ? selection : tmp
    if (!retreat) loadBooth(reel && models.includes(item.id) ? item.id : '')
    if (screenOn) {
      if (!retreat) product?.render(now)
      // Release the outgoing texture and decoder near rest, away from peak motion.
      if (!retreat || anim.zoom > 0.52)
        mt.screen.tune(playing ? -2 : channel, still, arcade.update(playing) ?? product?.texture)
    } else if (!reel) mt.screen.tune(-1, still)
    mt.screen.dissolve(retreat ? 1 - T.MathUtils.smoothstep(anim.zoom, 0.52, 0.96) : 0)
    u.time.value = bg.win.uniforms.time.value = t
    u.change.value = Math.min(1, u.change.value + dt)
    lighting.key.intensity = 385000 * anim.light
    lighting.lamp.intensity = 990000 * anim.light
    left.bulb.emissiveIntensity = anim.light * 1.38
    u.lamp.value = anim.light
    u.power.value = anim.power
    mt.led.visible = mt.halo.visible = screenOn
    bg.glow.material.opacity = anim.light
    const full = active || (!playing && !still && now - fullAt > 235) || renderer.shadowMap.needsUpdate
    cam.layers.set(full ? 0 : 1)
    scene.background = full ? backdrop : null
    renderer.autoClear = full
    if (full) fullAt = now
    else renderer.clearDepth()
    renderer.render(scene, cam)
    if (!ready) {
      ready = true
      props.current.onFallback(false)
      delete container.dataset.failed
      container.dataset.ready = 'true'
      clearTimeout(deadline)
      window.dispatchEvent(new Event('studio-ready'))
      evalAt = now + 1150
      if (import.meta.env.DEV)
        console.info(
          'Studio',
          renderer.info.render.calls,
          'draw calls',
          renderer.info.render.triangles,
          'triangles',
        )
    }
    if (now > evalAt && !active && interval < 40) {
      frames++
      if (now - evalAt > 1500) {
        const fps = (frames * 1000) / (now - evalAt)
        if (import.meta.env.DEV)
          console.info('Studio idle fps', Math.round(fps), 'render scale', quality.toFixed(2))
        if (fps < 21 && quality > 0.83) {
          quality *= 0.82
          resize()
        }
        evalAt = now + 1200
        frames = 0
      }
    } else if (active || interval >= 40) {
      evalAt = now + 500
      frames = 0
    }
  }
  function lost(e: Event) {
    e.preventDefault()
    paused = true
    preview.setActive(false)
    container.dataset.ready = 'false'
    fallback(container, props.current)
  }
  function restored() {
    paused = false
    preview.setActive(screenOn)
    ready = false
    delete container.dataset.failed
    shadow()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  // Show the first correctly lit scene only after all static textures have settled.
  const deadline = window.setTimeout(() => {
    if (!ready) fallback(container, props.current)
  }, 9500)
  void Promise.all([assets, mt.screen.ready]).then(() => {
    if (disposed) return
    delete container.dataset.failed
    raf = requestAnimationFrame(tick)
  })
  return () => {
    clearTimeout(deadline)
    arcade.reset()
    cancelAnimationFrame(raf)
    observer.disconnect()
    visibility.disconnect()
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', travel)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    canvas.removeEventListener('pointerleave', leave)
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    labels.forEach((el) => el.removeEventListener('click', action))
    panel.forEach((el) => panelEvents.forEach((event) => el.removeEventListener(event, glow)))
    props.current.tuner.current = null
    tweens.forEach((t) => t.kill())
    disposed = true
    product?.dispose()
    mt.screen.dispose()
    const materials = new Set<T.Material>(),
      textures = new Set<T.Texture>()
    scene.traverse((part) => {
      if (part instanceof T.Mesh || part instanceof T.Line || part instanceof T.Sprite) {
        part.geometry.dispose()
        const mats = Array.isArray(part.material) ? part.material : [part.material]
        mats.forEach((m) => materials.add(m))
      }
    })
    materials.forEach((m) => {
      Object.values(m).forEach((v) => {
        if (v instanceof T.Texture) textures.add(v)
      })
      m.dispose()
    })
    textures.forEach((t) => t.dispose())
    bg.env.dispose()
    bg.win.uniforms.photo.value.dispose()
    bg.win.uniforms.skyline.value.dispose()
    lighting.lamp.shadow.dispose()
    renderer.dispose()
  }
}

export default function World(props: Props) {
  const root = useRef<HTMLDivElement>(null),
    state = useRef(props)
  state.current = props
  useLayoutEffect(() => {
    const el = root.current!
    return start(el, state)
  }, [])
  return (
    <div ref={root} className={'world ' + props.view}>
      <video className="crt-source" muted playsInline loop aria-hidden="true" tabIndex={-1} />
      <canvas aria-label="3D studio. Click to explore, drag to rotate the monitor." />
      {['previous', 'next', 'power'].map((name) => (
        <button type="button" key={name} data-key={name} aria-label={hints[name]}>
          <span>{hints[name]}</span>
        </button>
      ))}
      <button type="button" className="preview-action" hidden>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
          <path d="M2 1L13 7L2 13Z" />
        </svg>
        <span>Play preview</span>
      </button>
      <div className="object-note mono" hidden />
      <div className="rotate-note mono">↔ &nbsp; Drag to rotate</div>
      {['tape0', 'pad', 'camera', 'book'].map((id) => (
        <button
          key={id}
          className="world-pin"
          tabIndex={props.view === 'studio' ? 0 : -1}
          data-pin={id}
          aria-label={hints[id]}
        >
          <span>+</span>
          <small>{hints[id]}</small>
        </button>
      ))}
      <a
        className="access"
        href={props.view === 'studio' ? '#featured' : '#project/' + projects[props.selection].id}
      >
        {props.view === 'studio' ? 'Explore work' : 'View project'}
      </a>
    </div>
  )
}
