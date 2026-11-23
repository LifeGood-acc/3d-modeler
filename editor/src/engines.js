// The place that knows which calculation workers exist. This edition has the mesh worker (manifold-3d) only.

// there is no precise kernel to check
export const shouldSelfcheck = () => false
export const runSelfcheck = async () => {
  throw new Error('this edition has no precise kernel')
}

/** The engines this edition has, in the order they are tried. */
export const ENGINE_NAMES = ['mesh']

/** A new module worker for `engine` (only 'mesh' exists in this edition). */
export function spawnWorker(engine) {
  if (engine !== 'mesh') throw new Error('this edition has no precise kernel')
  return new Worker('./worker.js', { type: 'module' })
}
