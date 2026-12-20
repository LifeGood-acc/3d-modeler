import { SEG } from './recipe.js'
import { nearestSegment } from '../shared/measure.js'

// Nominal tool marks before later features can change the hole rims.
export function holeReference(step, bounds) {
  const { placements, rot, mirror, shape } = step
  const z = rot.some(Boolean) ? 0 : shape.z ?? bounds.max[2]
  const centers = placements.map(({ t: [x, y, dz] }) => [x, y, z + dz])
  if (mirror) {
    const axis = 'xyz'.indexOf(mirror)
    centers.push(...centers.map((p) => p.map((v, k) => k === axis ? -v : v)))
  }
  return {
    centers,
    part: step.part,
    diameter: shape.d,
    rimDiameter: Math.max(shape.d, shape.counterbore?.d ?? 0, shape.countersink?.d ?? 0),
    vertical: !rot[0] && !rot[1],
    bounds
  }
}

const samePlane = (a, b) => Math.abs(a[2] - b[2]) <= 1e-6

const meshRims = new WeakMap()

/** Closed, clockwise rims where an upward face meets a descending face. */
function innerRims({ positions, indices }, plane) {
  const edges = new Map()
  const vertexCount = positions.length / 3
  function visit(a, b, c) {
    if (positions[3 * a + 2] !== plane || positions[3 * b + 2] !== plane) return
    const height = positions[3 * c + 2]
    if (height > plane) return
    const key = Math.min(a, b) * vertexCount + Math.max(a, b)
    if (!edges.has(key)) edges.set(key, { top: 0, wall: 0 })
    const edge = edges.get(key)
    if (height === plane) {
      const ax = positions[3 * a]
      const ay = positions[3 * a + 1]
      const dx = positions[3 * b] - ax
      const dy = positions[3 * b + 1] - ay
      if (dx * (positions[3 * c + 1] - ay) - dy * (positions[3 * c] - ax) <= 0) return
      edge.top++
      edge.a = a
      edge.b = b
    } else edge.wall++
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2]
    visit(a, b, c)
    visit(b, c, a)
    visit(c, a, b)
  }

  const successors = new Map()
  const incoming = new Map()
  for (const { a, b, top, wall } of edges.values()) {
    if (top !== 1 || wall !== 1) continue
    if (successors.has(a)) successors.set(a, null)
    else successors.set(a, b)
    incoming.set(b, (incoming.get(b) ?? 0) + 1)
  }
  const seen = new Set()
  const rings = []
  for (const start of successors.keys()) {
    if (seen.has(start)) continue
    const originX = positions[3 * start], originY = positions[3 * start + 1]
    let a = start
    let area = 0
    const segments = []
    while (!seen.has(a) && incoming.get(a) === 1) {
      seen.add(a)
      const b = successors.get(a)
      if (b == null) break
      const ax = positions[3 * a], ay = positions[3 * a + 1]
      const bx = positions[3 * b], by = positions[3 * b + 1]
      area += (ax - originX) * (by - originY) - (ay - originY) * (bx - originX)
      segments.push(ax, ay, plane, bx, by, plane)
      a = b
    }
    if (a === start && area < 0) rings.push(segments)
  }
  return rings
}

/** Segments of the unique retained hole rim in this one final part, or undefined. */
export function retainedHoleRim(mesh, [x, y, z], radius) {
  if (!mesh) return
  const plane = Math.fround(z)
  if (!meshRims.has(mesh)) meshRims.set(mesh, new Map())
  const byPlane = meshRims.get(mesh)
  if (!byPlane.has(plane)) byPlane.set(plane, innerRims(mesh, plane))
  // Splitting the original polygon can put vertices anywhere on a chord.
  const band = radius * (1 - Math.cos(Math.PI / SEG)) + Math.max(Math.abs(x), Math.abs(y), radius, 1) * 2 ** -23
  let match
  for (const ring of byPlane.get(plane)) {
    let crossings = 0
    let i = 0
    for (; i < ring.length; i += 6) {
      const ax = ring[i], ay = ring[i + 1], bx = ring[i + 3], by = ring[i + 4]
      if (Math.abs(Math.hypot(ax - x, ay - y) - radius) > band) break
      if ((ay > y) !== (by > y) && ax + (bx - ax) * (y - ay) / (by - ay) > x) crossings++
    }
    if (i !== ring.length || crossings % 2 !== 1) continue
    if (match) return
    match = ring
  }
  return match
}

