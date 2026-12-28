// Builds Level 8 "Cave Systems": a dark, cold karst cave maze of rock tunnels.
// The exit is a stairwell cut into the east wall of the far cell, leading to
// Level 9. Merged per-material bins (rock walls/floor/ceiling) keep draw calls
// low; stalactites and loose rock are seed-driven dressing.

import * as THREE from 'three'
import { COLS, ROWS, CELL, WALL_H, HALF_T } from './level8.js'
import { BinBuilder, setTransform, box, plane, slab, cylinder } from '../geom/BinBuilder.js'

function hash3(a, b, c) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function buildLevel8(level, tex) {
  const group = new THREE.Group()
  group.name = 'level8'
  const colliders = [], events = [], uses = [], pickups = [], fixtures = []
  const playerEffect = { sanity: 0, slow: 1 }
  const disposables = { geo: [], mat: [], tex: [] }
  const track = (o) => {
    if (!o) return o
    if (o.isBufferGeometry) disposables.geo.push(o)
    else if (o.isMaterial) disposables.mat.push(o)
    else if (o.isTexture) disposables.tex.push(o)
    return o
  }
  const std = (o) => track(new THREE.MeshStandardMaterial(o))
  const basic = (o) => track(new THREE.MeshBasicMaterial(o))
  const seed = (level.seed | 0) || 1

  // ---------- shared materials ----------
  const rockMat = std({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, bumpScale: 0.5, roughness: 0.92, metalness: 0.03, color: 0x6b7570 })
  const ceilMat = std({ map: tex.l7Ceil.map, bumpMap: tex.l7Ceil.bump, bumpScale: 0.4, roughness: 0.88, metalness: 0.02, color: 0x5b6660 })
  const floorMat = std({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, bumpScale: 0.35, roughness: 0.95, metalness: 0.02, color: 0x4a5550 })
  const darkMat = std({ color: 0x1a2020, roughness: 0.9, metalness: 0.05 })
  const steelMat = std({ color: 0x3a4040, roughness: 0.5, metalness: 0.4 })

  // ---------- bins ----------
  const binDefs = {
    wall: { mat: rockMat, cast: true, receive: true },
    floor: { mat: floorMat, cast: false, receive: true },
    ceil: { mat: ceilMat, cast: false, receive: true },
    rock: { mat: rockMat, cast: true, receive: true }
  }
  const bins = {}
  for (const k of Object.keys(binDefs)) bins[k] = new BinBuilder('l8:' + k)

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler()
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1)
  function xf(bin, x, y, z, ry, rx, rz, fn, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz)
    _m.compose(_p, _q, _s); setTransform(bin, _m)
    fn(); setTransform(bin, null)
  }
  const boxT = (bin, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, uvPer = 2.0) =>
    xf(bin, x, y, z, ry, rx, rz, () => box(bin, w, h, d, 1, 1, 1, uvPer))
  const cylY = (bin, r0, r1, len, x, y, z, seg = 10) =>
    xf(bin, x, y, z, 0, 0, 0, () => cylinder(bin, r0, r1, len, seg, 1, 1, 1, true))

  function addMesh(geo, mat, x = 0, y = 0, z = 0, ry = 0, cast = false, receive = true) {
    const m = new THREE.Mesh(track(geo), mat)
    m.position.set(x, y, z); m.rotation.y = ry
    m.castShadow = cast; m.receiveShadow = receive
    group.add(m)
    return m
  }

  // ---------- maze shell ----------
  for (let x = 0; x <= COLS; x++) for (let z = 0; z < ROWS; z++) {
    if (!level.vWall[x][z]) continue
    const cx = x * CELL, cz = (z + 0.5) * CELL
    boxT(bins.wall, 2 * HALF_T, WALL_H, CELL, cx, WALL_H / 2, cz, 0, 0, 0, 2.0)
    colliders.push({ minX: cx - HALF_T, maxX: cx + HALF_T, minZ: z * CELL, maxZ: (z + 1) * CELL })
  }
  for (let z = 0; z <= ROWS; z++) for (let x = 0; x < COLS; x++) {
    if (!level.hWall[x][z]) continue
    const cx = (x + 0.5) * CELL, cz = z * CELL
    boxT(bins.wall, CELL, WALL_H, 2 * HALF_T, cx, WALL_H / 2, cz, 0, 0, 0, 2.0)
    colliders.push({ minX: x * CELL, maxX: (x + 1) * CELL, minZ: cz - HALF_T, maxZ: cz + HALF_T })
  }

  // floors + ceilings
  for (let cz = 0; cz < ROWS; cz++) for (let cx = 0; cx < COLS; cx++) {
    const px = (cx + 0.5) * CELL, pz = (cz + 0.5) * CELL
    boxT(bins.floor, CELL, 0.16, CELL, px, -0.08, pz, 0, 0, 0, 2.0)
    boxT(bins.ceil, CELL, 0.12, CELL, px, WALL_H + 0.06, pz, 0, 0, 0, 2.0)
  }

  // ---------- cave dressing: stalactites + stalagmites (seed hashed) ----------
  for (let cz = 0; cz < ROWS; cz++) for (let cx = 0; cx < COLS; cx++) {
    const px = (cx + 0.5) * CELL, pz = (cz + 0.5) * CELL
    const r = hash3(seed + 17, cx, cz)
    if (r > 0.55) {
      const n = 1 + Math.floor(hash3(seed + 31, cx, cz) * 3)
      for (let i = 0; i < n; i++) {
        const ax = px + (hash3(seed + 43, cx * 7 + i, cz) - 0.5) * (CELL - 1.2)
        const az = pz + (hash3(seed + 59, cx, cz * 11 + i) - 0.5) * (CELL - 1.2)
        const len = 0.4 + hash3(seed + 71, cx + i, cz) * 1.2
        // stalactite from ceiling
        cylY(bins.rock, 0.08, 0.02, len, ax, WALL_H - len, az, 8)
        // stalagmite on floor (sometimes)
        if (hash3(seed + 83, cx, cz + i) > 0.6) {
          const len2 = 0.3 + hash3(seed + 97, cx, cz + i) * 0.9
          cylY(bins.rock, 0.12, 0.03, len2, ax + 0.3, 0, az - 0.2, 8)
        }
      }
    }
    // loose rock scatter on floor
    if (hash3(seed + 109, cx, cz) > 0.7) {
      for (let i = 0; i < 3; i++) {
        const rx = px + (hash3(seed + 127, cx + i, cz) - 0.5) * (CELL - 0.8)
        const rz = pz + (hash3(seed + 139, cx, cz + i) - 0.5) * (CELL - 0.8)
        const s = 0.2 + hash3(seed + 151, cx + i, cz + i) * 0.35
        boxT(bins.rock, s, s * 0.7, s, rx, s * 0.35, rz, hash3(seed + 163, cx, cz) * 6, 0, 0, 1)
      }
    }
  }

  // ---------- exit stairwell at east wall of far cell ----------
  const ex = level.exitFaceX, ez = level.exitZ
  addMesh(new THREE.PlaneGeometry(1.6, 2.4), basic({ color: 0x050808 }), ex - 0.01, 1.2, ez, -Math.PI / 2, false, false)
  // rock frame
  for (const s of [-0.88, 0.88]) boxT(bins.rock, 0.22, 2.6, 0.22, ex - 0.08, 1.3, ez + s, 0, 0, 0, 1)
  boxT(bins.rock, 0.26, 0.22, 1.9, ex - 0.08, 2.52, ez, 0, 0, 0, 1)
  boxT(bins.rock, 0.34, 0.06, 1.8, ex - 0.12, 0.03, ez, 0, 0, 0, 1)

  // ---------- pickups ----------
  const noteGeo = track(new THREE.PlaneGeometry(0.24, 0.32))
  const noteMat = std({ map: tex.paper, roughness: 0.95, side: THREE.DoubleSide })
  const ringGeo = track(new THREE.RingGeometry(0.2, 0.28, 24).rotateX(-Math.PI / 2))
  const ringMat = basic({ color: 0xa9c9e2, transparent: true, opacity: 0.24, depthWrite: false })
  let pickupIdx = 0
  function addPickup(type, x, y, z, noteId = null) {
    let mesh
    if (type === 'note') {
      mesh = new THREE.Group()
      const p = new THREE.Mesh(noteGeo, noteMat)
      p.rotation.set(-Math.PI / 2, 0, hash3(seed + 733, pickupIdx, 3) * 6.28)
      p.position.y = 0.015
      mesh.add(p)
    } else {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.037, 0.16, 12), std({ color: 0xd8cfb8, metalness: 0.7, roughness: 0.35 }))
      mesh.rotation.y = hash3(seed + 757, pickupIdx, 1) * 6.28
    }
    mesh.position.set(x, y, z)
    const rec = { type, mesh, x, z, baseY: y, phase: pickupIdx * 1.7, taken: false, spin: type !== 'note', noteId }
    const ring = rec.ring = new THREE.Mesh(ringGeo, ringMat)
    ring.position.set(x, y + 0.035, z); ring.renderOrder = 5
    mesh.userData.pickup = rec
    group.add(mesh, ring)
    pickups.push(rec)
    pickupIdx++
    return rec
  }
  {
    const sd = level.openDirs(level.spawnCell.x, level.spawnCell.z)[0] || { dx: 1, dz: 0 }
    const sx = (level.spawnCell.x + 0.5) * CELL, sz = (level.spawnCell.z + 0.5) * CELL
    addPickup('note', sx + (sd.dx !== 0 ? 0.55 : 0.75), 0, sz + (sd.dz !== 0 ? 0.55 : -0.7), 'l8-arrival')
  }
  {
    addPickup('note', ex - 1.55, 0, ez - 0.35, 'l8-exit')
  }

  // ---------- flush bins ----------
  for (const k of Object.keys(bins)) {
    const geo = bins[k].toGeometry()
    if (!geo) continue
    track(geo)
    const def = binDefs[k]
    const mesh = new THREE.Mesh(geo, def.mat)
    mesh.name = 'l8-bin-' + k
    mesh.castShadow = def.cast
    mesh.receiveShadow = def.receive
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    group.add(mesh)
  }

  // ---------- queries ----------
  const exitCross = {
    dirX: 1, dirZ: 0, perpX: 0, perpZ: 1,
    cx: level.exitCross.cx, cz: level.exitCross.cz,
    half: level.exitCross.half, depth: level.exitCross.depth, crossAt: level.exitCross.crossAt
  }
  const exitPush = { x: 1, z: 0 }

  function exitProximity(px, pz) {
    const rel = (px - exitCross.cx) * exitCross.dirX + (pz - exitCross.cz) * exitCross.dirZ
    const lat = (px - exitCross.cx) * exitCross.perpX + (pz - exitCross.cz) * exitCross.perpZ
    if (rel < -2 || rel > exitCross.depth + 1 || Math.abs(lat) > exitCross.half + 2.5) return 0
    return THREE.MathUtils.clamp(1 - Math.abs(rel - exitCross.depth * 0.5) / (exitCross.depth * 0.75), 0, 1)
  }
  function crossedExit(px, pz) {
    const rel = (px - exitCross.cx) * exitCross.dirX + (pz - exitCross.cz) * exitCross.dirZ
    const lat = (px - exitCross.cx) * exitCross.perpX + (pz - exitCross.cz) * exitCross.perpZ
    return rel > exitCross.crossAt && Math.abs(lat) < exitCross.half
  }

  function blockedTo(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az)
    const steps = Math.max(1, Math.ceil(d / 0.25))
    for (let i = 1; i < steps; i++) {
      const x = ax + (bx - ax) * i / steps, z = az + (bz - az) * i / steps
      for (const c of colliders) {
        if (ax > c.minX - 0.04 && ax < c.maxX + 0.04 && az > c.minZ - 0.04 && az < c.maxZ + 0.04) continue
        if (bx > c.minX - 0.04 && bx < c.maxX + 0.04 && bz > c.minZ - 0.04 && bz < c.maxZ + 0.04) continue
        if (x > c.minX - 0.04 && x < c.maxX + 0.04 && z > c.minZ - 0.04 && z < c.maxZ + 0.04) return true
      }
    }
    return false
  }
  function canReach(rec) {
    if (!rec || !rec.mesh) return true
    return !blockedTo(controllerEye.x, controllerEye.z, rec.mesh.position.x, rec.mesh.position.z)
  }

  function interact(rec) {
    // no special interactions; exit is via crossedExit
  }

  const controllerEye = { x: level.spawnWorld.x, z: level.spawnWorld.z }
  function update(dt, t, px, pz, camPos, optsIn) {
    const opts = optsIn || {}
    controllerEye.x = px; controllerEye.z = pz
    playerEffect.sanity = 0; playerEffect.slow = 1
    // pickups bob
    for (const rec of pickups) {
      if (rec.taken) continue
      rec.mesh.position.y = rec.baseY + Math.sin(t * 1.7 + rec.phase) * 0.011
    }
  }

  function nearestOnFixture(px, pz) {
    return null
  }
  function litNear(px, pz) {
    return 0.15
  }
  function gazeIntensity() { return 0 }
  function inSafe() { return false }
  function inManila() { return false }

  function dispose() {
    for (const g of disposables.geo) g.dispose?.()
    for (const m of disposables.mat) m.dispose?.()
    for (const t of disposables.tex) t.dispose?.()
  }

  const world = {
    group, colliders, fixtures, pickups, uses, interact, canReach,
    figure: null, smiler: { active: false, dist: 999 }, flicker: { active: false },
    events, playerEffect, machinery: 0,
    update, nearestOnFixture, gazeIntensity, litNear,
    inSafe, inManila,
    crossedExit, exitProximity, exitPush, exitPlane: null,
    spawn: level.spawnWorld,
    dispose
  }
  return world
}

export { buildLevel8 as buildWorld }