// bun art/build.ts <fighter> [clip ...]   Generate missing strips, then repack the fighter.
// Strips are cached in art/raw (ignored by git). Anchors in art/anchors are the identity source.
import sharp from 'sharp'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fighters, prompt, type Strip } from './cast'
import { generate, cost } from './nb3'

// Anchor height in shipped pixels. Sized so a fighter is drawn near 1:1 at 1080p.
const canonical = 400
const alphaFloor = 16
const sizes = { '4:1': [4096, 1024], '8:1': [5632, 704] } as const
const gray = { r: 128, g: 128, b: 128, alpha: 1 }
// The runtime contract: frames[name] = [x, y, w, h, atlasX, atlasY] inside a square cell of
// side `cell`. Every figure stands 2px above the cell bottom with its hips on the center line,
// and the anchor fills the same 87% of the cell as the hand-framed sheets did.
const standard = Math.round(canonical / 0.87)

type Raw = { data: Buffer; width: number; height: number }
async function raw(path: string): Promise<Raw> {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}
function box(img: Raw, x0: number, x1: number) {
  let l = Infinity, t = Infinity, r = -1, b = -1
  for (let y = 0; y < img.height; y++)
    for (let x = x0; x < x1; x++)
      if (img.data[(y * img.width + x) * 4 + 3] >= alphaFloor) {
        if (x < l) l = x
        if (x > r) r = x
        if (y < t) t = y
        if (y > b) b = y
      }
  return r < 0 ? undefined : { l, t, r: r + 1, b: b + 1 }
}

// The cutout leaves loose flecks near limbs and blades. Erase every part of a cell far smaller
// than its figure. Every prompt keeps weapons in hand, so nothing real floats free that small.
function despeckle(img: Raw, x0: number, x1: number) {
  const w = x1 - x0, h = img.height
  const label = new Int32Array(w * h), stack = new Int32Array(w * h), sizes = [0]
  for (let start = 0; start < w * h; start++) {
    if (label[start] || img.data[((start / w | 0) * img.width + x0 + (start % w)) * 4 + 3] < alphaFloor) continue
    const id = sizes.length
    let top = 0, n = 0
    stack[top++] = start
    label[start] = id
    while (top) {
      const i = stack[--top], x = i % w, y = (i / w) | 0
      n++
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const a = x + dx, b = y + dy, j = b * w + a
          if (a < 0 || b < 0 || a >= w || b >= h || label[j]) continue
          if (img.data[(b * img.width + x0 + a) * 4 + 3] < alphaFloor) continue
          label[j] = id
          stack[top++] = j
        }
    }
    sizes.push(n)
  }
  const floor = Math.max(...sizes) * 0.02
  for (let i = 0; i < w * h; i++)
    if (label[i] && sizes[label[i]] < floor) img.data[((i / w | 0) * img.width + x0 + (i % w)) * 4 + 3] = 0
}

function layout(clip: Strip) {
  const [width, height] = sizes[clip.ratio]
  const cells = clip.frames.length + 1
  return { width, height, cells, cell: width / cells, anchor: Math.round(height * 0.86), floor: Math.round(height * 0.967) }
}

// Masked edits require an opaque base image; white in the mask is repainted.
// Strips with the same layout share a template. Each is written once, before any request reads it:
// a half-written base fails upload with HTTP 400 "Unable to process input image".
const templates = new Map<string, Promise<{ base: string; mask: string }>>()
function template(name: string, clip: Strip, dir: string) {
  const key = `${dir}/${clip.ratio}-${clip.frames.length}`
  let made = templates.get(key)
  if (!made) templates.set(key, (made = draw(name, clip, key)))
  return made
}
async function draw(name: string, clip: Strip, key: string) {
  const base = `${key}.base.png`,
    mask = `${key}.mask.png`
  const g = layout(clip)
  if (!existsSync(base)) {
    const { data, info } = await sharp(`art/anchors/${name}.png`).resize({ height: g.anchor }).png().toBuffer({ resolveWithObject: true })
    await sharp({ create: { width: g.width, height: g.height, channels: 4, background: gray } })
      .composite([{ input: data, left: Math.round((g.cell - info.width) / 2), top: g.floor - g.anchor }])
      .flatten({ background: gray })
      .png()
      .toFile(base)
  }
  if (!existsSync(mask)) {
    await sharp({ create: { width: g.width, height: g.height, channels: 3, background: '#ffffff' } })
      .composite([{ input: { create: { width: Math.round(g.cell), height: g.height, channels: 3, background: '#000000' } }, left: 0, top: 0 }])
      .png()
      .toFile(mask)
  }
  return { base, mask }
}

