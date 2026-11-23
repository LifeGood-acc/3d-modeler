#!/usr/bin/env node
// Makes the store pictures in docs/images (cover 1600 x 1000, screenshots 1280 x 800, and one narrow 420 x 800 for the README only: the catalog wants screenshots of at least 1280 x 800) from the plugin's own templates and example
// recipes, in headless Chrome through the harness (dev/cdp.mjs). Nothing here reads a file that is not part of the plugin folder. The pictures come from the
// browser harness, not from the Orca window.   node dev/make-shots.mjs [out-dir]
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch } from './cdp.mjs'
import { edition } from '../editor/src/edition.js'

const here = dirname(fileURLToPath(import.meta.url))
const plugin = resolve(here, '..')
const out = process.argv[2] ? resolve(process.argv[2]) : join(plugin, 'docs', 'images')
mkdirSync(out, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tpl = (n) => join(plugin, 'editor', 'templates', n + '.3dparam')
const example = (n) => join(plugin, 'examples', n + '.3dparam')
const needsPrecise = join(plugin, 'test', 'fixtures', 'needs-precise.3dparam') // fillet and shell steps

const b = await launch({ width: 1280, height: 800 })
const load = async (file, { theme = 'light', w = 1280, h = 800, precise = false, notice = false } = {}) => {
  await b.resize(w, h)
  await b.open(`/h/index.html?file=${encodeURIComponent(file)}&lang=en&theme=${theme}`)
  await b.waitFor(notice ? `window.__h && window.__h.state.buildError && window.__h.state.buildError.code === 'noprecise'` : precise ? `window.__h && window.__h.state.build && window.__h.state.build.engine === 'precise' && window.__h.state.build.rev === window.__h.rev` : 'window.__h && window.__h.state.build', 60000, 'the build')
  await sleep(700)
}
const shot = async (name) => { await sleep(300); await b.shot(join(out, name)); console.log('wrote', name) }
try {
  // the cover: a recipe with several parts (a box and its lid), three columns
  await load(tpl('enclosure'), { w: 1600, h: 1000 })
  await shot('cover.png')
  // the plate with its parameters
  await load(tpl('plate'))
  await shot('params-light.png')
  if (edition.precise) {
    // the precise kernel: a rounded box (fillet), made exact
    await load(tpl('rounded-box'), { precise: true })
    await shot('precise-light.png')
  } else {
    // the small edition: a recipe with fillet and shell steps opens with a notice, the steps stay listed
    await load(needsPrecise, { notice: true })
    await shot('notice-light.png')
    // and the "+ Feature" menu: those steps are marked as needing the precise kernel
    await load(tpl('plate'))
    await b.click('#f-add')
    await b.waitFor(`document.querySelector('.menu button.unavailable')`, 5000, 'the menu')
    await shot('menu-light.png')
    await b.key('Escape')
  }
  // an example recipe on the dark theme, with the check card
  await load(example('pipe-clamp'), { theme: 'dark' })
  await shot('check-dark.png')
  // the export dialog with a finished copy
  await load(example('flange'))
  await b.click('#b-export')
  await b.waitFor(`document.querySelector('#b-ex-make')`, 5000, 'the export dialog')
  await b.click('#b-ex-make')
  await b.waitFor(`document.getElementById('b-ex-make').textContent.includes('Save as')`, 20000, 'the copy')
  await shot('export-light.png')
  // the recipe as text: the file an agent can write
  await load(example('bracket-two-slots'))
  await b.ev(`document.getElementById('card-recipe').scrollIntoView({ block: 'start' })`)
  await shot('recipe-light.png')
  // narrow, dark: the toolbar keeps its symbols, the side is a sheet
  await load(example(edition.precise ? 'soap-dish' : 'pipe-clamp'), { theme: 'dark', w: 420, h: 800 })
  await shot('narrow-dark.png')
  const bad = b.logs().filter((l) => /EXCEPTION|csp-violation/.test(l))
  if (bad.length) throw new Error('errors in the page: ' + bad.join(' | '))
} finally {
  await b.close()
}
