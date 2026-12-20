#!/usr/bin/env node
// Real input events, an in-page save dialog, and a 3MF read back independently.
// node dev/e2e-plate-export.mjs [--out /path/to/plate.3mf]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { launch } from './cdp.mjs'

const outIndex = process.argv.indexOf('--out')
const out = outIndex < 0 ? null : process.argv[outIndex + 1]
if (outIndex >= 0 && !out?.endsWith('.3mf')) throw new Error('--out needs a .3mf path')
const browser = await launch({ width: 1100, height: 720 })
const downloads = mkdtempSync(join(tmpdir(), 'm3d-downloads-'))
const text = (id) => browser.ev(`document.getElementById(${JSON.stringify(id)}).textContent`)
const active = () => browser.ev('document.activeElement.id')
const wait = (expression, description) => browser.waitFor(expression, 15000, description)
const prepare = async () => {
  await browser.key('Enter')
  await wait(`document.activeElement.id === 'b-ex-make' && document.activeElement.textContent === 'Datei speichern …'`, 'prepared copy and restored focus')
}
const hostDialog = async (option, edit) => {
  const suggested = await text('ex-name')
  await browser.key('Enter')
  await wait('document.querySelector("dialog[open]")', 'simulated save dialog')
  const ax = await browser.ax('dialog[open]')
  assert.equal(ax.role, 'dialog')
  assert.equal(ax.name, 'Datei speichern (Simulation)')
  assert.equal(await browser.ev('document.querySelector("dialog[open] p").textContent'), suggested)
  if (edit) {
    await browser.ev(`window.__outside(${JSON.stringify(edit)})`)
    await wait(`document.getElementById('ex-result').textContent.includes('bereits die ältere Kopie')`, 'stale save warning while the host dialog is open')
  }
  if (option === 'cancel') await browser.key('Escape')
  else await browser.click(`dialog[open] button[value="${option}"]`)
  await wait(`!document.querySelector('dialog[open]') && document.activeElement.id === ${JSON.stringify(edit ? 'b-ex-close' : 'b-ex-make')}`, 'save dialogue closed and focus restored')
}

function readModel(bytes) {
  return JSON.parse(execFileSync('python3', ['-c', [
    'import io, json, sys, zipfile, xml.etree.ElementTree as ET',
    'with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as archive:',
    '    root = ET.fromstring(archive.read("3D/3dmodel.model"))',
    '    vertices = root.findall(".//{*}vertex")',
    '    axes = [[float(v.attrib[k]) for v in vertices] for k in "xyz"]',
    '    print(json.dumps({"unit": root.attrib["unit"], "bounds": [max(a)-min(a) for a in axes]}))'
  ].join('\n')], { input: bytes, encoding: 'utf8' }))
}

async function downloadedCopy(bounds) {
  const saved = await browser.ev('window.__saved')
  assert.equal(saved.mime, 'model/3mf')
  assert.match(saved.name, /^Export plate-r\d+-\d{8}T\d{9}Z\.3mf$/)
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    if (readdirSync(downloads).includes(saved.name)) {
      const bytes = readFileSync(join(downloads, saved.name))
      assert.equal(bytes.length, saved.bytes)
      assert.deepEqual(readModel(bytes), { unit: 'millimeter', bounds })
      return bytes
    }
    await delay(50)
  }
  throw new Error(`no browser download for ${saved.name}`)
}

