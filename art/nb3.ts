// Nano Banana 3 client. Every response is cached under art/raw by step name, so a
// rerun only pays for steps whose output is missing. The key stays in the Keychain.
import { $ } from 'bun'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const endpoint =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-3:generateContent'
let key: string | undefined
let spent = 0

export type Ratio = '1:1' | '4:1' | '8:1' | '21:9' | '16:9' | '1:4'
export type Request = {
  prompt: string
  refs?: string[]
  base?: string
  mask?: string
  ratio: Ratio
  size?: '1K' | '2K' | '4K'
  transparent?: boolean
  thinking?: 'minimal' | 'medium' | 'high'
}

// Published per-image output prices; thinking tokens are billed as text output.
const imagePrice = { '1K': 0.0336, '2K': 0.0504, '4K': 0.113 }

async function part(path: string, role?: 'BASE_IMAGE' | 'MASK') {
  const data = Buffer.from(await Bun.file(path).arrayBuffer()).toString('base64')
  const mimeType = path.endsWith('.webp') ? 'image/webp' : /\.jpe?g$/.test(path) ? 'image/jpeg' : 'image/png'
  return { inlineData: { mimeType, data }, ...(role && { imageMetadata: { referenceType: role } }) }
}

export async function generate(out: string, r: Request) {
  if (existsSync(out)) return out
  key ??= (await $`security find-generic-password -s GEMINI_API_KEY -w`.text()).trim()
  const parts = [
    ...(await Promise.all((r.refs ?? []).map((p) => part(p)))),
    ...(r.base ? [await part(r.base, 'BASE_IMAGE')] : []),
    ...(r.mask ? [await part(r.mask, 'MASK')] : []),
    { text: r.prompt },
  ]
  const size = r.size ?? '2K'
  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: { aspectRatio: r.ratio, imageSize: size, ...(r.transparent && { background: 'TRANSPARENT' }) },
      ...(r.thinking && { thinkingConfig: { thinkingLevel: r.thinking } }),
    },
  }
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(420_000),
    }).catch((e: Error) => ({ ok: false, status: 0, text: async () => e.message }) as const)
    if (!response.ok) {
      const detail = await response.text()
      if (attempt < 4 && (response.status === 0 || response.status === 429 || response.status >= 500)) {
        await Bun.sleep(4000 * attempt)
        continue
      }
      throw Error(`${out}: HTTP ${response.status} ${detail.slice(0, 600)}`)
    }
    const json = (await response.json()) as any
    const usage = json.usageMetadata ?? {}
    spent += imagePrice[size] + ((usage.thoughtsTokenCount ?? 0) * 7.5) / 1e6 + ((usage.promptTokenCount ?? 0) * 1.5) / 1e6
    const image = json.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData)?.inlineData
    if (!image) {
      if (attempt < 3) continue
      throw Error(`${out}: no image (${json.candidates?.[0]?.finishReason ?? 'unknown'})`)
    }
    mkdirSync(dirname(out), { recursive: true })
    await Bun.write(out, Buffer.from(image.data, 'base64'))
    console.log(`  ${out}  ($${spent.toFixed(2)} this session)`)
    return out
  }
}

export const cost = () => spent
