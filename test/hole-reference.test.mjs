import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { holeGuide, nearestHoleReference, pickedRimDiameter, pickHoleRim, retainedHoleReference } from '../editor/src/hole-reference.js'
import { computeMeasure } from '../editor/shared/measure-store.js'
import { parseRecipe } from '../editor/src/recipe.js'
import { buildRecipe, resultOf } from '../editor/src/kernel-manifold.js'
import { loadManifold } from '../tools/lib.mjs'

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const drawsRim = (lines, rim) => lines.some((_, i) => i % 6 === 0 && rim.every((value, j) => lines[i + j] === value))

async function build(text) {
  const M = await loadManifold()
  const solid = buildRecipe(M, parseRecipe(text))
  try {
    const { partList } = resultOf(M, solid)
    const references = solid.holeReferences
    const retained = Object.fromEntries(Object.entries(references)
      .map(([i, reference]) => [i, retainedHoleReference(reference, partList[solid.bodies.findIndex((body) => body.name === reference.part)])]))
    return { references, retained, partList }
  } finally {
    solid.dispose()
  }
}

test('two actual Ø20 hole rims give 60 mm center spacing and 40 mm nominal inner gap, separate and patterned', async () => {
  const separate = (await build(read('../examples/separate-holes.3dparam'))).retained
  const partner = nearestHoleReference(separate, 1)
  assert.equal(partner, 2)
  let guide = holeGuide(separate[1], separate[partner])
  assert.equal(guide.distance, 60)
  assert.equal(guide.gap, 40)
  assert.deepEqual(guide.lines.slice(-6), [-30, 0, 6, 30, 0, 6])
  const unequal = JSON.parse(read('../examples/separate-holes.3dparam'))
  unequal.params.right_d.value = 22
  const retainedUnequal = (await build(JSON.stringify(unequal))).retained
  assert.equal(holeGuide(retainedUnequal[1], retainedUnequal[2]).gap, 39)

  const patternText = read('../examples/hole-spacing.3dparam')
  const patterned = (await build(patternText)).retained
  assert.equal(nearestHoleReference(patterned, 1), undefined)
  guide = holeGuide(patterned[1])
  assert.equal(guide.distance, 60)
  assert.equal(guide.gap, 40)

  const clipped = JSON.parse(patternText)
  clipped.features[1].pattern.d = [120, 0]
  const incomplete = (await build(JSON.stringify(clipped))).retained[1]
  assert.ok(incomplete.rims[0])
  assert.equal(incomplete.rims[1], undefined)
  assert.equal(holeGuide(incomplete).gap, undefined)
  assert.equal(holeGuide(incomplete).hasToolOnly, true)
})

test('filled and outside tool positions have no partner ring or inner dimension', async () => {
  const { retained } = await build(read('./fixtures/rim-evidence.3dparam'))
  for (const index of [3, 7]) {
    const refs = { 1: retained[1], [index]: retained[index] }
    assert.equal(nearestHoleReference(refs, 1), undefined)
    assert.equal(nearestHoleReference(refs, index), undefined)
    const guide = holeGuide(refs[index])
    assert.equal(guide.lines.length, 12, 'only a nominal center cross')
    assert.equal(guide.gap, undefined)
    assert.equal(guide.hasToolOnly, true)
  }
  assert.equal(nearestHoleReference(retained, 1), 2)
})

test('all four template rims are drawn without a pair dimension', async () => {
  const { retained } = await build(read('../editor/templates/plate.3dparam'))
  const pattern = retained[1]
  const guide = holeGuide(pattern)
  assert.equal(pattern.rims.length, 4)
  assert.ok(pattern.rims.every((rim) => rim && drawsRim(guide.lines, rim)))
  assert.equal(guide.hasToolOnly, false)
  assert.equal(guide.distance, undefined)
  assert.equal(guide.gap, undefined)
})

test('filling either hole of a two-hole pattern leaves the other rim visible without a pair dimension', async () => {
  const text = read('../examples/hole-spacing.3dparam')
  for (const [filledIndex, x] of [-30, 30].entries()) {
    const recipe = JSON.parse(text)
    recipe.features.push({ type: 'box', size: [22, 22, 6], at: [x, 0, 0] })
    const { retained } = await build(JSON.stringify(recipe))
    const pattern = retained[1]
    const visibleRim = pattern.rims[1 - filledIndex]
    const guide = holeGuide(pattern)
    assert.equal(pattern.rims[filledIndex], undefined, `the filled rim at X=${x} is absent`)
    assert.ok(visibleRim && drawsRim(guide.lines, visibleRim), `the opposite rim at X=${-x} is drawn`)
    assert.equal(guide.hasToolOnly, true)
    assert.equal(guide.distance, undefined)
    assert.equal(guide.gap, undefined)
  }
})

test('only explicit picks of the same visible rim can supplement the circle measurement', async () => {
  const { retained } = await build(read('./fixtures/rim-evidence.3dparam'))
  const refs = Object.values(retained)
  const buildToken = {}
  const points = (x, y, radius, z = 6) => [0, 120, 240].map((deg) => {
    const a = deg * Math.PI / 180
    return [x + radius * Math.cos(a), y + radius * Math.sin(a), z]
  })
  const picksFrom = (points, references = refs) => points.map((point) => {
    const target = pickHoleRim(references, point)
    if (target) return { ...target, build: buildToken, partIndex: 0 }
  })
  const open = picksFrom(points(-42, -7, 2.645))
  const wider = picksFrom(points(-20, -7, 7.1))
  assert.equal(pickedRimDiameter(open, buildToken), 5)
  assert.equal(pickedRimDiameter(wider, buildToken), 14)
  assert.equal(pickedRimDiameter([open[0], wider[1], open[2]], buildToken), undefined, 'different retained rims')
  assert.equal(pickedRimDiameter([open[0], undefined, open[2]], buildToken), undefined, 'one free click')
  assert.equal(pickedRimDiameter([open[0], { ...open[1], partIndex: 1 }, open[2]], buildToken), undefined, 'different part')
  assert.equal(pickedRimDiameter([open[0], { ...open[1], build: {} }, open[2]], buildToken), undefined, 'different revision during clicks')
  assert.equal(pickedRimDiameter(open, {}), undefined, 'old build')
  assert.equal(pickHoleRim([...refs, retained[1]], [-39.4, -7, 6]), undefined, 'ambiguous edge')
  assert.equal(pickHoleRim(refs, [-39.4, -7, 5]), undefined, 'other plane')
  assert.equal(pickHoleRim(refs, [7.1, -7, 6]), undefined, 'flush fill leaves tool marks but no rim')
  assert.equal(pickHoleRim(refs, [48.1, -7, 6]), undefined, 'free face')
  assert.equal(pickHoleRim(refs.filter((r) => r.part === 'Plug'), [30.9, -7, 6]), undefined, 'covered rim under a different part')

  const separate = Object.values((await build(read('../examples/separate-holes.3dparam'))).retained)
  assert.equal(pickedRimDiameter(picksFrom(points(-30, 0, 10.1), separate), buildToken), 20)
  for (const radius of [10.4, 10.8]) {
    const pts = points(-30, 0, radius)
    assert.ok(picksFrom(pts, separate).every((pick) => pick === undefined), 'nearby top face is outside the edge target')
    assert.ok(Math.abs(computeMeasure({ kind: 'circle', pts }).value - 2 * radius) < 1e-12)
  }
})
