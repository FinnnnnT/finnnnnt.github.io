import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Key = string | [string, number, number?]
const pitch = 25.5
const left = -11.6 * pitch
const deck = (z: number) => 18.5 - z * 0.058

export function createKeyboard(plastic: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group()
  group.name = '101-key keyboard and two-button mouse'
  const frame: THREE.BufferGeometry[] = []
  function solid(geometry: THREE.BufferGeometry, tint: number) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (geometry !== g) geometry.dispose()
    const { position: p, normal: n } = g.attributes
    const colors = new Float32Array(p.count * 3)
    const uv = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const light = tint * (0.7 + 0.3 * THREE.MathUtils.smoothstep(y, 1, 13))
      colors.set([light, light, light], i * 3)
      uv.set(
        [(Math.abs(n.getX(i)) > 0.8 ? -z : x) / 300, (Math.abs(n.getY(i)) > 0.8 ? -z : y) / 300],
        i * 2,
      )
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    frame.push(g)
  }
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const part = new THREE.Mesh(geometry, material)
    part.castShadow = part.receiveShadow = true
    group.add(part)
  }
  // A level underside, a dark joint and a wedge-shaped upper molding.
  solid(new RoundedBoxGeometry(622, 8, 203, 2, 3.8).translate(0, 4, 0), 0.71)
  solid(new RoundedBoxGeometry(624, 3, 204, 1, 1.3).translate(0, 7, 0), 0.18)
  const bezel = new RoundedBoxGeometry(630, 10.5, 210, 3, 4.5)
  const bp = bezel.attributes.position
  for (let i = 0; i < bp.count; i++) {
    bp.setY(i, 8 + (bp.getY(i) / 10.5 + 0.5) * (deck(bp.getZ(i)) - 8))
  }
  solid(bezel, 1)
  function plate(x: number, z: number, w: number, d: number, shade: number, elevation = 0) {
    const g = new RoundedBoxGeometry(w, 2, d, 1, 0.9)
    solid(g.rotateX(Math.atan(0.058)).translate(x, deck(z) - 0.33 + elevation, z), shade)
  }

  // One atlas covers all the caps. White gutters keep ink off the key skirts.
  const atlas = document.createElement('canvas')
  atlas.width = 2048
  atlas.height = 1024
  const pen = atlas.getContext('2d')!
  pen.fillStyle = 'white'
  pen.fillRect(0, 0, atlas.width, atlas.height)
  pen.fillStyle = '#2a2a2b'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  let count = 0
  const main = 0xeee9d9,
    gray = 0xbdbbb0
  function key(x: number, z: number, w: number, d: number, text: string, tint: number) {
    const cx = (count % 12) * 170 + 85,
      cy = Math.floor(count / 12) * 112 + 56
    count++
    const lines = text.split('\n')
    const size = lines.length > 1 ? 28 : text.length === 1 ? 48 : text.length <= 3 ? 37 : 29
    pen.font = `bold ${(size * (pitch - 8)) / (d - 8)}px Arial, sans-serif`
    for (let j = 0; j < lines.length; j++) {
      pen.save()
      pen.translate(cx, cy + (j - (lines.length - 1) / 2) * 33)
      pen.scale((1.54 * (d - 8)) / (w - 8), 1)
      pen.fillText(lines[j], 0, 0, (70 * (w - 8)) / (d - 8))
      pen.restore()
    }
    const color = new THREE.Color(tint)
    const tilt = z < -25 ? -0.052 : z < 20 ? -0.014 : 0.026
    const vertex = (u: number, y: number, v: number, shade: number) => {
      positions.push(x + u, deck(z + v) + y + tilt * v, z + v)
      colors.push(color.r * shade, color.g * shade, color.b * shade)
      uv.push((cx + (138 * u) / (w - 5)) / atlas.width, 1 - (cy + (90 * v) / (d - 5)) / atlas.height)
    }
    // Section through a sculpted key, from its shadowed skirt to the dished face.
    const start = positions.length / 3
    const stride = 14
    const profile = [
      [0.85, 0.4, 0.26],
      [0.85, 3.8, 0.59],
      [2.9, 13.8, 0.91],
      [3.5, 15.1, 0.99],
      [4.5, 15.5, 1],
    ]
    profile.forEach(([inset, h, shade], ring) => {
      const a = w / 2 - inset,
        b = d / 2 - inset,
        r = 1.65
      for (let corner = 0; corner < 4; corner++) {
        const signX = corner === 0 || corner === 3 ? -1 : 1
        const signZ = corner < 2 ? -1 : 1
        for (let j = 0; j < 3; j++) {
          const angle = ((2 * corner + j) * Math.PI) / 4 + Math.PI
          vertex(signX * (a - r) + r * Math.cos(angle), h, signZ * (b - r) + r * Math.sin(angle), shade)
        }
        if (corner % 2 === 0) {
          const dip = text === '' ? -0.5 : Math.min(1, ring / 3) * 0.75
          vertex(0, h - dip, signZ * b, shade)
        }
      }
      if (!ring) return
      for (let j = 0; j < stride; j++) {
        const a = start + ring * stride + j,
          b = start + ring * stride + ((j + 1) % stride)
        indices.push(a - stride, a, b, a - stride, b, b - stride)
      }
    })
    const center = positions.length / 3
    vertex(0, text === '' ? 16 : 14.55, 0, 1)
    for (let j = 0; j < stride; j++)
      indices.push(center, center - stride + ((j + 1) % stride), center - stride + j)
  }
  function row(offset: number, z: number, keys: Key[], shade?: number) {
    let x = left + offset * pitch
    for (const spec of keys) {
      const [label, width = 1, depth = 1] = typeof spec === 'string' ? [spec] : spec
      const tint = shade ?? (width > 1 && label !== '' ? gray : main)
      key(
        x + (width * pitch) / 2,
        z + ((depth - 1) * pitch) / 2,
        width * pitch,
        depth * pitch,
        label,
        tint,
      )
      x += width * pitch
    }
  }
  const nav = 15.6,
    pad = 19.2,
    first = -35,
    fn = -73
  function well(x: number, z: number, cols: number, rows = 1) {
    plate(
      left + (x + cols / 2) * pitch,
      z + ((rows - 1) * pitch) / 2,
      cols * pitch + 3,
      rows * pitch + 3,
      0.085,
    )
  }
  well(0, fn, 1)
  row(0, fn, ['Esc'], 0xe1773e)
  for (let bank = 0; bank < 3; bank++) {
    const x = 2 + 4.5 * bank
    well(x, fn, 4)
    row(
      x,
      fn,
      Array.from({ length: 4 }, (_, i) => 'F' + (bank * 4 + i + 1)),
      bank === 1 ? main : gray,
    )
  }
  well(0, first, 15, 5)
  row(0, first, [
    '~\n`',
    '!\n1',
    '@\n2',
    '#\n3',
    '$\n4',
    '%\n5',
    '^\n6',
    '&\n7',
    '*\n8',
    '(\n9',
    ')\n0',
    '_\n-',
    '+\n=',
    ['Backspace', 2],
  ])
  row(0, first + pitch, [['Tab', 1.5], ...'QWERTYUIOP', '{\n[', '}\n]', ['|\n\\', 1.5]])
  row(0, first + 2 * pitch, [['Caps Lock', 1.75], ...'ASDFGHJKL', ':\n;', '"\n\'', ['Enter', 2.25]])
  row(0, first + 3 * pitch, [['Shift', 2.25], ...'ZXCVBNM', '<\n,', '>\n.', '?\n/', ['Shift', 2.75]])
  row(0, first + 4 * pitch, [
    ['Ctrl', 1.75],
    ['Alt', 1.5],
    ['', 8.5],
    ['Alt', 1.5],
    ['Ctrl', 1.75],
  ])
  well(nav, fn, 3)
  row(nav, fn, ['Print\nScrn', 'Scroll\nLock', 'Pause'], gray)
  well(nav, first, 3, 2)
  row(nav, first, ['Ins', 'Home', 'PgUp'])
  row(nav, first + pitch, ['Del', 'End', 'PgDn'])
  well(nav + 1, first + 3 * pitch, 1)
  well(nav, first + 4 * pitch, 3)
  row(nav + 1, first + 3 * pitch, ['↑'], gray)
  row(nav, first + 4 * pitch, ['←', '↓', '→'], gray)
  well(pad, first, 4, 5)
  row(pad, first, ['Num\nLock', '/', '*', '−'], gray)
  row(pad, first + pitch, ['7', '8', '9', ['+', 1, 2]])
  row(pad, first + 2 * pitch, ['4', '5', '6'])
  row(pad, first + 3 * pitch, ['1', '2', '3', ['Enter', 1, 2]])
  row(pad, first + 4 * pitch, [['0', 2], '.'], main)
  const keyGeometry = new THREE.BufferGeometry()
  keyGeometry.setIndex(indices)
  keyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  keyGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  keyGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  keyGeometry.computeVertexNormals()
  const map = new THREE.CanvasTexture(atlas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  mesh(keyGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.54 }))

  const lampX = left + (pad + 1) * pitch
  for (let i = 0; i < 3; i++) {
    plate(lampX + i * pitch, fn, 10, 4.4, 0.08)
    plate(lampX + i * pitch, fn + 6, 13, 1.2, 0.45)
  }
  mesh(
    new THREE.BoxGeometry(7.7, 0.7, 2.6).rotateX(0.058).translate(lampX, deck(fn) + 0.9, fn),
    new THREE.MeshStandardMaterial({ color: 0x839449, emissive: 0xc2ed6d, emissiveIntensity: 1.1 }),
  )

  addMouse(solid)
  const material = plastic.clone()
  material.vertexColors = true
  mesh(mergeGeometries(frame), material)
  for (const geometry of frame) geometry.dispose()
  return group
}

