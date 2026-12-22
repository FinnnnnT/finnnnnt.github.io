import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI
const pageSize = 768
type Region = [number, number, number, number]
type Surface = THREE.MeshStandardMaterial | THREE.MeshBasicMaterial
const titles = ['FIELD NOTES', 'INDUSTRIAL DESIGN', 'LIGHT', 'FORM', 'MATERIALS', 'TYPOGRAPHY', 'PLAY']

// A single print sheet for the sketchbook and seven cloth bindings.
function drawnSheets() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pageSize * 2
  const c = canvas.getContext('2d')!
  let seed = 424
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296

  function line(shape: string, w = 2, opacity = 0.8) {
    const path = new Path2D(shape)
    c.save()
    c.lineWidth = w
    c.globalAlpha = opacity
    c.stroke(path)
    c.globalAlpha *= 0.32
    c.translate(rand() * 4 - 2, rand() * 3 - 2)
    c.stroke(path)
    c.restore()
  }
  function circle(x: number, y: number, r: number, ry = r, weight = 2) {
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, pi * 2)
    c.lineWidth = weight
    c.stroke()
  }
  function lettering(label: string, x: number, y: number, size = 18) {
    c.font = 'italic ' + size + 'px Georgia, serif'
    c.fillText(label, x, y)
  }
  function hatch(x: number, y: number, n: number, length: number) {
    for (let i = 0; i < n; i++) {
      const start = x + i * 5
      line('M' + start + ' ' + (y - rand() * 3) + 'l-12 ' + (length + rand() * 4), 1.25, 0.5)
    }
  }
  function controller() {
    c.save()
    c.translate(348, 300)
    c.rotate(-0.23)
    c.scale(1, 0.84)
    line('M-325 0H335 M-172 -170V218 M173 -180V206 M-310 -128H313 M-307 133H310', 1.5, 0.36)
    line(
      'M-160 -128H160C308 -130 366 50 241 117C159 164 115 82 40 87L-40 87C-150 88 -166 182 -260 104C-351 11 -283 -134 -160 -128Z',
      3.8,
    )
    line(
      'M-300 15C-298 98 -222 194 -115 136Q-4 83 102 129C205 199 324 107 301 -14 M-280 -56Q-246 -111 -184 -116H154Q230 -116 257 -80',
    )
    line(
      'M-235 -111L-225 -142H-96L-77 -132 M80 -128L95 -142H227L235 -109 M-55 25l18 -13q14 -5 12 7l-20 16q-19 6 -10 -10M3 25l18 -13q14 -5 12 7l-20 16q-19 6 -10 -10',
    )
    circle(-171, 4, 97, 99, 1)
    line('M-193 -75h43v53h55v46h-55v53h-43v-53h-54v-46h54z M-247 24l7 10h44v43l7 8h45V34h53v-51', 3.4)
    circle(-171, 2, 13)
    circle(173, 3, 104, 107, 2)
    for (const [x, y] of [
      [125, 3],
      [172, -50],
      [222, 2],
      [170, 55],
    ]) {
      circle(x, y, 24, 24, 3)
      circle(x - 2, y - 5, 21)
    }
    hatch(-215, 132, 15, 16)
    hatch(137, 131, 17, 16)
    c.restore()
    line('M95 355L54 486H174 M552 235L615 110H719 M447 424l25 70h148 M41 634H708', 1.35)
    lettering('button travel', 617, 101)
    lettering('grip', 63, 479)
    lettering('parting line', 485, 487)
    line(
      'M75 634C85 564 158 570 190 579L562 579Q656 570 673 634Q670 671 577 663L157 664Q78 674 75 634Z M143 576v-19h42v20 M525 579v-20h62v20 M78 620H673',
      3.2,
    )
    hatch(108, 641, 42, 19)
    lettering('B   /   side elevation', 78, 701, 20)
  }
  function cameraStudy() {
    line('M39 438H734 M445 64V729 M61 252H708 M80 186V667 M673 192V659', 1.6, 0.48)
    line(
      'M80 272Q80 246 117 246L650 246Q676 246 676 266V595Q676 615 655 615H111Q80 615 80 592Z M80 329H674 M79 595H294M589 594H679',
      3.3,
    )
    line(
      'M121 241V210H217V243M266 244V221H319V244 M388 246V204H502V242 M543 275H639V311H543Z M560 278V310',
      2.5,
    )
    for (const r of [147, 137, 121, 118, 98, 76, 71, 52]) circle(445, 453, r)
    for (let i = 0; i < 96; i++) {
      const a = (pi * i) / 48
      const x = Math.sin(a),
        y = Math.cos(a)
      line('M' + (445 + 122 * x) + ' ' + (453 + 122 * y) + 'l' + x * 11 + ' ' + y * 11, 1)
    }
    hatch(129, 347, 26, 226)
    line('M153 238L104 150H193 M490 491l98 155h126', 1.4)
    lettering('dial', 128, 139)
    lettering('50 mm', 620, 635)
  }
  function forms() {
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(365, 181 + i * 219)
      c.rotate(-0.14 * i - 0.05)
      const r = 79 - i * 10
      circle(-168, 4, r, r, 2.5)
      circle(174, 4, r, r, 2.5)
      line('M-287 4H300 M-168 -112V107 M174 -112V113', 1.3, 0.44)
      line('M-168 ' + (4 - r) + 'H174 M-168 ' + (4 + r) + 'H174', 3)
      line('M-190 -12h15v-22h20v22h19V9h-19v21h-20V9h-15Z')
      for (let k = 0; k < i + 2; k++) circle(144 + k * 18, 16 - (k % 2) * 25, 8)
      hatch(-135, r - 12, 35, 15)
      c.restore()
    }
  }

  const origins = [
    [0, 0],
    [768, 0],
    [0, 768],
  ]
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(...(origins[i] as [number, number]))
    c.beginPath()
    c.rect(0, 0, 768, 768)
    c.clip()
    const tone = c.createLinearGradient(0, 0, 768, 0)
    tone.addColorStop(0, '#ad9476')
    tone.addColorStop(0.06, '#f6ebd5')
    tone.addColorStop(0.92, '#f4e9d2')
    tone.addColorStop(1, '#e0cbb1')
    c.fillStyle = tone
    c.fillRect(0, 0, 768, 768)
    c.fillStyle = 'rgba(53,31,20,.095)'
    for (let k = 0; k < 12000; k++) c.fillRect(rand() * 768, rand() * 768, 1.8, 1.1)
    c.strokeStyle = '#423e36'
    c.fillStyle = '#3c352d'
    c.lineJoin = 'round'
    c.font = '600 20px monospace'
    c.fillText(['FT    /    INPUT STUDY', 'FT    /    FORM VARIATIONS', 'FT    /    OPTICS'][i], 57, 58)
    c.fillText('0' + (i + 1), 674, 58)
    const draw = [controller, forms, cameraStudy][i]
    draw()
    c.restore()
  }

  titles.forEach((title, i) => {
    const y = 768 + i * 106
    c.fillStyle = ['#514232', '#7b5b44', '#3d4547', '#8d5940', '#635744', '#353e45', '#603c2d'][i]
    c.fillRect(768, y, 768, 106)
    c.fillStyle = '#dab482'
    for (const x of [799, 809, 1406, 1503]) c.fillRect(x, y + 12, 3, 82)
    c.font = i % 2 ? 'bold 38px Georgia' : 'bold 35px Arial'
    c.fillText(title, 854, y + 67)
    c.font = '32px Georgia'
    c.fillText('0' + (i + 1), 1437, y + 65)
  })
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function materials() {
  const grain = new Uint8Array(128 * 128 * 4)
  let seed = 7394
  for (let i = 0; i < grain.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const n = 146 + Math.floor((seed / 4294967296) * 109)
    grain.set([n, n, n, 255], i)
  }
  const noise = new THREE.DataTexture(grain, 128, 128)
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping
  noise.generateMipmaps = true
  noise.magFilter = THREE.LinearFilter
  noise.minFilter = THREE.LinearMipmapLinearFilter
  noise.needsUpdate = true

  const cloth = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    map: noise,
    bumpMap: noise,
    bumpScale: 0.62,
  })
  const nickel = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.54, roughness: 0.29 })
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.095 })
  const ink = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, map: drawnSheets() })
  return { cloth, nickel, glass, ink }
}
type Finishes = ReturnType<typeof materials>

