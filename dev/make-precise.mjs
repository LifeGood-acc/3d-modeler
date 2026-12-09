#!/usr/bin/env node
// Makes the PRECISE edition of the 3D Modeler as a separate plugin folder (second plugin id "3d-modeler-precise"), from this repository (the small edition)
// plus the precise kernel of the full tree. Nothing here is published: the folder is for local use and tests until the license questions are answered by the
// person who owns the project (source copy, contact line). The small edition in this repository is not touched and stays free of any LGPL part.
//
//   node dev/make-precise.mjs [--source <full tree>] [--out <folder>] [--check]
//
//   --source  the full tree that holds OpenCascade, replicad and kernel-occt.js (or env PRECISE_SOURCE; one of the two is required, no path is built in)
//   --out     the folder to make (default: next to this repository, <repo folder>-precise-dist, so that no test of this tree walks into it; an existing folder is replaced only if this script made it)
//   --check   only verify that every file taken from the source matches precise/sources.json (SHA-256), make nothing
//
// What is made: every tracked file of this repository (without the tests that describe the small edition), then precise/overlay on top (edition flag, the
// engines seam, tools/precise.mjs), then the files named in precise/sources.json from the source tree, then three generated files: the license texts of the
// OpenCascade part (editor/src/strings-edition.js, taken from the source tree's strings.js), the manifest (other id and name, license, the rounded-box template)
// and the template list. Exit 0 = made (or checked), 1 = a file differs or is missing, 2 = wrong command line.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const MARK = '.precise-edition'
// tests that describe the small edition (they check that no LGPL part is in the package); the precise edition has its own in precise/test
const SMALL_ONLY_TESTS = ['test/license.test.mjs', 'test/release.test.mjs', 'test/precise-build.test.mjs']
const sha = (b) => createHash('sha256').update(b).digest('hex')

export function parseArgs(argv) {
  const o = { source: process.env.PRECISE_SOURCE ? resolve(process.env.PRECISE_SOURCE) : null, out: join(dirname(root), basename(root) + '-precise-dist'), check: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--check') o.check = true
    else if (a === '--source' && argv[i + 1]) o.source = resolve(argv[++i])
    else if (a === '--out' && argv[i + 1]) o.out = resolve(argv[++i])
    else throw new Error(`unknown or incomplete argument: ${a}`)
  }
  return o
}

// Reads every file of precise/sources.json from the source tree ONCE: -> { spec, bad: [{ file, problem }], bytes: Map(file -> the bytes that were hashed) }.
// The build writes exactly these bytes, so a file that changes after the check cannot slip through unchecked.
export function checkSource(source) {
  const spec = JSON.parse(readFileSync(join(root, 'precise', 'sources.json'), 'utf8'))
  const bad = []
  const bytes = new Map()
  if (!source) return { spec, bad: [{ file: '(source)', problem: 'no source tree given: use --source <full tree> or set PRECISE_SOURCE' }], bytes }
  for (const [f, want] of Object.entries(spec.files)) {
    const p = join(source, f)
    if (!existsSync(p)) {
      bad.push({ file: f, problem: 'missing' })
      continue
    }
    const b = readFileSync(p)
    if (sha(b) !== want) bad.push({ file: f, problem: 'differs from precise/sources.json' })
    else bytes.set(f, b)
  }
  return { spec, bad, bytes }
}

