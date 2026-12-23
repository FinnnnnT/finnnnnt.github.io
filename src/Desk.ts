import * as T from 'three'
import { block, paint, standard } from './Monitor'
import { projects } from './projects'

export function interior(scene: T.Scene, load: (path: string, srgb?: boolean) => T.Texture) {
  const grain = load('surface/wood.webp', true),
    height = load('surface/wood-height.webp')
  for (const map of [grain, height]) {
    map.repeat.set(1.65, 0.8)
    map.anisotropy = 4
  }
  const wood = standard(0x845435, 0.63)
  wood.map = grain
  wood.bumpMap = height
  wood.bumpScale = 2
  const desk = block(scene, wood, 2600, 48, 1360, 5, 0, -24, -80)
  desk.castShadow = false
  const night = load('window.webp', true)
  const skyline = load('surface/skyline.webp', true)
  const env = load('bund.webp', true)
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 0.13
  const win = new T.ShaderMaterial({
    uniforms: {
      photo: { value: night },
      time: { value: 0 },
      skyline: { value: skyline },
      day: { value: 0 },
      dusk: { value: 0 },
      dawn: { value: 0 },
    },
    vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform sampler2D photo,skyline;uniform float time,day,dusk,dawn;
   float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
   vec3 city(vec2 p){
    vec2 uv=vec2(.52,.747)+(p-.5)*vec2(1.14,1.52);
    uv.x=.22+abs(mod(uv.x-.22+.58,1.16)-.58);
    uv.y=clamp(uv.y,.515,.997);
    return textureLod(photo,uv,0.).rgb*(1.-smoothstep(.94,1.,uv.y));
   }
   void main(){
    vec2 grid=st*vec2(206.,70.);
    vec2 cell=floor(grid);
    float r=hash(cell);
    grid.y+=time*.32*pow(hash(vec2(cell.x,.5)),7.);
    r=hash(floor(grid));
    vec2 p=fract(grid)-vec2(.22+.54*r,.3+.4*fract(r*761.13));
    float b=1.-smoothstep(.012,.034+.115*r,length(p*vec2(1.7,1.)));
    vec2 d=st+(hash(floor(st*vec2(600.,240.)))-.5)*.001;
    vec2 pane=d+b*p*.11;
    vec3 c=city(pane);
    if (day+dusk>.001){
      vec2 uv=vec2(.704,.552)+(pane-vec2(.50,.437))*vec2(.39,.30);
      // A soft, defocused skyline behind rain on the near pane of glass.
      vec2 a=vec2(.0016,.0032);
      vec3 air=.25*(textureLod(skyline,uv+a,2.32).rgb+textureLod(skyline,uv-a,2.32).rgb
                    +textureLod(skyline,uv+vec2(a.x,-a.y),2.32).rgb+textureLod(skyline,uv+vec2(-a.x,a.y),2.32).rgb);
      float haze=smoothstep(.04,.37,dot(air,vec3(.22,.72,.06)));
      vec3 overcast=mix(air,vec3(dot(air,vec3(.24,.64,.12))),.36)*vec3(.50,.64,.75)+vec3(.011,.019,.028);
      vec3 sunset=air*vec3(.59,.18,.06)+vec3(.01,.005,.006)+haze*mix(vec3(.45,.165,.048),vec3(.005,.02,.095),smoothstep(.384,.54,pane.y));
      vec3 sunrise=air*vec3(.37,.245,.27)+vec3(.008,.012,.022)+haze*mix(vec3(.39,.15,.082),vec3(.07,.05,.114),smoothstep(.34,.54,pane.y));
      c=c*max(0.,1.-day*.96-dusk*.92)+overcast*day+mix(sunset,sunrise,dawn)*dusk;
      c*=1.-.23*b;
      c+=vec3(.05,.065,.085)*b*r*max(0.,p.y*9.)*(day+dusk);
    }
    c+=b*(.014+r*.025)*vec3(.3,.7,1.)*step(.70,r);
    c*=smoothstep(.22,.3,st.y)*(1.-smoothstep(.61,.88,st.y));
    gl_FragColor=vec4(c+vec3(.001,.002,.003),1.);
    #include <colorspace_fragment>
   }`,
  })
  const city = new T.Mesh(new T.PlaneGeometry(3860, 1470), win)
  city.position.set(0, 610, -1090)
  scene.add(city)
  const steel = standard(0x191919, 0.6, 0.45)
  block(scene, steel, 3800, 430, 126, 8, 0, 0, -851)
  for (const x of [-1110, 1110]) block(scene, steel, 42, 1390, 95, 4, x, 683, -880)
  block(scene, steel, 3600, 41, 200, 4, 0, 227, -818)
  block(scene, standard(0x625144, 0.46), 3540, 14, 168, 3, 0, 256, -821)
  planter(scene)
  const bloom = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffbd647e')
    g.addColorStop(0.4, '#ff86272a')
    g.addColorStop(1, '#ff853100')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const glow = new T.Sprite(
    new T.SpriteMaterial({ map: bloom, blending: T.AdditiveBlending, depthWrite: false }),
  )
  glow.position.set(-527, 490, 31)
  glow.scale.set(435, 303, 1)
  scene.add(glow)
  return { win, env, glow }
}

export function ambientShadow(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  strength = 0.9,
) {
  const tex = paint(128, 128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [t, a] of [
      [0, 1],
      [0.46, 0.91],
      [0.7, 0.43],
      [1, 0],
    ])
      gradient.addColorStop(t, 'rgba(0,0,0,' + a + ')')
    c.fillStyle = gradient
    c.fillRect(0, 0, 128, 128)
  })
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: strength, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, y, z)
  parent.add(mesh)
}

const labels = ['#e7d4af', '#f39d44', '#d3c3aa', '#8eb2b2', '#dd7c62', '#dac9a1']
export const tapes = projects.slice(0, labels.length)
export const tapeY = (i: number) => 91 + 31 * (tapes.length - i - 1)
export function cartridges(scene: T.Scene) {
  const ink = standard(0x201e1a, 0.59),
    edge = standard(0x494540, 0.56)
  const rack = new T.Group()
  scene.add(rack)
  rack.position.set(-455, 0, -51)
  block(rack, standard(0x483c2f, 0.88), 208, 72, 181, 6, 0, 36, 0)
  const cassettes = []
  for (let i = 0; i < tapes.length; i++) {
    const tape = new T.Group()
    tape.position.set(-455, tapeY(i), -41)
    scene.add(tape)
    block(tape, ink, 170, 27, 150, 4.5, 0, 0, 0)
    block(tape, edge, 160, 1.3, 149, 0, 0, 7, 1)
    block(tape, edge, 126, 23, 1, 0, 0, -1, 75)
    const map = paint(512, 84, (c) => {
      c.fillStyle = labels[i]
      c.fillRect(0, 0, 512, 84)
      c.fillStyle = '#26221d'
      c.font = 'bold 58px Arial'
      c.fillText('0' + (i + 1), 12, 63)
      c.fillRect(93, 9, 3, 66)
      c.font = 'bold 31px Arial'
      c.fillText(tapes[i].title.toUpperCase(), 113, 40, 350)
      for (let j = 0; j < 37; j++) c.fillRect(114 + j * 9, 54, 1 + (j % 4), 12)
    })
    const label = new T.Mesh(
      new T.PlaneGeometry(122, 20),
      new T.MeshStandardMaterial({ map, roughness: 0.86 }),
    )
    label.position.set(0, -1, 75.8)
    tape.add(label)
    cassettes.push(tape)
  }
  return { cassettes, rack }
}

export function lights(scene: T.Scene) {
  const sky = new T.HemisphereLight(0xffedd8, 0x846954, 0.32)
  const key = new T.PointLight(0xffb570, 490000, 1950, 2)
  key.position.set(-516, 465, 54)
  const front = new T.DirectionalLight(0xffe8ce, 0.44)
  front.position.set(370, 330, 1150)
  const rim = new T.DirectionalLight(0x92ccff, 0.65)
  rim.position.set(400, 680, -880)
  const lamp = new T.SpotLight(0xffb055, 865000, 1700, 1.11, 0.6, 2)
  lamp.position.set(-534, 474, -31)
  lamp.target.position.set(-346, 0, 51)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(1024, 1024)
  lamp.shadow.camera.near = 35
  lamp.shadow.camera.far = 1670
  lamp.shadow.bias = -0.00013
  lamp.shadow.normalBias = 1.8
  lamp.shadow.radius = 4
  scene.add(lamp, lamp.target, key, front, rim, sky)
  return { lamp, key, front, rim, sky }
}

// Folded leaf blades with separate center veins. One indexed batch for the whole plant.
function planter(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  group.position.set(-665, 0, -485)
  const pot = new T.Mesh(new T.CylinderGeometry(94, 68, 155, 48), standard(0x554537, 0.85))
  pot.position.y = 78
  pot.castShadow = pot.receiveShadow = true
  group.add(pot)
  const rim = new T.Mesh(new T.TorusGeometry(94, 6, 8, 48), standard(0x473d33, 0.77))
  rim.position.y = 154
  rim.rotation.x = Math.PI / 2
  group.add(rim)
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 36; i++) {
    const a = i * 2.399,
      r = 62 + Math.sqrt(i) * 30,
      tip = 170 + Math.sin(i * 33) * 48 + (36 - i) * 5.7
    const span = 25 + Math.sin(i * 17) * 9
    for (let j = 0; j <= 18; j++) {
      const t = j / 18
      const width = t < 0.4 ? 1.4 : 1 + span * Math.pow(Math.sin((Math.PI * (t - 0.4)) / 0.6), 0.8)
      for (let side = -1; side <= 1; side++) {
        const x = Math.cos(a) * r * t - Math.sin(a) * width * side
        const z = Math.sin(a) * r * t + Math.cos(a) * width * side
        const y =
          148 +
          (tip - 148) * t +
          Math.pow(t, 0.7) * Math.sin(Math.PI * t) * 135 -
          Math.abs(side) * width * (0.52 + 0.3 * Math.cos(i))
        const k = vertices.length / 3
        vertices.push(x, y, z)
        const green = (0.045 + 0.08 * Math.pow(Math.sin(i * 13), 2)) * (side === 0 ? 1.35 : 0.8)
        colors.push(green * 0.38, green, green * 0.19)
        if (j && side > -1) indices.push(k - 4, k - 3, k, k - 4, k, k - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.53 }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}