export function retainedHoleReference(reference, mesh) {
  const rims = reference.centers.map((center) => reference.vertical
    ? retainedHoleRim(mesh, center, reference.rimDiameter / 2)
    : undefined)
  return { ...reference, rims }
}

/** Only used by explicit edge picking. A click can target one confirmed mesh rim in the hit part. */
export function pickHoleRim(references, point) {
  let target
  for (const { rims, rimDiameter } of references) {
    for (const rim of rims) {
      if (!rim) continue
      const segment = nearestSegment(rim, point)
      if (segment.distance > 0.25) continue
      if (target) return
      target = { rim, diameter: rimDiameter, segment }
    }
  }
  return target
}

export function pickedRimDiameter(picks, build) {
  const [first, second, third] = picks
  if (!build || !first?.rim || picks.length !== 3) return
  if ([first, second, third].every((pick) => pick?.build === build && pick.rim === first.rim && pick.partIndex === first.partIndex)) return first.diameter
}

// Choose a second single hole in the same part and top plane. Keep step order for ties.
export function nearestHoleReference(references, selected) {
  const first = references[selected]
  if (!first?.rims?.[0] || first.centers.length !== 1) return
  const [a] = first.centers
  let partner
  let nearest = Infinity
  for (const [index, reference] of Object.entries(references)) {
    if (Number(index) === selected || reference.part !== first.part || !reference.rims?.[0] || reference.centers.length !== 1) continue
    if (reference.rims[0] === first.rims[0]) continue
    const [b] = reference.centers
    if (!samePlane(a, b)) continue
    const distance = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (distance > 0 && distance < nearest) {
      partner = Number(index)
      nearest = distance
    }
  }
  return partner
}

// Center marks are nominal. Draw rims and offer pair dimensions only where the final mesh confirms them.
export function holeGuide(reference, partner) {
  const { centers, rimDiameter, rims, bounds } = reference
  const lines = []
  const line = (a, b) => lines.push(...a, ...b)
  for (const marks of partner ? [reference, partner] : [reference]) {
    marks.centers.forEach(([x, y, z], i) => {
      const cross = marks.diameter / 6
      line([x - cross, y, z], [x + cross, y, z])
      line([x, y - cross, z], [x, y + cross, z])
      for (const coordinate of marks.rims[i] ?? []) lines.push(coordinate)
    })
  }
  const [a, b = partner?.centers[0]] = centers
  const result = { lines, hasToolOnly: rims.some((rim) => !rim) }
  if (!rims[0]) return result
  if (a.every((v, k) => v >= bounds.min[k] && v <= bounds.max[k])) {
    result.edge = [0, 1].map((k) => {
      const end = [...a]
      end[k] = a[k] - bounds.min[k] <= bounds.max[k] - a[k] ? bounds.min[k] : bounds.max[k]
      line(a, end)
      return Math.abs(a[k] - end[k])
    })
  }
  const secondRim = partner?.rims[0] ?? (centers.length === 2 ? rims[1] : undefined)
  if (secondRim && secondRim !== rims[0] && b && samePlane(a, b)) {
    const distance = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (distance > 0) {
      result.distance = distance
      line(a, b)
      const combinedRadii = (rimDiameter + (partner?.rimDiameter ?? rimDiameter)) / 2
      if (distance >= combinedRadii) result.gap = distance - combinedRadii
    }
  }
  return result
}