const q = (s) => JSON.stringify(s)
// the texts of "More > Licenses and sources" and the rounded-box template names, taken from the source tree's strings.js, as the module strings-edition.js
async function stringsEdition(bytes) {
  // imported from a private temporary copy of the checked bytes (strings.js needs contact.js next to it), never from the source tree a second time
  const tmp = mkdtempSync(join(tmpdir(), 'precise-strings-'))
  let STRINGS
  try {
    for (const f of ['strings.js', 'contact.js']) writeFileSync(join(tmp, f), bytes.get('editor/src/' + f))
    ;({ STRINGS } = await import(pathToFileURL(join(tmp, 'strings.js')).href))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  const keys = ['about_lead', 'about_list', 'about_occt', 'about_swap', 'about_offer', 'about_files', 'tpl_rounded', 'tpl_rounded_hint']
  const part = (lang) => {
    const o = {}
    for (const k of keys) {
      if (STRINGS[lang][k] === undefined) throw new Error(`the source tree has no text ${k} (${lang})`)
      o[k] = STRINGS[lang][k]
    }
    return o
  }
  return `// GENERATED by dev/make-precise.mjs from the full tree's editor/src/strings.js: the texts of the precise edition (the OpenCascade notice, the replaceable file,\n// the source offer) and the rounded-box template. Do not edit.\nexport const de = ${JSON.stringify(part('de'), null, 2)}\n\nexport const en = ${JSON.stringify(part('en'), null, 2)}\n`
}

export async function make({ source, out }) {
  const { spec, bad, bytes } = checkSource(source)
  if (bad.length) throw Object.assign(new Error('source tree does not match precise/sources.json: ' + bad.map((b) => `${b.file} (${b.problem})`).join(', ')), { exit: 1 })
  if (existsSync(out)) {
    if (!existsSync(join(out, MARK))) throw Object.assign(new Error(`${out} exists and was not made by this script; remove it or choose another --out`), { exit: 1 })
    rmSync(out, { recursive: true, force: true })
  }
  mkdirSync(out, { recursive: true })
  // 1. the small edition's tracked files
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
  for (const f of tracked) {
    if (f.startsWith('precise/') || f === 'dev/make-precise.mjs' || SMALL_ONLY_TESTS.includes(f)) continue
    mkdirSync(dirname(join(out, f)), { recursive: true })
    cpSync(join(root, f), join(out, f))
  }
  // 2. the overlay (edition flag, engines seam, tools/precise.mjs) and the precise edition's own tests
  cpSync(join(root, 'precise', 'overlay'), out, { recursive: true })
  for (const n of readdirSync(join(root, 'precise', 'test'))) cpSync(join(root, 'precise', 'test', n), join(out, 'test', n))
  // 3. the precise kernel and its license material, from the source tree (already verified)
  for (const f of Object.keys(spec.files)) {
    if (f === 'editor/src/strings.js' || f === 'editor/src/contact.js' || f === 'orca-plugin.json') continue // read, not copied (contact.js is only needed by the source's strings.js)
    mkdirSync(dirname(join(out, f)), { recursive: true })
    writeFileSync(join(out, f), bytes.get(f)) // the bytes that were hashed, not a second read
  }
  // 4. generated: texts, template list, manifest
  writeFileSync(join(out, 'editor/src/strings-edition.js'), await stringsEdition(bytes))
  const tpl = readFileSync(join(out, 'editor/src/templates.js'), 'utf8')
  const entry = "  { id: 'flange', key: 'flange' }\n"
  if (!tpl.includes(entry)) throw Object.assign(new Error('editor/src/templates.js changed: the rounded-box entry cannot be placed'), { exit: 1 })
  writeFileSync(join(out, 'editor/src/templates.js'), tpl.replace(entry, "  { id: 'flange', key: 'flange' },\n  { id: 'rounded-box', key: 'rounded' }\n"))
  const man = JSON.parse(readFileSync(join(out, 'orca-plugin.json'), 'utf8'))
  const full = JSON.parse(bytes.get('orca-plugin.json').toString('utf8'))
  man.id = '3d-modeler-precise'
  man.name = '3D Modeler Precise'
  man.description = full.description
  man.license = 'MIT AND LGPL-2.1-only'
  man.contributes.newFiles.push({ id: 'rounded-box', title: '3D Modeler Precise: Rounded box', extension: '.3dparam', template: 'editor/templates/rounded-box.3dparam' })
  writeFileSync(join(out, 'orca-plugin.json'), JSON.stringify(man, null, 2) + '\n')
  writeFileSync(
    join(out, 'PRECISE-EDITION.md'),
    `# 3D Modeler Precise (prepared, not published)\n\nMade by \`dev/make-precise.mjs\` from the small edition (${execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()}) and the precise kernel of the full tree ${spec.sourceVersion} (${spec.sourceCommit}).\nSecond plugin id \`3d-modeler-precise\`: fillet, chamfer, shell and STEP export through OpenCascade (LGPL-2.1), loaded only when needed. The mesh kernel stays the fast way for everything else.\n\nNOT PUBLISHED. Before anyone is given this folder: the source copy and the contact line of the LGPL source offer (licenses/source/QUELLANGEBOT.md) need the owner's release, and the catalog does not take .gz files (the kernel's editor/vendor/occt/replicad_single.wasm.gz is one; manifold.wasm comes raw from the small edition). The small edition stays the one without any LGPL part.\n\nKnown limit: OpenCascade's hollowing fails when a chamfer or fillet SMALLER than the wall comes before the shell (the offset face vanishes); write the shell first, then the chamfer or fillet of the outside (examples/soap-dish.3dparam does).\n`
  )
  writeFileSync(join(out, MARK), 'made by dev/make-precise.mjs\n')
  return out
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2))
    if (o.check) {
      const { bad } = checkSource(o.source)
      if (bad.length) {
        for (const b of bad) console.error(`${b.file}: ${b.problem}`)
        process.exit(1)
      }
      console.log('source tree matches precise/sources.json')
    } else {
      console.log('made ' + (await make(o)))
    }
  } catch (e) {
    console.error(String((e && e.message) || e))
    process.exit(e && e.exit ? e.exit : 2)
  }
}