class Parts {
  frame = new THREE.Matrix4()
  byMaterial = new Map<Surface, THREE.BufferGeometry[]>()
  add(g: THREE.BufferGeometry, material: Surface, color: number, uv?: Region) {
    const p = g.attributes.position
    const n = g.attributes.normal
    const coords = g.attributes.uv
    const tint = new THREE.Color(color)
    const colors = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      tint.toArray(colors, i * 3)
      if (uv) {
        const [left, top, width, height] = uv
        coords.setXY(
          i,
          (left + width * coords.getX(i)) / 1536,
          1 - (top + height * (1 - coords.getY(i))) / 1536,
        )
      } else if (material.map) {
        coords.setXY(
          i,
          (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)) / 96,
          (Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)) / 96,
        )
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (g.index === null) g.setIndex(Array.from({ length: p.count }, (_, i) => i))
    if (!this.byMaterial.has(material)) this.byMaterial.set(material, [])
    this.byMaterial.get(material)!.push(g.applyMatrix4(this.frame))
  }
  box(
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z: number,
    material: Surface,
    color: number,
  ) {
    const geo = r ? new RoundedBoxGeometry(w, h, d, r > 4 ? 2 : 1, r) : new THREE.BoxGeometry(w, h, d)
    this.add(geo.translate(x, y, z), material, color)
  }
  place(x: number, y: number, z: number, tilt: number, yaw: number) {
    this.frame.makeRotationFromEuler(new THREE.Euler(0, yaw, tilt, 'YXZ')).setPosition(x, y, z)
  }
  finish(parent: THREE.Group) {
    for (const [mat, geometries] of this.byMaterial) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), mat)
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
      geometries.forEach((g) => g.dispose())
    }
    this.byMaterial.clear()
  }
}

