// bun art/sheets.ts [name ...]   Generate missing effect sheets (paid, cached in art/raw/sheets)
// and ship them as square grids in assets/art. Cells are addressed at runtime with `cell()`.
import sharp from 'sharp'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { generate, cost } from './nb3'

// `light` sheets are painted white on black. Luminance becomes alpha, so the game can tint them.
// `edit` repaints the first `rows` grid rows of the generated sheet with a masked edit.
// `ref` replaces the house style reference, for art of one character.
type Sheet = {
  prompt: string
  grid: number
  size: number
  light?: boolean
  edit?: { rows: number; prompt: string }
  ref?: string
}
const portrait = (who: string): Sheet => ({
  grid: 1,
  size: 768,
  ref: `art/anchors/${who}.png`,
  prompt:
    'Boss intro portrait for a gritty 2D Korean noir manhwa brawler: a head-and-shoulders bust of exactly this character, same face, hair, clothes and colors, in the same hand-inked manhwa style with super bold black shadows and crisp black outline. Three-quarter view turned toward the left side of the image, menacing expression, hard rim light from the right. The bust fills the frame, cut off at mid chest. Transparent background. No text, no logos, no frame, no effects.',
})

const style =
  'Game VFX sprite sheet for a gritty 2D Korean noir manhwa brawler, in the style of the reference: hand-inked, bold graphic shapes, crisp edges.'

