// Render complete bursts between GPU drains. Vsync, menus, sound and network are outside the timer.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
await server.listen()
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--use-angle=metal', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) failures.push(r.url())
  })
  await page.route('**/bench.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<canvas style="width:100vw;height:100vh"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'bench.html')
  const profile = await page.evaluate(async () => {
    const { Run, Input } = await import('/src/fight.ts')
    const { Graphics } = await import('/src/graphics.ts')
    const { Scene } = await import('/src/scene.ts')
    // Art arrives as bitmaps decoded from fetched blobs. Carry each URL through for attribution.
    const blob = Response.prototype.blob,
      bitmap = globalThis.createImageBitmap
    Response.prototype.blob = async function () {
      return Object.assign(await blob.call(this), { src: this.url })
    }
    globalThis.createImageBitmap = async (source, ...rest) =>
      Object.assign(await bitmap(source, ...rest), { src: source.src })
    const canvas = document.querySelector('canvas')
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      antialias: false,
      powerPreference: 'high-performance',
    })
    let calls = 0,
      uploads = 0,
      draws = 0,
      bytes = 0,
      peak = 0,
      random = 31
    const textures = new Map(),
      sources = {},
      samples = []
    const bind = gl.bindTexture.bind(gl),
      image = gl.texImage2D.bind(gl),
      del = gl.deleteTexture.bind(gl)
    let bound
    gl.bindTexture = (target, t) => {
      bound = t
      bind(target, t)
    }
    gl.texImage2D = (...params) => {
      image(...params)
      const img = params.at(-1)
      const key = img.src?.split('/assets/')[1] ?? 'effects'
      const size = 4 * img.width * img.height
      sources[key] = (sources[key] ?? 0) + size
      bytes += size
      textures.set(bound, size)
      peak = Math.max(
        peak,
        [...textures.values()].reduce((a, b) => a + b),
      )
    }
    gl.deleteTexture = (t) => {
      textures.delete(t)
      del(t)
    }
    const draw = gl.drawArraysInstanced.bind(gl),
      upload = gl.bufferSubData.bind(gl)
    gl.drawArraysInstanced = (...args) => {
      draws++
      draw(...args)
    }
    gl.bufferSubData = (...args) => {
      uploads++
      upload(...args)
    }
    Math.random = () => (random = (Math.imul(1664525, random) + 1013904223) >>> 0) / 4294967296
    const graphics = new Graphics(canvas)
    await graphics.load()
    const scene = new Scene(graphics)
    let capture = false
    const run = new Run((e) => {
      if (capture) scene.impact(e)
    }, 42)
    const input = new Input()
    input.press('jab')
    const tap = (a) => {
      input.press(a)
      input.held.delete(a)
    }
    const frame = () => {
      for (let i = 0; i < 2; i++) {
        if (run.offer) input.choice = run.hero.hp < run.hero.max * 0.56 ? 0 : 1
        const live = run.foes.filter((f) => f.hp)
        input.x = live.length ? 0 : 1
        const danger = live.find((f) => run.imminent(f))
        const lane = live.find((f) => f.move === 'wind' && f.threat === 'snare')
        input.z = lane && Math.abs(lane.z - run.hero.z) < 0.48 ? (lane.z > 0 ? -1 : 1) : 0
        if (run.near && run.pockets.includes(null)) tap('loot')
        run.pockets.forEach((p, i) => {
          if (p && (p.item === 0 ? run.hero.hp < run.hero.max - 35 : live.length)) tap(i ? 'two' : 'one')
        })
        if (run.escapeReady) tap('dash')
        else if (run.heat === 100) tap('rush')
        else if (danger) tap(danger.threat === 'break' ? 'dash' : 'guard')
        else if (run.rush === 1 && live.some((f) => Math.abs(run.hero.x - f.x) < 1.93)) input.press('jab')
        else if (live.some((f) => f.role === 'tank' && Math.abs(run.hero.x - f.x) < 1.8)) tap('kick')
        run.tick(input)
        if (!run.hero.hp) throw Error('Replay died in wave ' + run.wave)
      }
    }
    const drain = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    const checksum = () => {
      const buf = new Uint8Array(4 * canvas.width * canvas.height)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, buf)
      let h = 0
      for (const b of buf) h = (Math.imul(31, h) + b) | 0
      if (!h || canvas.width !== 1920 || canvas.height !== 1080 || gl.getError())
        throw Error('Invalid WebGL frame')
      return h
    }
    for (const wave of [1, 4, 8, 12, 16, 20, 24]) {
      for (let i = 0; run.wave < wave; i++) {
        frame()
        if (i > 30000) throw Error('Replay stalled')
      }
      capture = true
      scene.reset()
      scene.render(run, 1, 0)
      while (graphics.streaming) await new Promise((done) => setTimeout(done, 10))
      for (let i = 0; i < 12; i++) scene.render(run, 1, 0)
      drain()
      const d = draws,
        u = uploads
      const timings = [],
        pixels = []
      for (let block = 0; block < 3; block++) {
        const start = performance.now()
        for (let j = 0; j < 40; j++) {
          frame()
          scene.render(run, 1, 1 / 60)
          calls++
        }
        drain()
        timings.push((performance.now() - start) / 40)
        pixels.push(checksum())
      }
      samples.push({ wave, draws: (draws - d) / 120, uploads: (uploads - u) / 120, timings, pixels })
      capture = false
    }
    const sorted = samples.flatMap((s) => s.timings).sort((a, b) => a - b)
    return {
      frames: calls,
      kills: run.kills,
      meters: run.farthest,
      medianMs: sorted[10],
      draws: samples.reduce((n, s) => n + s.draws, 0) / samples.length,
      uploads: samples.reduce((n, s) => n + s.uploads, 0) / samples.length,
      baseLevelPeakMiB: peak / 2 ** 20,
      uploadedMiB: bytes / 2 ** 20,
      sources,
      samples,
    }
  })
  if (failures.length) throw Error(failures.join('\n'))
  console.log(JSON.stringify(profile))
} finally {
  await browser?.close()
  await server.close()
}