// The turnings are cross sections of the bezel, lens barrel and winding knobs.
function turning(profile: number[][], count = 48) {
  return new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    count,
  )
}
function knurl(radius: number, height: number, teeth: number) {
  const g = new THREE.CylinderGeometry(radius, radius, height, teeth * 2, 1, true)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const k = (i % (teeth * 2 + 1)) % 2 ? 1 - 1 / radius : 1
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k)
  }
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  g.dispose()
  return flat
}
function rangefinder(parent: THREE.Group, { nickel, cloth, glass }: Finishes) {
  const p = new Parts()
  const silver = 0xe7dfcf,
    alloy = 0xa79f91,
    black = 0x171818,
    steel = 0x57544f
  p.box(156, 9, 55, 4, 0, 4.5, 0, nickel, alloy)
  p.box(155, 68, 55, 9, 0, 39, 0, cloth, black)
  p.box(156.5, 2, 55.5, 0.85, 0, 70, 0, nickel, steel)
  p.box(157, 24, 56, 4.5, 0, 82.5, 0, nickel, silver)
  p.box(58, 21, 55, 3, 17, 89, 0, nickel, silver)
  p.box(24, 3, 25, 1, 9, 100, 0, nickel, steel)
  p.box(19, 3, 26, 0.55, 9, 101, 0, nickel, black)
  for (const x of [-2, 20]) p.box(5, 4, 26, 0.7, x, 102, 0, nickel, silver)
  for (const [x, z, r] of [
    [-53, -2, 14],
    [56, -5, 13],
    [-26, 10, 8],
  ]) {
    p.add(
      turning(
        [
          [0, 94],
          [r - 1, 94],
          [r, 95],
          [r, 96],
          [r - 1.2, 96],
          [r - 1.2, 103],
          [r, 103],
          [r - 0.8, 104],
          [r - 3, 104],
          [r - 3.6, 103],
          [0, 103],
        ],
        32,
      ).translate(x, 0, z),
      nickel,
      alloy,
    )
    p.add(knurl(r, 7, 30).translate(x, 99.5, z), nickel, silver)
    p.add(
      new THREE.CylinderGeometry(r * 0.6, r * 0.65, 2, 24).translate(x, 104, z),
      nickel,
      x === -26 ? 0xb65537 : steel,
    )
  }
  // Viewfinder and rangefinder windows.
  for (const [x, w] of [
    [54, 28],
    [-2, 18],
  ]) {
    p.box(w + 3, 18, 2, 0.8, x, 82, 28.5, nickel, alloy)
    p.box(w, 15.2, 1.5, 0.6, x, 82, 29.5, nickel, 0x12110e)
    p.box(w - 5, 11, 1.5, 0.6, x, 82, 30, glass, 0x11232b)
    p.box(w - 9, 1.4, 0.3, 0, x - 1.2, 85, 30.9, glass, 0x728c98)
  }
  for (const s of [-1, 1]) {
    p.box(8, 9, 10, 1.7, 77.5 * s, 63, 0, nickel, alloy)
    p.add(
      new THREE.TorusGeometry(6.7, 1.4, 6, 20).rotateY(0.8 * s).translate(78 * s, 56, 1),
      nickel,
      silver,
    )
    p.add(
      new THREE.CylinderGeometry(2, 2, 1.5, 16).rotateX(pi / 2).translate(s * 70, 75, 28),
      nickel,
      steel,
    )
    p.box(2.9, 0.7, 0.5, 0, s * 70, 75, 28.8, nickel, black)
  }
  p.add(
    new THREE.CylinderGeometry(5.2, 5.2, 2, 24).rotateX(pi / 2).translate(-32, 81, 28.5),
    nickel,
    0xb8472e,
  )
  p.box(18, 2.5, 0.6, 0, -51, 82, 28, nickel, steel)
  const lens = (g: THREE.BufferGeometry, color: number, mat = nickel) =>
    p.add(g.rotateX(pi / 2).translate(11, 38.5, 0), mat, color)
  lens(
    turning([
      [0, 25],
      [35, 25],
      [36, 28],
      [36, 30],
      [33, 31],
      [33, 34],
      [35, 35],
      [35, 37],
      [31, 38],
      [30, 45],
      [27, 46],
      [27, 60],
      [30, 61],
      [30, 63],
      [28, 64],
      [28, 69],
      [26.5, 71],
      [25, 71],
      [24.5, 68],
      [0, 68],
    ]),
    alloy,
  )
  lens(knurl(34, 6, 66).translate(0, 41, 0), steel)
  lens(knurl(31.8, 13, 72).translate(0, 53.5, 0), 0x22201f)
  for (const z of [31, 45, 60, 65, 70]) {
    const r = z === 31 ? 34 : z === 45 ? 32 : z === 60 ? 31 : 27.5
    lens(
      new THREE.TorusGeometry(r, 0.9, 6, 48).rotateX(pi / 2).translate(0, z, 0),
      z === 65 ? black : silver,
    )
  }
  lens(
    turning([
      [26, 68],
      [25, 70],
      [21, 70],
      [20, 68],
      [18, 68],
      [17, 66],
      [0, 66],
    ]),
    black,
  )
  lens(
    turning([
      [20, 66],
      [18, 68.6],
      [14, 70],
      [8, 71],
      [0, 71.4],
    ]),
    0x142830,
    glass,
  )
  lens(
    turning([
      [9, 71],
      [7, 71.8],
      [0, 72],
    ]),
    0x080d13,
    glass,
  )
  // Small reflections on the coated front element.
  for (const [x, y, z, w, h, color] of [
    [4, 47, 70.4, 5, 2, 0xb0c5ce],
    [7, 51, 69.4, 2, 1, 0xeac196],
    [20, 30, 70, 3, 1, 0x4c707d],
  ]) {
    p.add(
      new THREE.SphereGeometry(1, 10, 6).scale(w, h, 0.5).rotateZ(0.53).translate(x, y, z),
      glass,
      color,
    )
  }
  for (let i = 0; i < 32; i++) {
    p.add(
      new THREE.BoxGeometry(0.8, i % 4 ? 1.55 : 3, 0.25)
        .translate(0, 23, 70.12)
        .rotateZ((pi * i) / 16)
        .translate(11, 38.5, 0),
      nickel,
      alloy,
    )
  }
  p.finish(parent)
}