export const sheets: Record<string, Sheet> = {
  'portraits/collector': portrait('collector'),
  'portraits/butcher': portrait('butcher'),
  'portraits/baksu': portrait('baksu'),
  'portraits/warden': portrait('warden'),
  fx: {
    grid: 4,
    size: 1024,
    light: true,
    prompt:
      'Game VFX sprite sheet for a gritty 2D Korean noir manhwa brawler. Every element is painted in luminous pure white ink with sumi-e dry-brush energy (ragged bristle edges, flicks, fine splatter, crisp graphic shapes) on a pure black background, so it can be tinted and added as light in the game. EXACT 4 x 4 grid of 16 separate elements, each centered in its own equal square cell with black margins, nothing touching cell borders. Row 1, floor attack lanes seen from above, each a horizontal band spanning most of its cell\'s width: (1) two bold ragged brush strokes along the top and bottom edges of the band with faint dry-brush streaks between, (2) the same band with three sharp speed streaks pointing right, (3) the same band split by a jagged crack with chips flying, (4) the same band with a dragged chain-like dashed stroke. Row 2, floor hazards seen from above: (1) and (2) a floor drain grate with scalding steam rings brushed around it, (3) and (4) a network of glowing cracks in a concrete floor, thick in the middle and tapering out. Row 3, vertical effects: (1) and (2) a tall column of rising steam curling upward, (3) and (4) a tall tongue of flame rising from the floor. Row 4: (1) a ring shockwave seen from above, (2) a burst of dust and debris, (3) a starburst impact flash, (4) a scatter of embers. No text, no grid lines, no colors other than white and grey on black.',
    // Filled lane bands read as flat rectangles on the floor. Sparse strokes read as paint.
    edit: {
      rows: 1,
      prompt:
        "Repaint only the top row of this VFX sheet. Keep the same luminous white sumi-e dry-brush ink style on pure black. The top row holds four floor attack lane markings seen from above, each a long horizontal band spanning most of its cell's width, built from only a few sparse, thin dry-brush strokes and flecks so the inside of every band stays mostly black: (1) two thin ragged brush lines along the top and bottom edges of the band, (2) three long thin speed streaks pointing right with arrow-like heads, (3) one thin jagged crack line running along the band with a few small chips, (4) one thin chain-like dashed stroke running along the band. No filled areas, no solid blocks, no text, no grid lines.",
    },
  },
  gore: {
    grid: 4,
    size: 1024,
    prompt:
      style +
      ' Blood painted like spattered ink from a loaded brush: deep crimson with near-black clotted cores and a few glossy highlights, sharp fine droplets, no gore anatomy. EXACT 4 x 4 grid of 16 separate elements, each centered in its own equal square cell with clear transparent margins, nothing touching cell borders. Row 1: four different floor blood pools seen from directly above, irregular puddles ringed by small droplets. Row 2: four different wall splatters seen flat on, a burst of spray with thin drips running straight down. Row 3: four directional spray arcs flying from left to right, a dense head tapering into a trail of droplets. Row 4: (1) a long smeared drag mark left to right, (2) a cluster of small round drops, (3) a single heavy drop, (4) a handprint smear. Transparent background. No text, no grid lines, no shadows, no people.',
  },
  // Marks the fight leaves on the corridor and the small wall fixtures, in the walls' own ink.
  // The clock face has no hands: the runtime draws them, so the clock can start running.
  decals: {
    grid: 2,
    size: 1024,
    ref: 'assets/art/wall.webp',
    prompt:
      'Decal sprite sheet for a gritty 2D Korean noir manhwa brawler, in the hand-inked style of the reference wall: bold black ink lines, gritty cel shading, grime. ' +
      'EXACT 2 x 2 grid of 4 separate elements, each centered in its own equal square cell with clear transparent margins, nothing touching cell borders. ' +
      '(1) A violent spiderweb impact crack, seen straight on: a crushed, chipped hole at the center with flakes of paint and plaster broken away, jagged black cracks radiating out to the edges of the cell with thinner branches between them, pale chipped edges catching the light along each crack. Only the cracks and the crushed center, no wall around them. ' +
      '(2) Broken glass and debris lying flat on a floor, seen from directly above: a loose scatter of pale blue-green glass shards of many sizes with sharp white glints, a few small screws and bent metal strips, densest at the center and thinning out toward the edges. Only the debris, no floor. ' +
      '(3) A plain round institutional wall clock seen straight on: a grimy off-white face with bold black hour marks and no numerals, a dented steel rim, the glass dirty and yellowed. The clock has NO hands at all. ' +
      '(4) A small old brass door number plate seen straight on, screwed to the door with two screws, tarnished and scuffed, the black number 1024 embossed on it. ' +
      'Transparent background. No other text, no logos, no wall, no shadows, no light effects.',
  },
  // The security camera that follows the hero along the plain wall: its fixed mount, then its head
  // from the side, three-quarter and front, so it can turn toward him and tilt on its joint.
  cctv: {
    grid: 2,
    size: 512,
    ref: 'assets/art/wall.webp',
    prompt:
      'Prop sprite sheet for a gritty 2D Korean noir manhwa brawler, in the hand-inked style of the reference wall: bold black outlines, gritty cel shading with super bold black shadows, grime and rust stains. ' +
      'One grimy off-white Korean security CCTV bullet camera, drawn as separate parts. EXACT 2 x 2 grid of 4 separate elements, each centered in its own equal square cell with clear transparent margins, nothing touching cell borders. ' +
      '(1) The wall mount only, seen from the front: a small square steel plate with four screws, a short steel arm rising straight up from it, ending in a round swivel joint, a black cable looping down from it. ' +
      '(2) The camera head only, in strict side view pointing to the right and slightly down: a boxy off-white housing with a sun hood jutting over the lens, a small red recording light below the lens, a cable trailing out of the back, a round swivel socket on its underside at the middle. ' +
      '(3) The same camera head turned three-quarters toward the viewer, its lens looking toward the viewer and to the right. ' +
      '(4) The same camera head seen from directly in front, its round lens staring straight at the viewer under the sun hood, the red recording light beside it. ' +
      'All three heads at the same scale, each with its swivel socket at the bottom center. Transparent background. No text, no logos, no wall, no shadows, no light effects.',
  },
  // The hero's pickups, lying on the floor and spinning through the air, plus what breaks off them.
  arms: {
    grid: 3,
    size: 1024,
    ref: 'art/anchors/hammer.png',
    prompt:
      'Item sprite sheet for a gritty 2D Korean noir manhwa brawler, in the hand-inked style of the reference: cel shading with super bold black shadows, crisp black outline. ' +
      'EXACT 3 x 3 grid of 9 separate objects, each lying flat and horizontal in strict side view, handle or grip end on the left, centered in its own equal square cell with clear transparent margins, nothing touching cell borders. ' +
      'Row 1: (1) the claw hammer from the reference, worn wooden handle and steel claw head, (2) a rusty steel scaffolding pipe about one meter long, (3) a wooden baseball bat with a black taped grip. ' +
      'Row 2: (1) a long thin single-edged Korean sashimi knife with a plain wooden handle, (2) a green glass soju bottle, (3) a scatter of broken green bottle glass shards. ' +
      'Row 3: (1) the two splintered halves of a snapped wooden baseball bat, (2) the same steel pipe bent into a crooked angle, (3) the sashimi knife snapped, blade and handle apart. ' +
      'Every object at the same scale it would have in the hand of a man. Transparent background. No text, no grid lines, no shadows, no people, no hands.',
  },
}

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(sheets)) {
  const sheet = sheets[name]
  if (!sheet) throw Error(`Unknown sheet ${name}. Known: ${Object.keys(sheets).join(', ')}`)
  mkdirSync(dirname(`art/raw/sheets/${name}`), { recursive: true })
  mkdirSync(dirname(`assets/art/${name}`), { recursive: true })
  let raw = await generate(`art/raw/sheets/${name}.${sheet.light ? 'jpeg' : 'png'}`, {
    prompt: sheet.prompt,
    refs: [sheet.ref ?? 'art/anchors/jopok.png'],
    ratio: '1:1',
    transparent: !sheet.light,
    thinking: 'medium',
  })
  if (sheet.edit) {
    const out = `art/raw/sheets/${name}.edit.jpeg`
    const base = `art/raw/sheets/${name}.base.png`,
      mask = `art/raw/sheets/${name}.mask.png`
    if (!existsSync(out)) {
      // Masked edits take an opaque base; white in the mask is repainted.
      const { width = 0 } = await sharp(raw).metadata()
      await sharp(raw).flatten().png().toFile(base)
      const band = { create: { width, height: (width / sheet.grid) * sheet.edit.rows, channels: 3 as const, background: '#fff' } }
      await sharp({ create: { width, height: width, channels: 3, background: '#000' } })
        .composite([{ input: await sharp(band).png().toBuffer(), left: 0, top: 0 }])
        .png()
        .toFile(mask)
    }
    raw = await generate(out, { prompt: sheet.edit.prompt, base, mask, ratio: '1:1', thinking: 'medium' })
  }
  const { data, info } = await sharp(raw).ensureAlpha().resize(sheet.size, sheet.size, { kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true })
  for (let p = 0; p < data.length; p += 4) {
    if (sheet.light) {
      // JPEG noise in the black would glow once added; a floor of 14 keeps the backdrop clean.
      const v = Math.max(0, Math.max(data[p], data[p + 1], data[p + 2]) - 14) * (255 / 241)
      data[p] = data[p + 1] = data[p + 2] = 255
      data[p + 3] = v
    } else if (data[p + 3] < 16) data[p + 3] = 0
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(`assets/art/${name}.webp`)
  console.log(`  ${name}: ${sheet.grid}x${sheet.grid} cells at ${sheet.size}px`)
}
console.log(`Spent about $${cost().toFixed(2)}`)
