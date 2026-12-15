import test from 'node:test'
import assert from 'node:assert/strict'
import { tabIndexForKey } from '../editor/src/keys.js'

test('horizontal tab navigation wraps from either end', () => {
  for (let i = 0; i < 5; i++) {
    assert.equal(tabIndexForKey('ArrowRight', i, 5), (i + 1) % 5)
    assert.equal(tabIndexForKey('ArrowLeft', i, 5), (i + 4) % 5)
  }
  assert.equal(tabIndexForKey('ArrowRight', 0, 1), 0)
  assert.equal(tabIndexForKey('ArrowLeft', 0, 1), 0)
})

test('Home and End select the boundaries; other keys are not handled', () => {
  assert.equal(tabIndexForKey('Home', 3, 5), 0)
  assert.equal(tabIndexForKey('End', 2, 5), 4)
  for (const key of ['Tab', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Escape']) {
    assert.equal(tabIndexForKey(key, 0, 5), null)
  }
})
