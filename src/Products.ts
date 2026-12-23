import * as THREE from 'three'
import { timberStock } from './products/Finishes'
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
      mesh.castShadow = !mat.transparent
      mesh.receiveShadow = true
      // Opaque silhouettes never need albedo in the shadow pass. Three shares
      // the depth shader across projects, including the previous model's map.
      mesh.onBeforeShadow = (_r, _s, _c, _light, _geo, depth) => {
        if (depth instanceof THREE.MeshDepthMaterial) depth.map = null
      }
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
    const a = (x + y) * 12,
      b = (x - y) * 12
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
    color: 0x464950,
    map: weave,
    bumpMap: weave,
    bumpScale: 0.2,
    metalness: 0.74,
    roughness: 0.22,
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
  const alloy = finish(0xe7ecf5, 0.24, 0.8),
    edge = finish(0x74767b, 0.29, 0.82)
  const tire = finish(0x1c1d1f, 0.35, 0.29),
    tread = finish(0x343438, 0.28, 0.32)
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
      [0, -98],
      [2.85, -98],
      [3.25, -97.4],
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
      new THREE.CylinderGeometry(0.24, 0.24, 68, 5).translate(3.15, -63.5, 0).rotateY((i * TAU) / 16),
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
  wheel.rotation.y = 0.18
  return wheel
}

function fruitSkin(apple: boolean) {
  let seed = 47
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const random = Float32Array.from({ length: 256 * 256 }, rand)
  const noise = (x: number, y: number) => {
    const col = Math.floor(x),
      row = Math.floor(y)
    const sample = (i: number, j: number) => random[((row + j) & 255) * 256 + ((col + i) & 255)]
    const u = x - col,
      v = y - row
    return (
      (1 - v) * (sample(0, 0) * (1 - u) + sample(1, 0) * u) +
      v * (sample(0, 1) * (1 - u) + sample(1, 1) * u)
    )
  }
  const skin = texture(256, (u, v, i, data) => {
    const a = TAU * u,
      b = TAU * v
    const x = 128 + cos(a) * 30,
      y = 128 + sin(a) * 30
    const speck = random[i / 4]
    const patches = noise(x * 0.13 + v * 0.5, y * 0.13 + v * 5)
    const flecks = noise(x * 0.7 + 6 * v, y * 0.7 + 9 * v) - 0.5
    if (apple) {
      const bloom = smooth(v + 0.14 * sin(a * 4) + patches * 0.32, 0.76, 1.28)
      const pale = Math.min(
        1,
        0.65 * bloom + 0.48 * patches + 0.15 * flecks + (speck > 0.988 ? 0.43 : 0),
      )
      const base = 0.83 + 0.15 * speck + 0.07 * flecks
      data[i] = base * (115 + 119 * pale)
      data[i + 1] = base * (3 + 96 * pale ** 2)
      data[i + 2] = base * (8 + 16 * pale)
    } else {
      const n = 0.79 + 0.21 * speck + 0.095 * flecks
      const core = 1 - 0.58 * smooth(Math.abs(v - 0.5), 0.43, 0.5) * (0.55 + 0.45 * sin(11 * a + b))
      data[i] = Math.min(255, core * n * 252)
      data[i + 1] = core * n * (57 + 40 * patches)
      data[i + 2] = 4
    }
  })
  return finish(0xffffff, apple ? 0.37 : 0.36, 0, {
    map: skin,
    bumpMap: skin,
    bumpScale: apple ? 0.12 : 0.44,
  })
}

