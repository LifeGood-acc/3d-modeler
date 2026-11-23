// Release readiness: license line, locked build, vendored files documented, no stray binary files, and the privacy check. (Not about the editor's behaviour.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const isGit = existsSync(join(root, '.git'))
const read = (f) => readFileSync(join(root, f), 'utf8')
const manifest = JSON.parse(read('orca-plugin.json'))
const vendor = JSON.parse(read('dev/vendor.json'))

test('LICENSE carries the agreed copyright line; manifest, package.json and the changelog agree on license and version', () => {
  assert.match(read('LICENSE'), /^Copyright \(c\) 2026 LifeGood-acc and contributors$/m)
  assert.equal(JSON.parse(read('package.json')).license, manifest.license)
  assert.equal(JSON.parse(read('package.json')).version, manifest.version)
  assert.ok(read('CHANGELOG.md').includes(`## ${manifest.version}`), 'a CHANGELOG entry for this version')
})

test('the build is locked: package-lock.json pins every dependency of package.json, and dev/vendor.json records the same tarball integrity', () => {
  const pkg = JSON.parse(read('package.json'))
  const lock = JSON.parse(read('package-lock.json'))
  for (const [name, version] of Object.entries(pkg.dependencies)) {
    assert.equal(lock.packages[`node_modules/${name}`]?.version, version, `${name} is not locked at ${version}`)
    assert.ok(lock.packages[`node_modules/${name}`]?.integrity, `${name} has no integrity hash in the lock file`)
  }
  assert.deepEqual(vendor.packages.map((p) => p.name).sort(), Object.keys(pkg.dependencies).sort(), 'every dependency is a vendored package and the other way round')
  for (const p of vendor.packages) {
    assert.equal(lock.packages[`node_modules/${p.name}`].version, p.version, p.name)
    assert.equal(lock.packages[`node_modules/${p.name}`].integrity, p.integrity, `${p.name}: integrity in the lock file and in dev/vendor.json`)
  }
})

test('npm run build reproduces editor/vendor (when node_modules is installed)', { skip: !existsSync(join(root, 'node_modules')) && 'run npm ci first' }, () => {
  execFileSync('npm', ['run', '--silent', 'verify-build'], { cwd: root, stdio: 'pipe' })
})

test('docs/VENDORED.md is the page that dev/vendor.json and the files give (origin, version, license, size, SHA-256 of every vendored file)', () => {
  execFileSync(process.execPath, ['dev/gen-vendored.mjs', '--check'], { cwd: root, stdio: 'pipe' })
  const page = read('docs/VENDORED.md')
  for (const p of vendor.packages) for (const f of p.files) {
    assert.ok(page.includes('`' + f.to + '`'), `${f.to} is on the page`)
    assert.ok(page.includes(f.sha256), `${f.to}: its SHA-256 is on the page`)
  }
})

test('only images and WebAssembly are binary files; no archives', { skip: !isGit && 'no git' }, () => {
  const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  const allowed = /\.(png|wasm|wasm\.gz)$/
  const textish = /\.(js|mjs|json|md|html|css|py|sh|txt|svg|yml|3dparam|sha256)$|(^|\/)(LICENSE|\.gitignore|\.gitattributes)$/
  const bad = files.filter((f) => !allowed.test(f) && !textish.test(f))
  assert.deepEqual(bad, [], 'unexpected file types in the repository (the catalog rejects binary files and archives)')
  assert.deepEqual(files.filter((f) => /\.(zip|3mf|gz|tar|tgz|7z|rar|glb|ply|stl|fbx|usdz)$/i.test(f) && !/\.wasm\.gz$/.test(f)), [])
})

test('the manifest names a cover and screenshots that exist, are PNG, and have a text for those who cannot see them', () => {
  assert.equal(manifest.cover.path, 'docs/images/cover.png')
  assert.ok(manifest.cover.alt.length > 20)
  assert.ok(manifest.screenshots.length >= 3)
  for (const s of [manifest.cover, ...manifest.screenshots]) {
    const data = readFileSync(join(root, s.path))
    assert.equal(data.subarray(1, 4).toString(), 'PNG', s.path)
    assert.ok(s.alt.length > 20 && s.alt.length <= 160, `${s.path}: alt text (the catalog allows 160 characters)`)
  }
  assert.ok(manifest.screenshots.every((s) => s.caption && /^(light|dark)$/.test(s.theme)))
})

test('the privacy check finds nothing in files and history', { skip: !isGit && 'no git' }, () => {
  const out = execFileSync('sh', ['dev/privacy-check.sh'], { cwd: root, encoding: 'utf8' })
  assert.match(out, /PRIVACY CHECK PASSED: 0 findings/)
})
