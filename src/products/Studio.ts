import * as T from 'three'

// Keep the long strip lights in the reflections. Ambient light from the black
// curtains is much lower than the key, so glass, polish and rubber stay distinct.
export function lightTent(renderer: T.WebGLRenderer) {
  const room = new T.Scene()
  room.background = new T.Color(0x2b2e34)
  const sheet = new T.PlaneGeometry()
  const panels: T.ShaderMaterial[] = []
  function panel(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    power: number,
    tint = 0xffffff,
  ) {
    const mat = new T.ShaderMaterial({
      uniforms: { light: { value: new T.Color(tint).multiplyScalar(power) } },
      vertexShader: `varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform vec3 light;
        void main(){
          vec2 d = (v-vec2(.55,.67))*vec2(1.1,1.8);
          gl_FragColor = vec4(light*(.12+.88*exp(-2.5*dot(d,d))),1.);
        }`,
    })
    panels.push(mat)
    const m = new T.Mesh(sheet, mat)
    m.scale.set(width, height, 1)
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  panel(-3.4, 4.5, 3.4, 6.8, 2.1, 7.5, 0xfff4e7)
  panel(-3.4, 2.7, 5, 6.1, 0.24, 5.1)
  panel(4.4, 1.45, 4, 1.4, 5.3, 3.7, 0xe3efff)
  panel(4.4, 0.8, -3.5, 1.25, 6, 9, 0xdbeaff)
  panel(-3.6, 0.4, -4.2, 1.1, 5, 4.1)
  panel(5, -1, 0.55, 5, 2.6, 1.35, 0xeaf0ff)
  panel(-5, -1.5, -0.5, 5, 2.5, 1.14)
  panel(0, 5, -1, 5, 3, 1.1)
  panel(0, -4, 0, 10, 8, 0.28)
  panel(-0.8, 1.55, -5.3, 7, 1.75, 3.2)
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(room, 0.01, 0.1, 15, { size: 128 })
  sheet.dispose()
  panels.forEach((p) => p.dispose())
  pmrem.dispose()
  return env
}

export function backdrop(warm: boolean) {
  const paper = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { warm: { value: Number(warm) } },
      depthWrite: false,
      vertexShader: `varying vec2 p;
        void main(){
          p = position.xy;
          gl_Position = vec4(p, 1., 1.);
        }`,
      fragmentShader: `varying vec2 p;
        uniform float warm;
        void main(){
          vec2 d = p - vec2(-.32,.18);
          float halo = .8 * exp(-1.65 * dot(d,d));
          float floorLight = exp(-9. * pow(abs(p.y + .49),2.)) * exp(-.66*p.x*p.x);
          vec3 tone = mix(vec3(.86,.92,1.09), vec3(1.11,1.,.88),warm);
          vec3 c = (.008 + halo * .074 + floorLight * .052) * tone;
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  paper.frustumCulled = false
  paper.renderOrder = -10
  return paper
}

// Orthographic height map viewed from beneath the product. Three blur radii
// preserve crisp contact at the feet while diffusing the shade cast by the body.
// The map rotates with the spindle. Capture just once, even while dragging.
export function contactShadow(subject: T.Group) {
  const sampler = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }
  const plate = new T.WebGLRenderTarget(256, 256, sampler)
  const eye = new T.OrthographicCamera(-1.45, 1.45, 1.45, -1.45, 0.01, 2.2)
  eye.up.set(0, 0, 1)
  const height = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float h;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        h = max(0., -p.z - .02);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying float h;
      void main(){
        gl_FragColor = vec4(exp(-h * vec3(22., 4., 1.1)),1.);
      }`,
  })
  const square = new T.PlaneGeometry(2, 2)
  const blur = new T.ShaderMaterial({
    uniforms: { image: { value: plate.texture }, axis: { value: new T.Vector2() } },
    vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 v;
      uniform sampler2D image;
      uniform vec2 axis;
      void main(){
        vec3 result = vec3(0.);
        vec3 weight = vec3(0.);
        for(int i=-6; i<=6; i++){
          float t=float(i);
          float w=exp(-.12*t*t);
          vec2 d = axis*t;
          result += w * vec3(texture2D(image,v+d*.8).r, textureLod(image,v+d*2.6,1.55).g, textureLod(image,v+d*7.,2.95).b);
          weight += w;
        }
        gl_FragColor = vec4(result/weight,1.);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const temp = new T.WebGLRenderTarget(256, 256, { depthBuffer: false, ...sampler })
  const pass = new T.Mesh(square, blur)
  pass.frustumCulled = false
  const ground = new T.Mesh(
    new T.PlaneGeometry(2.9, 2.9).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { image: { value: plate.texture } },
      vertexShader: `varying vec2 v;
      void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
      uniform sampler2D image;
      void main(){
        vec3 ambient = texture2D(image,v).rgb;
        float shade = dot(ambient,vec3(.72,.57,.55));
        gl_FragColor = vec4(0.,0.,0.,1.-exp(-2.1*shade));
      }`,
    }),
  )
  ground.renderOrder = -1
  const capture = new T.Scene()
  capture.background = new T.Color(0)
  capture.overrideMaterial = height
  const bounds = new T.Box3()
  let ready = false
  function update(r: T.WebGLRenderer, yaw: number) {
    ground.rotation.y = yaw
    if (ready) return
    const parent = subject.parent!
    subject.rotation.y = 0
    capture.add(subject)
    const bottom = bounds.setFromObject(subject, true).min.y
    ground.position.y = bottom - 0.0005
    eye.position.set(0, bottom - 0.02, 0)
    eye.lookAt(0, 0, 0)
    try {
      r.setRenderTarget(plate)
      r.render(capture, eye)
      blur.uniforms.axis.value.set(1 / 256, 0)
      r.setRenderTarget(temp)
      r.render(pass, eye)
      blur.uniforms.axis.value.set(0, 1 / 256)
      blur.uniforms.image.value = temp.texture
      r.setRenderTarget(plate)
      r.render(pass, eye)
      ready = true
    } finally {
      square.dispose()
      temp.dispose()
      height.dispose()
      blur.dispose()
      subject.rotation.y = yaw
      parent.add(subject)
    }
  }
  return { ground, update, dispose: () => plate.dispose() }
}