function library(parent: THREE.Group, { cloth, ink }: Finishes) {
  const p = new Parts()
  function volume(i: number, width: number, height: number, depth: number, color: number) {
    const front = depth / 2
    p.box(width - 6, height - 6, depth - 9, 1.5, 0, 0, -0.5, cloth, 0xcaba9f)
    for (const s of [-1, 1]) {
      p.box(width, 3.4, depth, 1.2, 0, (s * (height - 3.4)) / 2, 0, cloth, color)
      p.box(width - 7, 1.2, depth - 7, 0, 0, s * (height / 2 - 3.8), -0.2, cloth, 0x7d674c)
    }
    p.box(width, height, 11, 4.2, 0, 0, front - 4, cloth, color)
    // A shallow camber across the cloth spine catches the light on either seam.
    const spine = new THREE.PlaneGeometry(width - 6, height - 6, 1, 10)
    const pts = spine.attributes.position
    for (let j = 0; j < pts.count; j++)
      pts.setZ(j, front + 1.7 + 1.85 * Math.cos((pi * pts.getY(j)) / height))
    spine.computeVertexNormals()
    p.add(spine, ink, 0xffffff, [770, 770 + i * 106, 764, 102])
    for (let k = 0; k < 4; k++) {
      const x = (k < 2 ? -1 : 1) * (width / 2 - 10 - 3 * (k % 2))
      p.box(1, height - 4, 3, 0.5, x, 0, front + 1, cloth, color)
    }
    for (let i = 1; i < 8; i++) {
      const y = (i / 8 - 0.5) * (height - 7)
      p.box(width - 5.5, 0.5, depth - 13, 0, 0, y, 0, cloth, 0xa69376)
    }
  }
  p.place(472, 22, -26, 0, -0.1)
  volume(0, 242, 44, 165, 0x514232)
  p.place(478, 63, -30, 0, -0.19)
  volume(1, 228, 38, 153, 0x7b5b44)
  let left = 532
  for (const [j, [w, h, d, z, lean, color]] of [
    [42, 292, 215, -293, -0.085, 0x3d4547],
    [32, 339, 228, -295, -0.048, 0x8d5940],
    [46, 304, 221, -284, -0.02, 0x635744],
    [49, 331, 226, -298, 0, 0x353e45],
    [40, 310, 211, -292, 0, 0x603c2d],
  ].entries()) {
    const center = left + w / 2 + (Math.sin(lean) * h) / 2
    p.place(center, (Math.cos(lean) * h) / 2 - (Math.sin(lean) * w) / 2, z, -pi / 2 - lean, -0.06)
    volume(2 + j, h, w, d, color)
    left += w + 2
  }
  p.finish(parent)
}

