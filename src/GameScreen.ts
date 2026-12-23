import * as T from 'three'

// Match the CRT's barrel distortion in Monitor.ts when routing touch or mouse input.
export function gameScreen(face: T.Mesh) {
  let lastRevision = -1
  let texture: T.CanvasTexture | undefined
  function reset() {
    texture?.dispose()
    texture = undefined
    lastRevision = -1
  }
  function update(playing: boolean) {
    if (!playing) {
      if (texture) reset()
      return
    }
    if (!texture || !texture.image.isConnected) {
      reset()
      const cabinet = document.querySelector<HTMLCanvasElement>('.ft-arcade')
      if (!cabinet) return
      texture = new T.CanvasTexture(cabinet)
      texture.colorSpace = T.SRGBColorSpace
      texture.generateMipmaps = false
      texture.minFilter = T.LinearFilter
    }
    const revision = (texture.image as HTMLCanvasElement & { arcadeRevision?: number }).arcadeRevision
    if (revision === undefined || revision !== lastRevision) {
      texture.needsUpdate = true
      lastRevision = revision ?? -1
    }
    return texture
  }
  function input(e: PointerEvent, ray: T.Raycaster) {
    if (!texture || !e.isPrimary) return
    const game = texture.image as HTMLCanvasElement
    const hit = ray.intersectObject(face, false)[0]?.uv
    if (!hit && (e.type === 'pointerdown' || e.type === 'pointermove')) return
    const uv = (hit ?? new T.Vector2()).addScalar(-0.5)
    uv.multiplyScalar(1 + 0.055 * uv.lengthSq()).addScalar(0.5)
    const { left, top, width, height } = game.getBoundingClientRect()
    game.dispatchEvent(
      new PointerEvent(e.type, {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        isPrimary: true,
        button: e.button,
        buttons: e.buttons,
        clientX: left + uv.x * width,
        clientY: top + (1 - uv.y) * height,
      }),
    )
  }
  return { update, input, reset }
}
