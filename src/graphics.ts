import roster from '../assets/fighters/index.json'
import { details, telegraphs } from './details'
import { elevation, fixtureSpot, objects, entrances, type Wall } from './corridor'
import { clamp } from './fight'

// Only the URLs are eager. The stream decides when to download and decode each sheet.
const art = import.meta.glob<string>(['/assets/art/**/*.webp', '/assets/fighters/*.webp'], {
  eager: true,
  query: '?url',
  import: 'default',
})

const vertex = `#version 300 es
in vec3 origin;
in vec3 across;
in vec3 down;
in vec4 tile;
in vec4 bounds;
in vec3 angles;
uniform bool rig;
// The figure's height as a share of its cell: 1 on the standard cell, less on a wide one.
uniform float stature;
in vec4 tint;
in vec2 light;
out float cloth;
uniform vec4 eye;
uniform vec4 projection;
out vec2 uv;
out vec4 color;
out float flash;
out vec3 world;
out vec3 side;
void main(){
  float u=float(gl_VertexID&1);
  int joint=gl_VertexID/2;
  // Rig rows at the sole, hips, shoulders and crown of the figure.
  float v=rig ? 1.-stature*(joint==0 ? 0. : joint==1 ? .45 : joint==2 ? .77 : 1.) : float(joint);
  u=clamp(u,bounds.x,bounds.z);
  v=clamp(v,bounds.y,bounds.w);
  vec3 position=origin+across*u+down*v;
  if(rig){
    // Root at the sole. Each joint inherits its parent's rotation.
    vec3 bend=vec3(angles.x,angles.x+angles.y,angles.x+angles.y+angles.z);
    vec3 lengths=clamp(1.-v-stature*vec3(0.,.45,.77),vec3(0.),stature*vec3(.45,.32,.23));
    position+=across*dot(sin(bend),lengths)+down*dot(1.-cos(bend),lengths);
  }
  vec2 p = position.xz-eye.xy;
  float dist = dot(p,eye.zw);
  float x = dot(p,vec2(-eye.w,eye.z));
  gl_Position=vec4(x*projection.x, (position.y-1.42)*projection.y,0.,dist);
  gl_Position.xy+=projection.zw*dist;
  uv=tile.xy+tile.zw*vec2(u,v);
  color=tint;
  flash=light.x;
  cloth=light.y;
  world=position;
  side=normalize(across);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 color;
in float flash;
in float cloth;
in vec3 world;
in vec3 side;
uniform sampler2D art;
uniform sampler2D tiles;
uniform vec3 grade;
uniform sampler2D relief;
// 1 relief-mapped wall, 2 painted actor, 3 normal-mapped actor.
uniform int surface;
uniform vec4 eye;
uniform vec4 lamps[4];
uniform vec3 hues[4];
uniform float panel;
uniform float reflection;
out vec4 pixel;
void main(){
  vec2 st=uv;
  float a=color.a;
  if(reflection>0.){
    float wet=texture(tiles,world.xz*.24).g;
    float wave=sin(world.y*297.+wet*14.);
    st+=(surface>=2 ? vec2(.9,1.7)/vec2(textureSize(art,0)) : vec2(.002,.005))*wave*reflection;
    a*=smoothstep(-1.48,0.,world.y)*clamp(wet*2.1-.23,.03,.64);
  }
  vec4 sampleColor=texture(art,st);
  if(surface>=2 && cloth>0.){
    // Keep ink, skin and bright details. Recolour the shadowed midtones only.
    float luma=dot(sampleColor.rgb,vec3(.3,.59,.11));
    float mask=clamp(min(luma*12.-.55,2.7-luma*5.),0.,1.);
    mask*=clamp(1.42-12.*(sampleColor.r-sampleColor.b),0.,1.);
    vec3 dye=cloth<1.5 ? vec3(.57,1.18,1.54) :
             cloth<2.5 ? vec3(1.62,.77,.74) : vec3(1.27,1.34,.76);
    sampleColor.rgb=mix(sampleColor.rgb,dye*luma,mask*.86);
  }
  vec3 rgb=sampleColor.rgb*color.rgb+vec3(flash)*sampleColor.a;
  if(surface==1 && reflection==0.) {
    vec2 slope=texture(relief,st).rg*2.-1.;
    vec3 normal=normalize(vec3(slope, .65));
    for(int i=0;i<4;i++){
      vec3 ray=lamps[i].xyz-world;
      float energy=lamps[i].w*max(dot(normal,normalize(ray)),0.)/(1.+.63*dot(ray,ray));
      rgb+=hues[i]*energy*(.16*sampleColor.a+rgb);
    }
  } else if(surface==3 && reflection==0. && sampleColor.a>.02 && color.r>0.){
    vec3 tn=texture(relief,st).rgb*2.-1.;
    vec3 toward=vec3(-eye.z,0.,-eye.w);
    vec3 normal=normalize(tn.x*side+vec3(0.,tn.y,0.)+tn.z*toward);
    vec3 diffuse=vec3(0.),rim=vec3(0.);
    for(int i=0;i<4;i++){
      vec3 ray=lamps[i].xyz-world;
      float energy=lamps[i].w/(1.+.33*dot(ray,ray));
      float facing=dot(normal,normalize(ray));
      diffuse+=hues[i]*energy*max(facing,0.);
      // Light that grazes the turning edge of a form, where the normal leaves the camera.
      rim+=hues[i]*energy*pow(1.-max(tn.z,0.),2.)*smoothstep(-.15,.55,facing);
    }
    rgb=rgb*(.78+.8*diffuse)+rim*.62*sampleColor.a;
  } else if(surface==2 && reflection==0. && sampleColor.a>.02 && color.r>0.){
    // Look outward along the painted silhouette, never into another cel.
    vec2 px=2.6/vec2(textureSize(art,0));
    float l=texture(art,st-px).a;
    float r=texture(art,st+vec2(px.x,-px.y)).a;
    vec2 edge=max(vec2(0.),sampleColor.a-vec2(l,r));
    vec3 spill=vec3(0.);
    for(int i=0;i<4;i++){
      vec3 ray=lamps[i].xyz-world;
      float side=clamp(.5+.2*ray.x,0.,1.);
      spill+=hues[i]*lamps[i].w*(.075*sampleColor.a+.86*mix(edge.x,edge.y,side))/(1.+.33*dot(ray,ray));
    }
    rgb+=spill;
  }
  if(flash<0.){
    float scan=.69+.31*cos(world.y*212.);
    if(flash< -1.5){
      float tone=dot(sampleColor.rgb,vec3(.4,.46,.14));
      rgb=(color.rgb*(tone*1.4+.09*sampleColor.a)+vec3(.58)*smoothstep(.47,.79,tone)*sampleColor.a)*scan;
    }else rgb=color.rgb*sampleColor.a*scan;
  }
  rgb*=grade;
  if(panel>0.){
    float ink=step(.34*sampleColor.a,dot(rgb,vec3(.25,.63,.12)));
    rgb=mix(rgb,vec3(1.,.91,.72)*ink*sampleColor.a,panel);
  }
  rgb=mix(rgb,vec3(.21,.39,.4)*sampleColor.a,smoothstep(6.,26.,1./gl_FragCoord.w));
  pixel=vec4(rgb,sampleColor.a)*a;
}`

