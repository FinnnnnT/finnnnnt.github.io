import * as T from 'three'
import { backdrop, contactShadow, lightTent } from './products/Studio'
import { createProduct } from './Products'

// A studio photo booth rendered directly into the CRT, sharing its WebGL context.
export function turntable(renderer: T.WebGLRenderer, id: string, preview: boolean) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(21, 4 / 3, 0.1, 12)
  let dirty = true
  const subject = createProduct(id, () => {
    dirty = true
  })
  const wood = id === 'float' || id === 'birdhouse'
  const elevation = id === 'nasa' ? 0.53 : id === 'float' ? 0.29 : id === 'venom' ? 0.16 : 0.23
  const shadow = contactShadow(subject)
  scene.add(subject, shadow.ground, backdrop(wood))
  const env = lightTent(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = wood ? 0.96 : 1.43
  const key = new T.DirectionalLight(0xfff1df, wood ? 2.16 : 1.55)
  key.position.set(-3.8, 5, 3.1)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -1.06,
    right: 1.06,
    top: 1.06,
    bottom: -1.06,
    near: 4,
    far: 10,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.003
  key.shadow.bias = -0.00016
  key.shadow.radius = 4.5
  const rim = new T.DirectionalLight(0xd5e4ff, wood ? 0.64 : 1.84)
  rim.position.set(4, 2.8, -4)
  scene.add(key, rim)
  const width = window.innerWidth < 800 ? 768 : 1152
  const target = preview
    ? new T.WebGLRenderTarget(width, width * 0.75, {
        samples: Math.min(4, renderer.capabilities.maxSamples),
        colorSpace: T.SRGBColorSpace,
      })
    : null
  let yaw = 0,
    pitch = 0,
    stopped = false,
    last = 0
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const drag = (x: number, y: number) => {
    stopped = true
    yaw += x
    pitch += y
    dirty = true
  }
  const reset = () => {
    yaw = pitch = last = 0
    stopped = false
    dirty = true
  }
  const render = (now: number, force = false) => {
    const { width: w, height: h } = target ?? renderer.domElement
    if (!w || !h) return
    if (!force && !dirty && (still || stopped || now - last < 42)) return
    if (!still && !stopped && last) yaw += Math.min(100, now - last) * 0.00016
    dirty = false
    last = now
    subject.rotation.y = yaw
    // Orbit vertically instead of tipping the plinth and its loose fruit.
    const angle = pitch + elevation
    camera.rotation.x = -angle
    camera.position.set(0, Math.sin(angle), Math.cos(angle)).multiplyScalar(5.85)
    const { shadowMap } = renderer
    const { enabled, type, needsUpdate } = shadowMap
    const old = renderer.getRenderTarget()
    const clear = renderer.autoClear
    try {
      renderer.autoClear = true
      shadowMap.enabled = false
      shadow.update(renderer, yaw)
      shadowMap.enabled = true
      shadowMap.needsUpdate = true
      shadowMap.type = T.PCFShadowMap
      camera.aspect = w / h
      const zoom = id === 'float' ? 1.22 : id === 'nasa' ? 1.19 : 1
      camera.zoom = Math.min(1, camera.aspect / zoom) * (1 + (zoom - 1) * Math.cos(angle) ** 4)
      if (id === 'nasa') camera.setViewOffset(w, h, 0, -0.128 * h * Math.cos(angle), w, h)
      else camera.updateProjectionMatrix()
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(old)
      renderer.autoClear = clear
      Object.assign(shadowMap, { enabled, type, needsUpdate })
    }
  }
  const dispose = () => {
    target?.dispose()
    env.dispose()
    shadow.dispose()
    key.shadow.dispose()
    const textures = new Set<T.Texture>()
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      o.geometry.dispose()
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        Object.values(m).forEach((t) => {
          if (t instanceof T.Texture) textures.add(t)
        })
        m.dispose()
      }
    })
    textures.forEach((t) => t.dispose())
  }
  return { render, drag, reset, dispose, texture: target?.texture }
}