function sketchbook(book: THREE.Group, cover: THREE.Group, { cloth, ink, nickel }: Finishes) {
  const p = new Parts()
  p.box(230, 4, 260, 2, 0, 2, 0, cloth, 0x392e24)
  for (let i = 0; i < 6; i++) {
    p.box(
      223 - (i % 2),
      2,
      252 + Math.sin(i * 2),
      0.8,
      -0.35 * i,
      5 + i * 1.8,
      0,
      cloth,
      i % 2 ? 0xdac29d : 0xf1debc,
    )
  }
  p.box(8, 18, 260, 3, -112, 9, 0, cloth, 0x44352a)
  p.add(
    new THREE.PlaneGeometry(216, 250).rotateX(-pi / 2).translate(0.5, 15.12, 0),
    ink,
    0xffffff,
    [1, 769, 766, 766],
  )
  p.box(11, 1.2, 30, 0.5, 65, 8, 134, cloth, 0xa45635)
  p.finish(book)
  cover.position.set(-111, 17.8, 0)
  book.add(cover)
  p.box(226, 4, 260, 1.8, 113, 0, 0, cloth, 0x4c3b2c)
  p.box(218, 1, 252, 0.45, 113, 2.3, 0, cloth, 0xe0caaa)
  p.add(
    new THREE.PlaneGeometry(217, 251).rotateX(-pi / 2).translate(113, 2.9, 0),
    ink,
    0xffffff,
    [1, 1, 766, 766],
  )
  p.add(
    new THREE.PlaneGeometry(217, 251)
      .rotateX(-pi / 2)
      .rotateZ(pi)
      .translate(113, -2.1, 0),
    ink,
    0xffffff,
    [769, 1, 766, 766],
  )
  for (let i = 0; i < 8; i++) {
    p.add(
      new THREE.CylinderGeometry(3.4, 3.4, 14, 12).rotateX(pi / 2).translate(0, 0, 30 * i - 105),
      nickel,
      0x887458,
    )
  }
  p.finish(cover)
}

