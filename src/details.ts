import { hash } from './corridor'
import type { Region } from './graphics'

// Draw small, high-contrast details once, at twice the largest in-game size.
export function details() {
  const atlas = document.createElement('canvas')
  atlas.width = 512
  atlas.height = 256
  const p = atlas.getContext('2d')!
  const black = '#160f18'
  function tile(i: number) {
    p.setTransform(1, 0, 0, 1, i * 256 + 128, 128)
    p.lineJoin = 'round'
  }
  function shape(c: string, path: string, w = 5) {
    const outline = new Path2D(path)
    p.fillStyle = c
    p.strokeStyle = black
    p.lineWidth = w
    p.fill(outline)
    if (w) p.stroke(outline)
  }
  // The fluorescent tube (tile 0) and a soft mist for the telegraphs (1).
  tile(0)
  shape('#152129', 'M-120 -82H120V65H-120Z')
  shape('#38474b', 'M-113 -72H113V8H-113Z', 1)
  shape('#81928a', 'M-110 -65H110V-52H-110Z', 0)
  shape('#acdecc', 'M-106 11H106V58H-106Z', 4)
  shape('#fffef5', 'M-103 17H103V38H-103Z', 0)
  for (const x of [-96, -91, 88, 93]) {
    p.fillStyle = '#1c2224'
    p.fillRect(x, 11, 3, 47)
  }
  tile(1)
  for (let i = 0; i < 65; i++) {
    const x = (hash(i) % 145) - 72,
      y = (hash(i + 90) % 140) - 70
    const g = p.createRadialGradient(x, y, 0, x, y, 48)
    g.addColorStop(0, '#dbeefc50')
    g.addColorStop(1, '#8594ad00')
    p.fillStyle = g
    p.fillRect(x - 48, y - 48, 96, 96)
  }
  return atlas
}

const width = 768,
  height = 512
function region(x: number, y: number, w: number, h: number): Region {
  return [x / width, y / height, w / width, h / height]
}

// Leave gutters around the floor marks. Perspective compresses them into the lower mip levels.
export const marks = {
  symbols: Array.from({ length: 6 }, (_, i) => region(i * 128 + 0.25, 0.25, 127.5, 127.5)),
  halo: region(518, 130, 244, 124),
  mist: region(144, 408, 96, 96),
  glow: region(280, 424, 64, 64),
  spark: region(408, 424, 64, 64),
}

export function telegraphs(glow: HTMLCanvasElement, spark: HTMLCanvasElement, props: HTMLCanvasElement) {
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  const p = sheet.getContext('2d')!
  p.lineJoin = 'round'
  p.strokeStyle = '#110f17'
  function mark(path: string, fill: string, edge = 0) {
    const shape = new Path2D(path)
    if (edge) {
      p.lineWidth = edge
      p.stroke(shape)
    }
    p.fillStyle = fill
    p.fill(shape)
  }
  for (let j = 0; j < 2; j++) {
    p.setTransform(0.5, 0, 0, 0.5, j * 128, 0)
    const ink = j ? '#ff3e21' : '#8affff'
    mark('M12 132 L104 108 L160 13 L153 75 L146 105 L241 119 L146 146 L95 244 L102 194 L109 150 Z', ink, 15)
    mark('M32 131 L113 120 L150 47 L133 119 L218 120 L135 136 L104 214 L120 135 Z', j ? '#fff9cf' : '#edffff')
    mark('M38 96 L90 106 L75 112 Z M166 149 L214 154 L160 157Z', ink, 5)
  }
  p.setTransform(0.5, 0, 0, 0.5, 256, 0)
  for (let j = 0; j < 2; j++) {
    mark('M22 34 L94 52 L166 129 L55 211 L9 221 L86 132 L62 119 L83 117 Z', '#df77ff', 16)
    mark('M37 51 L132 129 L24 211 L104 128 Z', '#fff6ff')
    p.translate(82, 0)
  }
  p.setTransform(0.5, 0, 0, 0.5, 384, 0)
  for (let j = 0; j < 2; j++) {
    mark('M29 113 L143 12 L222 111 L174 96 L132 78 L81 104 L90 92 Z', '#ffc03e', 15)
    mark('M51 102 L141 33 L204 98 L134 58 Z', '#fff6ce')
    p.translate(256, 256)
    p.rotate(Math.PI)
  }
  // An open pocket and a swap mark share the same silhouette.
  p.strokeStyle = '#091715'
  for (let i = 0; i < 2; i++) {
    p.setTransform(0.5, 0, 0, 0.5, 512 + i * 128, 0)
    mark('M26 94 L59 98 L68 157 L123 184 L188 151 L202 95 L235 89 L216 180 L120 235 L38 189 Z', '#55eca5', 19)
    mark(
      'M29 93 L61 97 L69 153 L52 130 L46 162 Z M117 184 L187 150 L201 95 L233 90 L199 166 L122 204 L75 176 Z',
      '#dfffbc',
    )
    if (!i) {
      mark('M111 21 L172 15 L152 84 L197 75 L123 158 L62 84 L105 87 Z', '#ffface', 18)
      mark('M122 148 L104 117 L132 119 L160 94 L153 109 Z', '#ffd768')
    } else {
      mark(
        'M63 45 L144 42 L143 13 L205 58 L143 93 L144 71 L59 75 Z M191 105 L185 131 L112 133 L112 154 L58 117 L117 82 L115 104 Z',
        '#fffbd2',
        14,
      )
    }
  }
  p.setTransform(1, 0, 0, 0.5, 640, 192)
  for (let i = 0; i < 2; i++) {
    mark(
      'M-119 18Q-113 91 -37 99 Q-50 94 -58 90 Q-8 110 35 90 L23 98 Q90 91 113 27 Q99 96 30 110 L48 110 Q-17 125 -72 97 L-62 104 Q-113 86 -119 18Z',
      '#ffffffee',
    )
    mark('M-119 51Q-103 85 -82 95 L-103 83Z M55 102Q100 79 120 28 Q112 77 55 102Z', '#fff9')
    p.rotate(Math.PI)
  }
  function tile([u, v, w, h]: Region, sx = 1024, sy = 512) {
    p.setTransform((w * width) / sx, 0, 0, (h * height) / sy, u * width, v * height)
  }
  tile(marks.mist, 1, 1)
  p.drawImage(props, 256, 0, 256, 256, 0, 0, 1, 1)
  tile(marks.glow, 1, 1)
  p.drawImage(glow, 0, 0, 1, 1)
  tile(marks.spark, 1, 1)
  p.drawImage(spark, 0, 0, 1, 1)
  return sheet
}
