#!/usr/bin/env node
// Render the catalog scene in Playwright Chromium, then quantize to an indexed PNG.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import zlib from 'node:zlib'
import frame from './cover-scene.mjs'
import { browserPath } from './browser.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const defaultOut = resolve(here, '../docs/images')
const vendor = resolve(here, '../editor/vendor')

// ---- PNG: read an 8-bit RGB or RGBA file, write a palette PNG ----
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = (b) => { let c = -1; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }

// { W, H, px }: px is RGB, 3 bytes per pixel
export function readPng(buf) {
  let p = 8, W, H, ct
  const idat = []
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len)
    if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || d[12] || (d[9] !== 2 && d[9] !== 6)) throw new Error('only 8-bit RGB or RGBA without interlace'); ct = d[9] }
    if (t === 'IDAT') idat.push(d)
    p += 12 + len
  }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = W * bpp, px = Buffer.alloc(W * H * 3)
  let prev = Buffer.alloc(st)
  for (let y = 0; y < H; y++) {
    const f = raw[y * (st + 1)], row = Buffer.from(raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)))
    for (let i = 0; i < st; i++) {
      const a = i >= bpp ? row[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0
      let v = row[i]
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      row[i] = v & 255
    }
    for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) px[(y * W + x) * 3 + k] = row[x * bpp + k]
    prev = row
  }
  return { W, H, px }
}

function filtered(data, H, rowLen, b) {
  const out = Buffer.alloc(H * (rowLen + 1))
  let pr = Buffer.alloc(rowLen)
  for (let y = 0; y < H; y++) {
    const r = data.subarray(y * rowLen, (y + 1) * rowLen)
    let best, bs = Infinity
    for (let f = 0; f < 5; f++) {
      const o = Buffer.alloc(rowLen)
      let s = 0
      for (let i = 0; i < rowLen; i++) {
        const a = i >= b ? r[i - b] : 0, u = pr[i], c = i >= b ? pr[i - b] : 0
        let pv = 0
        if (f === 1) pv = a; else if (f === 2) pv = u; else if (f === 3) pv = (a + u) >> 1
        else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); pv = pa <= pb && pa <= pc ? a : pb <= pc ? u : c }
        o[i] = (r[i] - pv) & 255
        s += o[i] < 128 ? o[i] : 256 - o[i]
      }
      if (s < bs) { bs = s; best = [f, o] }
    }
    out[y * (rowLen + 1)] = best[0]
    best[1].copy(out, y * (rowLen + 1) + 1)
    pr = r
  }
  return out
}

// A palette PNG with K colours: k-means on every 7th pixel (start: luminance quantiles, 8 rounds), Floyd-Steinberg dither scaled by 0.6.
export function palettePng({ W, H, px }, K = 256) {
  const N = W * H, samp = []
  for (let i = 0; i < N; i += 7) samp.push(i)
  let C = []
  const sorted = samp.map((i) => [px[i * 3] * 0.3 + px[i * 3 + 1] * 0.59 + px[i * 3 + 2] * 0.11, i]).sort((a, b) => a[0] - b[0])
  for (let k = 0; k < K; k++) { const i = sorted[Math.floor((k + 0.5) / K * sorted.length)][1]; C.push([px[i * 3], px[i * 3 + 1], px[i * 3 + 2]]) }
  const near = (r, g, b) => { let bi = 0, bd = 1e9; for (let k = 0; k < C.length; k++) { const c = C[k], d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < bd) { bd = d; bi = k } } return bi }
  for (let it = 0; it < 8; it++) {
    const acc = C.map(() => [0, 0, 0, 0])
    for (const i of samp) { const a = acc[near(px[i * 3], px[i * 3 + 1], px[i * 3 + 2])]; a[0] += px[i * 3]; a[1] += px[i * 3 + 1]; a[2] += px[i * 3 + 2]; a[3]++ }
    C = C.map((c, k) => (acc[k][3] ? [acc[k][0] / acc[k][3], acc[k][1] / acc[k][3], acc[k][2] / acc[k][3]] : c))
  }
  C = C.map((c) => c.map((v) => Math.round(v)))
  const cache = new Map()
  const nearC = (r, g, b) => { const key = (r << 16) | (g << 8) | b; let v = cache.get(key); if (v === undefined) { v = near(r, g, b); cache.set(key, v) } return v }
  const err = new Float32Array(N * 3), idx = Buffer.alloc(N), D = 0.6
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x, v = [0, 1, 2].map((k) => Math.max(0, Math.min(255, Math.round(px[i * 3 + k] + err[i * 3 + k] * D))))
      const k = nearC(v[0], v[1], v[2])
      idx[i] = k
      for (let j = 0; j < 3; j++) {
        const e = v[j] - C[k][j]
        if (x + 1 < W) err[(i + 1) * 3 + j] += e * 7 / 16
        if (y + 1 < H) { if (x) err[(i + W - 1) * 3 + j] += e * 3 / 16; err[(i + W) * 3 + j] += e * 5 / 16; if (x + 1 < W) err[(i + W + 1) * 3 + j] += e / 16 }
      }
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 3
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('PLTE', Buffer.from(C.flat())), chunk('IDAT', zlib.deflateSync(filtered(idx, H, W, 1), { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))])
}

export async function makeCover(outDir = defaultOut, { check = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cover-'))
  try {
    const html = join(dir, 'frame.html')
    const framed = join(dir, 'framed.png')
    for (const name of ['three.module.js', 'three.core.js']) {
      copyFileSync(join(vendor, name), join(dir, name))
    }
    writeFileSync(html, await frame())
    const dom = execFileSync(browserPath(), [
      '--headless', '--hide-scrollbars', '--force-color-profile=srgb', '--window-size=1600,1000',
      '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--run-all-compositor-stages-before-draw', '--dump-dom',
      `--user-data-dir=${join(dir, 'profile')}`, `--screenshot=${framed}`, pathToFileURL(html).href
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    if (!dom.includes('data-cover-ready="true"')) throw new Error('The cover scene did not render')
    const png = palettePng(readPng(readFileSync(framed)), 256)
    const cover = join(outDir, 'cover.png')
    if (check) {
      if (!png.equals(readFileSync(cover))) throw new Error('Cover differs from generator output: run node dev/make-cover.mjs')
      console.log('cover.png matches the generator', png.length, 'bytes')
    } else {
      mkdirSync(outDir, { recursive: true })
      writeFileSync(cover, png)
      console.log('wrote cover.png', png.length, 'bytes')
    }
    if (process.env.COVER_KEEP) {
      mkdirSync(process.env.COVER_KEEP, { recursive: true })
      copyFileSync(framed, join(process.env.COVER_KEEP, 'framed.png'))
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const check = args[0] === '--check'
  const outDir = args[check ? 1 : 0]
  await makeCover(outDir ? resolve(outDir) : undefined, { check })
}