// Post passes draw one screen-covering triangle from gl_VertexID alone.
const screen = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
// Dual-filter bloom: a 5-tap box going down, a 8-tap tent coming back up.
const down = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D source;
uniform vec2 texel;
uniform float threshold;
out vec4 pixel;
void main(){
  vec3 c=texture(source,uv).rgb*4.;
  c+=texture(source,uv+texel*vec2(-1.,-1.)).rgb+texture(source,uv+texel*vec2(1.,-1.)).rgb;
  c+=texture(source,uv+texel*vec2(-1.,1.)).rgb+texture(source,uv+texel*vec2(1.,1.)).rgb;
  c*=.125;
  if(threshold>0.){
    // Stacked additive glows can run far past white. Cap them so one blast never floods the frame.
    c=min(c,vec3(1.8));
    float peak=max(c.r,max(c.g,c.b));
    float knee=clamp(peak-threshold+.25,0.,.5);
    c*=max(knee*knee*2.,peak-threshold)/max(peak,1e-4);
  }
  pixel=vec4(c,1.);
}`
const up = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D source;
uniform vec2 texel;
out vec4 pixel;
void main(){
  vec3 c=texture(source,uv+texel*vec2(-2.,0.)).rgb+texture(source,uv+texel*vec2(2.,0.)).rgb;
  c+=texture(source,uv+texel*vec2(0.,-2.)).rgb+texture(source,uv+texel*vec2(0.,2.)).rgb;
  c+=2.*(texture(source,uv+texel*vec2(-1.,-1.)).rgb+texture(source,uv+texel*vec2(1.,-1.)).rgb);
  c+=2.*(texture(source,uv+texel*vec2(-1.,1.)).rgb+texture(source,uv+texel*vec2(1.,1.)).rgb);
  pixel=vec4(c/12.,1.);
}`
const composite = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D scene;
uniform sampler2D bloom;
uniform float strength;
uniform float blur;
uniform float split;
uniform float grain;
uniform float seed;
uniform vec2 focus;
uniform vec3 shadow;
uniform vec3 gain;
uniform float dark;
out vec4 pixel;
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
void main(){
  vec2 ray=uv-focus;
  vec3 c=vec3(0.);
  if(blur==0. && split==0.) c=texture(scene,uv).rgb;
  // Zoom smear toward the blow. Off-axis channels split apart along the same ray.
  else if(blur==0.) c=vec3(texture(scene,uv+ray*split).r,texture(scene,uv).g,texture(scene,uv-ray*split).b);
  else for(int i=0;i<8;i++){
    float s=1.-blur*float(i)*.011;
    vec2 at=focus+ray*s;
    c+=.125*vec3(texture(scene,at+ray*split).r,texture(scene,at).g,texture(scene,at-ray*split).b);
  }
  // A blackout drops the lit scene. What still glows past it is what blooms.
  c=c*(1.-dark)+texture(bloom,uv).rgb*strength*(1.-dark*.6);
  // Tint the shadows toward the district light and scale the highlights.
  float luma=dot(c,vec3(.3,.59,.11));
  c=c*gain+shadow*(1.-smoothstep(0.,.45,luma));
  // Soft shoulder above .82 keeps blown glows from banding into flat white.
  vec3 over=max(c-.82,0.);
  c=min(c,.82)+.18*(1.-exp(-over/.18));
  // Film grain lives in the midtones: clean blacks, clean highlights.
  float mid=clamp(dot(c,vec3(.3,.59,.11)),0.,1.);
  c+=(noise(uv*913.+seed)-.5)*grain*(.2+3.2*mid*(1.-mid));
  pixel=vec4(c,1.);
}`

type Rect = [number, number, number, number]
export type Region = Rect & { bounds?: Rect }
export type Cast = keyof typeof roster
export const casts = Object.keys(roster) as Cast[]

// World size of a sheet's cell relative to the standard one. Armed sheets widen the cell for reach
// while the figure keeps its height.
export const cellScale = (name: string) => (name in roster ? roster[name as Cast].cell / 460 : 1)
// Each frame keeps its whole square cell as the quad, so pivots and rig joints share one space.
// The vertex shader clips to the figure's bounds, so the empty margins cost no fragment work.
export function castFrames(name: Cast) {
  const { w, h, cell, frames } = roster[name]
  const regions: Record<string, Region> = {}
  for (const [frame, [l, t, width, height, x, y]] of Object.entries(frames)) {
    const uv: Region = [(x - l) / w, (y - t) / h, cell / w, cell / h]
    uv.bounds = [(l - 2) / cell, (t - 2) / cell, (l + width + 2) / cell, (t + height + 2) / cell]
    regions[frame] = uv
  }
  return regions
}
const full: Region = [0, 0, 1, 1]
export function cell(i: number, cols: number, rows: number): Region {
  return [((i % cols) + 0.002) / cols, (Math.floor(i / cols) + 0.002) / rows, 0.996 / cols, 0.996 / rows]
}
type Point = readonly [number, number, number]
export type Ink = readonly [number, number, number]
const white: Ink = [1, 1, 1]
const hero = ['hero', 'hero-n'] as const
const core = ['props', 'ground', 'wall', 'wreck', 'drops', 'gore', 'fx', 'arms', 'cctv', 'decals'] as const
export type Texture =
  | (typeof core)[number]
  | Wall
  | 'rooms'
  | 'night'
  | 'inferno'
  | 'city'
  | Cast
  | 'furniture'
  | 'glow'
  | 'white'
  | 'spark'
  | 'impact'
  | 'cables'
  | 'details'
  | 'telegraphs'
  | 'sweep'
type Asset = Texture | `normal/${Wall}` | `${Cast}-n`
// Touch screens draw fighters near half the shipped size, and have the least texture memory.
const compactCast = matchMedia('(pointer:coarse)').matches
// A boss's look teaches his fight, so he waits far longer for his own sheet than the crew do.
const patience = (name: Asset) => (['collector', 'butcher', 'baksu', 'warden'].includes(name) ? 8000 : 1500)
export type Post = {
  bloom: number
  // Radial smear and channel split toward `focus`, a world point.
  blur: number
  split: number
  focus: Point
  grain: number
  shadow: Ink
  gain: Ink
  // 0 lit to 1 blackout.
  dark: number
}
type Target = { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }
const stride = 26
function paint(name: Texture) {
  const c = document.createElement('canvas')
  c.width = c.height = name === 'cables' ? 1024 : name === 'white' ? 2 : 256
  const p = c.getContext('2d')!
  p.fillStyle = 'white'
  if (name === 'white') p.fillRect(0, 0, 2, 2)
  if (name === 'glow') {
    const g = p.createRadialGradient(128, 128, 0, 128, 128, 127)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.25, '#ffffff99')
    g.addColorStop(0.6, '#ffffff25')
    g.addColorStop(1, '#ffffff00')
    p.fillStyle = g
    p.fillRect(0, 0, 256, 256)
  }
  if (name === 'spark') {
    p.beginPath()
    p.moveTo(0, 128)
    p.lineTo(186, 1)
    p.lineTo(255, 127)
    p.lineTo(159, 205)
    p.fill()
  }
  if (name === 'sweep') {
    p.translate(128, 128)
    for (let j = 0; j < 13; j++) {
      const radius = 97 + ((j * 17) % 27)
      p.strokeStyle = j % 3 ? '#ffffff7f' : 'white'
      p.lineWidth = j === 0 ? 6 : 1.4
      p.beginPath()
      p.arc(0, 0, radius, -1.65 + (j % 5) * 0.2, 0.75 - (j % 4) * 0.16)
      p.stroke()
    }
  }
  if (name === 'impact') {
    p.translate(128, 128)
    for (let j = 0; j < 31; j++) {
      p.rotate(2.4)
      p.beginPath()
      p.moveTo(4, -2 - (j % 5))
      p.lineTo(38 + ((j * 73) % 90), 0)
      p.lineTo(12, 1 + (j % 7))
      p.fill()
    }
  }
  if (name === 'cables') {
    p.strokeStyle = '#05090c'
    for (let j = 0; j < 10; j++) {
      p.lineWidth = j % 3 === 0 ? 17 : 6
      p.beginPath()
      p.moveTo(-10, 0)
      p.quadraticCurveTo(420 + j * 24, 210 + ((j * 339) % 1250), 1034, 0)
      p.stroke()
    }
  }
  return c
}

// World-space quads share one streaming buffer. Only texture and blend changes split a batch.
export class Graphics {
  private gl: WebGL2RenderingContext
  private uniforms: Record<
    | 'eye'
    | 'projection'
    | 'grade'
    | 'reflection'
    | 'rig'
    | 'hues'
    | 'lamps'
    | 'surface'
    | 'stature'
    | 'panel',
    WebGLUniformLocation | null
  >
  private data = new Float32Array(stride * 512)
  private used = 0
  private textures = new Map<Asset, WebGLTexture>()
  private wanted = new Set<Asset>()
  private pending = new Set<Asset>()
  private uploaded = 0
  private nextFrame?: Promise<void>
  private missing = new Set<Asset>()
  unavailable(name: Cast) {
    return this.missing.has(name)
  }
  private radius = 0
  private center = NaN
  private seed = NaN
  private cast = 0
  private rig = false
  private quality = 1
  private pressure = 0
  private texture?: Texture
  private add = false
  private reflected = 0
  private canvas: HTMLCanvasElement
  private cameraX = 0
  private cameraZ = 0
  private halfSlope = 0
  private program: WebGLProgram
  private passes: Record<'down' | 'up' | 'composite', { program: WebGLProgram; loc: (name: string) => WebGLUniformLocation | null }>
  private screenVAO: WebGLVertexArrayObject
  private hdr: boolean
  private targets: Target[] = []
  private frame = 0
  angle = 0
  scale = 1
  aspect = 1
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      antialias: false,
      powerPreference: 'high-performance',
    })
    if (!gl) throw Error('WebGL 2 unavailable')
    this.gl = gl
    // Packed float targets let additive glows exceed white and feed the bloom at 32 bits a pixel.
    this.hdr = !!gl.getExtension('EXT_color_buffer_float')
    const build = (vs: string, fs: string) => {
      const program = gl.createProgram()!
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const shader = gl.createShader(type)!
        gl.shaderSource(shader, src)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)!)
        gl.attachShader(program, shader)
        gl.deleteShader(shader)
      }
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
      // Avoid repeated driver lookups in the bloom chain.
      const locations: Record<string, WebGLUniformLocation | null> = {}
      const loc = (name: string) => {
        if (!(name in locations)) locations[name] = gl.getUniformLocation(program, name)
        return locations[name]
      }
      return { program, loc }
    }
    this.passes = { down: build(screen, down), up: build(screen, up), composite: build(screen, composite) }
    for (const { program, loc } of Object.values(this.passes)) {
      gl.useProgram(program)
      gl.uniform1i(loc('source'), 3)
      gl.uniform1i(loc('scene'), 3)
      gl.uniform1i(loc('bloom'), 4)
    }
    this.screenVAO = gl.createVertexArray()!
    const program = (this.program = build(vertex, fragment).program)
    gl.useProgram(program)
    const loc = (name: string) => gl.getUniformLocation(program, name)
    this.uniforms = {
      rig: loc('rig'),
      hues: loc('hues[0]'),
      lamps: loc('lamps[0]'),
      surface: loc('surface'),
      stature: loc('stature'),
      panel: loc('panel'),
      eye: loc('eye'),
      projection: loc('projection'),
      grade: loc('grade'),
      reflection: loc('reflection'),
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.STREAM_DRAW)
    for (const [name, size, start] of [
      ['origin', 3, 0],
      ['across', 3, 3],
      ['down', 3, 6],
      ['tile', 4, 9],
      ['tint', 4, 13],
      ['light', 2, 17],
      ['angles', 3, 19],
      ['bounds', 4, 22],
    ] as const) {
      const location = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, start * 4)
      gl.vertexAttribDivisor(location, 1)
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.enable(gl.BLEND)
    // Textures are premultiplied (via createImageBitmap).
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0.02, 0.036, 0.043, 1)
    gl.uniform1i(gl.getUniformLocation(program, 'tiles'), 1)
    gl.uniform1i(loc('relief'), 2)
    for (const name of ['white', 'impact', 'cables', 'sweep'] as const) this.upload(name, paint(name))
    const glow = paint('glow'),
      spark = paint('spark'),
      props = details()
    this.upload('glow', glow)
    this.upload('spark', spark)
    this.upload('details', props)
    this.upload('telegraphs', telegraphs(glow, spark, props))
  }
  async load() {
    await Promise.all([...core, ...hero].map((name) => this.fetch(name)))
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.textures.get('ground')!)
    gl.activeTexture(gl.TEXTURE0)
  }
  get streaming() {
    return this.pending.size > 0
  }
  has(name: Texture) {
    return this.textures.has(name)
  }
  // `cast` is a bitmask over `casts`: the generated sheets on screen or due within a wave.
  stream(center: number, radius: number, seed: number, worn: boolean, cast: number) {
    if (
      cast === this.cast &&
      radius === this.radius &&
      center === this.center &&
      seed === this.seed &&
      worn === this.wanted.has('hero-worn')
    )
      return
    this.radius = radius
    this.center = center
    this.seed = seed
    this.cast = cast
    const prior = this.wanted
    const next = (this.wanted = new Set<Asset>())
    for (let i = center - radius; i <= center + radius + 1; i++) {
      const wall = elevation(i, seed)
      if (entrances[wall]) next.add('rooms')
      if (wall === 'transit') next.add('city')
      const spot = fixtureSpot(wall, i, seed)
      if (spot && objects[spot[1]][0] !== 'wreck') next.add(objects[spot[1]][0])
      if (wall !== 'wall') next.add(wall)
      next.add(`normal/${wall}`)
    }
    // The hero's sheet stays resident; his battered one joins once he is likely to need it.
    // Generated foe sheets follow the lineup.
    for (const name of hero) next.add(name)
    if (worn) next.add('hero-worn').add('hero-worn-n')
    casts.forEach((name, i) => {
      if (!(cast & (1 << i))) return
      next.add(name)
      next.add(`${name}-n`)
    })
    for (const key of prior)
      if (!next.has(key)) {
        const tex = this.textures.get(key)
        if (tex) this.gl.deleteTexture(tex)
        this.missing.delete(key)
        this.textures.delete(key)
        this.texture = undefined
      }
    for (const key of next)
      if (!this.pending.has(key) && !this.textures.has(key) && !this.missing.has(key))
        void this.fetch(key, true).catch(() => console.warn('Unavailable artwork', key))
  }
  private async fetch(name: Asset, stream = false) {
    this.pending.add(name)
    // A stalled connection must not put the whole simulation behind a network timeout.
    // Keep fetching so a stand-in can hand back to the painted actor mid-wave.
    const late = stream && name in roster
      ? setTimeout(() => {
          if (this.wanted.has(name)) this.missing.add(name)
        }, patience(name))
      : undefined
    try {
      for (let attempt = 0; ; attempt++) {
        if (stream && !this.wanted.has(name)) return
        // On a bad response or corrupt decode, try the other independently packed size.
        const half = compactCast !== (attempt === 1)
        const url = name in roster
          ? art[`/assets/fighters/${name}${half ? '-half' : ''}.webp`]
          : art[`/assets/${name.endsWith('-n') ? 'fighters' : 'art'}/${name}.webp`]
        let img: ImageBitmap
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
          if (!response.ok) throw Error('Artwork HTTP ' + response.status)
          // Upload as ImageBitmap, never <img>: Chrome re-decodes <img> in texImage2D (40-80 ms stall),
          // and bitmaps ignore WebGL's unpack premultiply flag.
          img = await createImageBitmap(await response.blob(), { premultiplyAlpha: 'premultiply' })
        } catch (error) {
          if (attempt === 2) {
            if (stream && this.wanted.has(name)) this.missing.add(name)
            throw error
          }
          await new Promise((done) => setTimeout(done, attempt ? 600 : 120))
          continue
        }
        try {
          if (stream) {
            // Pace coincident decodes, including mip generation. A large atlas gets
            // a frame to itself. This must also drain while a replay is paused.
            const pixels = img.width * img.height
            while (this.nextFrame && this.uploaded + pixels > 2 ** 21) {
              await this.nextFrame
            }
            if (!this.wanted.has(name)) return
            this.uploaded += pixels
            this.nextFrame ??= new Promise((done) => {
              requestAnimationFrame(() => {
                this.uploaded = 0
                this.nextFrame = undefined
                done()
              })
            })
          }
          this.upload(name, img)
          this.missing.delete(name)
        } finally {
          img.close()
        }
        return
      }
    } finally {
      clearTimeout(late)
      this.pending.delete(name)
    }
  }
  private upload(name: Asset, img: TexImageSource) {
    this.texture = undefined
    const gl = this.gl
    const tex = gl.createTexture()!
    this.textures.set(name, tex)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, name === 'ground' ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  }
  private lamps = new Float32Array(16)
  private hues = new Float32Array(12)
  light(i: number, hue: Ink, x: number, y: number, z: number, energy: number) {
    this.hues.set(hue, i * 3)
    const j = i * 4
    this.lamps[j] = x
    this.lamps[j + 1] = y
    this.lamps[j + 2] = z
    this.lamps[j + 3] = energy
  }
  lighting(panel: number) {
    this.gl.uniform3fv(this.uniforms.hues, this.hues)
    this.gl.uniform4fv(this.uniforms.lamps, this.lamps)
    this.gl.uniform1f(this.uniforms.panel, panel)
  }
  budget(dt: number) {
    if (dt <= 0 || dt > 0.08) return
    this.pressure = clamp(this.pressure + (dt > 0.021 ? dt : -dt * 0.28), -2, 1)
    if (this.pressure === 1 || this.pressure === -2) {
      this.quality = clamp(this.quality + (this.pressure > 0 ? -0.15 : 0.05), 0.55, 1)
      this.pressure = 0
    }
  }
  begin(x: number, z: number, angle: number, zoom: number, shake: number, grade: Ink) {
    const gl = this.gl
    const c = this.canvas,
      w = Math.max(1, c.clientWidth),
      h = Math.max(1, c.clientHeight)
    const d = Math.min(devicePixelRatio, Math.sqrt(3000000 / (w * h))) * this.quality
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d) || !this.targets.length) {
      c.width = Math.round(w * d)
      c.height = Math.round(h * d)
      this.resize(c.width, c.height)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[0].fbo)
    gl.viewport(0, 0, c.width, c.height)
    this.angle = angle
    this.aspect = w / h
    this.scale = zoom * clamp(this.aspect / 1.52, 0.43, 1)
    this.cameraX = x
    this.cameraZ = z
    // Include the furthest possible projection shake on both sides.
    this.halfSlope = ((1 + shake / 2) * this.aspect) / (2 * this.scale)
    gl.uniform4f(this.uniforms.eye, x, z, Math.cos(angle), -Math.sin(angle))
    gl.uniform4f(
      this.uniforms.projection,
      (this.scale * 2) / this.aspect,
      this.scale * 2,
      (Math.random() - 0.5) * shake,
      0.02 + (Math.random() - 0.5) * shake * 1.4,
    )
    gl.uniform3f(this.uniforms.grade, ...grade)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  // Scene target, then a bloom chain at 1/2 to 1/32 resolution.
  private resize(w: number, h: number) {
    const gl = this.gl
    for (const t of this.targets) {
      gl.deleteFramebuffer(t.fbo)
      gl.deleteTexture(t.tex)
    }
    this.targets = []
    for (let level = 0; level <= 5; level++) {
      const tw = Math.max(1, w >> level),
        th = Math.max(1, h >> level)
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texStorage2D(gl.TEXTURE_2D, 1, this.hdr ? gl.R11F_G11F_B10F : gl.RGBA8, tw, th)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE)
      const fbo = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      this.targets.push({ fbo, tex, w: tw, h: th })
    }
    this.texture = undefined
  }
  // Project a world point to 0..1 screen coordinates, ignoring shake.
  private screenPoint([x, y, z]: Point) {
    const px = x - this.cameraX,
      pz = z - this.cameraZ
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle)
    const dist = Math.max(0.1, px * c - pz * s)
    const u = ((px * s + pz * c) * ((this.scale * 2) / this.aspect)) / dist
    const v = ((y - 1.42) * this.scale * 2) / dist + 0.02
    return [u * 0.5 + 0.5, v * 0.5 + 0.5]
  }
  present(post: Post) {
    this.flush()
    const gl = this.gl,
      [scene, ...chain] = this.targets
    gl.bindVertexArray(this.screenVAO)
    gl.disable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE3)
    const pass = (name: 'down' | 'up', from: Target, to: Target, threshold = 0) => {
      const { program, loc } = this.passes[name]
      gl.useProgram(program)
      gl.bindTexture(gl.TEXTURE_2D, from.tex)
      gl.uniform2f(loc('texel'), (name === 'up' ? 0.5 : 1) / from.w, (name === 'up' ? 0.5 : 1) / from.h)
      gl.uniform1f(loc('threshold'), threshold)
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo)
      gl.viewport(0, 0, to.w, to.h)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    if (post.bloom > 0) {
      pass('down', scene, chain[0], this.hdr ? 0.9 : 0.72)
      for (let i = 1; i < chain.length; i++) pass('down', chain[i - 1], chain[i])
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      for (let i = chain.length - 1; i > 0; i--) pass('up', chain[i], chain[i - 1])
      gl.disable(gl.BLEND)
    }
    const { program, loc } = this.passes.composite
    gl.useProgram(program)
    gl.bindTexture(gl.TEXTURE_2D, scene.tex)
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, chain[0].tex)
    gl.uniform1f(loc('strength'), post.bloom)
    // Impact envelopes decay asymptotically. Stop sampling 24 times per pixel once
    // the final tap would displace even an edge by less than a fraction of a pixel.
    const cutoff = 0.25 / Math.max(scene.w, scene.h)
    gl.uniform1f(loc('blur'), post.blur * 0.077 < cutoff ? 0 : post.blur)
    gl.uniform1f(loc('split'), post.split * 0.012 < cutoff ? 0 : post.split * 0.012)
    gl.uniform1f(loc('grain'), post.grain)
    gl.uniform1f(loc('seed'), (this.frame = (this.frame + 1) % 64))
    gl.uniform2f(loc('focus'), ...(this.screenPoint(post.focus) as [number, number]))
    gl.uniform3f(loc('shadow'), ...post.shadow)
    gl.uniform3f(loc('gain'), ...post.gain)
    // Without float targets a glint cannot outshine the dark, so the blackout stays shallower.
    gl.uniform1f(loc('dark'), post.dark * (this.hdr ? 0.88 : 0.62))
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, scene.w, scene.h)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindVertexArray(null)
    gl.useProgram(this.program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, this.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA)
  }
  flush() {
    if (!this.used) return
    const gl = this.gl
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.used)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.rig ? 8 : 4, this.used / stride)
    this.used = 0
  }
  blend(add: boolean) {
    if (this.add === add) return
    this.flush()
    this.add = add
    this.gl.blendFunc(this.gl.ONE, add ? this.gl.ONE : this.gl.ONE_MINUS_SRC_ALPHA)
  }
  mirror(amount: number) {
    if (this.reflected === amount) return
    this.flush()
    this.reflected = amount
    this.gl.uniform1f(this.uniforms.reflection, amount)
  }
  quad(
    name: Texture,
    a: Point,
    b: Point,
    d: Point,
    uv = full,
    ink: Ink = white,
    alpha = 1,
    flash = 0,
    angles?: Ink,
    wardrobe = 0,
  ) {
    if (alpha <= 0) return
    if (!this.has(name)) name = 'wall'
    if (this.texture !== name || this.rig !== !!angles || this.used === this.data.length) {
      this.flush()
      const gl = this.gl
      this.rig = !!angles
      gl.uniform1i(this.uniforms.rig, +this.rig)
      if (this.texture !== name) {
        this.texture = name
        const fighter = name in roster
        const normal = this.textures.get(fighter ? `${name as Cast}-n` : `normal/${name as Wall}`)
        gl.uniform1i(this.uniforms.surface, fighter ? (normal ? 3 : 2) : normal ? 1 : 0)
        gl.uniform1f(this.uniforms.stature, 1 / cellScale(name))
        gl.activeTexture(gl.TEXTURE2)
        gl.bindTexture(gl.TEXTURE_2D, normal ?? this.textures.get('white')!)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, this.textures.get(name)!)
      }
    }
    const buf = this.data
    let i = this.used
    for (let j = 0; j < 3; j++) buf[i++] = a[j]
    for (let j = 0; j < 3; j++) buf[i++] = b[j] - a[j]
    for (let j = 0; j < 3; j++) buf[i++] = d[j] - a[j]
    buf.set(uv, i)
    i += 4
    buf.set(ink, i)
    i += 3
    buf[i++] = alpha
    buf[i++] = flash
    buf[i++] = wardrobe
    buf[i++] = angles?.[0] ?? 0
    buf[i++] = angles?.[1] ?? 0
    buf[i++] = angles?.[2] ?? 0
    buf.set(uv.bounds ?? full, i)
    this.used = i + 4
  }
  // Invert the side-on projection for a HUD destination at the pickup's depth.
  hudPoint(u: number, v: number, z: number) {
    const span = (this.cameraZ - z) / this.scale
    return { x: this.cameraX + (u - 0.5) * this.aspect * span, y: 1.42 + (0.49 - v) * span, z }
  }
  // Slide a billboard along the camera's right axis without changing its depth.
  framePoint(x: number, z: number, margin: number) {
    const u = Math.sin(this.angle),
      v = Math.cos(this.angle)
    const dx = x - this.cameraX,
      dz = z - this.cameraZ
    const depth = dx * v - dz * u
    const limit = Math.max(0, (depth * this.aspect) / (2 * this.scale) - margin)
    const offset = dx * u + dz * v
    const shift = clamp(offset, -limit, limit) - offset
    return { x: x + shift * u, z: z + shift * v }
  }
  private outside(x: number, z: number, width: number) {
    return (
      this.angle === Math.PI / 2 &&
      Math.abs(x - this.cameraX) > width / 2 + (this.cameraZ - z) * this.halfSlope + 0.01
    )
  }
  plane(
    name: Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    uv = full,
    ink: Ink = white,
    alpha = 1,
  ) {
    if (this.outside(x, z, Math.abs(w))) return
    this.quad(name, [x - w / 2, y + h, z], [x + w / 2, y + h, z], [x - w / 2, y, z], uv, ink, alpha)
  }
  sprite(
    name: Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    uv = full,
    ink: Ink = white,
    alpha = 1,
    rot = 0,
    flash = 0,
    angles?: Ink,
    wardrobe = 0,
  ) {
    if (!angles && this.outside(x, z, Math.abs(w) + (rot ? Math.abs(h) : 0))) return
    const dx = Math.sin(this.angle),
      dz = Math.cos(this.angle)
    const l = Math.cos(rot) * w * 0.5,
      m = Math.sin(rot) * w * 0.5
    const r = -Math.sin(rot) * h * 0.5,
      s = Math.cos(rot) * h * 0.5
    const point = (u: number, v: number): Point => [x + u * dx, y + v, z + u * dz]
    this.quad(
      name,
      point(r - l, s - m),
      point(r + l, s + m),
      point(-l - r, -m - s),
      uv,
      ink,
      alpha,
      flash,
      angles,
      wardrobe,
    )
  }
}
