import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Loop = THREE.Vector2[]

// All profiles run anticlockwise, with the same vertex count at each bevel step.
function rect(x: number, y: number, w: number, h: number, radius: number): Loop {
  const points: Loop = []
  const r = Math.min(radius, w / 2 - 0.01, h / 2 - 0.01)
  for (let c = 0; c < 4; c++) {
    const cx = x + (c === 0 || c === 3 ? 1 : -1) * (w / 2 - r)
    const cy = y + (c < 2 ? 1 : -1) * (h / 2 - r)
    for (let i = 0; i <= 4; i++) {
      const a = ((c + i / 4) * Math.PI) / 2
      points.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
    }
  }
  return points
}

export function createBaseUnit(plastic: THREE.MeshStandardMaterial): THREE.Group {
  const unit = new THREE.Group()
  unit.name = 'FT desktop • disk drive'
  const parts: THREE.BufferGeometry[] = []

  // Integrated occlusion on the lower lip, inside the drive and behind the vents.
  // Project the grain at the same physical scale on horizontal and vertical faces.
  function add(source: THREE.BufferGeometry, tint: number) {
    const g = source.index ? source.toNonIndexed() : source
    if (source !== g) source.dispose()
    if (!g.attributes.normal) g.computeVertexNormals()
    const { position: p, normal: n } = g.attributes
    const colors = new Float32Array(p.count * 3)
    const uv = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const shade = tint * (0.75 + 0.25 * THREE.MathUtils.smoothstep(y, -46, 4))
      colors.set([shade, shade, shade], i * 3)
      const side = Math.abs(n.getX(i)) > 0.8
      const top = Math.abs(n.getY(i)) > 0.8
      uv.set([(side ? -z : x) / 300, (top ? -z : y) / 300], i * 2)
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    parts.push(g)
  }

  function slab(
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    front: number,
    tint: number,
  ) {
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)
    add(g.translate(x, y, front - d / 2), tint)
  }

  function face(loop: Loop, z: number, tint: number, holes: Loop[] = []) {
    const shape = new THREE.Shape(loop)
    shape.holes = holes.map((h) => new THREE.Path(h))
    add(new THREE.ShapeGeometry(shape).translate(0, 0, z), tint)
  }

  function band(a: Loop, z1: number, b: Loop, z2: number, tint: number, inset = true) {
    const coords: number[] = []
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      const u = inset ? i : j,
        v = inset ? j : i
      coords.push(
        a[u].x,
        a[u].y,
        z1,
        a[v].x,
        a[v].y,
        z1,
        b[v].x,
        b[v].y,
        z2,
        a[u].x,
        a[u].y,
        z1,
        b[v].x,
        b[v].y,
        z2,
        b[u].x,
        b[u].y,
        z2,
      )
    }
    add(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(coords, 3)),
      tint,
    )
  }

  // Powder-coated shell behind a removable injection-molded front.
  slab(631, 92, 433, 5, 0, 2.5, -32, 0.94)
  slab(626, 87, 5, 1, 0, 2.5, -29, 0.16)
  slab(613, 8, 414, 3, 0, -45, -14, 0.035)
  const rim = (r: number) => rect(0, 2.5, 623 + r * 2, 83 + r * 2, 2.5 + r)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 12,
      b = ((i + 1) * Math.PI) / 12
    band(rim(5 * Math.sin(a)), 5 * Math.cos(a) - 5, rim(5 * Math.sin(b)), 5 * Math.cos(b) - 5, 1, false)
  }
  band(rim(5), -5, rim(5), -29, 0.97, false)
  band(rim(5), -29, rim(3), -31, 0.7, false)
  const cuts: Loop[] = []
  for (let i = 0; i < 8; i++) {
    const y = 18.4 - i * 7.15
    const lip = rect(-247.5, y, 89, 5.6, 1.4)
    const slot = rect(-247.5, y, 87, 3.85, 0.6)
    cuts.push(lip)
    band(lip, 0, slot, -1, 0.9)
    band(slot, -1, slot, -4, 0.15)
    band(slot, -4, slot, -12, 0.035)
  }
  slab(94, 61, 2, 0, -247.5, -6, -12, 0.009)
  for (const x of [-272, -247.5, -223]) slab(1.8, 57, 6, 0, x, -6, -6, 0.09)

  // The drive tray sits inside a stepped aperture, with a recessed thumb scoop.
  const bay = rect(204.6, 3, 176.2, 49, 2.2)
  const bayEdge = rect(204.6, 3, 174, 47, 1.3)
  cuts.push(bay)
  face(rim(0), 0, 1, cuts)
  band(bay, 0, bayEdge, -1.25, 0.88)
  band(bayEdge, -1.25, bayEdge, -16, 0.12)
  face(bayEdge, -16, 0.014)
  const tray = rect(204.6, 3, 168.5, 40.7, 1.25)
  const traySide = rect(204.6, 3, 171, 43.2, 2.2)
  band(tray, -2, traySide, -3.25, 0.88, false)
  band(traySide, -3.25, traySide, -16, 0.21, false)

  function mouth(inset: number): Loop {
    const a = inset
    return [
      [129 + a, 5.5 + a],
      [183 + a, 5.5 + a],
      [183 + a, -7 + a],
      [235 - a, -7 + a],
      [235 - a, 5.5 + a],
      [282 - a, 5.5 + a],
      [282 - a, 20 - a],
      [186 + a, 20 - a],
      [184 + a, 17 - a],
      [129 + a, 17 - a],
    ].map(([x, y]) => new THREE.Vector2(x, y))
  }
  const key = rect(258.5, -5.6, 29, 12.5, 2.3)
  const keyInset = rect(258.5, -5.6, 27.5, 11, 1.6)
  face(tray, -2, 0.92, [mouth(0), key])
  band(mouth(0), -2, mouth(1), -3.25, 0.78)
  band(mouth(1), -3.25, mouth(1), -13, 0.17)
  face(mouth(1), -13, 0.018)
  slab(151, 10, 2, 0, 205.5, 11.5, -8.5, 0.032)
  slab(94, 2.6, 3, 0, 234, 17.65, -5, 0.31)
  const scoop = new THREE.PlaneGeometry(49.8, 15.2).rotateX(-0.74).translate(209, -0.6, -8.38)
  add(scoop, 0.48)
  band(key, -2, keyInset, -2.8, 0.77)
  band(keyInset, -2.8, keyInset, -10, 0.075)
  slab(24, 7.7, 9, 1.45, 258.5, -5.6, -0.2, 0.93)
  slab(9.5, 3.2, 1, 0.48, 157, -7, -1.9, 0.035)
  face(rect(157, -7, 7, 1.5, 0.55), -1.85, 0.18)
  face(rect(117.4, 35.15, 1.7, 16.8, 0.35), 0.025, 0.085)
  face(rect(117.4, -30, 1.7, 18.6, 0.35), 0.025, 0.085)

  // Screen-printed monogram matches the two paths in ft.svg.
  const print = (points: number[][]) =>
    face(
      points.map(([x, y]) => new THREE.Vector2(-172 + x * 0.62, 11 - y * 0.62)),
      0.04,
      0.19,
    )
  print([
    [9, 7],
    [30, 7],
    [28, 14],
    [16, 14],
    [15, 18],
    [26, 18],
    [24, 25],
    [13, 25],
    [10, 35],
    [2, 35],
  ])
  print([
    [32, 7],
    [52, 7],
    [50, 14],
    [44, 14],
    [38, 35],
    [29, 35],
    [35, 14],
    [30, 14],
  ])

  const material = plastic.clone()
  material.vertexColors = true
  const shell = new THREE.Mesh(mergeGeometries(parts), material)
  for (const g of parts) g.dispose()
  shell.castShadow = shell.receiveShadow = true
  unit.add(shell)
  return unit
}