async function strip(name: string, clipName: string) {
  const f = fighters[name],
    clip = f.clips[clipName]
  const dir = `art/raw/${name}`
  mkdirSync(dir, { recursive: true })
  const { base, mask } = await template(name, clip, dir)
  const fill = await generate(`${dir}/${clipName}.fill.png`, { prompt: prompt(f, clip), base, mask, ratio: clip.ratio, thinking: 'medium' })
  const cut = await generate(`${dir}/${clipName}.cut.png`, {
    prompt: 'Segment every figure from the backdrop. Output this exact image with each pixel of the figures unchanged and the backdrop removed.',
    refs: [fill],
    ratio: clip.ratio,
    transparent: true,
    thinking: 'minimal',
  })
  const normal = await generate(`${dir}/${clipName}.normal.png`, {
    prompt:
      'Dense perception: output the surface normal map of every figure in this image, pixel-aligned with the input (identical framing, positions, scale and silhouettes; nothing moved). ' +
      'OpenGL tangent-space encoding: R = (nx+1)/2 with +x toward the image right, G = (ny+1)/2 with +y toward the image top, B = (nz+1)/2 toward the viewer, so a surface facing the camera is RGB(128,128,255). ' +
      'Encode clothing folds, faces, hair clumps and hands. Pixels outside the figures transparent.',
    refs: [cut],
    ratio: clip.ratio,
    size: '1K',
    transparent: true,
    thinking: 'minimal',
  })
  return { clip, cut, normal }
}

// Horizontal pivot: the centroid of the hip band. Fists and kicks swing around it, so the
// fighter's world x stays planted while limbs extend. Every frame stands on the cell floor;
// the sim lifts airborne fighters itself.
type Frame = { name: string; color: Buffer; normal: Buffer; w: number; h: number; l: number }
function hips(img: Raw, b: { l: number; t: number; r: number; b: number }) {
  let sum = 0, n = 0
  for (let y = Math.round(b.t + (b.b - b.t) * 0.52); y < b.t + (b.b - b.t) * 0.72; y++)
    for (let x = b.l; x < b.r; x++)
      if (img.data[(y * img.width + x) * 4 + 3] >= 128) (sum += x), n++
  return n ? sum / n : (b.l + b.r) / 2
}

async function slice(name: string, clipName: string, keepAnchor: boolean): Promise<Frame[]> {
  const { clip, cut, normal } = await strip(name, clipName)
  const g = layout(clip)
  const img = await raw(cut)
  if (img.width !== g.width) throw Error(`${cut}: expected width ${g.width}, got ${img.width}`)
  for (let i = 0; i < g.cells; i++) despeckle(img, Math.round(i * g.cell), Math.round((i + 1) * g.cell))
  const nimg = await sharp(normal).ensureAlpha().resize(g.width, g.height).raw().toBuffer()
  // The locked anchor measures this strip's true scale.
  const anchor = box(img, 0, Math.round(g.cell))!
  const scale = canonical / (anchor.b - anchor.t)
  if (Math.abs(anchor.b - anchor.t - g.anchor) > g.anchor * 0.03) console.warn(`  ${clipName}: anchor drifted to ${anchor.b - anchor.t}px`)
  const frames: Frame[] = []
  for (let i = keepAnchor ? 0 : 1; i < g.cells; i++) {
    const x0 = Math.round(i * g.cell), x1 = Math.round((i + 1) * g.cell)
    const b = box(img, x0, x1)
    if (!b) throw Error(`${clipName} cell ${i + 1} is empty`)
    const w = Math.max(1, Math.round((b.r - b.l) * scale)), h = Math.max(1, Math.round((b.b - b.t) * scale))
    const region = { left: b.l, top: b.t, width: b.r - b.l, height: b.b - b.t }
    const color = await sharp(img.data, { raw: { width: img.width, height: img.height, channels: 4 } })
      .extract(region).resize(w, h, { kernel: 'lanczos3' }).raw().toBuffer()
    // Strip semi-transparent dust so trimming and texture edges stay tight.
    for (let p = 3; p < color.length; p += 4) if (color[p] < alphaFloor) color[p] = 0
    const n = await sharp(nimg, { raw: { width: g.width, height: g.height, channels: 4 } })
      .extract(region).resize(w, h).raw().toBuffer()
    frames.push({
      name: `${clipName}/${i ? clip.frames[i - 1] : 'guard'}`,
      color,
      normal: n,
      w,
      h,
      l: Math.round((b.l - hips(img, b)) * scale),
    })
  }
  return frames
}

