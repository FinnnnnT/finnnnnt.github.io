import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { projects } from './projects'
import { clips, poster, personal } from './media'

export function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function block(
  parent: T.Object3D,
  m: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  const b = new T.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m)
  b.position.set(x, y, z)
  b.castShadow = b.receiveShadow = true
  parent.add(b)
  return b
}
export function standard(color: number, roughness = 0.6, metalness = 0.05) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
// Continuous molding, from the taper at the rear to the inner bezel lip.
function cabinet(plastic: T.MeshStandardMaterial) {
  const loops = [
    [420, 350, 40, -452, 0, 0.55],
    [445, 371, 40, -441, 0, 0.66],
    [466, 390, 42, -385, 0, 0.75],
    [606, 464, 28, -132, 0, 0.92],
    [640, 496, 24, -101, 0, 1],
    [643, 499, 22, -96, 0, 0.7],
    [641, 497, 21, -94, 0, 0.094],
    [641, 497, 21, -91, 0, 0.13],
    [646, 502, 21, -89, 0, 0.85],
    [648, 504, 21, -85, 0, 1],
    [648, 504, 20, -12, 0, 1],
    [647, 503, 19, -7, 0, 1],
    [644, 500, 18, -3, 0, 1],
    [637, 493, 16, -0.4, 0, 1],
    [630, 486, 15, 0, 0, 1],
    [586, 441, 24, 0, 11, 1],
    [580, 435, 23, -0.4, 11, 1],
    [576, 431, 23, -2, 11, 0.91],
    [572, 427, 23, -5, 11, 0.71],
    [552, 407, 24, -22, 11, 0.42],
    [550, 405, 24, -24, 11, 0.22],
    [548, 403, 24, -27, 11, 0.06],
    [540, 395, 24, -30, 11, 0.045],
  ]
  const v: number[] = [],
    col: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const stride = 40
  for (let l = 0; l < loops.length; l++) {
    const [w, h, r, z, cy, a] = loops[l]
    for (let j = 0; j < stride; j++) {
      const side = Math.floor(j / 10),
        ang = ((side + (j % 10) / 9) * Math.PI) / 2
      const x = (side === 0 || side === 3 ? 1 : -1) * (w * 0.5 - r) + Math.cos(ang) * r
      const y = cy + (side < 2 ? 1 : -1) * (h * 0.5 - r) + Math.sin(ang) * r
      v.push(x, y, z)
      uv.push((x + z * 0.2) / 300, (y - z * 0.24) / 300)
      const shade = a * (y < 0 ? 0.96 : 1)
      col.push(shade, shade, shade)
      if (l > 0) {
        const i = (l - 1) * stride + j,
          n = (l - 1) * stride + ((j + 1) % stride)
        idx.push(i, n, n + stride, i, n + stride, i + stride)
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [attr, arr, size] of [
    ['position', v, 3],
    ['color', col, 3],
    ['uv', uv, 2],
  ] as const)
    g.setAttribute(attr, new T.Float32BufferAttribute(arr, size))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m = plastic.clone()
  m.vertexColors = true
  const mesh = new T.Mesh(g, m)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function title() {
  return paint(1152, 864, (c) => {
    c.fillStyle = '#0c1212'
    c.fillRect(0, 0, 1152, 864)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.shadowColor = '#ffdf9c73'
    c.shadowBlur = 15
    c.fillStyle = '#fff4dc'
    c.font = '900 168px Arial, sans-serif'
    c.letterSpacing = '-12px'
    c.fillText('FINN TANG', 568, 482, 952)
    c.font = '500 36px Plex,monospace'
    c.letterSpacing = '3.8px'
    c.fillStyle = '#fff1d8'
    c.fillText('GAME & INDUSTRIAL DESIGNER', 576, 612)
    c.fillStyle = '#ffa153'
    c.shadowColor = '#ff8128'
    c.shadowBlur = 7
    c.font = '500 36px Plex,monospace'
    c.letterSpacing = '2px'
    c.fillText('EXPLORE WORK', 601, 730)
    c.beginPath()
    c.moveTo(416, 716)
    c.lineTo(438, 730)
    c.lineTo(416, 744)
    c.fill()
  })
}
function tube() {
  const g = new T.PlaneGeometry(558, 415, 42, 30)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 279,
      y = p.getY(i) / 207
    p.setZ(i, -5 - 12 * x * x - 9 * y * y)
  }
  g.computeVertexNormals()
  const idle = title()
  idle.minFilter = T.LinearMipmapLinearFilter
  const mat = new T.ShaderMaterial({
    uniforms: {
      signal: { value: idle as T.Texture },
      ratio: { value: 4 / 3 },
      framing: { value: new T.Vector3(1, 0.5, 0.5) },
      time: { value: 0 },
      change: { value: 1 },
      power: { value: 1 },
      hover: { value: 0 },
      lamp: { value: 1 },
    },
    vertexShader: `
     varying vec2 st; varying vec3 N; varying vec3 eye;
     void main(){
       st=uv;
       vec4 v=modelViewMatrix*vec4(position,1.);
       N=normalMatrix*normal;eye=-v.xyz;
       gl_Position=projectionMatrix*v;
     }`,
    fragmentShader: `
    varying vec2 st; varying vec3 N; varying vec3 eye;
    uniform sampler2D signal;
    uniform vec3 framing;
    uniform float ratio,time,change,power,hover,lamp;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
    void main(){
      vec2 q=st-.5;
      vec2 uv=q*(1.+dot(q,q)*.055);
      float fade=max(0.,1.-change*3.6);
      uv.x+=fade*.079*(hash(vec2(floor(st.y*20.),floor(time*14.)))-.5);
      uv.y/=max(.025,smoothstep(.0,.32,power));
      // Fill the curved tube without distorting the original picture. Alpha matters
      // for transparent device mockups, whose hidden RGB channels contain matte noise.
      vec2 crop=min(vec2(1.),vec2(1.34458/ratio,ratio/1.34458));
      vec2 source=uv*crop/framing.x + framing.yz;
      vec4 pixel=texture2D(signal,source);
      float noise=hash(gl_FragCoord.xy+vec2(floor(time*22.),0.));
      vec3 backing=mix(vec3(.013,.017,.021),vec3(.081,.071,.064),1.-smoothstep(.03,.72,length(q)));
      vec3 rgb=mix(backing,pixel.rgb,pixel.a);
      rgb*=1.-smoothstep(.48,.50,abs(uv.y)*step(power,.32));
      rgb*=.985+.015*sin(st.y*1040.);
      rgb*=1.-.65*dot(q,q);
      rgb+=vec3(.0015,.002,.002)*noise;
      rgb+=fade*noise*.12;
      rgb*=power;
      rgb+=hover*vec3(.025,.01,.003)*smoothstep(.16,.5,length(q));
      vec3 R=reflect(-normalize(eye),normalize(N));
      float stripe=exp(-pow(abs((R.x+.28)*11.),2.)-pow(abs((R.y-.115)*10.),2.));
      rgb+=vec3(.048,.026,.012)*stripe*lamp;
      rgb+=vec3(.006,.011,.018)*pow(max(0.,R.y+.32),3.);
      rgb+=vec3(.0017,.0025,.003);
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`,
  })
  const face = new T.Mesh(g, mat)
  face.position.y = 11
  const u = mat.uniforms
  let video: HTMLVideoElement | null = null,
    texture: T.Texture | null = null
  let channel = -1,
    version = 0
  function release() {
    if (video) {
      video.pause()
      video.removeAttribute('src')
      video.load()
      video = null
    }
    texture?.dispose()
    texture = null
  }
  function tune(index: number, reduced: boolean, model?: T.Texture) {
    if (model) {
      if (channel !== index || u.signal.value !== model) {
        version++
        release()
        channel = index
        u.ratio.value = 4 / 3
        u.signal.value = model
        u.framing.value.set(1, 0.5, 0.5)
        u.change.value = reduced ? 1 : 0
      }
      return
    }
    if (index === channel) return
    channel = index
    release()
    const ticket = ++version
    u.framing.value.set(1, 0.5, 0.5)
    u.signal.value = idle
    u.ratio.value = 4 / 3
    u.change.value = reduced ? 1 : 0
    if (index < 0) return
    const project = projects[index]
    const clip = clips.includes(project.id)
    const jpg = poster(project.id)
    function frame() {
      const f = u.framing.value
      if (project.id === 'familyboard') f.set(1.11, 0.5, 0.5)
      if (project.id === 'realityeater') f.set(1, 0.565, 0.5)
      if (project.id === 'tinyescape') f.set(1, 0.5, 0.5)
    }
    new T.TextureLoader().load(jpg, (t) => {
      if (ticket !== version || (video && video.readyState >= 2)) {
        t.dispose()
        return
      }
      t.colorSpace = T.SRGBColorSpace
      t.anisotropy = 4
      frame()
      texture = t
      u.signal.value = t
      u.ratio.value = t.image.width / t.image.height
    })
    if (!clip || reduced) return
    const v = document.createElement('video')
    video = v
    v.muted = true
    v.playsInline = true
    v.loop = true
    v.src = 'loops/' + project.id + '.mp4'
    v.addEventListener(
      'loadeddata',
      () => {
        if (ticket !== version) return
        texture?.dispose()
        texture = new T.VideoTexture(v)
        texture.colorSpace = T.SRGBColorSpace
        frame()
        u.signal.value = texture
        u.ratio.value = v.videoWidth / v.videoHeight
      },
      { once: true },
    )
    void v.play().catch(() => {})
  }
  return {
    face,
    u,
    tune,
    dispose: () => {
      version++
      release()
      idle.dispose()
    },
  }
}
function knot() {
  const group = new T.Group()
  group.position.set(0, 115, -1)
  group.scale.set(44, 44, 0.7)
  const shell = new T.TorusKnotGeometry(0.92, 0.4, 100, 17, 2, 3)
  const wires = new T.BufferGeometry()
  wires.setAttribute('position', shell.attributes.position)
  const indices: number[] = []
  for (let i = 0; i < 100; i++)
    for (let j = 0; j < 17; j++) {
      const n = i * 18 + j
      indices.push(n, n + 1, n, n + 18)
    }
  wires.setIndex(indices)
  const skin = new T.MeshBasicMaterial({
    color: 0x13191a,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  })
  const lines = new T.LineBasicMaterial({
    color: 0xffa95b,
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
  })
  const spin = new T.Group()
  spin.add(new T.Mesh(shell, skin), new T.LineSegments(wires, lines))
  group.add(spin)
  return { group, spin }
}
export function createMonitor(plastic: T.MeshStandardMaterial) {
  const pivot = new T.Group(),
    body = new T.Group()
  pivot.position.set(0, 390, -207)
  body.position.z = 207
  pivot.add(body)
  body.add(cabinet(plastic))
  const rubber = standard(0x191713, 0.81),
    metal = standard(0x99836c, 0.44, 0.42)
  const grilles: T.BufferGeometry[] = []
  for (let i = 0; i < 12; i++)
    grilles.push(new T.BoxGeometry(3.5, 24, 1.7).translate(-265 + i * 7.8, -224, 0.5))
  for (let i = 0; i < 23; i++) {
    for (const x of [-1, 1])
      grilles.push(new T.BoxGeometry(2, 102, 1.7).translate(x * 323.5, 103, -17 - i * 3))
    for (let j = -1; j <= 1; j += 2)
      grilles.push(new T.BoxGeometry(5, 1.6, 55).translate(j * (89 + i * 7), 252, -48))
  }
  body.add(new T.Mesh(mergeGeometries(grilles), rubber))
  grilles.forEach((g) => g.dispose())
  for (const x of [132, 185]) {
    for (const [m, r, z] of [
      [rubber, 13, 0],
      [metal, 11.6, 4],
      [plastic, 9.3, 6.5],
    ] as const) {
      const part = new T.Mesh(new T.CylinderGeometry(r, r, 5, 32), m)
      part.rotation.x = Math.PI * 0.5
      part.position.set(x, -224, z)
      body.add(part)
    }
    block(body, rubber, 1.7, 9, 1, 0, x - 1, -220, 9.2).rotation.z = 0.27
  }
  const led = new T.Mesh(new T.SphereGeometry(3.3, 16, 10), new T.MeshBasicMaterial({ color: 0xcfff71 }))
  led.position.set(256, -207, 0)
  body.add(led)
  const haloMap = paint(80, 80, (c) => {
    const g = c.createRadialGradient(40, 40, 0, 40, 40, 40)
    g.addColorStop(0, '#bdff4cf2')
    g.addColorStop(0.2, '#ddff2d66')
    g.addColorStop(1, '#d6ff0000')
    c.fillStyle = g
    c.fillRect(0, 0, 80, 80)
  })
  const halo = new T.Sprite(
    new T.SpriteMaterial({ map: haloMap, blending: T.AdditiveBlending, depthWrite: false }),
  )
  halo.scale.set(40, 40, 1)
  halo.position.copy(led.position)
  halo.position.z = 4
  body.add(halo)
  block(body, rubber, 42, 21, 4, 2, 256, -226, 0)
  const power = block(body, plastic, 39, 18, 8, 2, 256, -226, 2)
  const badge = paint(1024, 110, (c) => {
    c.fillStyle = '#181814'
    c.font = 'italic 900 50px Arial'
    c.fillText('FT', 4, 74)
    c.font = '500 25px Plex,monospace'
    c.fillText('Vision  /  17', 92, 72)
  })
  const tag = new T.Mesh(
    new T.PlaneGeometry(474, 51),
    new T.MeshBasicMaterial({ map: badge, transparent: true, opacity: 0.78, depthWrite: false }),
  )
  tag.position.set(77, -219, 1)
  body.add(tag)
  const card = new T.Group()
  card.position.set(277, 177, 12)
  card.rotation.z = -0.115
  body.add(card)
  const paper = standard(0xe6dac5, 0.95)
  block(card, paper, 83, 107, 2, 1, 0, 0, 0)
  const print = new T.TextureLoader().load(personal.portrait)
  print.colorSpace = T.SRGBColorSpace
  const photo = new T.Mesh(
    new T.PlaneGeometry(72, 81),
    new T.MeshStandardMaterial({ map: print, roughness: 0.6 }),
  )
  photo.position.set(0, 7, 1.14)
  card.add(photo)
  const pin = new T.Mesh(new T.SphereGeometry(5, 14, 9), metal)
  pin.position.set(0, 51, 1)
  card.add(pin)
  const screen = tube(),
    logo = knot()
  body.add(screen.face, logo.group)
  return { pivot, body, power, card, led, halo, screen, logo }
}
