import * as T from 'three'

// Share the desk's photographed veneer and its matching height field. Keep
// neutral maps in place until they decode, including in reduced-motion mode.
export function timberStock(redraw: () => void) {
  const loader = new T.ImageLoader()
  function load(url: string) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 1
    const ctx = tile.getContext('2d')!
    ctx.fillStyle = '#bfa278'
    ctx.fillRect(0, 0, 1, 1)
    const t = new T.Texture(tile)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    t.needsUpdate = true
    loader.load(url, (image) => {
      // WebGL uses immutable storage. Release the 1px allocation before resizing.
      t.dispose()
      t.image = image
      t.needsUpdate = true
      redraw()
    })
    return t
  }
  const veneer = load('surface/wood.webp')
  veneer.colorSpace = T.SRGBColorSpace
  const relief = load('surface/wood-height.webp')
  return function timber(color: number, strength: number, roughness = 0.48, singe = false) {
    const m = new T.MeshStandardMaterial({
      color,
      roughness,
      map: veneer,
      bumpMap: relief,
      bumpScale: 0.029,
    })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.grain = { value: strength }
      shader.uniforms.singe = { value: Number(singe) }
      shader.vertexShader =
        'varying vec3 blank;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nblank=position;',
        )
      shader.fragmentShader =
        'uniform float grain,singe; varying vec3 blank;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
         float density=texture2D(map,vMapUv).g;
         diffuseColor.rgb *= max(.36,1.+grain*(density-.36));
         if(singe>0.) {
           // The thin front veneer shows scorching along the laser path.
           vec2 corner=abs(blank.xy)-43.;
           float edge=9.-length(max(corner,0.))-min(0.,max(corner.x,corner.y));
           vec2 center=vec2(clamp(floor((blank.x+blank.y)/56.+.5),-1.,1.)*28.);
           float opening=length(blank.xy-center)-12.2;
           float distanceToCut=blank.z>0.?min(edge,opening):edge;
           float heat=exp(-max(0., distanceToCut) * (.85+1.2*density));
           diffuseColor.rgb *= 1.-heat * vec3(.35,.58,.74);
         }
      `,
        )
    }
    return m
  }
}