async function pack(name: string, frames: Frame[]) {
  const cell = fighters[name].cell ?? standard
  const pad = 4
  // Sprawling frames (a body flying flat) may slide off the hip pivot to stay whole in the cell.
  for (const f of frames) {
    if (f.h > cell - 4 || f.w > cell - 4) throw Error(`${name} ${f.name} is ${f.w}x${f.h}, larger than its ${cell}px cell`)
    f.l = Math.min(Math.max(f.l, 2 - cell / 2), cell / 2 - 2 - f.w)
  }
  const order = frames.map((f, i) => i).sort((a, b) => frames[b].h - frames[a].h || frames[b].w - frames[a].w)
  let best: { W: number; H: number; at: number[][] } | undefined
  for (let limit = Math.max(...frames.map((f) => f.w + 2 * pad)); limit <= 4096; limit += 16) {
    const rows: { x: number; y: number }[] = [], at: number[][] = []
    let W = 0, H = 0
    for (const i of order) {
      const w = frames[i].w + 2 * pad, h = frames[i].h + 2 * pad
      let row = rows.find((r) => r.x + w <= limit)
      if (!row) rows.push((row = { x: 0, y: H })), (H += h)
      at[i] = [row.x + pad, row.y + pad]
      row.x += w
      W = Math.max(W, row.x)
    }
    if (H <= 4096 && (!best || W * H < best.W * best.H)) best = { W, H, at }
  }
  if (!best) throw Error(`${name}: frames exceed a 4096 atlas`)
  const { W, H, at } = best
  mkdirSync('assets/fighters', { recursive: true })
  const raw = (f: Frame, buf: Buffer) => ({ input: buf, raw: { width: f.w, height: f.h, channels: 4 as const } })
  const color = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(frames.map((f, i) => ({ ...raw(f, f.color), left: at[i][0], top: at[i][1] })))
    .png()
    .toBuffer()
  await sharp(color).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(`assets/fighters/${name}.webp`)
  // Touch devices draw fighters at about half this size. A quarter of the texels saves their memory.
  await sharp(color)
    .resize(Math.ceil(W / 2), Math.ceil(H / 2), { kernel: 'lanczos3' })
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(`assets/fighters/${name}-half.webp`)
  // Normals ship at half resolution over a flat normal, so empty texels never tilt the light.
  // Sharp resizes before it composites, so the full-size layout must be flattened first.
  const normals = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 128, g: 128, b: 255, alpha: 1 } } })
    .composite(frames.map((f, i) => ({ ...raw(f, f.normal), left: at[i][0], top: at[i][1] })))
    .flatten({ background: { r: 128, g: 128, b: 255 } })
    .png()
    .toBuffer()
  await sharp(normals)
    .resize(Math.ceil(W / 2), Math.ceil(H / 2))
    .webp({ quality: 90, effort: 6 })
    .toFile(`assets/fighters/${name}-n.webp`)
  // Not concurrency-safe: parallel art/build.ts runs clobber index.json; rerun sequentially (cached) to repack.
  const index = 'assets/fighters/index.json'
  const all = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {}
  all[name] = {
    w: W,
    h: H,
    cell,
    frames: Object.fromEntries(frames.map((f, i) => [f.name, [f.l + cell / 2, cell - 2 - f.h, f.w, f.h, ...at[i]]])),
  }
  writeFileSync(index, JSON.stringify(all) + '\n')
  console.log(`  packed ${name}: ${frames.length} frames, ${W}x${H}`)
}

// --redo clip[,clip] discards those cached strips so they are generated again.
const [name, flag, redo] = process.argv.slice(2)
if (!fighters[name]) throw Error(`Unknown fighter ${name}. Known: ${Object.keys(fighters).join(', ')}`)
if (flag === '--redo')
  for (const clip of redo.split(','))
    for (const step of ['fill', 'cut', 'normal']) rmSync(`art/raw/${name}/${clip}.${step}.png`, { force: true })
const clips = Object.keys(fighters[name].clips)
// The first clip keeps its locked anchor as the fighter's resting pose.
const sliced = await Promise.all(clips.map((c) => slice(name, c, c === clips[0])))
await pack(name, sliced.flat())
console.log(`Spent about $${cost().toFixed(2)}`)