try {
  const policy = await browser.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads })
  assert.equal(policy.error, undefined, JSON.stringify(policy.error))
  await browser.open('/h/index.html?demo=plate&lang=de&download=1')
  await wait(`window.__h?.state.build?.analysis.size_mm.join(',') === '100,50,6'`, 'original plate')
  await browser.click('input[data-name="inset"]')
  await wait(`document.getElementById('hole-reference').textContent.includes('X 8 mm / Y 8 mm')`, '8 mm reference during editing')
  assert.match(await text('hole-reference'), /Ø 5 mm/)
  await browser.click('input[data-name="length"]')
  await browser.key('ArrowUp', 8)
  await browser.key('ArrowUp', 8)
  await wait(`window.__h.state.build.analysis.size_mm.join(',') === '120,50,6' && !document.getElementById('b-export').disabled`, 'resized plate')
  assert.equal(await browser.ev('JSON.parse(window.__docText).params.length.value'), 120)
  const resizedRecipe = await browser.ev('window.__docText')
  console.log('Plate: 100 → 120 × 50 × 6 mm; Ø 5 mm with 8 mm center references')

  await browser.click('#b-export')
  assert.equal(await browser.ev('document.activeElement.dataset.v'), 'file')
  assert.match(await text('ex-name'), /^Export plate-r\d+-\d{8}T\d{9}Z\.3mf$/)
  assert.equal(await text('ex-dimensions'), '120 × 50 × 6 mm')
  assert.equal(await text('ex-unit'), 'Millimeter')
  assert.equal(await text('ex-axes'), 'Z oben')
  assert.match(await text('ex-note'), /Dreiecke.*Parameter und Merkmale/)
  await browser.key('Tab', 8)
  assert.equal(await active(), 'b-ex-make')
  assert.equal((await browser.ax('#b-ex-make')).name, 'Export vorbereiten')
  await prepare()
  assert.match(await text('ex-save-warning'), /Brich den Speicherdialog ab/)
  assert.equal(await text('ex-size-label'), 'Dateigröße')
  assert.equal(await browser.ev('window.__saveRequests'), 0)
  await hostDialog('cancel')
  assert.match(await text('ex-result'), /abgebrochen/)
  assert.equal(await browser.ev('window.__saved'), null)
  await hostDialog('error')
  assert.match(await text('ex-result'), /fehlgeschlagen/)
  assert.equal(await browser.ev('window.__saved'), null)
  await hostDialog('save')
  const bytes = await downloadedCopy([120, 50, 6])
  assert.equal(await browser.ev('window.__docText'), resizedRecipe)
  console.log(`3MF: ${bytes.length} bytes, millimeter, bounds 120 × 50 × 6; cancel and error recovered`)

  await browser.key('Escape')
  await browser.click('#b-export')
  await browser.key('Tab', 8)
  await prepare()
  await browser.ev('window.__outside("{")')
  await wait(`document.getElementById('b-ex-make').disabled && document.getElementById('b-export').disabled && window.__h.state.exported === null`, 'invalid external edit drops the prepared copy')
  assert.match(await text('ex-result'), /Rezept hat sich geändert/)
  assert.equal(await active(), 'b-ex-close')
  await browser.key('Escape')
  assert.equal(await active(), 'gl')
  assert.equal(await browser.ev('window.__saveRequests'), 3)
  await browser.ev(`window.__outside(${JSON.stringify(resizedRecipe)})`)
  await wait(`!document.getElementById('b-export').disabled`, 'export is available after repaired recipe')
  await browser.click('#b-export')
  await browser.key('Tab', 8)
  await prepare()
  await browser.ev(`window.__outside(${JSON.stringify(resizedRecipe.replace('"value": 120', '"value": 110'))})`)
  await wait(`document.getElementById('b-ex-make').disabled && window.__h.state.exported === null`, 'valid external edit drops the prepared copy')
  assert.equal(await browser.ev('window.__saveRequests'), 3)
  console.log('Valid and invalid external recipe edits both invalidate a prepared copy')

  const changedRecipe = (length) => resizedRecipe.replace('"value": 120', `"value": ${length}`)
  async function reopenExport(length) {
    await browser.key('Escape')
    await wait(`window.__h.state.build.analysis.size_mm[0] === ${length} && !document.getElementById('b-export').disabled`, 'current build after outside edit')
    await browser.click('#b-export')
    await browser.key('Tab', 8)
    await prepare()
  }
  await reopenExport(110)
  const filesBeforeCancel = readdirSync(downloads)
  await hostDialog('cancel', changedRecipe(130))
  assert.match(await text('ex-result'), /Speichern der älteren Kopie abgebrochen/)
  assert.deepEqual(readdirSync(downloads), filesBeforeCancel)
  assert.equal(await browser.ev('window.__docText'), changedRecipe(130))
  await reopenExport(130)
  await hostDialog('save', resizedRecipe)
  assert.match(await text('ex-result'), /Orca hat die ältere Kopie gespeichert/)
  assert.equal(await browser.ev('window.__docText'), resizedRecipe)
  await wait(`window.__h.state.build.analysis.size_mm[0] === 120 && !document.getElementById('b-export').disabled`, 'latest outside recipe remains active')
  await downloadedCopy([130, 50, 6])
  assert.equal(readdirSync(downloads).length, 2)
  console.log('An external edit during the host dialog keeps the new recipe. Cancel writes nothing; confirm writes the labelled older snapshot.')

  await browser.open('/h/index.html?demo=spacing&lang=en')
  await wait('window.__h?.state.build && !document.getElementById("b-export").disabled', 'spacing plate')
  await browser.click('input[data-name="diameter"]')
  await wait(`document.getElementById('hole-reference').textContent.includes('Inner rims 40 mm')`, 'inner rim distance')
  assert.match(await text('hole-reference'), /Ø 20 mm.*Center to center 60 mm/)
  await browser.key('ArrowUp')
  await wait(`document.getElementById('hole-reference').textContent.includes('Inner rims 39 mm')`, 'updated distance during editing')
  await browser.open('/h/index.html?demo=separate&lang=de')
  await wait('window.__h?.state.build && !document.getElementById("b-export").disabled', 'plate with separate bores')
  await browser.click('input[data-name="right_d"]')
  await wait(`document.getElementById('hole-reference').textContent.includes('Innenkanten 40 mm')`, 'two individual hole steps')
  assert.match(await text('hole-reference'), /Nächste Bohrung: Left.*Mitte–Mitte 60 mm/)
  await browser.key('ArrowUp')
  await browser.key('ArrowUp')
  await wait(`document.getElementById('hole-reference').textContent.includes('Innenkanten 39 mm')`, 'different diameters use both radii')
  await browser.click('#tab-features')
  await browser.click('[role="option"][data-i="1"]')
  await wait(`document.getElementById('hole-reference').textContent.includes('Nächste Bohrung: Right')`, 'feature selection also compares separate bores')
  await browser.click('#b-measure')
  assert.match(await text('measure-bar'), /Messwerte aus dem Dreiecksnetz sind Näherungen/)
  assert.equal(await browser.ev(`document.getElementById('hole-reference').hidden`), true)
  assert.deepEqual(browser.logs().filter((s) => /EXCEPTION|csp-violation|unhandledrejection/.test(s)), [])
  if (out) writeFileSync(out, bytes, { flag: 'wx' })
  console.log('Hole spacing: Ø 20 mm, 60 mm between centers, 40 mm between inner rims')
} finally {
  await browser.close()
  rmSync(downloads, { recursive: true, force: true })
}
