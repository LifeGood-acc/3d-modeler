// The second plugin id: dev/make-precise.mjs makes the precise edition from THIS tree plus the precise kernel of the full tree. These tests keep the two
// editions apart (the small tree has no LGPL part and no edition flag on) and prove the made folder: manifest, kernel files, its own tests (soap dish
// watertight, closed formulas, STEP). They need a full tree (env PRECISE_SOURCE); without it they are skipped with the reason.
import test from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { spawnSync, execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { edition } from '../editor/src/edition.js'
import { parseArgs, checkSource, make } from '../dev/make-precise.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const { source } = parseArgs([])
const have = !!source && existsSync(join(source, 'editor/vendor/occt/replicad_single.wasm.gz'))
const skip = have ? false : 'no full tree: set PRECISE_SOURCE to one'

test('the small edition stays small: flag off, nothing of the precise kernel is tracked outside precise/ and the build script', () => {
  assert.equal(edition.precise, false)
  const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  const bad = files.filter((f) => !f.startsWith('precise/') && f !== 'dev/make-precise.mjs' && f !== 'test/precise-build.test.mjs' && /occt|opencascade|replicad|lgpl|\.gz$/i.test(f))
  assert.deepEqual(bad, [])
  const overlay = files.filter((f) => f.startsWith('precise/overlay/') || f.startsWith('precise/test/'))
  assert.ok(overlay.length >= 6, 'the overlay and the precise tests are in the repository')
  assert.ok(!files.some((f) => /replicad_single|\.wasm/.test(f) && f.startsWith('precise/')), 'no binary kernel file is committed: it comes from the source tree by SHA-256')
})

test('the source tree is checked by SHA-256 before anything is copied; a missing tree, an unknown argument and no source at all are errors', { skip }, async () => {
  assert.deepEqual(checkSource(source).bad, [])
  const spec = JSON.parse(readFileSync(join(root, 'precise/sources.json'), 'utf8'))
  assert.ok(Object.keys(spec.files).some((f) => f.endsWith('replicad_single.wasm.gz')))
  await assert.rejects(() => make({ source: join(tmpdir(), 'no-such-tree'), out: join(tmpdir(), 'x-precise-never') }), /does not match/)
  const r = spawnSync(process.execPath, [join(root, 'dev/make-precise.mjs'), '--bogus'], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  const none = spawnSync(process.execPath, [join(root, 'dev/make-precise.mjs'), '--check'], { encoding: 'utf8', env: { ...process.env, PRECISE_SOURCE: '' } })
  assert.equal(none.status, 1, 'without --source and PRECISE_SOURCE nothing is guessed')
  assert.match(none.stderr, /no source tree given/)
})

test('a source file that differs by one line stops --check (exit 1) and the build, and no output folder is made', { skip }, async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'precise-src-'))
  try {
    const spec = JSON.parse(readFileSync(join(root, 'precise/sources.json'), 'utf8'))
    for (const f of Object.keys(spec.files)) {
      mkdirSync(dirname(join(tmp, f)), { recursive: true })
      copyFileSync(join(source, f), join(tmp, f))
    }
    const ok = spawnSync(process.execPath, [join(root, 'dev/make-precise.mjs'), '--check', '--source', tmp], { encoding: 'utf8' })
    assert.equal(ok.status, 0, 'the unchanged copy passes (the check is not always red)')
    appendFileSync(join(tmp, 'editor/src/kernel-occt.js'), '\n// changed\n')
    const bad = spawnSync(process.execPath, [join(root, 'dev/make-precise.mjs'), '--check', '--source', tmp], { encoding: 'utf8' })
    assert.equal(bad.status, 1)
    assert.match(bad.stderr, /editor\/src\/kernel-occt\.js: differs/)
    const out = join(tmp, 'out-never')
    const mk = spawnSync(process.execPath, [join(root, 'dev/make-precise.mjs'), '--source', tmp, '--out', out], { encoding: 'utf8' })
    assert.equal(mk.status, 1)
    assert.ok(!existsSync(out), 'nothing is made')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('the made folder is the second plugin: own id, LGPL kernel present, its tests green (soap dish watertight, formulas, STEP, self-check)', { skip }, async () => {
  const out = mkdtempSync(join(tmpdir(), 'modeler-precise-'))
  try {
    const dir = join(out, 'p')
    await make({ source, out: dir })
    const m = JSON.parse(readFileSync(join(dir, 'orca-plugin.json'), 'utf8'))
    assert.equal(m.id, '3d-modeler-precise')
    assert.notEqual(m.id, JSON.parse(readFileSync(join(root, 'orca-plugin.json'), 'utf8')).id, 'a second id: both can be installed side by side')
    assert.equal(readFileSync(join(dir, 'editor/src/edition.js'), 'utf8').includes('precise: true'), true)
    for (const f of ['editor/vendor/occt/replicad_single.wasm.gz', 'editor/src/kernel-occt.js', 'editor/worker-precise.js', 'licenses/LICENSE-LGPL-2.1.txt', 'licenses/source/QUELLANGEBOT.md']) assert.ok(existsSync(join(dir, f)), f)
    assert.ok(!existsSync(join(dir, 'test/license.test.mjs')), 'the small edition license test is not part of the precise folder')
    assert.ok(!existsSync(join(dir, 'precise')) && !existsSync(join(dir, 'dev/make-precise.mjs')), 'the build material stays behind')
    const r = spawnSync(process.execPath, ['--test', 'test/precise-edition.test.mjs', 'test/selfcheck.test.mjs', 'test/occ.test.mjs'], { cwd: dir, encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } }) // without the variable the child is a real run, not a part of this one
    assert.equal(r.status, 0, r.stdout.split('\n').filter((l) => /✖|fail/.test(l)).join('\n') + r.stderr.slice(-400))
    const n = Number((/tests (\d+)/.exec(r.stdout) || [])[1])
    assert.ok(n >= 20, `the precise tests really ran (${n} tests)`)
    // a second make over the same folder replaces it; a folder this script did not make is refused
    await make({ source, out: dir })
    await assert.rejects(() => make({ source, out }), /not made by this script/)
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})
