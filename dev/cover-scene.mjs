// The scene of the catalog cover (dev/make-cover.mjs, docs/COVER.md): the pipe-clamp example on the light theme, zoomed in two wheel steps.
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const plugin = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export default {
  file: async () => join(plugin, 'examples', 'pipe-clamp.3dparam'),
  theme: 'light',
  ready: 'window.__h && window.__h.state.build',
  async steps(b, sleep) {
    await b.zoom(2, 80)
    await sleep(800)
  },
  frame: {
    icon: 'editor/icon.png',
    name: '3D Modeler',
    tag: 'Solid parts from numbers: parameters, steps and a 3D-printing check',
    a1: 'rgba(56,132,255,.55)',
    a2: 'rgba(40,200,190,.35)'
  }
}
