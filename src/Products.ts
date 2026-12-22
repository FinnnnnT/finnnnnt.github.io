import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Pair = [number, number]
type Triple = [number, number, number]
type Geo = THREE.BufferGeometry
type Mat = THREE.MeshStandardMaterial
const V = THREE.Vector3
const PI = Math.PI,
  TAU = PI * 2
const { sin, cos, abs, pow, exp } = Math
const smooth = THREE.MathUtils.smoothstep

function finish(
  color: number,
  roughness: number,
  metalness = 0,
  extras: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras })
}

// Build one draw call per finish and retain separate material maps for the viewer.
class Parts {
  groups = new Map<Mat, Geo[]>()
  add(material: Mat, geometry: Geo) {
    if (!geometry.index)
      geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i))
    if (!this.groups.has(material)) this.groups.set(material, [])
    this.groups.get(material)!.push(geometry)
  }
  build() {
    const root = new THREE.Group()
    for (const [mat, pieces] of this.groups) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), mat)
      mesh.castShadow = mesh.receiveShadow = true
      root.add(mesh)
      for (const g of pieces) g.dispose()
    }
    return root
  }
}

function lathe(profile: Pair[], steps = 56) {
  return new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    steps,
  )
}
function ring(r: number, tube: number, depth = 0, steps = 64) {
  return new THREE.TorusGeometry(r, tube, 7, steps).translate(0, 0, depth)
}
function disc(r: number, depth: number, z: number, steps = 32) {
  return new THREE.CylinderGeometry(r, r, depth, steps).rotateX(PI / 2).translate(0, 0, z)
}
function block(w: number, h: number, d: number, r = 0.45) {
  return new RoundedBoxGeometry(w, h, d, 1, r)
}
function polygon(points: Pair[]) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
}
function hole(shape: THREE.Shape, x: number, y: number, r: number) {
  shape.holes.push(new THREE.Path().absarc(x, y, r, 0, TAU, true))
}
function panel(shape: THREE.Shape | Pair[], depth: number, bevel: number, segments = 12) {
  return new THREE.ExtrudeGeometry(Array.isArray(shape) ? polygon(shape) : shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: segments,
  }).translate(0, 0, bevel - depth / 2)
}
function cable(points: Triple[], r: number, steps = 32) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new V(...p))),
    steps,
    r,
    10,
    false,
  )
}
function project(g: Geo, size: number, horizontal = false) {
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    uv.setXY(
      i,
      (x + 0.23 * (horizontal ? y : z)) / size,
      (horizontal ? z + 0.35 * y : y + 0.35 * z) / size,
    )
  }
  return g
}
function texture(n: number, paint: (x: number, y: number, i: number, rgba: Uint8Array) => void) {
  const bytes = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      paint(x / n, y / n, i, bytes)
      bytes[i + 3] = 255
    }
  const map = new THREE.DataTexture(bytes, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
function fiber() {
  const weave = texture(256, (x, y, i, data) => {
    const a = (x + y) * 8,
      b = (x - y) * 8
    const over = (Math.floor(a) + Math.floor(b)) % 2 === 0
    const t = over ? a : b,
      u = over ? b : a
    const ridge = pow(abs(sin(t * PI)), 0.42)
    const shade = (over ? 84 : 19) * (0.44 + 0.56 * ridge) + 6 * cos(8 * t * TAU) + 5 * abs(sin(u * PI))
    data[i] = shade
    data[i + 1] = shade * 1.04
    data[i + 2] = shade * 1.13
  })
  return new THREE.MeshPhysicalMaterial({
    color: 0x595b5f,
    map: weave,
    bumpMap: weave,
    bumpScale: 0.2,
    metalness: 0.74,
    roughness: 0.255,
    clearcoat: 0.29,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
  })
}

// Each molded spoke flares into the rim, with a shallow central spine and rolled edges.
function spoke() {
  const points: number[] = [],
    index: number[] = [],
    uv: number[] = []
  const rows = 38,
    cols = 20
  for (let row = 0; row <= rows; row++) {
    const u = 0.5 - 0.5 * cos((row * PI) / rows)
    const r = 7.7 + 86.9 * u
    const hub = 1 - smooth(u, 0, 0.23)
    const halfWidth = 4.35 + 9.5 * u + 16 * pow(u, 17)
    const height = (2.8 + 2.1 * u) * smooth(u, 0.04, 0.22) * (1 - smooth(u, 0.78, 0.99))
    for (let col = 0; col <= cols; col++) {
      const t = (col / cols) * 2 - 1
      const theta = (t * halfWidth) / r
      const x = r * cos(theta),
        z = r * sin(theta)
      const y = hub * 11 + height * pow(1 - t * t, 3) - pow(t, 16) * 0.88 + 0.34
      points.push(x, y, z)
      uv.push(x / 22, z / 22)
      if (row > 0 && col > 0) {
        const k = row * (cols + 1) + col,
          a = k - cols - 2
        index.push(a, a + 1, k, k, k - 1, a)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function rover() {
  const model = new Parts()
  const carbon = fiber()
  const alloy = finish(0xc3c5c8, 0.27, 0.82),
    edge = finish(0x74767b, 0.29, 0.82)
  const tire = finish(0x26262a, 0.54, 0.04),
    tread = finish(0x343438, 0.44, 0.07)
  const steel = finish(0x28282d, 0.25, 0.74),
    hollow = finish(0x0b0d0f, 0.76)
  const rim: Pair[] = [
    [93.3, -8.4],
    [94, -9],
    [97, -9],
    [97.5, -8.7],
    [97.5, 8.7],
    [97, 9],
    [94, 9],
    [93.3, 8.4],
    [93.3, 7.3],
    [94.3, 6.7],
    [94.3, 1.1],
    [91.4, 0.7],
    [91, -0.8],
    [94.3, -1.1],
    [94.3, -6.7],
    [93.3, -7.3],
    [93.3, -8.4],
  ]
  model.add(carbon, project(lathe(rim, 144), 22, true))
  for (const y of [-8.5, 8.5]) {
    model.add(tire, ring(98, 0.95, y, 144).rotateX(-PI / 2))
    model.add(steel, ring(93.65, 0.49, y, 144).rotateX(-PI / 2))
  }

  // Wrap the two rows of die-cut tread around the hoop. Each cutout has its own sidewalls.
  const count = 72,
    pitch = (TAU * 98.7) / count,
    half = pitch * 0.5
  const tile = polygon([
    [-half, -8],
    [half, -8],
    [half, 8],
    [-half, 8],
  ])
  for (const sign of [-1, 1]) {
    const path = new THREE.Path()
    path
      .moveTo(-3.3, sign * 1.1)
      .lineTo(3.3, sign * 1.1)
      .lineTo(2.55, sign * 6.7)
      .lineTo(0, sign * 4.6)
      .lineTo(-2.55, sign * 6.7)
      .closePath()
    tile.holes.push(path)
  }
  const section = panel(tile, 2.7, 0.15)
  const pos = section.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const angle = pos.getX(i) / 98.7,
      radius = 98.7 + pos.getZ(i)
    pos.setXYZ(i, radius * sin(angle), pos.getY(i), radius * cos(angle))
  }
  section.computeVertexNormals()
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count
    model.add(tire, section.clone().rotateY(a))
    for (const sign of [-1, 1]) {
      const lug = panel(
        [
          [-1.75, 0],
          [0, -2],
          [1.75, 0],
          [0.95, 0.65],
          [-0.95, 0.65],
        ],
        1.2,
        0.12,
      )
      if (sign < 0) lug.rotateZ(PI)
      model.add(tread, lug.translate(0, sign * 7.05, 100.05).rotateY(a))
    }
  }
  section.dispose()
  model.add(tread, ring(99.9, 0.45, 0, 144).rotateX(PI / 2))

  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    model.add(carbon, spoke().rotateY(a))
    for (const z of [-3.7, 3.7]) {
      const anchor = new V(18.5, 5.3, z).applyAxisAngle(new V(0, 1, 0), a)
      model.add(
        edge,
        disc(1.45, 1.45, 0, 16)
          .rotateX(-PI / 2)
          .rotateZ(-0.67)
          .rotateY(a)
          .translate(...anchor.toArray()),
      )
      model.add(
        steel,
        disc(0.66, 1.58, 0, 6)
          .rotateX(-PI / 2)
          .rotateZ(-0.67)
          .rotateY(a)
          .translate(...anchor.toArray()),
      )
    }
  }
  model.add(
    carbon,
    project(
      lathe([
        [7, -6],
        [10, -5],
        [12, 5],
        [9.4, 11],
        [8.5, 12.5],
        [7.2, 12.5],
        [7, 12],
        [7, -6],
      ]),
      22,
      true,
    ),
  )
  model.add(
    edge,
    lathe([
      [0, -19],
      [7, -19],
      [7.05, 11.8],
      [6.6, 12.3],
      [6.2, 12.3],
      [6, 10],
      [0, 10],
    ]),
  )
  model.add(hollow, disc(6.1, 1, 10.3).rotateX(-PI / 2))
  model.add(steel, ring(6.8, 0.32, 12.25).rotateX(-PI / 2))
  model.add(
    alloy,
    lathe([
      [0, -72],
      [2.85, -72],
      [3.25, -71.4],
      [3.25, -30],
      [4.6, -27],
      [6.1, -26],
      [6.1, -20],
      [8.4, -19],
      [8.4, -16],
      [0, -15],
    ]),
  )
  for (let i = 0; i < 16; i++)
    model.add(
      edge,
      new THREE.CylinderGeometry(0.24, 0.24, 42, 5).translate(3.15, -50.5, 0).rotateY((i * TAU) / 16),
    )

  // The opposite hub face carries a drilled brake disc, six swept arms and a caliper.
  const arc = (r: number, a: number): Pair => [r * cos(a), r * sin(a)]
  const sector = new THREE.Shape()
  sector.absarc(0, 0, 22.8, 0, PI / 6, false)
  sector.absarc(0, 0, 18.4, PI / 6, 0, true)
  sector.closePath()
  for (let i = 0; i < 4; i++) {
    hole(sector, ...arc(21.45, ((i + 0.5) * PI) / 24), 0.7)
    hole(sector, ...arc(19.74, ((i + 0.5) * PI) / 24), 0.59)
  }
  const perforated = panel(sector, 0.9, 0, 5)
  for (let i = 0; i < 12; i++) {
    model.add(
      alloy,
      perforated
        .clone()
        .rotateZ((i * PI) / 6)
        .translate(0, 0, -13)
        .rotateX(-PI / 2),
    )
  }
  perforated.dispose()
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    const mount = panel(
      [
        [5, -3],
        [13, -2],
        [19, 4],
        [18, 7],
        [12, 1],
        [5, 3],
      ],
      1,
      0.18,
    )
    model.add(
      alloy,
      mount
        .translate(0, 0, -13)
        .rotateZ(a)
        .rotateX(-PI / 2),
    )
    model.add(
      steel,
      disc(1.65, 1.6, -13.6, 16)
        .translate(8, 0, 0)
        .rotateZ(a)
        .rotateX(-PI / 2),
    )
    model.add(
      alloy,
      disc(1.1, 1.5, -14, 6)
        .translate(8, 0, 0)
        .rotateZ(a)
        .rotateX(-PI / 2),
    )
  }
  model.add(steel, disc(10, 5, -10, 48).rotateX(-PI / 2))
  model.add(edge, block(12, 11, 17, 2.1).translate(19, -13, 0))
  model.add(alloy, block(4, 7, 16, 1).translate(24, -13, 0))
  for (const z of [-5, 5])
    model.add(
      steel,
      disc(1.5, 2, 25.7, 6)
        .rotateY(PI / 2)
        .translate(0, -13, z),
    )
  const wheel = model.build()
  wheel.rotation.set(0.72, 0.19, -0.22, 'ZXY')
  return wheel
}

// Long pores, wavy growth rings and tighter latewood lines in a shared wood blank.
function timber(dark: number, light: number, roughness = 0.49) {
  const a = new THREE.Color(dark),
    b = new THREE.Color(light)
  let seed = 123
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const grain = texture(384, (x, y, i, rgba) => {
    const curl = sin(TAU * y) + 0.45 * sin(TAU * (y * 2 + x)) + 0.16 * sin(TAU * (y * 3 - x))
    const phase = TAU * (x * 21 + 0.57 * curl + 0.24 * sin(TAU * x * 5) + 0.11 * sin(2 * TAU * (x - y)))
    const late = pow(0.5 + 0.5 * sin(phase), 9)
    const pores = sin(phase * 6 + sin(TAU * y) * 0.9) * (0.2 + 0.8 * rand())
    const t = Math.min(
      1,
      Math.max(
        0,
        0.61 +
          0.1 * sin(phase) +
          0.085 * sin(phase * 2) +
          0.09 * pores -
          0.32 * late +
          0.19 * (rand() - 0.5) +
          0.095 * cos(TAU * x * 5 + 0.9 * curl),
      ),
    )
    rgba[i] = 255 * (a.r + (b.r - a.r) * t)
    rgba[i + 1] = 255 * (a.g + (b.g - a.g) * t)
    rgba[i + 2] = 255 * (a.b + (b.b - a.b) * t)
  })
  return finish(0xffffff, roughness, 0, { map: grain, bumpMap: grain, bumpScale: 0.085 })
}

function fruitSkin(apple: boolean) {
  let seed = 21
  const skin = texture(256, (u, v, i, data) => {
    const p = (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const red =
      sin(TAU * (u * 8 + sin(8 * v) * 0.06)) * 0.3 +
      cos(TAU * (u * 3 - v)) * 0.6 +
      cos(TAU * u * 36) * 0.08
    const stripe = Math.max(0, red) ** 1.5
    const dapple = apple ? 0.81 + 0.18 * p : 0.63 + 0.36 * p
    data[i] = dapple * (apple ? 135 + 90 * stripe : 245)
    data[i + 1] = dapple * (apple ? 6 + 69 * stripe : 68 + 17 * sin(6 * v))
    data[i + 2] = dapple * (apple ? 7 + 5 * stripe : 1)
  })
  return finish(0xffffff, apple ? 0.37 : 0.54, 0, {
    map: skin,
    bumpMap: skin,
    bumpScale: apple ? 0.055 : 0.32,
  })
}

function fruitBowl() {
  const model = new Parts()
  const cherry = timber(0x421708, 0x9c552c, 0.39)
  const maple = timber(0xb28458, 0xeccba4)
  const pin = timber(0x724527, 0xb58252)
  const layers = finish(0xc0956d, 0.56)
  const dish: Pair[] = [
    [0, 25],
    [5, 25.08],
  ]
  for (let i = 2; i <= 24; i++) {
    const t = i / 24
    dish.push([50 * t, 25 + 17.6 * t * t])
  }
  dish.push([50.13, 42.92], [50, 43.25], [49.56, 43.4], [49, 43.21])
  for (let i = 23; i >= 0; i--) {
    const t = i / 24
    dish.push([49 * t, 28.2 + 15 * t * t])
  }
  model.add(cherry, project(lathe(dish, 88), 123, true))

  const leg = new THREE.Shape()
  leg.moveTo(-94, 0)
  leg.bezierCurveTo(-86, 4, -43, 17.6, 0, 17.6)
  leg.bezierCurveTo(43, 17.6, 86, 4, 94, 0)
  leg.lineTo(64, 0)
  leg.bezierCurveTo(48, 0, 26, 10, 0, 10)
  leg.bezierCurveTo(-26, 10, -48, 0, -64, 0)
  leg.closePath()
  const mapleArch = project(panel(leg, 5, 0.55, 24), 138)
  for (const a of [0, PI / 2]) model.add(maple, mapleArch.clone().rotateY(a))
  mapleArch.dispose()

  // Bent laminates in two courses, with visible ply lines and four pinned ends.
  for (let j = 0; j < 2; j++) {
    const bottom = 17.8 + j * 3.6
    const turn = (j * PI) / 2 + PI / 4
    for (let k = 0; k < 5; k++) {
      const thickness = [1, 0.22, 1.1, 0.22, 1][k]
      const offset = [0, 1, 1.22, 2.32, 2.54][k]
      // The curved strips use 44 longitudinal divisions and semicircular ends.
      const hinge = new THREE.BoxGeometry(78, thickness, 12, 44, 1, 1)
      const ends: Geo[] = [hinge]
      for (const side of [-1, 1]) {
        const tip = new THREE.CylinderGeometry(6, 6, thickness, 24, 1, false, side < 0 ? PI : 0, PI)
        ends.push(tip.translate(side * 39, 0, 0))
      }
      for (const part of ends) {
        project(part, 92, true)
        const attr = part.attributes.position
        for (let i = 0; i < attr.count; i++) {
          const x = attr.getX(i)
          const y = bottom + offset + thickness / 2 + attr.getY(i) + (18.3 - j * 3.6) * (x / 45) ** 2
          attr.setY(i, y)
        }
        part.computeVertexNormals()
        model.add(k % 2 ? layers : maple, part.rotateY(turn))
      }
    }
    for (const sign of [-1, 1]) {
      const y = bottom + (18.3 - j * 3.6) * 0.87 ** 2
      model.add(
        pin,
        project(
          new THREE.CylinderGeometry(1.7, 1.8, 9, 20)
            .rotateZ(sign * 0.46)
            .translate(sign * 39, y + 1, 0),
          44,
        ).rotateY(turn),
      )
    }
  }
  const red = fruitSkin(true),
    orange = fruitSkin(false),
    twig = finish(0x553115, 0.74)
  const apple = lathe(
    [
      [0, -11],
      [2, -13],
      [5, -13.8],
      [8, -13],
      [11, -10],
      [13, -5],
      [14.4, 2],
      [14.5, 6],
      [13, 10],
      [10, 13],
      [6, 14.2],
      [4, 13.2],
      [1, 10.1],
      [0, 10],
    ],
    48,
  )
  const p = apple.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const lobes = 1 + 0.035 * cos(a * 5)
    p.setXYZ(i, p.getX(i) * lobes, p.getY(i) * lobes, p.getZ(i) * lobes)
  }
  apple.computeVertexNormals()
  model.add(red, apple.rotateZ(-0.26).translate(-15, 43, 4))
  model.add(
    twig,
    cable(
      [
        [-12.6, 52, 4],
        [-11.7, 56, 4],
        [-10, 59, 4],
      ],
      0.55,
      8,
    ),
  )
  for (const [x, y, z, r] of [
    [12, 42, 13, 12.1],
    [9, 44, -14, 13.8],
  ]) {
    model.add(orange, new THREE.SphereGeometry(r, 44, 26).scale(1, 0.94, 1).translate(x, y, z))
    model.add(twig, new THREE.SphereGeometry(1.3, 9, 6).scale(1, 0.47, 1).translate(x, y + r * 0.94, z))
  }
  const obj = model.build()
  obj.rotation.set(0.235, 0.53, 0, 'XYZ')
  return obj
}

function nestingBox() {
  const model = new Parts()
  const outside = timber(0xc2905a, 0xffe4af),
    pale = timber(0xddb180, 0xffebc5)
  const cut = finish(0x533323, 0.66),
    pyro = finish(0xae703c, 0.69)
  const inside = timber(0x130c06, 0x311a0a, 0.89),
    steel = finish(0x80796c, 0.33, 0.6)
  function face() {
    const s = new THREE.Shape()
    s.moveTo(-43, -52)
    s.lineTo(43, -52).quadraticCurveTo(52, -52, 52, -43)
    s.lineTo(52, 43).quadraticCurveTo(52, 52, 43, 52)
    s.lineTo(-43, 52).quadraticCurveTo(-52, 52, -52, 43)
    s.lineTo(-52, -43).quadraticCurveTo(-52, -52, -43, -52)
    return s
  }
  const front = face()
  for (const v of [-28, 0, 28]) hole(front, v, v, 12.2)
  model.add(cut, panel(front, 2.9, 0.28, 20).translate(0, 0, 48.6))
  model.add(outside, project(panel(front, 0.34, 0.15, 20).translate(0, 0, 50.18), 124))
  const back = face()
  model.add(cut, panel(back, 2.9, 0.28).translate(0, 0, -48.6))
  model.add(outside, project(panel(back, 0.26, 0.1).translate(0, 0, -47.08), 124))
  model.add(outside, project(panel(back, 0.36, 0.15).translate(0, 0, -50.18), 124))
  for (const s of [-1, 1]) {
    model.add(pale, project(block(2.1, 95, 94.5, 0.14).translate(46.5 * s, 0, 0), 135))
    model.add(pale, project(block(91.3, 2.1, 94.5, 0.14).translate(0, 46.5 * s, 0), 128, true))
    // Darker interior faces preserve the depth of the cavity even under studio lighting.
    model.add(inside, project(new THREE.BoxGeometry(0.18, 91, 94.5).translate(45.35 * s, 0, 0), 120))
    model.add(
      inside,
      project(new THREE.BoxGeometry(91, 0.18, 94.5).translate(0, 45.35 * s, 0), 120, true),
    )
    for (const edge of [-1, 1]) {
      model.add(cut, block(0.6, 0.6, 94, 0.17).translate(47.4 * s, 47.4 * edge, 0))
      model.add(inside, block(7, 7, 5).translate(41.5 * s, 41.5 * edge, 42.5))
      model.add(steel, disc(3.6, 1.8, 46, 20).translate(41.5 * s, 41.5 * edge, 0))
    }
    for (let j = 0; j < 9; j++) {
      model.add(pyro, new THREE.BoxGeometry(0.18, 0.21, 90).translate(47.57 * s, -44 + 1.95 * j, 0))
    }
  }
  model.add(inside, project(new THREE.BoxGeometry(91, 91, 0.5).translate(0, 0, -46.8), 120))
  model.add(inside, project(new THREE.BoxGeometry(2, 90, 83).translate(16, 0, -4), 118))
  model.add(inside, project(new THREE.BoxGeometry(59, 2, 74).translate(-15, 12, -9), 118, true))
  model.add(inside, project(new THREE.BoxGeometry(28, 2, 89).translate(31, -10, -1), 118, true))
  // Laser-cut relief on the two flanks, traced as curves in the same stock as the panels.
  const bird = new THREE.Shape()
  bird.moveTo(-31, -20)
  bird.lineTo(-15, -6).quadraticCurveTo(-9, 1, 6, 14)
  bird.bezierCurveTo(11, 17, 11, 24, 18, 24)
  bird.quadraticCurveTo(23, 24, 25, 21)
  bird.lineTo(31, 19).lineTo(23, 18)
  bird.bezierCurveTo(20, 13, 23, 4, 16, -2)
  bird.quadraticCurveTo(9, -10, -4, -7)
  bird.lineTo(-10, -8).lineTo(-28, -22).lineTo(-29, -20).closePath()
  for (const side of [-1, 1]) {
    const turn = (side * PI) / 2
    model.add(cut, panel(bird, 1.3, 0.14).translate(0, 0, 48.1).rotateY(turn))
    model.add(pyro, panel(bird, 0.48, 0.12).translate(0, 0, 48.86).rotateY(turn))
    for (const d of [2, 7]) {
      model.add(
        pyro,
        cable(
          [
            [d, -6, 48],
            [d + 1, -10, 48],
            [d + 4, -14, 48],
            [d + 6, -14, 48],
            [d + 7, -15, 48],
          ],
          0.65,
          10,
        ).rotateY(turn),
      )
      model.add(
        pyro,
        cable(
          [
            [d + 1, -15, 48],
            [d + 3, -14, 48],
            [d + 5, -16, 48],
          ],
          0.54,
          6,
        ).rotateY(turn),
      )
    }
  }
  const box = model.build()
  box.rotation.set(0.29, -0.59, 0.015, 'XYZ')
  return box
}

// Venom Pulse is a display mockup. Preserve the silhouette of Finn's orthographic
// rendering, adding depth to each individual layer of the shell, tubing and handgrip.
function toy() {
  const model = new Parts()
  const rubber = finish(0x111117, 0.52),
    black = finish(0x161619, 0.26, 0.48)
  const chrome = finish(0xc8cad0, 0.16, 0.89),
    steel = finish(0x656b77, 0.22, 0.82)
  const violet = finish(0x5c27a6, 0.23, 0.24),
    emerald = finish(0x147846, 0.28, 0.47)
  const ink = finish(0xde3040, 0.4, 0.32)
  const white = finish(0xeee8f1, 0.36, 0.18)
  const tube = new THREE.MeshPhysicalMaterial({
    color: 0x1caa53,
    roughness: 0.16,
    clearcoat: 0.65,
    metalness: 0.17,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  })
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9684c8,
    metalness: 0.13,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.09,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const smoky = new THREE.MeshPhysicalMaterial({
    color: 0x514770,
    metalness: 0.35,
    roughness: 0.34,
    clearcoat: 0.54,
  })
  function sidePanel(mat: Mat, points: Pair[], thickness: number, bevel: number, z = 0) {
    model.add(
      mat,
      panel(
        points.map(([x, y]): Pair => [x, -y]),
        thickness,
        bevel,
      ).translate(0, 0, z),
    )
  }
  function sideDisc(mat: Mat, x: number, y: number, z: number, r: number, d: number, n = 40) {
    model.add(mat, disc(r, d, z, n).translate(x, -y, 0))
  }
  function shaft(mat: Mat, x: number, y: number, r: number, d: number, n = 32) {
    model.add(
      mat,
      disc(r, d, x, n)
        .rotateY(PI / 2)
        .translate(0, -y, 0),
    )
  }
  function fastener(x: number, y: number, z: number, r: number) {
    sideDisc(steel, x, y, z, r, 3)
    sideDisc(chrome, x, y, z + Math.sign(z) * 1.9, r * 0.8, 2, 12)
    sideDisc(rubber, x, y, z + Math.sign(z) * 3, r * 0.39, 1, 6)
  }

  // Upper receiver with the large, open circular reveal beneath the central bezel.
  const receiver = new THREE.Shape()
  receiver.moveTo(214, -136)
  for (const p of [
    [345, -136],
    [345, -159],
    [489, -159],
    [513, -132],
    [549, -132],
    [554, -160],
    [530, -187],
    [484, -187],
    [445, -238],
    [422, -238],
  ])
    receiver.lineTo(p[0], p[1])
  receiver.bezierCurveTo(425, -154, 306, -154, 308, -238)
  receiver.lineTo(238, -238).lineTo(214, -211).closePath()
  model.add(black, panel(receiver, 90, 3))
  model.add(
    black,
    lathe(
      [
        [0, 0],
        [26, 0],
        [30, 4],
        [30, 130],
        [27, 136],
        [0, 136],
      ],
      40,
    )
      .rotateZ(-PI / 2)
      .translate(212, -147, 0),
  )
  model.add(
    black,
    lathe(
      [
        [0, 0],
        [19, 0],
        [22, 3],
        [22, 50],
        [19, 56],
        [0, 56],
      ],
      40,
    )
      .rotateZ(-PI / 2)
      .translate(501, -149, 0),
  )
  sidePanel(
    steel,
    [
      [174, 257],
      [215, 210],
      [240, 241],
      [333, 241],
      [360, 268],
      [409, 246],
      [394, 301],
      [348, 301],
      [318, 271],
      [208, 271],
    ],
    74,
    2.8,
  )
  sidePanel(
    black,
    [
      [175, 265],
      [206, 268],
      [308, 268],
      [344, 296],
      [395, 296],
      [395, 315],
      [346, 315],
      [309, 289],
      [262, 289],
      [239, 307],
      [214, 307],
    ],
    63,
    3.4,
  )
  sidePanel(
    emerald,
    [
      [461, 221],
      [484, 189],
      [530, 189],
      [551, 149],
      [564, 149],
      [567, 187],
      [535, 192],
      [505, 241],
      [488, 221],
    ],
    67,
    2,
  )
  sidePanel(
    emerald,
    [
      [471, 220],
      [493, 220],
      [493, 249],
      [489, 270],
      [473, 281],
      [469, 279],
      [473, 265],
    ],
    17,
    2.5,
  )
  shaft(violet, 190, 191, 23, 40)
  shaft(violet, 163, 191, 14, 25)
  sideDisc(steel, 191, 191, 0, 6.5, 96, 20)
  sideDisc(emerald, 191, 191, 48, 4, 2, 20)
  sideDisc(emerald, 191, 191, -48, 4, 2, 20)
  shaft(rubber, 149, 191, 8, 2)
  shaft(violet, 155, 191, 14.7, 5, 14)
  shaft(steel, 575, 174, 7, 22)
  shaft(black, 595, 174, 12, 23, 12)

  // Headspace, collar and injection-molded frame below the violet tank.
  model.add(
    glass,
    lathe(
      [
        [0.01, 0],
        [16, 1],
        [27, 5],
        [36, 12],
        [41, 23],
        [42, 35],
        [42, 192],
        [41, 202],
        [37, 213],
        [30, 223],
        [19, 230],
        [9, 234],
        [0.01, 235],
      ],
      56,
    )
      .rotateZ(-PI / 2)
      .translate(348, -82, 0),
  )
  shaft(chrome, 336, 82, 17.2, 39)
  shaft(white, 312, 82, 25, 7)
  shaft(steel, 278, 82, 13, 57, 8)
  model.add(white, block(85, 14, 53, 2.4).translate(269, -114, 0))
  model.add(steel, block(64, 18, 38, 3).translate(276, -99, 0))
  model.add(white, block(54, 9, 22, 2).translate(279, -72, 0))
  model.add(violet, block(21, 37, 94, 3.8).translate(306, -139, 0))
  sidePanel(
    violet,
    [
      [352, 136],
      [500, 136],
      [484, 156],
      [352, 156],
    ],
    79,
    1.6,
  )
  for (const s of [-1, 1]) {
    for (const x of [405, 446])
      sidePanel(
        steel,
        [
          [x, 147],
          [x + 10, 136],
          [x + 30, 136],
          [x + 20, 147],
        ],
        4,
        1,
        s * 41,
      )
    sidePanel(
      steel,
      [
        [413, 164],
        [530, 164],
        [530, 170],
        [413, 170],
      ],
      2,
      0.6,
      s * 46,
    )
    sideDisc(black, 365, 228, s * 35, 57, 22)
    sideDisc(chrome, 365, 228, s * 47, 47, 9)
    sideDisc(steel, 365, 228, s * 52, 40, 5)
    sideDisc(rubber, 365, 228, s * 55, 34, 3)
    model.add(emerald, ring(24, 2.5, 57 * s).translate(365, -228, 0))
    sideDisc(glass, 365, 228, s * 57, 22, 3)
    model.add(chrome, ring(46, 1.5, s * 52).translate(365, -228, 0))
    fastener(284, 220, 47 * s, 10)
    fastener(244, 260, 39 * s, 7)
    fastener(214, 197, 45 * s, 5.5)
    fastener(515, 221, 35 * s, 6)
    model.add(steel, block(6, 27, 2, 1).translate(445, -202, s * 46))
    model.add(black, block(3, 21, 2, 1).translate(445, -202, s * 47))
  }
  sideDisc(steel, 365, 228, 0, 44, 66)
  sideDisc(steel, 374, 284, 0, 6.7, 86, 16)
  for (const side of [-1, 1]) sideDisc(emerald, 374, 284, side * 43, 7.1, 5, 16)

  // An angular grip with a continuous mirrored insert and a curled return line.
  sidePanel(
    violet,
    [
      [505, 255],
      [550, 208],
      [582, 208],
      [645, 329],
      [642, 340],
      [598, 408],
      [598, 426],
      [592, 431],
      [539, 431],
      [534, 423],
      [534, 355],
      [547, 322],
    ],
    60,
    5,
  )
  for (const s of [-1, 1]) {
    sidePanel(
      chrome,
      [
        [510, 261],
        [553, 218],
        [610, 320],
        [609, 328],
        [577, 371],
        [565, 372],
        [538, 350],
        [548, 324],
      ],
      13,
      3.4,
      s * 33,
    )
    sidePanel(
      black,
      [
        [517, 262],
        [553, 227],
        [602, 319],
        [602, 327],
        [574, 363],
        [567, 363],
        [546, 347],
        [555, 322],
      ],
      7,
      2,
      s * 40,
    )
    fastener(539, 264, 44 * s, 7)
  }
  model.add(
    black,
    cable(
      [
        [515, -222, 36],
        [543, -191, 36],
        [581, -191, 36],
        [626, -194, 23],
        [635, -197, 0],
        [626, -199, -24],
        [580, -202, -29],
        [559, -218, -28],
      ],
      5,
    ),
  )
  shaft(emerald, 563, 410, 12, 141)
  shaft(steel, 519, 410, 14, 19)
  shaft(black, 508, 410, 16, 6)
  shaft(emerald, 624, 410, 14, 26)
  model.add(chrome, block(14, 74, 28, 2).translate(514, -397, 0))
  model.add(
    tube,
    cable(
      [
        [390, -291, 0],
        [421, -298, 0],
        [442, -315, 0],
        [480, -363, 0],
        [511, -373, 0],
      ],
      8,
    ),
  )
  model.add(
    tube,
    cable(
      [
        [191, -171, -42],
        [193, -136, -36],
        [193, -135, 34],
        [191, -183, 46],
        [190, -225, 46],
        [162, -258, 34],
        [168, -255, -30],
        [190, -216, -45],
        [191, -171, -42],
      ],
      4.7,
      70,
    ),
  )
  model.add(
    tube,
    cable(
      [
        [373, -284, 43],
        [404, -287, 43],
        [411, -302, 43],
        [411, -385, 43],
        [411, -389, -40],
        [410, -310, -42],
        [403, -287, -42],
        [372, -284, -42],
      ],
      5.2,
      56,
    ),
  )

  // The angled, smoked reservoir and its wraparound geometric emblem.
  const bottle = (g: Geo) => g.rotateZ(0.582).translate(245, -313, 0)
  model.add(
    smoky,
    bottle(
      lathe([
        [0, -181],
        [40, -181],
        [44, -179],
        [46, -172],
        [46, -48],
        [44, -41],
        [39, -33],
        [29, -26],
        [22, -23],
        [21, -13],
        [0, -13],
      ]),
    ),
  )
  model.add(
    emerald,
    bottle(
      lathe([
        [0, -21],
        [28, -21],
        [28, -16],
        [23, -13],
        [23, 3],
        [18, 8],
        [0, 8],
      ]),
    ),
  )
  model.add(rubber, bottle(new THREE.CylinderGeometry(46.5, 46.5, 103, 44).translate(0, -104, 0)))
  for (const turn of [0, PI]) {
    const stripe = (path: Pair[]) => {
      const vertices: THREE.Vector3[] = []
      for (let p = 1; p < path.length; p++) {
        const [x0, y0] = path[p - 1],
          [x1, y1] = path[p]
        for (let n = 0; n <= 8; n++) {
          if (n === 0 && p > 1) continue
          const a = (x0 + ((x1 - x0) * n) / 8) / 47 + turn
          vertices.push(new V(47 * sin(a), -104 + y0 + ((y1 - y0) * n) / 8, 47 * cos(a)))
        }
      }
      model.add(
        ink,
        bottle(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vertices), vertices.length, 0.61, 5)),
      )
    }
    stripe([
      [-36, 26],
      [36, 26],
      [0, -35],
      [-36, 26],
    ])
    stripe([
      [-31, 23],
      [31, 23],
      [0, -29],
      [-31, 23],
    ])
    for (const s of [-1, 1])
      stripe([
        [0, -16],
        [s * 8, 15],
        [s * 34, 34],
        [s * 18, 5],
        [0, -16],
      ])
    stripe(
      Array.from(
        { length: 25 },
        (_, i): Pair => [17 * cos((i * TAU) / 24), 1 + 17 * sin((i * TAU) / 24)],
      ),
    )
  }
  const obj = model.build()
  // Pivot through the center of the silhouette before applying its display angle.
  const center = new THREE.Box3().setFromObject(obj, true).getCenter(new V())
  for (const child of obj.children) child.position.sub(center)
  obj.rotation.set(0.12, 0.34, 0.07, 'XYZ')
  return obj
}

export function createProduct(id: string): THREE.Group {
  const root = new THREE.Group()
  root.name = id
  const product =
    id === 'nasa'
      ? rover()
      : id === 'float'
        ? fruitBowl()
        : id === 'birdhouse'
          ? nestingBox()
          : id === 'venom'
            ? toy()
            : null
  if (!product) return root
  product.updateMatrixWorld(true)
  const center = new THREE.Box3().setFromObject(product, true).getCenter(new V())
  const v = new V()
  let radiusSq = 0
  product.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    const p = node.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(node.matrixWorld)
      radiusSq = Math.max(radiusSq, v.distanceToSquared(center))
    }
  })
  const scale = 1 / Math.sqrt(radiusSq)
  product.scale.setScalar(scale)
  product.position.copy(center).multiplyScalar(-scale)
  root.add(product)
  return root
}