function addMouse(solid: (g: THREE.BufferGeometry, tint: number) => void) {
  // Sweep a gently widening grip from the button tips to the palm rest.
  const px = 407,
    pz = 42
  const sections = [
    [-71, 17, 15],
    [-70, 29, 20],
    [-66, 36, 27],
    [-55, 40, 32],
    [-36, 42, 37],
    [-14, 43, 43],
    [0, 44, 46],
    [22, 45, 47],
    [44, 43, 43],
    [57, 39, 37],
    [65, 32, 29],
    [69, 24, 21],
    [71, 14, 15],
    [72, 0, 11],
  ]
  function shell(lo: number, hi: number, side: number, tint: number) {
    const xyz: number[] = [],
      ix: number[] = []
    const steps = side ? 9 : 18
    for (let i = lo; i <= hi; i++) {
      const [z, radius, height] = sections[i]
      for (let j = 0; j <= steps; j++) {
        const angle = (side ? (j / steps) * 0.5 + (side === 1 ? 0.5 : 0) : j / steps) * Math.PI
        const x = -Math.cos(angle) * (radius - Math.abs(side)) + side
        const arc = Math.pow(Math.sin(angle), 0.65)
        const y = 11 + (height - 11) * arc + (side ? 1.4 : 0)
        xyz.push(px + x, y, pz + z + (side ? -0.9 : 0))
        if (j && i > lo) {
          const n = xyz.length / 3 - 1,
            m = n - steps - 1
          ix.push(m - 1, n - 1, n, m - 1, n, m)
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    solid(g, tint)
  }
  // Follow the same footprint down to the table so the bottom shell clears
  // the corners of the grip. The thin inward step is the parting line.
  const outline = sections
    .map(([z, radius]) => [radius, z])
    .concat(
      sections
        .slice(0, -1)
        .reverse()
        .map(([z, radius]) => [-radius, z]),
    )
  function skirt(y0: number, scale0: number, y1: number, scale1: number, tint: number) {
    const points: number[] = [],
      faces: number[] = []
    const stride = outline.length
    outline.forEach(([x, z], i) => {
      points.push(px + x * scale0, y0, pz + z * scale0)
      const j = (i + 1) % stride
      faces.push(i, i + stride, j + stride, i, j + stride, j)
    })
    for (const [x, z] of outline) points.push(px + x * scale1, y1, pz + z * scale1)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    solid(g, tint)
  }
  skirt(0, 0.92, 3, 0.98, 0.48)
  skirt(3, 0.98, 8, 0.988, 0.76)
  skirt(8, 0.988, 9.6, 0.98, 0.14)
  skirt(9.6, 0.98, 11, 1, 0.84)
  shell(0, 5, 0, 0.18)
  shell(0, 5, -1, 0.93)
  shell(0, 5, 1, 0.93)
  shell(5, sections.length - 1, 0, 1)
  const cord = new THREE.CatmullRomCurve3(
    [
      [407, 16, -22],
      [410, 10, -49],
      [439, 3.6, -87],
      [465, 3.6, -145],
      [451, 3.6, -207],
      [396, 3.6, -258],
      [353, 3.6, -329],
      [338, 3.6, -479],
      [202, 4, -692],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  )
  solid(new THREE.TubeGeometry(cord, 80, 3.45, 8), 0.65)
  solid(new THREE.CylinderGeometry(4.6, 5.7, 17, 10).rotateX(-1.75).translate(px, 15, -33), 0.63)
}
