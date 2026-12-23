// The live reading stone. Loaded after the page is readable (see the inline script in index.astro).
//
// One transparent canvas lies over the DOM wall. It draws two things: the light the dome takes from and gives to
// the page (a baked ratio, premultiplied over the DOM), and the dome itself, whose shader refracts a rasterised
// copy of the wall and the classified record. The loop only runs while something is changing.
import {
  CanvasTexture, CustomBlending, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, OneFactor,
  OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, TextureLoader, UnsignedByteType,
  Vector2, Vector3, Vector4, WebGLRenderer, type Texture,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import '@fontsource/redaction-70/latin-400.css'
import '@fontsource/redaction-50/latin-400.css'
import '@fontsource/redaction-35/latin-400.css'
import '@fontsource/redaction-20/latin-400.css'
import { batch, tally } from '../data/records'
import { BAKE_HALF, CAMERA_HEIGHT, COLORS, IOR, OPEN_ROW } from './optics'
import { CARD_HALF, GRADES, drawCard, presetFor, rasteriseWall, type CardState } from './card'
import { domeFragment, domeVertex, shadowFragment, shadowVertex } from './shaders'

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3.2)
const pad = (n: number) => String(n).padStart(2, '0')

export async function mount() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const hero = $('hero'), stage = $('stage'), wallEl = $('wall'), headEl = $('wall-head'), lensEl = $('lens'), slip = $('slip'), footEl = $('foot'), handle = $<HTMLButtonElement>('handle')
  const poster = lensEl.querySelector<HTMLElement>('.lens-poster')!
  // the lines after the total are the next batch, unread: texture, never a record
  const rows = [...wallEl.querySelectorAll<HTMLElement>('.row:not(.next)')]
  const N = rows.length
  /** the last line of the table is the total, not a comment */
  const SUM = N - 1

  await Promise.all([
    ...GRADES.map((g) => document.fonts.load(`20px ${g}`)),
    document.fonts.load('20px "Redaction One"', '1'), document.fonts.load('italic 20px Redaction'), document.fonts.load('12px "Commit Mono"'), document.fonts.load('700 12px "Commit Mono"'),
  ])

  // ---------- renderer ----------
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 1, 10)

  const [gltf, light] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(lensEl.dataset.model!),
    new TextureLoader().loadAsync(lensEl.dataset.light!),
  ])
  // Meshopt quantises positions and stores the scale and offset on the node: keep the node, swap its material later
  let domeMesh: Mesh | undefined
  gltf.scene.traverse((o) => { if ((o as Mesh).isMesh) domeMesh = o as Mesh })
  if (!domeMesh) throw new Error('dome mesh missing')
  light.flipY = false
  light.generateMipmaps = false
  light.minFilter = light.magFilter = LinearFilter

  const cardCanvas = document.createElement('canvas')
  cardCanvas.width = cardCanvas.height = 1024
  const tex = (t: Texture) => {
    t.flipY = false
    t.generateMipmaps = true
    t.minFilter = LinearMipmapLinearFilter
    t.magFilter = LinearFilter
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    return t
  }
  const cardTex = tex(new CanvasTexture(cardCanvas))
  let wallTex = tex(new CanvasTexture(document.createElement('canvas')))
  const rowState = new Uint8Array(N)
  const rowTex = new DataTexture(rowState, N, 1, RedFormat, UnsignedByteType)
  rowTex.minFilter = rowTex.magFilter = NearestFilter
  rowTex.needsUpdate = true

  // the shaders mix in display space so the page colours match the DOM exactly: plain 0..1 values, no conversion
  const srgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) }
  const shared = {
    uStage: { value: new Vector2(1, 1) }, uCenter: { value: new Vector2() }, uR: { value: 100 },
    uLight: { value: light }, uBakeHalf: { value: BAKE_HALF },
    cYellow: { value: srgb(COLORS.yellow) }, cInk: { value: srgb(COLORS.ink) }, cPaper: { value: srgb(COLORS.paper) }, cTone: { value: srgb(COLORS.tone) },
  }
  // the window the glass reflects sits lower than the key that casts the shadow: its reflection lands on the shoulder, clear of the record
  const winDir = new Vector3(-0.2, 0.93, 0.19).normalize()
  const winU = new Vector3().crossVectors(new Vector3(0, 0, 1), winDir).normalize()
  const winV = new Vector3().crossVectors(winDir, winU)
  const domeMat = new ShaderMaterial({
    vertexShader: domeVertex, fragmentShader: domeFragment, transparent: true, depthTest: false, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
    uniforms: {
      ...shared,
      uWall: { value: wallTex }, uWallRect: { value: new Vector4() }, uRowState: { value: rowTex }, uRows: { value: new Vector4() },
      uCard: { value: cardTex }, uCardHalf: { value: CARD_HALF }, uCardSize: { value: new Vector2(0.5, 0.4) }, uCardAt: { value: new Vector2() }, uSplit: { value: 0 }, uCut: { value: 0 }, uSlip: { value: new Vector4() }, uPlate: { value: new Vector4() }, uFoot: { value: new Vector2(1e6, 1e6) }, uHead: { value: new Vector3() },
      uShade: { value: 0.2 }, uGlow: { value: 0.16 }, uWinSize: { value: new Vector2(0.25, 0.165) },
      uIor: { value: IOR }, uDisp: { value: 0.014 }, uWinDir: { value: winDir }, uWinU: { value: winU }, uWinV: { value: winV },
    },
  })
  const shadowMat = new ShaderMaterial({
    vertexShader: shadowVertex, fragmentShader: shadowFragment, transparent: true, depthTest: false, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
    uniforms: { ...shared, uBakeHalfV: { value: BAKE_HALF } },
  })
  const shadow = new Mesh(new PlaneGeometry(2, 2), shadowMat)
  const dome = gltf.scene
  domeMesh.material = domeMat
  shadow.renderOrder = 0
  domeMesh.renderOrder = 1
  shadow.frustumCulled = domeMesh.frustumCulled = false
  scene.add(shadow, dome)

  // ---------- layout: everything is measured from the DOM, so CSS stays the single source of the composition ----------
  const L = { W: 1, H: 1, cvH: 1, R: 100, ax: 0, ay: 0, heroTop: 0, seq: 0, wallTop: 0, wallH: 1, rowsTop: 0, rowH: 40, first: 0, narrow: false, foot: 0, slip: [0, 0, 0, 0] }
  const pos = { x: 0, y: 0 }, target = { x: 0, y: 0 }
  let wallWidth = 0
  let preset: 'wide' | 'mid' | 'small' = 'wide'

  const paintWall = () => {
    const scale = Math.min(L.narrow ? 2 : 1.5, 4096 / wallEl.offsetHeight, devicePixelRatio > 1 ? 2 : 1.5)
    wallTex.dispose()
    const w = rasteriseWall(wallEl, headEl, scale)
    wallTex = tex(new CanvasTexture(w.canvas))
    domeMat.uniforms.uWall.value = wallTex
    const hb = headEl.getBoundingClientRect(), sb = stage.getBoundingClientRect()
    domeMat.uniforms.uHead.value.set(hb.top - sb.top, hb.height, w.headShare)
    wallWidth = L.W
  }
  const layout = () => {
    const s = stage.getBoundingClientRect(), h = hero.getBoundingClientRect()
    L.W = s.width; L.H = s.height
    L.heroTop = h.top + scrollY
    L.seq = Math.max(0, hero.offsetHeight - stage.offsetHeight)
    L.narrow = L.W < 900
    L.R = poster.offsetWidth / 3.4
    const a = lensEl.getBoundingClientRect()
    L.ax = a.left - s.left; L.ay = a.top - s.top
    const sl = slip.getBoundingClientRect()
    L.slip = [sl.left - s.left, sl.top - s.top, sl.right - s.left, sl.bottom - s.top]
    const firstRow = rows.find((r) => r.offsetHeight > 0)!
    L.first = rows.indexOf(firstRow)
    L.wallTop = wallEl.offsetTop; L.wallH = wallEl.offsetHeight
    L.rowsTop = wallEl.offsetTop + firstRow.offsetTop; L.rowH = firstRow.offsetHeight
    // the canvas only needs to reach as far as the stone can go
    L.cvH = L.narrow ? Math.min(L.H, L.slip[1] + L.R * 0.7) : L.H
    canvas.style.height = `${L.cvH}px`
    renderer.setPixelRatio(Math.min(devicePixelRatio, L.narrow ? 2.5 : 1.75))
    renderer.setSize(L.W, L.cvH, false)
    const D = CAMERA_HEIGHT * Math.max(L.H, L.W * 0.6)
    camera.fov = (2 * Math.atan(L.H / 2 / D) * 180) / Math.PI
    camera.aspect = L.W / L.H
    camera.near = D - L.R * 1.2; camera.far = D + 10
    camera.position.set(0, 0, D)
    camera.setViewOffset(L.W, L.H, 0, 0, L.W, L.cvH)
    camera.updateProjectionMatrix()
    shared.uStage.value.set(L.W, L.H)
    shared.uR.value = L.R
    dome.scale.setScalar(L.R)
    shadow.scale.setScalar(L.R * BAKE_HALF)
    domeMat.uniforms.uSlip.value.set(L.slip[0], L.slip[1], L.slip[2], L.slip[3])
    const ft = footEl.getBoundingClientRect()
    if (ft.height) domeMat.uniforms.uFoot.value.set(ft.left - s.left, ft.top - s.top); else domeMat.uniforms.uFoot.value.set(1e6, 1e6)
    L.foot = ft.height ? ft.top - s.top : L.H
    domeMat.uniforms.uPlate.value.set(0, 0, 0, -1)
    const p = presetFor(L.R)
    if (p !== preset) { preset = p; redraw() }
    if (Math.abs(wallWidth - L.W) > 0.5) {
      paintWall()
      pos.x = target.x = L.ax; pos.y = target.y = L.ay
    }
    invalidate()
  }

  // ---------- the record under the stone ----------
  const read = new Set<number>()
  const retried = new Set<number>()
  rows.forEach((r, i) => { if (r.classList.contains('is-clean')) { read.add(i); rowState[i] = 255 } })
  let current = OPEN_ROW
  let card: CardState = { rec: batch[current], grade: GRADES.length - 1, marker: 1, meta: 3 }
  /** top edge of the ticket above the dome centre, in radii */
  const TICKET_TOP = 0.37
  const redraw = () => {
    const size = drawCard(cardCanvas, card, preset)
    domeMat.uniforms.uCardSize.value.set(size.w, size.h)
    domeMat.uniforms.uCut.value = size.cut
    // the ticket hangs from a fixed top edge and grows downwards: its head stays clear of the window in the glass
    domeMat.uniforms.uCardAt.value.set(0, Math.min(0.03, TICKET_TOP - size.h))
    cardTex.needsUpdate = true
    invalidate()
  }

  type Tween = { t0: number; dur: number; step: (k: number) => void; token?: number }
  let tweens: Tween[] = []
  let token = 0
  const at = (delay: number, dur: number, step: (k: number) => void, tk?: number) => { tweens.push({ t0: performance.now() + delay, dur, step, token: tk }); invalidate() }

  const readout = { ok: $('ro-ok'), ne: $('ro-ne'), retry: $('ro-retry') }
  const counters = [$('ro-read'), ...stage.querySelectorAll<HTMLElement>('.js-read')]
  const record = $('record')
  const count = () => {
    let ok = 0, ne = 0
    read.forEach((i) => { if (i !== SUM) batch[i].status === 'ne' ? ne++ : ok++ })
    readout.ok.textContent = pad(ok); readout.ne.textContent = pad(ne); readout.retry.textContent = pad(retried.size)
    for (const el of counters) el.textContent = pad(ok + ne)
  }
  const markRead = (i: number, delay: number) => {
    if (read.has(i)) return
    read.add(i)
    if (i !== SUM && batch[i].status === 'retry') retried.add(i)
    at(delay, 400, (k) => {
      if (k === 0) { rows[i].classList.add('is-clean'); count() }
      rowState[i] = Math.round(easeOut(k) * 255)
      rowTex.needsUpdate = true
    })
  }
  let sayTimer = 0
  const say = (i: number) => {
    clearTimeout(sayTimer)
    sayTimer = window.setTimeout(() => {
      if (i === SUM) return void (record.textContent = `End of the demo batch. Every comment leaves with a status. ${tally.total} in: ${tally.labelled} labelled (${tally.retried} on the second try), ${tally.flagged} flagged and kept. None dropped.`)
      const r = batch[i]
      record.textContent = r.status === 'ne'
        ? `Comment ${r.id}: “${r.text}”. Not eligible, ${r.why}. Flagged and kept.`
        : `Comment ${r.id}, ${r.lang}: “${r.text}” ${r.en ? `In English: ${r.en} ` : ''}Topic: ${r.topic}. Sentiment: ${r.sentiment}. Evidence: “${r.evidence}”. Status: ok${r.status === 'retry' ? ', on the second try' : ''}.`
    }, 600)
  }

  const split = domeMat.uniforms.uSplit
  const show = (i: number) => {
    const tk = ++token
    tweens = tweens.filter((t) => t.token === undefined)
    split.value = 0
    const last = GRADES.length - 1
    const known = read.has(i)
    if (i === SUM) {
      // the receipt: what the batch added up to
      at(0, 0, () => { card = { rec: batch[0], grade: last, marker: 0, meta: 0, sum: true }; redraw() }, tk)
      for (let m = 1; m <= 3; m++) at(120 + m * 90, 0, () => { card = { ...card, meta: m }; redraw() }, tk)
      if (!known) { at(80, 0, () => markRead(i, 0), tk); pending = { i, tk } }
      say(i)
      return
    }
    const rec = batch[i]
    const resolve = (from: number, delay: number, isRetry: boolean) => {
      for (let g = from; g <= last; g++) at(delay + (g - from) * 52, 0, () => { card = { rec, grade: g, marker: 0, meta: 0, retried: isRetry }; redraw() }, tk)
      const t1 = delay + (last - from) * 52 + 40
      at(t1, 300, (k) => { card = { ...card, marker: easeOut(k) }; redraw() }, tk)
      for (let m = 1; m <= 3; m++) at(t1 + 60 + m * 70, 0, () => { card = { ...card, meta: m }; redraw() }, tk)
      return t1
    }
    if (rec.status === 'retry' && !known) {
      // first answer malformed: the record is cut in two, each half goes back, then it resolves
      // the comment itself reads fine: it comes into focus, then the answer fails and the ticket opens at the rule
      for (let g = 0; g <= last; g++) at(g * 52, 0, () => { card = { rec, grade: g, marker: 0, meta: 0 }; redraw() }, tk)
      at(420, 0, () => { card = { rec, grade: last, marker: 0, meta: 0, malformed: true }; redraw() }, tk)
      at(560, 520, (k) => { split.value = 0.13 * easeOut(k) }, tk)
      at(1750, 420, (k) => { split.value = 0.13 * (1 - easeOut(k)) }, tk)
      const t1 = resolve(last, 2180, true)
      at(t1, 0, () => markRead(i, 0), tk)
      pending = { i, tk }
    } else {
      const t1 = resolve(known ? 3 : 0, 0, retried.has(i))
      if (!known) { at(t1 - 40, 0, () => markRead(i, 0), tk); pending = { i, tk } }
    }
    say(i)
  }
  // a row the stone left before its record resolved is still read: nothing is dropped
  let pending: { i: number; tk: number } | null = null
  const visit = (i: number) => {
    if (i === current) return
    if (pending && pending.tk === token) markRead(pending.i, 0)
    pending = null
    const step = i > current ? 1 : -1
    // everything the stone passed over is read, however fast it went: a short sweep, in order
    const span = Math.abs(i - current) - 1
    for (let j = current + step, n = 0; j !== i; j += step, n++) markRead(j, span > 1 ? (n / span) * Math.min(420, span * 40) : 0)
    current = i
    show(i)
  }

  // ---------- frame ----------
  let raf = 0, lastT = 0, firstFrame = true
  /** how closely the stone follows its target, ms: tight under a hand, slow when it moves by itself */
  let ease = 70
  const invalidate = () => { if (!raf) raf = requestAnimationFrame(frame) }
  const bounds = (x: number, y: number) => {
    const R = L.R
    const [, sy0, sx1] = L.slip
    if (L.narrow) {
      // above the sheet, never over the sentence
      x = clamp(x, R * 0.5, L.W - R * 0.5)
      y = clamp(y, Math.max(R * 0.62 + 24, L.rowsTop + R * 0.8), sy0 - R * 0.86)
    } else {
      // right of the slip (its edge may go a little under the glass), above the foot of the column
      x = clamp(x, sx1 + R - 72, L.W - R * 0.45)
      y = clamp(y, R * 0.62 + 24, L.foot - R - 6)
    }
    return { x, y }
  }
  const hit = document.createElement('div')
  hit.className = 'lens-hit'
  stage.append(hit)

  function frame(now: number) {
    raf = 0
    const dt = Math.min(64, now - (lastT || now))
    lastT = now
    let active = false
    const p = clamp(scrollY - L.heroTop, 0, L.seq)
    const k = 1 - Math.exp(-dt / ease)
    pos.x += (target.x - pos.x) * k; pos.y += (target.y - pos.y) * k
    if (Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.05) active = true
    else { pos.x = target.x; pos.y = target.y }
    // tweens
    const keep: Tween[] = []
    for (const t of tweens) {
      if (now < t.t0) { keep.push(t); active = true; continue }
      const u = t.dur ? clamp((now - t.t0) / t.dur, 0, 1) : 1
      if (t.dur && !(t as any).started) { (t as any).started = true; t.step(0) }
      t.step(u)
      if (u < 1) { keep.push(t); active = true }
    }
    tweens = keep
    // which record is under the centre of the stone
    // a line counts as soon as a sliver of it has crossed the read line, so nothing raw shows above the slip
    const i = Math.min(N - 1, L.first + Math.floor((pos.y + p - L.rowsTop) / L.rowH + 0.35))
    if (i >= L.first && i < N && i !== current) { visit(i); active = true }

    shared.uCenter.value.set(pos.x - L.W / 2, L.H / 2 - pos.y)
    dome.position.set(pos.x - L.W / 2, L.H / 2 - pos.y, 0)
    shadow.position.copy(dome.position)
    domeMat.uniforms.uWallRect.value.set(0, L.wallTop - p, L.W, L.wallH)
    domeMat.uniforms.uRows.value.set(L.rowsTop - p, L.rowH, N, L.first)
    const dx = pos.x - L.ax, dy = pos.y - L.ay
    hit.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`
    // the handle follows the stone and never leaves the screen
    const floor = (L.narrow ? L.H : L.foot) - 10 - handle.offsetTop - handle.offsetHeight
    // on narrow screens it stays in the strip under the table: it never rides up over the statuses
    const ceil = L.narrow ? L.ay + L.rowH / 2 + 6 - handle.offsetTop : -1e6
    handle.style.transform = `translate(${clamp(dx, 8 - handle.offsetLeft, L.W - 8 - handle.offsetLeft - handle.offsetWidth).toFixed(1)}px, ${clamp(dy, ceil, floor).toFixed(1)}px)`
    if (scrollY < L.heroTop + L.seq + L.H) renderer.render(scene, camera)
    if (firstFrame) { firstFrame = false; stage.append(canvas) }
    if (active) invalidate()
  }

  // ---------- hands: pointer on the stone, an offset handle for fingers, arrow keys ----------
  let drag: { id: number; ox: number; oy: number } | null = null
  const start = (e: PointerEvent) => {
    if (e.button) return
    drag = { id: e.pointerId, ox: target.x - e.clientX, oy: target.y - e.clientY }
    ease = 70
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    document.documentElement.classList.add('is-dragging')
    e.preventDefault()
  }
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const b = bounds(e.clientX + drag.ox, e.clientY + drag.oy)
    target.x = b.x; target.y = b.y
    invalidate()
  }
  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    drag = null
    document.documentElement.classList.remove('is-dragging')
  }
  for (const el of [handle, hit] as HTMLElement[]) {
    el.addEventListener('pointerdown', (e) => { if (el === hit && e.pointerType === 'touch') return; start(e) })
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }
  handle.addEventListener('keydown', (e) => {
    const key = e.key
    if (!key.startsWith('Arrow')) return
    e.preventDefault()
    ease = 70
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const b = bounds(target.x + (key === 'ArrowLeft' ? -1 : 1) * L.R * 0.2, target.y)
      target.x = b.x; target.y = b.y
    } else {
      const dir = key === 'ArrowUp' ? -1 : 1
      const p = clamp(scrollY - L.heroTop, 0, L.seq)
      // inside the sequence the batch moves under the stone, at its ends the stone moves over the batch
      if ((dir > 0 && p < L.seq - 1) || (dir < 0 && p > 1)) scrollBy({ top: dir * L.rowH, behavior: 'smooth' })
      else { const b = bounds(target.x, target.y + dir * L.rowH); target.x = b.x; target.y = b.y }
    }
    invalidate()
  })
  // the end of the batch: on wide screens the stone leaves the table and is set down in the cleared column, with the
  // receipt under it. Scrolling back up puts it on the line again.
  let setDown = false
  const ending = () => {
    if (!L.narrow && !drag) {
      const p = scrollY - L.heroTop
      if (!setDown && p >= L.seq - 1 && L.seq > 0) {
        setDown = true; ease = 230
        const b = bounds(L.ax, L.foot)
        target.x = b.x; target.y = b.y
      } else if (setDown && p < L.seq - L.rowH * 0.6) {
        setDown = false; ease = 230
        target.x = L.ax; target.y = L.ay
      }
    }
    invalidate()
  }
  addEventListener('scroll', ending, { passive: true })
  let resizeTimer = 0
  new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(layout, 60) }).observe(hero)

  // ---------- first frame: the same stone, on the same record, as the still ----------
  layout()
  pos.x = target.x = L.ax; pos.y = target.y = L.ay
  redraw()
  count()
  await renderer.compileAsync(scene, camera)
  frame(performance.now())
  Object.assign(window, {
    __stone: {
      L, pos, target, read,
      moveTo: (x: number, y: number, jump = false) => { const b = bounds(x, y); target.x = b.x; target.y = b.y; if (jump) { pos.x = b.x; pos.y = b.y } invalidate() },
      idle: () => !raf && !tweens.length,
      render: () => renderer.render(scene, camera),
    },
  })
}
