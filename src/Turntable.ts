import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createProduct } from './Products'

// A studio photo booth rendered directly into the CRT, sharing its WebGL context.
export function turntable(renderer: T.WebGLRenderer, id: string, preview: boolean) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 4 / 3, 0.05, 40)
  const subject = new T.Group()
  subject.add(createProduct(id))
  scene.add(subject)
  camera.position.z = 3.94
  const room = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(room, 0.02)
  room.dispose()
  pmrem.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = id === 'nasa' ? 1.3 : 0.8
  const softbox = (color: number, intensity: number, x: number, y: number, z: number) => {
    const l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z)
    scene.add(l)
  }
  softbox(0xffedd9, 1.85, -4, 4, 3)
  softbox(0xd0e1ff, 2.35, 3, 3, -3)
  softbox(0xffe4b8, 0.65, 5, -2, 2)
  const paper = new T.Mesh(
    new T.PlaneGeometry(15, 10),
    new T.ShaderMaterial({
      uniforms: {
        offset: { value: id === 'float' ? 0.245 : 0.39 },
        warm: { value: id === 'float' || id === 'birdhouse' ? 1 : 0 },
      },
      vertexShader: `varying vec2 uvPaper;void main(){uvPaper=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 uvPaper;uniform float warm,offset;
   void main(){
    vec2 p=(uvPaper-.5)*vec2(3.,2.);
    float halo=exp(-3.6*dot(p-vec2(-.10,.14),p-vec2(-.10,.14)));
    vec3 c=mix(vec3(.021,.024,.028),vec3(.034,.03,.026),warm);
    c+=halo*mix(vec3(.11,.117,.138),vec3(.095,.082,.067),warm);
    c*=1.-.83*exp(-pow(abs(p.x*3.8),2.)-pow(abs((p.y+offset)*26.),2.));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  paper.position.z = -5
  scene.add(paper)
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
    dirty = true,
    last = 0
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const drag = (x: number, y: number) => {
    stopped = true
    yaw += x
    pitch += y
    dirty = true
  }
  const reset = () => {
    yaw = pitch = 0
    stopped = false
    dirty = true
  }
  const render = (now: number, force = false) => {
    if (!force && !dirty && (still || stopped || now - last < 42)) return
    if (!still && !stopped && last) yaw += Math.min(100, now - last) * 0.00016
    dirty = false
    last = now
    subject.rotation.set(pitch, yaw, 0, 'YXZ')
    const old = renderer.getRenderTarget(),
      clear = renderer.autoClear,
      shadows = renderer.shadowMap.enabled
    renderer.shadowMap.enabled = false
    renderer.autoClear = true
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(old)
    renderer.autoClear = clear
    renderer.shadowMap.enabled = shadows
  }
  const dispose = () => {
    target?.dispose()
    env.dispose()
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
