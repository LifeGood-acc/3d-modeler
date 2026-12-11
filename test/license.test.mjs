// The license duties of the SMALL edition as checks: what is in the package is what the license pages say, and no LGPL library is in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { t } from '../editor/src/strings.js'
import { edition } from '../editor/src/edition.js'

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/
const url = (p) => new URL('../' + p, import.meta.url)
const read = (p) => readFileSync(url(p), 'utf8')
const vendor = JSON.parse(read('dev/vendor.json'))
const manifest = JSON.parse(read('orca-plugin.json'))
const pkg = JSON.parse(read('package.json'))
const liz = read('LICENSES.md')
const walkFiles = (dir, out = []) => {
  for (const n of readdirSync(url(dir))) {
    const rel = dir === '.' ? n : `${dir}/${n}`
    if (n === '.git' || n === 'node_modules') continue
    statSync(url(rel)).isDirectory() ? walkFiles(rel, out) : out.push(rel)
  }
  return out
}
const files = walkFiles('.')

test('this is the small edition: no precise kernel, the flag says so', () => {
  assert.equal(edition.precise, false)
})
test('the license is the same everywhere: manifest, package.json, and the package contains exactly MIT and Apache-2.0 parts', () => {
  assert.equal(manifest.license, 'MIT AND Apache-2.0')
  assert.equal(pkg.license, manifest.license)
  assert.deepEqual([...new Set(vendor.packages.map((p) => p.license))].sort(), ['Apache-2.0', 'MIT'])
  assert.match(read('LICENSE'), /^MIT License/m)
})
test('LICENSES.md names every vendored package with its version and license, and the plugin version', () => {
  for (const p of vendor.packages) {
    const row = liz.split('\n').find((l) => l.startsWith('|') && l.toLowerCase().includes(p.name.replace('three', 'three.js')))
    assert.ok(row, `${p.name} has a row`)
    assert.ok(row.includes(p.version), `${p.name} version ${p.version} in its row`)
    assert.ok(row.includes(p.license), `${p.name} license ${p.license} in its row`)
  }
  assert.ok(liz.includes(`| ${manifest.version} |`), 'the plugin version in the table is the manifest version')
})
test('no LGPL library is in the package: no OpenCascade or replicad file, no license folder, no source archive, and the only WebAssembly file is manifold.wasm', () => {
  assert.ok(!existsSync(url('licenses')), 'no licenses/ folder (it held the LGPL texts and the source offer)')
  const bad = files.filter((f) => /occt|opencascade|replicad|lgpl|\.tar|\.tgz|\.zip|\.gz$/i.test(f))
  assert.deepEqual(bad, [], 'no file named after the precise kernel, an LGPL text or an archive')
  assert.deepEqual(files.filter((f) => /\.wasm$/.test(f)), ['editor/vendor/manifold.wasm'])
  for (const f of files.filter((f) => f.startsWith('editor/vendor/') && /\.(wasm|js)$/.test(f))) {
    const text = readFileSync(url(f)).toString('latin1')
    assert.ok(!/Open ?CASCADE|opencascade|BRepPrimAPI|TKernel|replicad/i.test(text), `${f} carries nothing of the precise kernel`)
  }
  assert.ok(!files.some((f) => /^editor\/vendor\/(occt|replicad)\//.test(f)))
})
test('every vendored file is exactly what dev/vendor.json says (SHA-256), no file of the vendor folder is missing from it, and the wasm file is raw', () => {
  const listed = new Set()
  for (const p of vendor.packages) for (const f of p.files) {
    listed.add(f.to)
    assert.equal(createHash('sha256').update(readFileSync(url(f.to))).digest('hex'), f.sha256, f.to)
    assert.ok(!f.gzip, `${f.to} is not compressed (the catalog accepts no .gz)`)
  }
  assert.deepEqual(files.filter((f) => f.startsWith('editor/vendor/') && !listed.has(f)), [], 'every file in editor/vendor is listed in dev/vendor.json')
  assert.equal(readFileSync(url('editor/vendor/manifold.wasm')).subarray(0, 4).toString('latin1'), '\0asm', 'manifold.wasm is a WebAssembly file as it is')
})
test('the written texts say what the package holds: not included, nothing LGPL, the precise kernel is in the separate plugin 3D Modeler Precise (linked); the texts are English and carry no e-mail address', () => {
  const readme = read('README.md')
  const notices = read('THIRD_PARTY_NOTICES.md')
  for (const [name, text] of [['README.md', readme], ['LICENSES.md', liz], ['THIRD_PARTY_NOTICES.md', notices]]) {
    assert.ok(/not included|not part of this package|not in this package/i.test(text), `${name} says the precise kernel is not included`)
    assert.ok(!EMAIL.test(text.replace(/noreply@invalid\.example/g, '')), `${name} has no e-mail address`)
    assert.ok(text.includes('https://github.com/LifeGood-acc/3d-modeler-precise'), `${name} links the separate plugin 3D Modeler Precise`)
    assert.ok(!/later version may|nothing is promised/i.test(text), `${name} no longer says the precise kernel may come later (it is published as 3D Modeler Precise)`)
  }
  // review 1196 (P3-1, P3-2): the agent guide links the precise edition too, as CHANGELOG 0.14.1 says, and no text names it by the old word "full edition"
  const guide = read('docs/AGENT-GUIDE.md')
  assert.ok(guide.includes('https://github.com/LifeGood-acc/3d-modeler-precise'), 'docs/AGENT-GUIDE.md links the separate plugin 3D Modeler Precise')
  for (const [name, text] of [['README.md', readme], ['LICENSES.md', liz], ['THIRD_PARTY_NOTICES.md', notices], ['docs/AGENT-GUIDE.md', guide]]) assert.ok(!/full edition/i.test(text), `${name} says 3D Modeler Precise, not "full edition"`)
  assert.ok(/no LGPL part in this package/i.test(readme))
  assert.ok(/both plugins can be installed together/i.test(readme) && /both open `\.3dparam`/.test(readme), 'the README says both plugins can be installed together, and that both open .3dparam')
  assert.ok(/Can be installed with 3D Modeler Precise, recommended for fillets, chamfers, shells/.test(manifest.description) && manifest.description.includes('github.com/LifeGood-acc/3d-modeler-precise') && !/only one|not both/i.test(manifest.description), 'the manifest description links the precise edition and says both can be installed')
  for (const f of ['LICENSES.md', 'THIRD_PARTY_NOTICES.md', 'docs/VENDORED.md']) {
    const german = /\b(und|nicht|wird|dass|oder|eine)\b|[äöüß]/i
    const hit = read(f).split('\n').find((l) => german.test(l.replace(/`[^`]*`/g, '')))
    assert.equal(hit, undefined, `${f}: ${hit}`)
  }
})
test('the interface (More > Licenses and sources) lists what the package holds and says what is left out, in German and English; it has no OpenCascade notice, file or offer', () => {
  for (const lang of ['de', 'en']) {
    const names = t(lang, 'about_list').map(([n]) => n)
    assert.deepEqual(names, ['manifold-3d 3.5.5', 'three.js 0.187.0'], lang)
    assert.ok(t(lang, 'about_precise').includes('OpenCascade'), `${lang}: the left-out part is named`)
    assert.ok(t(lang, 'about_files').includes('LICENSES.md'))
    for (const k of ['about_occt', 'about_swap', 'about_offer']) assert.equal(t(lang, k), k, `${lang}: ${k} does not exist in this edition (the key is returned)`)
  }
})
test('no public file carries a private e-mail address, a personal name or a local path', () => {
  const skip = /^(editor\/vendor\/|editor\/shared\/|\.git\/|dev\/privacy-(check\.sh|words\.local)$)/
  const bad = [
    ['an e-mail address', EMAIL],
    ['a local user path', /\/Users\/[A-Za-z]|\/home\/[a-z]/],
    ['a private name', new RegExp(['manu' + 'el', 'lp' + 'gamer', 'gm' + 'ail', 'orca-work' + 'spaces'].join('|'), 'i')],
    ['a handle outside the repository name', /life-?good(?!-acc(\/3d-modeler| and contributors))/i]
  ]
  const hits = []
  for (const f of files) {
    if (skip.test(f) || /\.(wasm|gz|png|jpg|ico)$/.test(f) || f === 'package-lock.json') continue
    const text = readFileSync(url(f), 'utf8')
    for (const [what, re] of bad) {
      const m = text.match(re)
      if (m && !(what === 'an e-mail address' && /^(noreply|user|name)@(invalid|example)/.test(m[0]))) hits.push(`${f}: ${what} ("${m[0]}")`)
    }
  }
  assert.deepEqual(hits, [])
})

test('the manifest description is short: 200 to 250 characters, English (item 1196)', () => {
  const n = manifest.description.length
  assert.ok(n >= 200 && n <= 250, `the description has ${n} characters`)
})