function fruitBowl(redraw: () => void) {
  const model = new Parts()
  const timber = timberStock(redraw)
  const cherry = timber(0xa35a36, 2.5, 0.36)
  const maple = timber(0xf2d7af, 0.83)
  const pin = timber(0x9e663d, 1.3)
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
  const bowl = project(lathe(dish, 112), 197, true)
  model.add(cherry, bowl)

  const leg = new THREE.Shape()
  leg.moveTo(-94, 0)
  leg.bezierCurveTo(-86, 4, -43, 17.6, 0, 17.6)
  leg.bezierCurveTo(43, 17.6, 86, 4, 94, 0)
  leg.lineTo(55, 0)
  leg.bezierCurveTo(38, 0, 27, 8.3, 0, 8.3)
  leg.bezierCurveTo(-27, 8.3, -38, 0, -55, 0)
  leg.closePath()
  const mapleArch = project(panel(leg, 5.9, 0.55, 24), 204)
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
          new THREE.CylinderGeometry(1.7, 1.8, 9.3, 20)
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
  // Turn the apples and citrus along individual profiles. Keep the pith,
  // stem and dimples attached to the poles as each fruit is tilted.
  const appleProfile = new THREE.SplineCurve(
    [
      [0, -11],
      [4, -13.9],
      [8, -13.4],
      [12, -9],
      [14.6, -1],
      [15.3, 5],
      [13, 10.8],
      [9, 13.9],
      [5, 14.2],
      [2, 11],
      [0, 10],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  )
  const apple = new THREE.LatheGeometry(appleProfile.getPoints(35), 56)
  const p = apple.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const lobes = 1 + 0.02 * cos(5 * a + 0.13 * p.getY(i)) + 0.017 * sin(2 * a)
    p.setXYZ(i, p.getX(i) * lobes, p.getY(i) * lobes, p.getZ(i) * lobes)
  }
  apple.computeVertexNormals()
  const appleCenter: Triple = [-15, 43.3, 4]
  const branch = (g: Geo) =>
    g
      .rotateZ(-0.26)
      .rotateX(-0.23)
      .translate(...appleCenter)
  model.add(red, branch(apple))
  model.add(
    twig,
    branch(
      cable(
        [
          [0, 10, 0],
          [0.3, 13, 0],
          [1, 15.2, 0.8],
        ],
        0.49,
        8,
      ),
    ),
  )
  const calyx = finish(0x74652e, 0.75)
  const citrusPositions = [
    [11.45, 42, 13, 12.2, 0.89, -0.76],
    [8.3, 43.5, -13.8, 14.3, 0.29, 1.7],
    [-24, 15.1, 47.5, 15.3, 1.35, -1.78],
    [-64, 9.7, 21, 10.6, 0.2, -0.13],
    [14, 10.2, 50, 10.7, 0.94, -2.1],
  ]
  const inBowl = [[...appleCenter, 15], ...citrusPositions.filter((pos) => pos[1] >= 25)]
  for (const [x, y, z, r, tilt, turn] of citrusPositions) {
    let rest = y
    const locate = (g: Geo) => g.scale(r, r, r).rotateX(tilt).rotateY(turn).translate(x, rest, z)
    const citrus = new THREE.SphereGeometry(1, 46, 28)
    const attr = citrus.attributes.position
    for (let i = 0; i < attr.count; i++) {
      const h = attr.getY(i)
      const a = Math.atan2(attr.getX(i), attr.getZ(i))
      const folds = exp(-15 * (1 - abs(h)))
      const f = 1 + 0.009 * sin(6 * a + 3 * h) + 0.026 * folds * cos(11 * a)
      attr.setXYZ(i, f * attr.getX(i), h * (0.94 - 0.092 * folds), f * attr.getZ(i))
    }
    citrus.computeVertexNormals()
    locate(citrus)
    if (y < 25) {
      citrus.computeBoundingBox()
      rest -= 0.55 + citrus.boundingBox!.min.y
      citrus.translate(0, rest - y, 0)
    }
    model.add(orange, citrus)
    model.add(
      calyx,
      locate(new THREE.SphereGeometry(0.073, 12, 8).scale(1, 0.36, 1).translate(0, 0.86, 0)),
    )
    model.add(twig, locate(new THREE.CylinderGeometry(0.026, 0.033, 0.047, 7).translate(0, 0.896, 0)))
  }
  const obj = model.build()
  // Approximate local bounce loss where the fruit touch one another, the bowl
  // and the counter. This is in object space, independent of camera and light.
  for (const part of obj.children) {
    if (!(part instanceof THREE.Mesh)) continue
    const pos = part.geometry.attributes.position
    const shade = new Float32Array(pos.count * 3)
    const a = new V()
    for (let i = 0; i < pos.count; i++) {
      a.fromBufferAttribute(pos, i)
      let t = 1 - 0.58 * exp(-Math.max(0, a.y) / 4)
      const gap = Math.abs(a.y - 28.2 - 0.00625 * (a.x * a.x + a.z * a.z))
      if (part.material === orange || part.material === red) t *= 1 - 0.64 * exp(-gap / 4.6)
      if (part.material === cherry || part.material === orange || part.material === red) {
        for (const [x, y, z, r] of inBowl) {
          const distance = Math.hypot(a.x - x, a.y - y, a.z - z) - r
          if (part.material === cherry || distance > 1.5) t *= 1 - 0.63 * exp(-Math.max(0, distance) / 6)
        }
      }
      shade.fill(t, i * 3, i * 3 + 3)
    }
    part.geometry.setAttribute('color', new THREE.BufferAttribute(shade, 3))
    part.material.vertexColors = true
  }
  obj.rotation.y = 0.47
  return obj
}

