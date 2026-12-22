import * as T from 'three'
import { gsap } from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { createBaseUnit } from './BaseUnit'
import { createKeyboard } from './Keyboard'
import { createRightDesk } from './RightDesk'
import { createLeftDesk } from './LeftDesk'
import { block, createMonitor, standard } from './Monitor'
import { cartridges, lights, ambientShadow, interior } from './Desk'
import { models } from './media'
import type { turntable } from './Turntable'
import { projects } from './projects'
import { beep } from './sound'

const narrow = () =>
  matchMedia('(max-aspect-ratio:6/5), (max-width:849px) and (min-height:621px)').matches
type Props = { view: string; selection: number; select: (i: number) => void }
const hints: Record<string, string> = {
  pad: 'Play Liftwell Ascent',
  camera: 'About Finn',
  lamp: 'Switch lamp',
  book: 'Open all projects',
  mug: 'Get in touch',
  card: 'About Finn',
  power: 'Power',
  keyboard: 'Browse projects',
  base: 'All projects',
  monitor: 'Drag to rotate',
}
projects.slice(0, 5).forEach((p, i) => (hints['tape' + i] = p.title))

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
    return
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32.77, 1.777, 15, 5500)
  scene.background = new T.Color(0x070707)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const loader = new T.TextureLoader()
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
  const mt = createMonitor(plastic)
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
    power: mt.power,
    lamp: left.lamp,
    pad: left.pad,
    mug: left.mug,
    camera: right.camera,
    book: right.book,
    keyboard: kb,
  }
  cassettes.forEach((item, i) => (targets['tape' + i] = item))
  mt.logo.group.traverse((obj) => {
    obj.userData.ignorePick = true
  })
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
  const anim = { zoom: 0, rotation: 0, tilt: 0, pan: 0, pitch: 0, light: 1, power: 1 }
  const tip = container.querySelector<HTMLElement>('.object-note')!
  const pins = Array.from(container.querySelectorAll<HTMLElement>('[data-pin]'))
  const shadow = () => (renderer.shadowMap.needsUpdate = true)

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
      onUpdate: shadow,
      ...vars,
    })
    tweens.add(t)
    t.eventCallback('onInterrupt', () => tweens.delete(t))
    t.eventCallback('onComplete', () => {
      tweens.delete(t)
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
      portrait = narrow()
    const height = Math.max(
      916,
      ((portrait && w <= 960 && matchMedia('(orientation:portrait)').matches
        ? 1150
        : w / h < 1.05
          ? 720
          : 1410) *
        h) /
        w,
    )
    const targetH = portrait
      ? Math.max((550 * h) / (w * 0.8), 1180)
      : Math.max((550 * h) / (w * 0.48), 700)
    const x = anim.pan * 120 * (1 - z) - z * (portrait ? 110 : 355)
    const y = 433 + anim.pitch * 52 * (1 - z) + z * 3
    const end = portrait ? 1220 : 1030
    const distance = 1600 + (end - 1600) * z
    cam.position.set(x, y, distance)
    cam.aspect = w / h
    cam.fov =
      (2 * Math.atan((height + (targetH - height) * z) / (2 * Math.hypot(distance, x))) * 180) / Math.PI
    cam.lookAt(0, 401, 0)
    cam.setViewOffset(
      w,
      h,
      -(portrait ? 0 : 0.18 * w * z),
      h * ((1 - z) * (w / h < 1 ? 0.054 : 65 / height) + z * (portrait ? 0.232 : 0.023)),
      w,
      h,
    )
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  const pinCoords: Record<string, number[]> = {
    tape0: [-455, 243, 14],
    pad: [-435, 55, 244],
    camera: [479, 219, -30],
    book: [562, 59, 157],
  }
  const vec = new T.Vector3()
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
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointer.x = (2 * (e.clientX - rect.left)) / rect.width - 1
    pointer.y = 1 - (2 * (e.clientY - rect.top)) / rect.height
    ray.setFromCamera(pointer, cam)
    return ray.intersectObjects(picks, false)[0]?.object.userData.pick || ''
  }
  const over = (name: string) => {
    if (hot === name || acting) return
    hot = name
    tmp = name.startsWith('tape') ? Number(name[4]) : -1
    for (const [i, tape] of cassettes.entries())
      move(tape.position, { z: tmp === i ? 12 : -41, duration: 0.26 })
    move(left.pad.rotation, { x: name === 'pad' ? 0.35 : 0.095 })
    move(left.pad.position, { y: name === 'pad' ? 16 : 3.5 })
    move(right.camera.rotation, { y: name === 'camera' ? -0.38 : -0.16 })
    move(right.cover.rotation, { z: name === 'book' ? 0.27 : 0 })
    move(mt.screen.u.hover, { value: name === 'screen' ? 1 : 0 })
    tip.hidden = !hints[name]
    if (!tip.hidden) {
      tip.textContent = (tmp >= 0 ? '0' + (tmp + 1) + '  /  ' : '') + hints[name]
      beep(410)
    }
    canvas.style.cursor = name === 'monitor' ? 'grab' : name ? 'pointer' : 'default'
    container.dataset.hover = name
  }
  function navigate(path: string) {
    location.hash = path
  }
  function power() {
    screenOn = !screenOn
    beep(screenOn ? 870 : 160)
    move(anim, { power: screenOn ? 1 : 0, duration: 0.45 })
    if (!still) move(mt.power.position, { z: -1, duration: 0.08, yoyo: true, repeat: 1 })
  }
  function click(name: string) {
    if (acting) return
    const { view, select, selection } = props.current
    if (view === 'featured') {
      if (name === 'screen' || name === 'monitor') navigate('project/' + projects[selection].id)
      return
    }
    if (name === 'power' || (!screenOn && name === 'screen')) {
      power()
      return
    }
    if (name === 'screen' || name === 'monitor') {
      navigate('featured')
      return
    }
    if (name === 'lamp') {
      lightOn = !lightOn
      move(anim, { light: lightOn ? 1 : 0, duration: 0.24 })
      beep(255)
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
    if (route && still) {
      navigate(route)
      return
    }
    if (name.startsWith('tape')) {
      const i = Number(name[4]),
        item = cassettes[i]
      if (!screenOn) power()
      if (still) {
        select(i)
        navigate('featured')
        return
      }
      acting = true
      beep(550)
      tmp = i
      const tl = gsap.timeline({ onUpdate: shadow })
      tweens.add(tl)
      tl.eventCallback('onComplete', () => {
        acting = false
        select(i)
        tmp = -1
        tweens.delete(tl)
        navigate('featured')
      })
      // The drive aperture is x=129..282, y=5.5..17 in the base unit's local coordinates.
      const mouth = base.localToWorld(new T.Vector3(205.5, 11.25, -2))
      tl.to(item.position, { z: 186, duration: 0.22, ease: 'power2.inOut', overwrite: true })
        .to(item.position, {
          x: mouth.x,
          y: mouth.y,
          z: mouth.z + 95,
          duration: 0.48,
          ease: 'power2.inOut',
        })
        .to(item.rotation, { x: 0.17, y: -0.11, duration: 0.19, yoyo: true, repeat: 1 }, '<')
        .to(item.scale, { x: 0.85, y: 0.3, duration: 0.3 }, '<0.05')
        .to(item.position, {
          z: mouth.z - 72,
          duration: 0.32,
          ease: 'power2.inOut',
          onStart: () => beep(290),
        })
      return
    }
    if (!route) return
    acting = true
    beep(510)
    const finish = () => {
      acting = false
      navigate(route)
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
    if (!drag && home && e.pointerType === 'mouse') {
      mouse.x = e.clientX / w - 0.5
      mouse.y = e.clientY / h - 0.5
      over(pick(e))
      tip.style.left = Math.min(w - tip.offsetWidth - 8, e.clientX + 17) + 'px'
      tip.style.top = Math.max(10, e.clientY - 47) + 'px'
    }
  }
  function up(e: PointerEvent) {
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
    if (props.current.view === 'featured' && Math.abs(dx) > 45) {
      props.current.select(
        (props.current.selection + (dx < 0 ? 1 : -1) + projects.length) % projects.length,
      )
    } else if (e.pointerType === 'touch' && dy < -75 && Math.abs(dx) < 45) navigate('featured')
    move(anim, { rotation: 0, tilt: 0, duration: 0.83, delay: 0.24 })
    canvas.style.cursor = 'grab'
  }
  function leave() {
    if (!drag) {
      over('')
      mouse.x = mouse.y = 0
    }
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', travel)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', leave)
  const labels = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-pin]'))
  const action = (e: Event) => click((e.currentTarget as HTMLElement).dataset.pin!)
  labels.forEach((el) => el.addEventListener('click', action))
  // Freeze the static desk between interactions. Only the display needs a new frame at idle.
  const backdrop = scene.background as T.Scene['background']
  mt.pivot.traverse((o) => o.layers.enable(1))
  scene.traverse((o) => {
    if (o instanceof T.Light) o.layers.enable(1)
  })
  let onscreen = true
  const visibility = new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting
    if (onscreen) shadow()
  })
  visibility.observe(container)
  let fullAt = -1000
  let old = '',
    last = 0,
    frames = 0,
    evalAt = 0,
    ready = false
  const u = mt.screen.u
  let clockCheck = -Infinity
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
    if (page === 'arcade') return
    timeOfDay(now)
    const reel = page === 'featured'
    const movingCamera =
      !still && (Math.abs(mouse.x - anim.pan) > 0.002 || Math.abs(mouse.y - anim.pitch) > 0.002)
    const active =
      drag ||
      acting ||
      movingCamera ||
      tweens.size > 0 ||
      Math.abs(anim.zoom - (reel ? 1 : 0)) > 0.005 ||
      Math.abs(anim.rotation) > 0.001
    if (!active && !renderer.shadowMap.needsUpdate && now - last < (still ? 120 : 31)) return
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    if (page !== old) {
      old = page
      over('')
      if (reel && !screenOn) power()
      if (!reel)
        for (const [i, tape] of cassettes.entries()) {
          tape.position.set(-455, 215 - i * 31, -41)
          tape.scale.setScalar(1)
          tape.rotation.set(0, 0, 0)
        }
      move(anim, { zoom: reel ? 1 : 0, rotation: 0, tilt: 0, duration: 0.88, ease: 'power3.inOut' })
    }
    if (!still) {
      anim.pan += (mouse.x - anim.pan) * dt * 5
      anim.pitch += (mouse.y - anim.pitch) * dt * 5
    }
    view()
    if (!reel) layout()
    mt.pivot.rotation.set(anim.tilt, anim.rotation, 0)
    mt.logo.group.visible = !reel && tmp === -1 && anim.power > 0.4
    const t = still ? 1 : now * 0.001
    mt.logo.spin.rotation.set(
      0.55 + 0.19 * Math.sin(t * 0.57),
      t * 0.26,
      0.2 + 0.16 * Math.cos(t * 0.55),
    )
    const item = projects[selection]
    loadBooth(reel && models.includes(item.id) ? item.id : '')
    product?.render(now)
    mt.screen.tune(reel ? selection : tmp, still, product?.texture)
    u.time.value = bg.win.uniforms.time.value = t
    u.change.value = Math.min(1, u.change.value + dt)
    lighting.key.intensity = 385000 * anim.light
    lighting.lamp.intensity = 990000 * anim.light
    left.bulb.emissiveIntensity = anim.light * 1.38
    u.lamp.value = anim.light
    u.power.value = anim.power
    mt.led.visible = mt.halo.visible = screenOn
    bg.glow.material.opacity = anim.light
    const full = active || now - fullAt > (still ? 1000 : 235) || renderer.shadowMap.needsUpdate
    cam.layers.set(full ? 0 : 1)
    scene.background = full ? backdrop : null
    renderer.autoClear = full
    if (full) fullAt = now
    else renderer.clearDepth()
    renderer.render(scene, cam)
    if (!ready) {
      ready = true
      container.dataset.ready = 'true'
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
    if (now > evalAt && !active) {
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
    } else if (active) {
      evalAt = now + 500
      frames = 0
    }
  }
  function lost(e: Event) {
    e.preventDefault()
    paused = true
    container.dataset.ready = 'false'
  }
  function restored() {
    paused = false
    ready = false
    shadow()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  raf = requestAnimationFrame(tick)
  return () => {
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
      <canvas aria-label="3D studio. Click to explore, drag to rotate the monitor." />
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