// Keep the contact patches on their supporting surfaces when a prop lifts.
function contacts(group: THREE.Group, camera: THREE.Group, book: THREE.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  c.filter = 'blur(7px)'
  c.fillStyle = '#000'
  c.fillRect(16, 16, 96, 96)
  const map = new THREE.CanvasTexture(canvas)
  const footprint = (w: number, d: number, x: number, y: number, z: number, yaw: number) =>
    new THREE.PlaneGeometry(w * 1.36, d * 1.36)
      .rotateX(-pi / 2)
      .rotateY(yaw)
      .translate(x, y + 0.32, z)
  const shadow = (g: THREE.BufferGeometry, strength: number, lifting?: THREE.Group) => {
    const mat = new THREE.MeshBasicMaterial({
      map,
      depthWrite: false,
      transparent: true,
      opacity: strength,
    })
    const mesh = new THREE.Mesh(g, mat)
    mesh.userData.ignorePick = true
    mesh.raycast = () => {}
    if (lifting) {
      const origin = lifting.position.clone()
      mesh.onBeforeRender = () => {
        mat.opacity =
          strength * (1 - THREE.MathUtils.smoothstep(lifting.position.distanceTo(origin), 0, 65))
      }
    }
    group.add(mesh)
  }
  const fixed = [
    footprint(245, 168, 472, 0, -26, -0.1),
    footprint(225, 225, 641, 0, -293, -0.06),
    footprint(205, 118, 478, 44, -30, -0.19),
  ]
  shadow(mergeGeometries(fixed), 0.85)
  fixed.forEach((g) => g.dispose())
  shadow(footprint(164, 66, 479, 82, -30, -0.16), 0.94, camera)
  shadow(footprint(233, 262, 540, 0, 200, -0.08), 0.84, book)
}

export function createRightDesk() {
  const group = new THREE.Group()
  const camera = new THREE.Group()
  const book = new THREE.Group()
  const cover = new THREE.Group()
  group.name = 'Reference library'
  camera.name = 'Rangefinder'
  book.name = 'Design sketchbook'
  cover.name = 'Sketchbook hinge'
  camera.position.set(479, 82, -30)
  camera.rotation.y = -0.16
  book.position.set(540, 0, 200)
  book.rotation.y = -0.08
  group.add(camera, book)
  const finishes = materials()
  library(group, finishes)
  rangefinder(camera, finishes)
  sketchbook(book, cover, finishes)
  contacts(group, camera, book)
  return { group, camera, book, cover }
}