function nestingBox(redraw: () => void) {
  const timber = timberStock(redraw)
  const model = new Parts()
  const outside = timber(0xd7b984, 0.72, 0.57, true),
    pale = timber(0xffeaba, 0.54, 0.58)
  const cut = finish(0x452617, 0.66),
    pyro = finish(0xd0a55b, 0.69)
  const inside = timber(0x42220e, 1.5, 0.86),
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
  function vertical(board: Geo) {
    const { position: p, uv } = board.attributes
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.25 + p.getY(i) / 430, 0.42 + p.getX(i) / 474)
    return board
  }
  const front = face()
  for (const v of [-28, 0, 28]) hole(front, v, v, 12.2)
  model.add(cut, panel(front, 2.9, 0.28, 20).translate(0, 0, 48.6))
  model.add(outside, vertical(panel(front, 0.34, 0.15, 20).translate(0, 0, 50.18)))
  const back = face()
  model.add(cut, panel(back, 2.9, 0.28).translate(0, 0, -48.6))
  model.add(outside, vertical(panel(back, 0.26, 0.1).translate(0, 0, -47.08)))
  model.add(outside, vertical(panel(back, 0.36, 0.15).translate(0, 0, -50.18)))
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
  box.rotation.y = -0.57
  return box
}

// Venom Pulse is a display mockup. Preserve the silhouette of Finn's orthographic
// rendering, adding depth to each individual layer of the shell, tubing and handgrip.
function toy() {
  const model = new Parts()
  const rubber = finish(0x0d0d13, 0.46),
    black = new THREE.MeshPhysicalMaterial({
      color: 0x11131b,
      roughness: 0.32,
      metalness: 0.56,
      clearcoat: 0.38,
      clearcoatRoughness: 0.18,
    })
  const chrome = finish(0xc8cad0, 0.16, 0.89),
    steel = finish(0x748299, 0.19, 0.89)
  const violet = new THREE.MeshPhysicalMaterial({
      color: 0x5324af,
      roughness: 0.24,
      metalness: 0.24,
      clearcoat: 0.58,
      clearcoatRoughness: 0.13,
    }),
    emerald = finish(0x096438, 0.21, 0.52)
  const ink = finish(0xde3040, 0.4, 0.32)
  const white = finish(0xeee8f1, 0.36, 0.18)
  // Give the injection-moulded finish a fine, irregular grain at grazing angles.
  let seed = 37
  const polish = texture(128, (_u, _v, i, bytes) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    bytes[i + 1] = 220 + (seed >>> 27)
  })
  for (const material of [black, steel, violet, rubber]) {
    material.roughnessMap = polish
  }
  const tube = new THREE.MeshPhysicalMaterial({
    color: 0x07823d,
    roughness: 0.16,
    clearcoat: 0.65,
    metalness: 0.17,
    transparent: true,
    opacity: 0.81,
    depthWrite: false,
  })
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9183de,
    metalness: 0.48,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.09,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  // Fresnel at grazing incidence on both walls of the acrylic. No framebuffer
  // refraction pass, so the CRT preview and the full viewer cost the same.
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float incidence=abs(dot(normal,normalize(vViewPosition)));
      diffuseColor.a += (1.-diffuseColor.a)*pow(1.-incidence,3.);
      diffuseColor.a += min(.24,.14*length(outgoingLight));
      #include <opaque_fragment>
    `,
    )
  }
  const smoky = new THREE.MeshPhysicalMaterial({
    color: 0x443572,
    metalness: 0.29,
    roughness: 0.24,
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
    const sign = Math.sign(z)
    sideDisc(rubber, x, y, z - sign, r * 1.07, 3)
    model.add(chrome, ring(0.76 * r, 0.18 * r, z + sign, 20).translate(x, -y, 0))
    sideDisc(steel, x, y, z + sign, r * 0.69, 2.1)
    sideDisc(rubber, x, y, z + sign * 2.1, r * 0.36, 0.2, 6)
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
  shaft(black, 212, 191, 24.5, 8)
  shaft(violet, 163, 191, 14, 25)
  sideDisc(steel, 191, 191, 0, 6.5, 96, 20)
  sideDisc(emerald, 191, 191, 48, 4, 2, 20)
  sideDisc(emerald, 191, 191, -48, 4, 2, 20)
  shaft(rubber, 149, 191, 8, 2)
  shaft(violet, 155, 191, 14.7, 5, 14)
  shaft(steel, 575, 174, 7, 22)
  shaft(black, 595, 174, 12, 23, 36)
  for (let i = 0; i < 24; i++) {
    model.add(
      steel,
      block(19, 1.45, 1.4, 0.36)
        .translate(0, 12, 0)
        .rotateX((TAU * i) / 24)
        .translate(595, -174, 0),
    )
  }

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
  shaft(black, 355.4, 82, 17, 2)
  shaft(chrome, 348, 82, 18.5, 1.8)
  shaft(white, 312, 82, 25, 7)
  shaft(white, 278, 82, 13, 57, 8)
  model.add(white, block(85, 14, 53, 2.4).translate(269, -114, 0))
  model.add(steel, block(64, 18, 38, 3).translate(276, -99, 0))
  sideDisc(rubber, 266, 114, 0, 3, 53.5, 16)
  sideDisc(chrome, 266, 114, 0, 1.7, 54, 12)
  model.add(white, block(54, 9, 22, 2).translate(279, -72, 0))
  model.add(violet, block(21, 37, 94, 3.8).translate(306, -139, 0))
  model.add(chrome, block(147, 23, 78, 4.8).translate(422, -147, 0))
  model.add(violet, block(141, 24, 79, 5.1).translate(420, -146, 0))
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
    sideDisc(black, 365, 228, s * 35, 57, 19)
    model.add(black, ring(53, 0.8, 44.8 * s).translate(365, -228, 0))
    // Rolled chrome bezel, double gasket and a slightly convex smoked lens.
    const bezel = lathe(
      [
        [26, 45],
        [48, 45],
        [49, 46],
        [49, 48],
        [48.5, 49],
        [46, 50],
        [45, 52],
        [42, 54],
        [40, 54.5],
        [38, 55],
        [31, 55.6],
        [28, 54.6],
        [26, 53],
        [26, 45],
      ],
      72,
    )
    model.add(chrome, bezel.rotateX((s * PI) / 2).translate(365, -228, 0))
    model.add(rubber, ring(41, 1.2, 54 * s).translate(365, -228, 0))
    model.add(steel, ring(49, 0.75, 47.5 * s).translate(365, -228, 0))
    sideDisc(black, 365, 228, s * 51, 27, 6)
    model.add(emerald, ring(24, 2.2, 55 * s).translate(365, -228, 0))
    model.add(chrome, ring(22, 0.7, 55 * s).translate(365, -228, 0))
    model.add(steel, new THREE.SphereGeometry(22, 32, 20).scale(1, 1, 0.19).translate(365, -228, s * 53))
    model.add(
      glass,
      new THREE.SphereGeometry(22.3, 32, 20).scale(1, 1, 0.23).translate(365, -228, s * 53),
    )
    fastener(284, 220, 47 * s, 10)
    fastener(244, 260, 39 * s, 7)
    fastener(217, 197, 45 * s, 4.8)
    fastener(515, 221, 35 * s, 6)
    model.add(steel, ring(10, 1.1, s * 45.8, 32).translate(445, -202, 0))
    sideDisc(black, 445, 202, s * 45.6, 9, 1)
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
    sidePanel(
      steel,
      [
        [523, 262],
        [552, 232],
        [598, 321],
        [598, 327],
        [572, 359],
        [550, 346],
        [561, 322],
      ],
      4,
      1.7,
      s * 45,
    )
    sidePanel(
      black,
      [
        [523, 273],
        [555, 322],
        [544, 344],
        [535, 348],
        [529, 340],
        [537, 320],
        [513, 282],
      ],
      5,
      1.8,
      s * 43,
    )
    fastener(539, 264, 48 * s, 7)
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
  model.add(black, block(14, 74, 28, 2).translate(514, -397, 0))
  for (const side of [-1, 1]) model.add(steel, block(12, 53, 2, 0.5).translate(514, -395, side * 14))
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
  model.add(rubber, bottle(new THREE.CylinderGeometry(46.5, 46.5, 103, 64).translate(0, -104, 0)))
  model.add(glass, bottle(new THREE.CylinderGeometry(46.6, 46.6, 21, 64, 1, true).translate(0, -166, 0)))
  model.add(emerald, bottle(ring(25, 3, -19).rotateX(-PI / 2)))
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
  for (const part of obj.children) {
    if (!(part instanceof THREE.Mesh) || !part.material.roughnessMap) continue
    const { position: p, uv } = part.geometry.attributes
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, (p.getX(i) + 0.62 * p.getZ(i)) / 110, (p.getY(i) - 0.51 * p.getZ(i)) / 110)
  }
  // Pivot through the center of the silhouette before applying its display angle.
  const center = new THREE.Box3().setFromObject(obj, true).getCenter(new V())
  for (const child of obj.children) child.position.sub(center)
  obj.rotation.y = 0.383
  return obj
}

export function createProduct(id: string, redraw = () => {}): THREE.Group {
  const root = new THREE.Group()
  root.name = id
  const product =
    id === 'nasa'
      ? rover()
      : id === 'float'
        ? fruitBowl(redraw)
        : id === 'birdhouse'
          ? nestingBox(redraw)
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
