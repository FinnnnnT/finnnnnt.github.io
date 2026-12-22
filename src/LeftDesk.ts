import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const V = THREE.Vector3
const up = new V(0, 1, 0)
const TAU = Math.PI * 2
type Point = [number, number, number]
type Profile = [number, number][]
type Finish = THREE.MeshStandardMaterial

function turned(profile: Profile, steps = 48) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    steps,
  )
}
function bead(radius: number, tube: number, y: number, steps = 48) {
  return new THREE.TorusGeometry(radius, tube, 6, steps).rotateX(Math.PI / 2).translate(0, y, 0)
}
function round(w: number, h: number, d: number, r: number) {
  return new RoundedBoxGeometry(w, h, d, 1, r)
}
function wire(points: THREE.Vector3[], radius: number, count = 28, sides = 8) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), count, radius, sides, false)
}
function along(a: THREE.Vector3, b: THREE.Vector3, width: number, depth?: number) {
  const axis = b.clone().sub(a)
  const middle = a.clone().lerp(b, 0.5)
  const g = depth
    ? round(width, axis.length(), depth, 1.3)
    : new THREE.CylinderGeometry(width, width, axis.length(), 10)
  return g
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()))
    .translate(middle.x, middle.y, middle.z)
}

// Bake the fixed parts of each moving prop into one draw call per surface finish.
// Project the small-scale texture in physical units, including on the turned rims.
class Assembly {
  parts = new Map<Finish, THREE.BufferGeometry[]>()
  frame = new THREE.Matrix4()
  add(g: THREE.BufferGeometry, finish: Finish, tint: number) {
    g.applyMatrix4(this.frame)
    const { position: p, normal: n, uv } = g.attributes
    const color = new THREE.Color(tint)
    const colors = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
      if (!finish.emissiveMap) {
        const scale = finish.map ? 1 / 142 : 1 / 92
        uv.setXY(
          i,
          (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)) * scale,
          (Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)) * scale,
        )
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i))
    if (!this.parts.has(finish)) this.parts.set(finish, [])
    this.parts.get(finish)!.push(g)
  }
  finish(root: THREE.Group, ignore = false) {
    for (const [material, parts] of this.parts) {
      const geometry = mergeGeometries(parts)
      const mesh = new THREE.Mesh(geometry, material)
      mesh.name = root.name + ' / ' + material.name
      mesh.castShadow = mesh.receiveShadow = true
      if (ignore) mesh.userData.ignorePick = true
      root.add(mesh)
      for (const part of parts) part.dispose()
    }
    this.parts.clear()
  }
}

function surfaceTextures() {
  let seed = 31
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function noise(coarse: boolean) {
    const data = new Uint8Array(128 * 128 * 4)
    for (let i = 0; i < data.length; i += 4) {
      const value = coarse ? 35 + Math.sqrt(rand()) * 212 : 150 + rand() * 105
      data.set([value, value, value, 255], i)
    }
    const tex = new THREE.DataTexture(data, 128, 128)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.needsUpdate = true
    return tex
  }
  // V runs from the rolled edge toward the center of the enamel reflector.
  const gradient = new Uint8Array(32 * 4)
  for (let i = 0; i < 32; i++) {
    const v = i / 31
    gradient.set([60 + 195 * v, 18 + 222 * v * v, 3 + 238 * v ** 3, 255], i * 4)
  }
  const glow = new THREE.DataTexture(gradient, 1, 32)
  glow.minFilter = glow.magFilter = THREE.LinearFilter
  glow.needsUpdate = true
  return { grain: noise(false), flecks: noise(true), glow }
}

