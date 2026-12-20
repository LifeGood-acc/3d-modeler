import { readFileSync } from 'node:fs'
import { buildFromText } from '../tools/lib.mjs'
import { creasedNormals } from '../editor/src/normals.js'

const recipe = new URL('../examples/pipe-clamp.3dparam', import.meta.url)

export default async function coverScene() {
  const { part, plan, analysis } = await buildFromText(readFileSync(recipe, 'utf8'))
  const { positions, normals } = creasedNormals(part.positions, part.indices)
  const model = JSON.stringify({
    positions: Array.from(positions),
    normals: Array.from(normals),
    width: plan.params.width,
    diameter: plan.params.pipe_d,
    right: analysis.size_mm[0] / 2
  })
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>3D Modeler Standard</title>
<style>
  body {
    width: 1600px;
    height: 1000px;
    margin: 0;
    overflow: hidden;
    background: radial-gradient(ellipse at 79% 44%, #243537, transparent 56%),
      linear-gradient(160deg, #14161c, #0b0c10);
    color: #fff;
    font: bold 96px/1 Arial, sans-serif;
  }

  h1 {
    position: absolute;
    top: 363px;
    left: 128px;
    margin: 0;
    font: inherit;
  }

  h1 span {
    display: block;
    margin-top: 22px;
    color: #74dfb4;
    font-size: 48px;
  }

  canvas, svg {
    position: absolute;
    top: 120px;
    left: 655px;
  }

  .shadow {
    position: absolute;
    top: 677px;
    left: 755px;
    width: 590px;
    height: 110px;
    background: radial-gradient(ellipse, #060808b8 0%, transparent 70%);
  }

  .extension { stroke: #68e2df; stroke-width: 3; opacity: .7; }
  .measure { stroke: #68e2df; stroke-width: 6; marker-start: url(#arrow); marker-end: url(#arrow); }
  .value {
    fill: #9af9f4;
    font: bold 58px Arial, sans-serif;
    text-anchor: middle;
    paint-order: stroke;
    stroke: #172424;
    stroke-width: 12;
    stroke-linejoin: round;
  }
</style>
<body data-cover-ready="false">
<h1>3D<br>Modeler <span>STANDARD</span></h1>
<div class="shadow"></div>
<canvas id="model" width="875" height="760" role="img"
  aria-label="Pipe clamp half with two screw holes"></canvas>
<svg width="905" height="760" viewBox="0 0 905 760" aria-label="Clamp dimensions">
  <defs>
    <marker id="arrow" markerWidth="17" markerHeight="18" refX="15" refY="9"
      orient="auto-start-reverse" markerUnits="userSpaceOnUse">
      <path d="M1 1L15 9L1 17Z" fill="#68e2df"/>
    </marker>
  </defs>
  <g id="dimensions"></g>
</svg>
<script type="module">
import * as THREE from './three.module.js'

const { positions, normals, width, diameter, right } = ${model}
const canvas = document.querySelector('#model')
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(canvas.width, canvas.height, false)
renderer.setClearColor(0, 0)
const scene = new THREE.Scene()
const halfWidth = 31
const halfHeight = halfWidth * canvas.height / canvas.width
const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 1, 200)
camera.up.set(0, 0, 1)
camera.position.set(13, -91, 64)
camera.lookAt(0, 5, width / 2)
camera.updateMatrixWorld()

const geometry = new THREE.BufferGeometry()
geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
const material = new THREE.MeshStandardMaterial({ color: 0xa2b9c9, roughness: 0.53 })
scene.add(new THREE.Mesh(geometry, material))
scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x5c6980, 2.2))
const key = new THREE.DirectionalLight(0xf4fbff, 2.5)
key.position.set(-30, -35, 60)
scene.add(key)
const rim = new THREE.DirectionalLight(0x9be2e4, 1.65)
rim.position.set(35, 35, 28)
scene.add(rim)
renderer.render(scene, camera)

const dimensions = document.querySelector('#dimensions')
function project(x, y, z) {
  const p = new THREE.Vector3(x, y, z).project(camera)
  return [canvas.width * (1 + p.x) / 2, canvas.height * (1 - p.y) / 2]
}
function add(tag, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  dimensions.append(element)
  return element
}
function line(start, end, kind) {
  add('line', { x1: start[0], y1: start[1], x2: end[0], y2: end[1], class: kind })
}
function measure(a, b, offset, labelOffset, text) {
  const start = [a[0] + offset[0], a[1] + offset[1]]
  const end = [b[0] + offset[0], b[1] + offset[1]]
  line(a, start, 'extension')
  line(b, end, 'extension')
  line(start, end, 'measure')
  add('text', {
    x: (start[0] + end[0]) / 2 + labelOffset[0],
    y: (start[1] + end[1]) / 2 + labelOffset[1],
    class: 'value'
  }).textContent = text
}

measure(project(-diameter / 2, 0, 0), project(diameter / 2, 0, 0),
  [0, 120], [0, 65], 'Ø' + diameter + ' mm')
measure(project(right, 0, 0), project(right, 0, width),
  [70, 0], [-65, -124], width + ' mm')
document.body.dataset.coverReady = 'true'
</script>
</body>
</html>`
}
