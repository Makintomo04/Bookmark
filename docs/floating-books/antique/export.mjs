// Crops each book, softens the far ones, and writes two pictures: the whole book in undyed cloth, and what isn't cloth.
import { createRequire } from "node:module"; import fs from "node:fs"
const [, , out] = process.argv, sharp = createRequire(process.argv[3])("sharp")
// How big each is drawn at most (css px, across its box), and how far out of focus it is there.
const BOOKS = { a: [200, 0], b: [170, 0], c: [150, 0], d: [230, 0], e: [92, 2.2], f: [250, 0], g: [250, 0], h: [120, 1.6], i: [96, 2.6], j: [140, .9], k: [190, 0] }
fs.mkdirSync(out, { recursive: true }); let total = 0; const info = {}
for (const [n, [w, blur]] of Object.entries(BOOKS)) {
  const { data: a, info: { width: S } } = await sharp(`${n}-lit.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), m = await sharp(`${n}-mask.png`).ensureAlpha().raw().toBuffer()
  let x0 = S, y0 = S, x1 = 0, y1 = 0; const trim = Buffer.from(a)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const p = (y * S + x) * 4; if (a[p + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } const t = a[p + 3] * (1 - (m[p] / 255) * (m[p + 3] / 255)); trim[p + 3] = t < 14 ? 0 : Math.round(t); if (t < 14) trim[p] = trim[p + 1] = trim[p + 2] = 0 }
  const scale = (w * 2) / (x1 - x0 + 1), pad = Math.ceil((blur * 2 * 2.6 + 2) / scale), box = { left: Math.max(0, x0 - pad), top: Math.max(0, y0 - pad) }; box.width = Math.min(S, x1 + pad + 1) - box.left; box.height = Math.min(S, y1 + pad + 1) - box.top
  const W = Math.min(box.width, Math.round(box.width * scale)), H = Math.round(W * box.height / box.width)
  // The cloth has more light and shade put into it, as a dye flattens it.
  for (let p = 0; p < a.length; p += 4) for (let q = 0; q < 3; q++) a[p + q] = Math.max(0, Math.min(255, (a[p + q] - 178) * 1.45 + 208))
  for (const [name, buf] of [[n, a], [`${n}-trim`, trim]]) {
    let s = sharp(await sharp(buf, { raw: { width: S, height: S, channels: 4 } }).extract(box).resize(W, H).png().toBuffer()); if (blur) s = s.blur(blur * 2 * (W / (box.width * scale)))
    const f = await s.webp({ quality: 76, alphaQuality: 80, effort: 6 }).toFile(`${out}/${name}.webp`); total += f.size
  }
  info[n] = [W, H]
}
console.log(JSON.stringify(info), Math.round(total / 1024) + " KB in all")