export function createLeftDesk() {
  const group = new THREE.Group()
  group.name = 'Left desk'
  function prop(name: string, x: number, z: number) {
    const node = new THREE.Group()
    node.name = name
    node.position.set(x, 0, z)
    group.add(node)
    return node
  }
  const lamp = prop('Spring lamp', -685, -275)
  const mug = prop('Stoneware mug', -644, 130)
  const pad = prop('Arcade controller', -435, 265)
  const { grain, flecks, glow } = surfaceTextures()
  function material(
    name: string,
    roughness: number,
    metalness: number,
    extra: THREE.MeshStandardMaterialParameters = {},
  ) {
    return new THREE.MeshStandardMaterial({
      name,
      roughness,
      metalness,
      vertexColors: true,
      roughnessMap: grain,
      ...extra,
    })
  }
  const enamel = material('Powder coated steel', 0.39, 0.53)
  const metal = material('Machined hardware', 0.32, 0.81)
  const rubber = material('Rubber', 0.76, 0.035)
  const glaze = material('Glazed stoneware', 0.23, 0.12)
  const cork = material('Pressed cork', 0.96, 0, { map: flecks, bumpMap: flecks, bumpScale: 0.64 })
  const abs = material('Moulded ABS', 0.57, 0.025)
  const keys = material('Satin keys', 0.35, 0.06)
  const bulb = material('Lamp filament and reflector', 0.62, 0.09, {
    emissive: 0xffb260,
    emissiveIntensity: 2.25,
    emissiveMap: glow,
  })
  const black = 0x151619,
    charcoal = 0x252729,
    graphite = 0x373a3a
  const steel = 0x96938a,
    brass = 0xb28b59
  const frame = new Assembly(),
    cord = new Assembly()

  // Weighted, spun base. The brass pivot is captive between the two arm rails.
  frame.add(
    turned([
      [0, 0],
      [92, 0],
      [95, 2],
      [95, 5],
      [0, 5],
    ]),
    rubber,
    black,
  )
  frame.add(
    turned([
      [0, 4],
      [98, 4],
      [101, 6],
      [101, 12],
      [99, 15],
      [88, 20],
      [63, 23],
      [23, 25],
      [0, 25],
    ]),
    enamel,
    charcoal,
  )
  frame.add(bead(100, 1, 7), metal, steel)
  frame.add(
    turned([
      [0, 24],
      [25, 24],
      [27, 27],
      [27, 34],
      [19, 35],
      [17, 39],
      [17, 62],
      [0, 62],
    ]),
    enamel,
    graphite,
  )
  frame.add(bead(18, 1.8, 41), metal, brass)
  frame.add(
    turned(
      [
        [0, 24],
        [12, 24],
        [12, 27],
        [10, 29],
        [0, 29],
      ],
      24,
    ).translate(56, 0, 22),
    metal,
    steel,
  )
  frame.add(round(13, 10, 17, 2).rotateX(-0.22).translate(56, 30, 22), rubber, black)

  const start = new V(0, 65, 0),
    elbow = new V(-199, 409, 119)
  const opening = new V(117, 540, 185)
  const axis = new V(-148, 540, -90).normalize()
  const rotation = new THREE.Quaternion().setFromUnitVectors(up, axis)
  const atHead = (x: number, y: number, z: number) =>
    new V(x, y, z).applyQuaternion(rotation).add(opening)
  const end = atHead(-56, 144, 0)
  const front = new V(0, 0, 1)
  for (const [a, b] of [
    [start, elbow],
    [elbow, end],
  ]) {
    const dir = b.clone().sub(a).normalize()
    const side = dir.clone().cross(front).normalize()
    const depth = side.clone().cross(dir).normalize()
    const point = (u: number, across: number, z: number) =>
      a.clone().lerp(b, u).addScaledVector(side, across).addScaledVector(depth, z)
    for (const edge of [-1, 1]) {
      frame.add(along(point(0.02, edge * 11, 0), point(0.98, edge * 11, 0), 9, 18), enamel, charcoal)
      frame.add(along(point(0.05, edge * 11, 8.7), point(0.95, edge * 11, 8.7), 1), metal, graphite)
    }
    for (const u of [0.1, 0.6]) {
      frame.add(along(point(u, -11, 12), point(u, 11, 12), 3.5), metal, steel)
    }
    // A single bent spring wire and its tension hooks, not stacked rings.
    const spring = [point(0.1, 0, 13), point(0.15, 0, 17)]
    for (let j = 0; j <= 176; j++) {
      const angle = (TAU * j) / 8
      spring.push(point(0.16 + (0.26 * j) / 176, Math.sin(angle) * 5.5, 18 + 5.5 * Math.cos(angle)))
    }
    spring.push(point(0.44, 0, 17), point(0.6, 0, 13))
    frame.add(wire(spring, 1.55, 200, 5), metal, 0xb8a58b)
  }
  for (const pivot of [start, elbow, end]) {
    const ring = (r: number, depth: number, z: number, mat: Finish, tint: number) => {
      frame.add(
        new THREE.CylinderGeometry(r, r, depth, 24)
          .rotateX(Math.PI / 2)
          .translate(pivot.x, pivot.y, pivot.z + z),
        mat,
        tint,
      )
    }
    ring(21, 31, 0, enamel, charcoal)
    ring(16, 35, 0, metal, graphite)
    ring(10, 38, 0, metal, brass)
    ring(7, 42, 0, metal, steel)
    frame.add(
      new THREE.BoxGeometry(11, 2.8, 1).rotateZ(0.8).translate(pivot.x, pivot.y, pivot.z + 21),
      rubber,
      black,
    )
  }
  frame.add(along(end, atHead(-23, 144, 0), 11), metal, graphite)
  frame.add(along(end, atHead(-40, 144, 0), 14), enamel, charcoal)
  const lead = [
    new V(-14, 36, -8),
    new V(-101, 175, 0),
    new V(-236, 407, 87),
    new V(-205, 462, 108),
    end.clone().add(new V(-29, -13, -24)),
    atHead(-93, 206, -8),
    atHead(-58, 246, -4),
    atHead(-17, 238, 0),
    atHead(0, 210, 0),
  ]
  frame.add(wire(lead, 3.9, 118), rubber, black)

  frame.frame.makeRotationFromQuaternion(rotation).setPosition(opening)
  const shell: Profile = [
    [95, 0],
    [95, 5],
    [92, 19],
    [87, 35],
    [80, 51],
    [71, 66],
    [60, 79],
    [49, 88],
    [36, 95],
    [28, 98],
    [23, 100],
    [0, 100],
  ]
  frame.add(turned(shell, 64), enamel, charcoal)
  frame.add(bead(94.2, 2.5, 1.5, 64), enamel, graphite)
  frame.add(bead(91.5, 1.2, 1, 64), metal, brass)
  const inside: Profile = [
    [0, 96],
    [22, 96],
    [34, 91],
    [46, 84],
    [57, 76],
    [68, 63],
    [77, 49],
    [84, 33],
    [89, 18],
    [92, 4],
    [92, 0],
  ]
  const liner = turned(inside, 64)
  const uv = liner.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.7 - uv.getY(i) * 0.61)
  frame.add(liner, bulb, 0xffdcad)
  const globe = new THREE.SphereGeometry(35, 32, 20).translate(0, 32, 0)
  for (let i = 0; i < globe.attributes.uv.count; i++) globe.attributes.uv.setY(i, 1)
  frame.add(globe, bulb, 0xfff7ed)
  frame.add(
    turned([
      [0, 94],
      [29, 94],
      [34, 98],
      [34, 102],
      [31, 107],
      [31, 188],
      [29, 195],
      [24, 199],
      [9, 201],
      [8, 210],
      [0, 210],
    ]),
    enamel,
    charcoal,
  )
  frame.add(bead(31, 1, 157), metal, graphite)
  frame.add(bead(31, 1, 107), metal, steel)
  for (let i = 0; i < 18; i++) {
    const angle = (i * TAU) / 18
    frame.add(round(4.5, 17, 1.5, 0.7).translate(0, 144, 30.8).rotateY(angle), rubber, 0x090909)
  }
  frame.finish(lamp)
  cord.add(
    wire(
      [
        new V(-685, 10, -361),
        new V(-721, 4, -415),
        new V(-817, 4, -438),
        new V(-970, 4, -412),
        new V(-1250, 4, -428),
      ],
      3.7,
    ),
    rubber,
    black,
  )

  const cup = new Assembly()
  cup.add(
    turned(
      [
        [0, 0],
        [74, 0],
        [78, 1],
        [80, 4],
        [80, 11],
        [78, 14],
        [74, 15],
        [0, 15],
      ],
      64,
    ),
    cork,
    0x996640,
  )
  cup.add(bead(78, 0.75, 3, 64), cork, 0x533a27)
  cup.add(bead(68, 0.8, 15, 64), cork, 0x694227)
  cup.add(
    turned(
      [
        [0, 15],
        [43, 15],
        [47, 15],
        [49, 17],
        [49, 20],
        [52, 21],
        [55, 24],
        [56, 29],
        [56.5, 46],
        [57.5, 130],
        [57.5, 139],
        [57, 141],
        [55.5, 142.7],
        [54, 143],
        [52, 142.5],
        [51, 141],
        [50.5, 138],
        [50, 39],
        [48, 31],
        [43, 29],
        [0, 29],
      ],
      72,
    ),
    glaze,
    0x1a1a1b,
  )
  cup.add(bead(53.5, 0.7, 142.8, 64), glaze, 0x60432c)
  const grip: Point[] = [
    [-50, 117, 0],
    [-68, 120, 0],
    [-89, 115, 0],
    [-102, 98, 0],
    [-103, 80, 0],
    [-97, 63, 0],
    [-80, 46, 0],
    [-53, 40, 0],
  ]
  cup.add(
    wire(
      grip.map((v) => new V(...v)),
      8,
      36,
      12,
    ),
    glaze,
    0x19191a,
  )
  for (const y of [41, 117]) {
    cup.add(
      new THREE.SphereGeometry(10, 16, 10).scale(0.8, 1.2, 1).translate(-55, y, 0),
      glaze,
      0x1a1a1b,
    )
  }
  // The meniscus catches the light at the back of the cup.
  cup.add(
    turned(
      [
        [50.8, 134],
        [49.6, 132.6],
        [47, 132.1],
        [0, 132],
      ],
      64,
    ),
    glaze,
    0x241109,
  )
  cup.add(bead(49.3, 0.6, 132.8), glaze, 0x69381b)
  for (let i = 0; i < 24; i++) {
    const a = 1.8 + i * 0.053,
      r = 47 - 1.5 * Math.sin(i * 1.18)
    cup.add(
      new THREE.SphereGeometry(0.65 + 0.36 * Math.sin(i), 6, 4).translate(
        r * Math.cos(a),
        132.35,
        -r * Math.sin(a),
      ),
      glaze,
      0x875632,
    )
  }
  cup.finish(mug)
  mug.rotation.y = 0.16

  // The two ABS shells share a footprint and meet at a narrow shadow line.
  const controller = new Assembly()
  const outline = new THREE.Shape()
  outline.moveTo(-56, 41)
  outline.bezierCurveTo(-83, 41, -99, 25, -99, 0)
  outline.bezierCurveTo(-99, -28, -81, -46, -57, -46)
  outline.bezierCurveTo(-36, -46, -34, -31, 0, -31)
  outline.bezierCurveTo(34, -31, 36, -46, 57, -46)
  outline.bezierCurveTo(81, -46, 99, -28, 99, 0)
  outline.bezierCurveTo(99, 25, 83, 41, 56, 41)
  outline.closePath()
  function extrude(shape: THREE.Shape, elevation: number, height: number, fillet: number) {
    return new THREE.ExtrudeGeometry(shape, {
      curveSegments: 10,
      depth: height,
      bevelThickness: fillet,
      bevelSize: fillet,
      bevelSegments: 4,
    })
      .rotateX(-Math.PI / 2)
      .translate(0, elevation, 0)
  }
  const ivory = 0xe1d6ba
  controller.add(extrude(outline, 5.5, 5.7, 4.5), abs, 0xb8ae98)
  controller.add(extrude(outline, 12.2, 4, 2.4), rubber, 0x766e62)
  controller.add(extrude(outline, 17.2, 6, 4.5), abs, ivory)
  // Flat contact pads touch the desk even though the control surface is inclined.
  const tilt = 0.095
  for (const sign of [-1, 1]) {
    const x = 56 * sign
    for (const z of [32, -29]) {
      const h = 5 - Math.sin(tilt) * z
      controller.add(
        new THREE.CylinderGeometry(9, 8, h, 16).rotateX(-tilt).translate(x, 1.5 - h / 2, z),
        rubber,
        black,
      )
    }
    controller.add(round(40, 12, 10, 4).translate(x, 15, -43), abs, 0x847e78)
    controller.add(new THREE.CylinderGeometry(3.7, 3.7, 0.4, 12).translate(x, 1, 10), rubber, graphite)
  }
  const dpad = new THREE.Shape()
  const corners = [
    [-7, 20],
    [7, 20],
    [7, 7],
    [20, 7],
    [20, -7],
    [7, -7],
    [7, -20],
    [-7, -20],
    [-7, -7],
    [-20, -7],
    [-20, 7],
    [-7, 7],
  ]
  corners.forEach(([x, z], i) => (i ? dpad.lineTo(x, z) : dpad.moveTo(x, z)))
  dpad.closePath()
  controller.add(
    turned([
      [30, 27],
      [29, 28.4],
      [27, 28.8],
      [25, 28],
      [0, 28],
    ]).translate(-56, 0, 0),
    abs,
    0xcfc4af,
  )
  controller.add(extrude(dpad, 28.2, 0.8, 2.4).translate(-56, 0, 0), rubber, black)
  controller.add(extrude(dpad, 29.7, 5.8, 1.25).translate(-56, 0, 0), keys, 0x343338)
  controller.add(
    turned(
      [
        [4.7, 36.6],
        [4.5, 36.85],
        [0, 36.85],
      ],
      20,
    ).translate(-56, 0, 0),
    keys,
    0x222227,
  )
  const arrow = new THREE.Shape()
  arrow.moveTo(-3.2, 0)
  arrow.lineTo(0, 3.6)
  arrow.lineTo(3.2, 0)
  arrow.closePath()
  for (let i = 0; i < 4; i++) {
    controller.add(
      new THREE.ShapeGeometry(arrow)
        .rotateX(-Math.PI / 2)
        .translate(0, 36.8, -12)
        .rotateY((i * Math.PI) / 2)
        .translate(-56, 0, 0),
      keys,
      0x696766,
    )
  }
  controller.add(
    turned(
      [
        [37, 27],
        [36.5, 28],
        [35, 28.5],
        [32, 28],
        [0, 28],
      ],
      56,
    ).translate(56, 0, 0),
    abs,
    0x928d8c,
  )
  controller.add(bead(36.5, 0.65, 28).translate(56, 0, 0), abs, 0xa6a096)
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4
    const x = 56 + 19 * Math.cos(a),
      z = 19 * Math.sin(a)
    controller.add(
      turned(
        [
          [11.4, 27.9],
          [10.7, 28.7],
          [9.4, 29],
          [8.6, 28],
          [0, 28],
        ],
        24,
      ).translate(x, 0, z),
      rubber,
      0x383539,
    )
    controller.add(
      turned(
        [
          [8.8, 28],
          [8.8, 33.1],
          [8.4, 34.5],
          [7.3, 35.3],
          [5, 35.1],
          [0, 34.7],
        ],
        24,
      ).translate(x, 0, z),
      keys,
      i < 2 ? 0x545076 : 0xaaa3cb,
    )
  }
  for (const x of [-10, 10]) {
    controller.add(round(16, 1.6, 7.5, 0.7).rotateY(0.41).translate(x, 28, 8), abs, 0x8d8579)
    controller.add(round(13, 4.7, 4.8, 2.2).rotateY(0.41).translate(x, 30, 8), rubber, 0x414044)
  }
  for (let i = -2; i <= 2; i++) {
    controller.add(
      round(2.1, 0.6, 8, 0.25)
        .rotateY(0.47)
        .translate(i * 4.5, 27.8, -15),
      abs,
      0x857c6c,
    )
  }
  const boot = turned(
    [
      [0, 0],
      [6.5, 0],
      [6.5, 6],
      [5, 8],
      [4.6, 20],
      [0, 20],
    ],
    20,
  )
  controller.add(boot.rotateX(-Math.PI / 2).translate(0, 15, -41), rubber, charcoal)
  for (let i = 0; i < 4; i++) {
    controller.add(
      bead(4.9, 0.8, 0, 16)
        .rotateX(Math.PI / 2)
        .translate(0, 15, -51 - 2.5 * i),
      rubber,
      graphite,
    )
  }
  controller.finish(pad)
  pad.rotation.set(tilt, 0.35, 0, 'YXZ')
  pad.position.y = 3.5
  pad.updateMatrix()
  const plug = new V(0, 15, -60).applyMatrix4(pad.matrix)
  cord.add(
    wire(
      [
        plug,
        plug.clone().add(new V(-11, 0, -28)),
        new V(-495, 9, 129),
        new V(-526, 4, 78),
        new V(-590, 4, 30),
        new V(-721, 4, 44),
        new V(-785, 4, 20),
        new V(-865, 4, -87),
        new V(-970, 4, -119),
        new V(-1120, 4, -113),
      ],
      3.5,
      72,
    ),
    rubber,
    black,
  )
  cord.finish(group, true)

  return { group, lamp, bulb, pad, mug }
}
