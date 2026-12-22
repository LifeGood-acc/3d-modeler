// Measuring with the viewers' tool (shared/measure-*.js): distance, angle, circle, edge, chain; the list in its own tab; markers can be dragged.
// This file is the glue: what a click on this model means, the bar with the kinds, the one-line result, the words. The tool itself is the viewers' code.
import { createMeasure } from './shared/measure-three.js'
import { installMeasureInteraction } from './shared/measure-wire.js'
import { buildMeasureTab } from './shared/measure-ui.js'
import { h } from './ui.js'
import { measureT, MEASURE_MODES } from './src/measure-text.js'
import { pickedRimDiameter, pickHoleRim, retainedHoleReference } from './src/hole-reference.js'

/**
 * ctx: { view, T (the page's text function), lang, stage (element), toast(text), confirm(opts) -> Promise<bool>, fmt(v, digits), currentBuild(), onChange() }
 * Returns { measure, isOn(), setOn(on), mode(), setMode(m), tab: { panel, render() }, escape() -> bool, sync(), dropIfChanged(sig) }
 */
export function createMeasuring(ctx) {
  const { view, T, lang, stage } = ctx
  const host = view.host()
  const t = measureT(lang)
  let on = false
  let mode = 'distance'
  let tab = null
  let lastSig = null
  const kept = new Map() // the measurements of the arrangements that are not on show, by the signature of their shape
  let emptyAction
  let emptyHint
  let rimMode = false
  let rimGesture = null
  let circlePicks = []
  let rimProofs = new WeakMap()
  const rimsByBuild = new WeakMap()
  const recipeRim = h('div', { id: 'measure-recipe-rim' })
  const rimTarget = h('div', { id: 'measure-rim-target', hidden: true, 'aria-hidden': 'true' })
  stage.append(rimTarget)
  const out = h('div', { id: 'measure-out', role: 'status' })
  out.hidden = true
  const barModes = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': T('meas_bar'), id: 'measure-modes' })
  const rimToggle = h('button', { type: 'button', id: 'b-ms-rim', text: T('meas_rim_pick'), onclick: () => {
    rimMode = !rimMode
    clearCircleDraft()
    measure.cancelDraft()
  } })
  const finishChain = h('button', { type: 'button', id: 'b-ms-finish', hidden: true, text: T('meas_finish_chain'), onclick: () => measure.finishChain(false) })
  const done = h('button', { type: 'button', id: 'b-ms-done', text: T('meas_done'), onclick: () => setOn(false) })
  const bar = document.getElementById('measure-bar')
  const accuracy = () => h('p', { class: 'lead', text: T('meas_approx') })
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', T('meas_group'))
  bar.append(barModes, rimToggle, finishChain, done, out, accuracy())
  for (const m of MEASURE_MODES) {
    const b = h('button', { type: 'button', role: 'radio', dataset: { v: m }, text: T('meas_mode_' + m), onclick: () => setMode(m) })
    barModes.append(b)
  }
  barModes.addEventListener('keydown', (e) => {
    const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!k) return
    e.preventDefault()
    const to = MEASURE_MODES[(MEASURE_MODES.indexOf(mode) + k + MEASURE_MODES.length) % MEASURE_MODES.length]
    setMode(to)
    barModes.querySelector(`[data-v="${to}"]`).focus()
  })

  function showText(lines, isHint = true) {
    out.hidden = false
    out.className = isHint && lines.length <= 2 ? 'hint' : ''
    const text = isHint && rimMode && lines[0] === t('ms_hint_circle') ? [T('meas_rim_hint'), ...lines.slice(1)] : lines
    out.replaceChildren(...text.map((line) => h('div', { text: line })))
    if (!isHint) showRecipeRim()
  }
  function showRecipeRim() {
    recipeRim.remove()
    const picked = measure.store.get(measure.store.selected())
    const proof = rimProofs.get(picked)
    if (!proof || proof.build !== ctx.currentBuild() || picked.pts.some((p, i) => p !== proof.points[i])) return
    recipeRim.textContent = T('meas_recipe_rim', { d: ctx.fmt(proof.diameter, 2) })
    out.append(recipeRim)
  }
  function clearRimTarget() {
    rimGesture = null
    rimTarget.hidden = true
  }
  function clearCircleDraft() {
    circlePicks = []
    clearRimTarget()
  }
  function partRims(build, partIndex) {
    if (!rimsByBuild.has(build)) rimsByBuild.set(build, new Map())
    const parts = rimsByBuild.get(build)
    if (!parts.has(partIndex)) {
      const part = [...new Set(build.steps.map((step) => step.part))][partIndex]
      const mesh = (build.partList ?? [build.part])[partIndex]
      const refs = Object.values(build.holeReferences ?? {}).filter((ref) => ref.part === part)
      parts.set(partIndex, refs.map((ref) => retainedHoleReference(ref, mesh)))
    }
    return parts.get(partIndex)
  }
  function rimPick(hit, x, y) {
    if (!rimMode || mode !== 'circle' || measure.armed()) return
    const build = ctx.currentBuild()
    const partIndex = host.partOfHit(hit)
    if (!build || partIndex < 0) return
    const point = host.modelRoot.worldToLocal(hit.point.clone())
    const target = pickHoleRim(partRims(build, partIndex), point.toArray())
    if (!target) return
    const a = point.clone().fromArray(target.segment.a)
    const edge = point.clone().fromArray(target.segment.b).sub(a)
    const along = Math.max(0, Math.min(1, point.sub(a).dot(edge) / (edge.lengthSq() || 1)))
    const snapped = host.modelRoot.localToWorld(a.addScaledVector(edge, along))
    const screen = view.project(...snapped.toArray())
    if (Math.hypot(screen[0] - x, screen[1] - y) > 5) return
    // At a triangle boundary the ray may miss the rim itself. A foreground hit, including a flush
    // face from a different part, still rules out a visible target at this pixel.
    const front = host.pickAt(...screen)
    if (front) {
      const epsilon = 1e-6 * Math.max(1, host.diag())
      const depth = front.distance - snapped.distanceTo(host.camera.position)
      if (depth < -epsilon || (depth <= epsilon && host.partOfHit(front) !== partIndex)) return
    }
    return { ...target, build, partIndex, snapped, screen }
  }
  function takeRimPick(hit) {
    const gesture = rimGesture
    clearRimTarget()
    if (gesture?.phase !== 'released') return
    const { proof, x, y } = gesture
    // The release can confirm the point that was already shown, but cannot create a new target.
    const current = rimPick(hit, x, y)
    if (current?.rim === proof.rim && current.build === proof.build && current.partIndex === proof.partIndex &&
        current.snapped.distanceToSquared(proof.snapped) <= 1e-8) return proof
  }
  function addPick(hit) {
    const proof = takeRimPick(hit)
    if (mode !== 'circle' || measure.armed()) return measure.add(hit)
    const count = measure.draft()?.count ?? 0
    const selected = measure.store.selected()
    circlePicks = circlePicks.slice(0, count)
    if (circlePicks.length === count) circlePicks.push(proof)
    measure.add(proof ? { ...hit, point: proof.snapped } : hit)
    const picked = measure.store.get(measure.store.selected())
    if (count !== 2 || picked?.kind !== 'circle' || picked.id === selected) return
    const build = ctx.currentBuild()
    const diameter = pickedRimDiameter(circlePicks, build)
    clearCircleDraft()
    if (diameter === undefined || !measure.compute(picked).ok) return
    // The shared store replaces point arrays on edits. A moved or replaced point loses its original hit provenance.
    rimProofs.set(picked, { build, points: picked.pts.slice(), diameter })
    showRecipeRim()
  }
  const measure = createMeasure({
    t,
    locale: lang,
    modelRoot: host.modelRoot,
    camera: host.camera,
    canvas: host.canvas,
    stage,
    onChange: () => {
      clearRimTarget()
      if (tab) tab.render()
      sync()
      ctx.onChange && ctx.onChange()
    },
    getDiag: host.diag,
    unitShort: () => 'mm',
    fmtLen: (v) => ctx.fmt(v, 2),
    showText,
    hide: () => (out.hidden = true),
    requestRender: host.requestRender,
    getMode: () => mode,
    isOn: () => on,
    partCentre: () => host.camera.position.clone(), // the "parts" way of measuring is not offered here
    partsDistance: () => Promise.resolve(null)
  })

  /** A chain with two or more points is kept when measuring ends or the kind changes; anything else unfinished is dropped. */
  function endDraft() {
    const d = measure.draft()
    if (d && d.kind === 'chain' && d.count >= 2) measure.finishChain(false)
    else measure.cancelDraft()
  }
  function sync() {
    bar.hidden = !on
    rimToggle.hidden = mode !== 'circle'
    rimToggle.setAttribute('aria-pressed', String(rimMode))
    stage.classList.toggle('measuring', on)
    for (const b of barModes.children) {
      b.setAttribute('aria-checked', String(b.dataset.v === mode))
      b.tabIndex = b.dataset.v === mode ? 0 : -1
    }
    const d = measure.draft()
    finishChain.hidden = !(on && mode === 'chain' && d && d.kind === 'chain' && d.count >= 2)
    const btn = document.getElementById('b-measure')
    if (btn) btn.setAttribute('aria-pressed', String(on))
    if (emptyAction) emptyAction.textContent = on ? T('meas_stop') : t('mp_start')
    if (emptyHint) emptyHint.textContent = on ? T('meas_empty_active') : t('mp_empty')
  }
  function setOn(next) {
    if (next === on) return
    if (!next) endDraft()
    if (!next && (bar.contains(document.activeElement) || document.activeElement === emptyAction)) document.getElementById('b-measure').focus()
    rimMode = false
    clearCircleDraft()
    on = next
    sync()
    measure.cancelDraft()
    if (on) showText([t('ms_hint_' + mode)], true)
    else out.hidden = true
    host.requestRender()
    ctx.onChange && ctx.onChange()
  }
  function setMode(m) {
    if (!MEASURE_MODES.includes(m) || m === mode) return
    if (on) endDraft()
    rimMode = false
    clearCircleDraft()
    mode = m
    if (on) {
      measure.cancelDraft()
      showText([t('ms_hint_' + mode)], true)
    }
    sync()
  }

  // a click (not a drag) on the model: a point of the measurement, or the choice of a part
  let down = null
  host.controls.addEventListener('change', clearRimTarget)
  window.addEventListener('blur', clearRimTarget)
  host.canvas.addEventListener('pointerleave', clearRimTarget)
  host.canvas.addEventListener('lostpointercapture', clearRimTarget)
  host.canvas.addEventListener('pointercancel', () => {
    down = null
    clearRimTarget()
  })
  host.canvas.addEventListener('pointermove', (e) => {
    if (!on || !rimMode || down || e.buttons || e.pointerType === 'touch' || rimGesture?.phase === 'pressed') return clearRimTarget()
    const hit = host.pickAt(e.clientX, e.clientY)
    const proof = hit && rimPick(hit, e.clientX, e.clientY)
    if (!proof) return clearRimTarget()
    const box = stage.getBoundingClientRect()
    rimTarget.style.left = `${proof.screen[0] - box.left - stage.clientLeft}px`
    rimTarget.style.top = `${proof.screen[1] - box.top - stage.clientTop}px`
    rimGesture = { phase: 'visible', proof, pointerId: e.pointerId, x: e.clientX, y: e.clientY }
    rimTarget.hidden = false
  })
  const samePointerPosition = (gesture, e) => gesture.pointerId === e.pointerId && gesture.x === e.clientX && gesture.y === e.clientY
  // Capture before the shared marker handler, which can stop propagation of pointerdown.
  host.canvas.addEventListener('pointerdown', (e) => {
    const target = rimGesture
    const visible = !rimTarget.hidden && rimTarget.getClientRects().length > 0
    clearRimTarget()
    if (e.button !== 0 || e.pointerType === 'touch' || target?.phase !== 'visible' || !visible || !samePointerPosition(target, e) ||
        target.proof.build !== ctx.currentBuild() || document.elementFromPoint(...target.proof.screen) !== host.canvas) return
    rimGesture = { ...target, phase: 'pressed', time: performance.now() }
  }, true)
  host.canvas.addEventListener('pointerup', (e) => {
    const press = rimGesture
    clearRimTarget()
    if (e.button === 0 && press?.phase === 'pressed' && samePointerPosition(press, e) && performance.now() - press.time < 500) {
      rimGesture = { ...press, phase: 'released' }
    }
  }, true)
  host.canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now() }
  })
  host.canvas.addEventListener('pointerup', (e) => {
    if (!down) return
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
    const quick = performance.now() - down.t < 500
    down = null
    if (moved > 4 || !quick || e.button !== 0) return
    if (on) {
      const hit = host.pickAt(e.clientX, e.clientY)
      if (hit) addPick(hit)
    } else if (ctx.onClickPart) ctx.onClickPart(e.clientX, e.clientY)
  })
  installMeasureInteraction({
    canvas: host.canvas,
    camera: host.camera,
    controls: host.controls,
    measure: { ...measure, add: addPick },
    canEdit: () => on || (tab && tab.active()),
    isMeasuring: () => on,
    pickAt: host.pickAt
  })
  // The shared handler runs before this cleanup and can consume the same release.
  host.canvas.addEventListener('pointerup', clearRimTarget)

  // the tab: the viewers' list, built once and put into the pane when the tab is chosen
  const panel = h('div', { id: 'measure-panel' })
  let activeTab = false
  const copyText = (text) => {
    try {
      navigator.clipboard.writeText(text).catch(() => {})
      return true
    } catch {
      return false
    }
  }
  const built = buildMeasureTab({
    t, panel, measure, locale: lang, copy: copyText, flash: (text) => ctx.toast(text),
    startMeasuring: (forPointEdit) => setOn(forPointEdit === true || !on),
    confirm: ctx.confirm
  })
  emptyAction = panel.querySelector('#b-ms-start')
  emptyHint = panel.querySelector('#measure-empty p')
  tab = {
    panel,
    render: () => built.render(),
    active: () => activeTab,
    show(pane, shown) {
      activeTab = shown
      if (shown) {
        pane.replaceChildren(accuracy(), panel)
        built.render()
      }
    }
  }
  sync()
  return {
    measure,
    isOn: () => on,
    setOn,
    mode: () => mode,
    setMode,
    tab,
    sync,
    clearRecipeRim() {
      recipeRim.remove()
      rimProofs = new WeakMap()
      const edgeDraft = circlePicks.some(Boolean)
      clearCircleDraft()
      if (edgeDraft) measure.cancelDraft()
    },
    /** Esc: leave the unfinished measurement, else leave measuring. True when something was done. */
    escape() {
      clearRimTarget()
      if (measure.armed && measure.armed()) {
        measure.disarm()
        return true
      }
      if (measure.draft()) {
        clearCircleDraft()
        measure.cancelDraft()
        showText([t('ms_hint_' + mode)], true)
        return true
      }
      if (on) {
        setOn(false)
        return true
      }
      return false
    },
    /** The geometry changed (a new build): measurements of the old shape are dropped with a notice; the same shape keeps them. */
    dropIfChanged(sig, other = () => null) {
      if (lastSig !== sig && kept.has(sig)) return this.showLayout(sig) // the assembly has gone from the recipe: back to the print layout and its measurements
      if (kept.size) {
        const stays = other() // the signature of the build's other arrangement: only what belongs to it is still right
        for (const k of [...kept.keys()]) if (k !== stays) kept.delete(k)
      }
      if (measure.draft() && lastSig !== null && lastSig !== sig) measure.cancelDraft()
      if (measure.store.count() && lastSig !== null && lastSig !== sig) {
        measure.clearAll()
        ctx.toast(t('mp_dropped'))
      }
      lastSig = sig
    },
    /** The same build in another arrangement (print layout or assembly): each keeps its own measurements, found again by its shape; an unfinished one is given up. */
    showLayout(sig) {
      if (lastSig === sig) return
      circlePicks = []
      if (measure.draft()) measure.cancelDraft()
      if (lastSig !== null) kept.set(lastSig, measure.store.list())
      measure.store.clear()
      for (const m of kept.get(sig) || []) {
        const again = measure.store.add(m)
        const proof = rimProofs.get(m)
        if (proof && m.pts.every((p, i) => p === proof.points[i])) rimProofs.set(again, { ...proof, points: again.pts.slice() }) // the store copies the points
        measure.store.update(again.id, { id: m.id, no: m.no, visible: m.visible }) // the number it had: the list and a text already copied stay right
      }
      measure.store.select(measure.store.list().at(-1)?.id)
      kept.delete(sig)
      lastSig = sig
    },
    /** The recipe was closed: nothing of it comes back. */
    forget() {
      kept.clear()
      lastSig = null
    }
  }
}
