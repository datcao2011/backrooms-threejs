// Builds Level 12 "Matrix": a small, brightly lit, white-painted room with a
// table, a chair, a locked door and a black hole under the table — inside an
// infinite white abyss of bland, beaten-up furniture, half-sunk into the void
// floor. Out in the abyss stand white doors identical to the room's own —
// they "bring you back there if you walk through 'em". The escape, per the
// wiki (Cmdr. Harris, Provisional Team Matrix):
//   1. Sit on the main-room chair for ~15 minutes.
//   2. Get up, try the door (it is locked).
//   3. Return through a nook, find a copycat door in the abyss, open it
//      (you end up back in the room).
//   4. Wait exactly one hour, then try the door again. If it isn't open,
//      repeat the steps. The wait begins from when you came back through.
// 1 real second = 1 game minute (60×), so the ritual runs in about 75 s.

import * as THREE from 'three'
import { ROOM, TABLE, CHAIR } from './level12.js'
import { BinBuilder, setTransform, box, plane, slab, cylinder } from '../geom/BinBuilder.js'

// ---------- deterministic noise for dressing ----------
function hash3(a, b, c) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function buildLevel12(level, tex) {
  const group = new THREE.Group()
  group.name = 'level12'
  const colliders = [], events = [], uses = [], pickups = [], fixtures = []
  const playerEffect = { sanity: 0.12, slow: 1 }
  const disposables = { geo: [], mat: [], tex: [] }
  const track = (o) => {
    if (!o) return o
    if (o.isBufferGeometry) disposables.geo.push(o)
    else if (o.isMaterial) disposables.mat.push(o)
    else disposables.tex.push(o)
    return o
  }
  const std = (o) => track(new THREE.MeshStandardMaterial(o))
  const basic = (o) => track(new THREE.MeshBasicMaterial(o))
  const seed = (level.seed | 0) || 1

  // ---------- materials ----------
  const wallMat = std({ map: tex.l12Wall.map, bumpMap: tex.l12Wall.bump, bumpScale: 0.03, roughness: 0.88, metalness: 0, color: 0xffffff, vertexColors: true })
  const floorMat = std({ map: tex.l12Floor.map, bumpMap: tex.l12Floor.bump, bumpScale: 0.028, roughness: 0.62, metalness: 0, color: 0xffffff, vertexColors: true })
  const ceilMat = std({ map: tex.l12Ceil.map, bumpMap: tex.l12Ceil.bump, bumpScale: 0.032, roughness: 0.9, metalness: 0, color: 0xffffff, vertexColors: true })
  const abyssMat = std({ map: tex.l12Abyss.map, bumpMap: tex.l12Abyss.bump, bumpScale: 0.035, roughness: 0.95, metalness: 0, color: 0xffffff, vertexColors: true })
  const trimMat = std({ color: 0xe8e6e1, roughness: 0.72, metalness: 0.05, vertexColors: true }) // painted trim/cornices
  // plain (non-binned) door parts: the bin materials carry vertex colours, which
  // a bare BoxGeometry does not — give the door leaf and its panels their own solid paints
  const doorMat = std({ color: 0xf4f2ee, roughness: 0.62, metalness: 0.02 })   // white painted door
  const panelMat = std({ color: 0xe9e7e2, roughness: 0.7, metalness: 0.04 })   // recessed panels, architraves
  const woodMat = std({ color: 0xffffff, roughness: 0.74, metalness: 0, vertexColors: true }) // bland furniture, tinted per piece
  const brassMat = std({ color: 0x8f7a3c, roughness: 0.32, metalness: 0.85 })
  const steelMat = std({ color: 0xb9bab6, roughness: 0.4, metalness: 0.6 })
  const darkMat = basic({ color: 0x000000, fog: false })          // the hole, the voids behind doors
  const blackPlaneMat = basic({ color: 0x050505, fog: false })
  const screenMat = basic({ color: 0xfff6e4, fog: false })        // emissive ceiling panel
  const faceMat = basic({ color: 0xf7f6f2, fog: false })          // clock face
  const rimMat = basic({ color: 0x17181a, fog: false })           // clock rim + hands

  // ---------- merged bins ----------
  const binDefs = {
    wall: { mat: wallMat, cast: true, receive: true },
    floor: { mat: floorMat, cast: false, receive: true },
    ceil: { mat: ceilMat, cast: false, receive: true },
    trim: { mat: trimMat, cast: false, receive: true },
    wood: { mat: woodMat, cast: true, receive: true },
    brass: { mat: brassMat, cast: true, receive: true },
    steel: { mat: steelMat, cast: true, receive: true },
    abyss: { mat: abyssMat, cast: false, receive: true }
  }
  const bins = {}
  for (const k of Object.keys(binDefs)) bins[k] = new BinBuilder('l12:' + k)

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler()
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1)
  function xf(bin, x, y, z, ry, rx, rz, fn, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz)
    _m.compose(_p, _q, _s); setTransform(bin, _m)
    fn(); setTransform(bin, null)
  }
  const boxT = (bin, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, uvPer = 2.4) =>
    xf(bin, x, y, z, ry, rx, rz, () => box(bin, w, h, d, 1, 1, 1, uvPer))
  const boxC = (bin, w, h, d, r, g, b, x, y, z, ry = 0, rx = 0, rz = 0, uvPer = 2.4) =>
    xf(bin, x, y, z, ry, rx, rz, () => box(bin, w, h, d, r, g, b, uvPer))
  const cylY = (bin, r0, r1, len, x, y, z, seg = 10, r = 1, g = 1, b = 1) =>
    xf(bin, x, y, z, 0, 0, 0, () => cylinder(bin, r0, r1, len, seg, r, g, b, true))

  function addMesh(geo, mat, x = 0, y = 0, z = 0, ry = 0, cast = false, receive = true) {
    const m = new THREE.Mesh(track(geo), mat)
    m.position.set(x, y, z); m.rotation.y = ry
    m.castShadow = cast; m.receiveShadow = receive
    group.add(m)
    return m
  }

  // ══════════ 1. the abyss floor + boundary ══════════
  xf(bins.abyss, 0, -0.02, 0, 0, 0, 0, () => slab(bins.abyss, 340, 340, 1, 1, 1, 0, 0, 136, 136))
  const BOUNDARY = 150
  colliders.push(
    { minX: -BOUNDARY - 4, maxX: BOUNDARY + 4, minZ: BOUNDARY, maxZ: BOUNDARY + 4 },
    { minX: -BOUNDARY - 4, maxX: BOUNDARY + 4, minZ: -BOUNDARY - 4, maxZ: -BOUNDARY },
    { minX: BOUNDARY, maxX: BOUNDARY + 4, minZ: -BOUNDARY, maxZ: BOUNDARY },
    { minX: -BOUNDARY - 4, maxX: -BOUNDARY, minZ: -BOUNDARY, maxZ: BOUNDARY }
  )

  // ══════════ 2. the room shell (walls with real openings) ══════════
  const W = ROOM.WALL_H, T = ROOM.T, HY = W / 2
  const NZ = ROOM.halfZ + T / 2     // 2.48 — north wall centreline
  const SZ = -ROOM.halfZ - T / 2    // -2.48
  const WX = -ROOM.halfX - T / 2    // -3.28
  const EX = ROOM.halfX + T / 2     // 3.28
  const OL = ROOM.halfX + T        // outer extent 3.46

  // floor slab (top exactly y = 0) and ceiling (underside y = W)
  boxC(bins.floor, OL * 2, 0.1, (ROOM.halfZ + T) * 2, 1, 1, 1, 0, -0.051, 0, 0, 0, 0, 2.2)
  boxC(bins.ceil, OL * 2, 0.1, (ROOM.halfZ + T) * 2, 1, 1, 1, 0, W + 0.049, 0, 0, 0, 0, 2.5)

  // north wall — the door opening at x ∈ [doorX-doorW/2, doorX+doorW/2] = [0.84, 1.86]
  const dL = ROOM.doorX - ROOM.doorW / 2, dR = ROOM.doorX + ROOM.doorW / 2
  boxT(bins.wall, (dL + OL), W, T, (-OL + dL) / 2, HY, NZ, 0, 0, 0, 2.4)
  boxT(bins.wall, OL - dR, W, T, (dR + OL) / 2, HY, NZ, 0, 0, 0, 2.4)
  boxT(bins.wall, ROOM.doorW, W - ROOM.doorH, T, ROOM.doorX, ROOM.doorH + (W - ROOM.doorH) / 2, NZ, 0, 0, 0, 2.4)
  // south wall — full
  boxT(bins.wall, OL * 2, W, T, 0, HY, SZ, 0, 0, 0, 2.4)
  // west wall — nook opening at z ∈ [nookZ-0.75, nookZ+0.75] = [-0.55, 0.95], height 2.35
  const wnA0 = -ROOM.halfZ - T, wnA1 = 0.2 - ROOM.nookW / 2, wnB0 = 0.2 + ROOM.nookW / 2, wnB1 = ROOM.halfZ + T
  boxT(bins.wall, T, W, wnA1 - wnA0, WX, HY, (wnA0 + wnA1) / 2, 0, 0, 0, 2.4)
  boxT(bins.wall, T, W, wnB1 - wnB0, WX, HY, (wnB0 + wnB1) / 2, 0, 0, 0, 2.4)
  boxT(bins.wall, T, W - ROOM.nookH, ROOM.nookW, WX, ROOM.nookH + (W - ROOM.nookH) / 2, 0.2, 0, 0, 0, 2.4)
  // east wall — nook at z ∈ [-1.45, 0.05]
  const enA0 = -ROOM.halfZ - T, enA1 = -0.7 - ROOM.nookW / 2, enB0 = -0.7 + ROOM.nookW / 2, enB1 = ROOM.halfZ + T
  boxT(bins.wall, T, W, enA1 - enA0, EX, HY, (enA0 + enA1) / 2, 0, 0, 0, 2.4)
  boxT(bins.wall, T, W, enB1 - enB0, EX, HY, (enB0 + enB1) / 2, 0, 0, 0, 2.4)
  boxT(bins.wall, T, W - ROOM.nookH, ROOM.nookW, EX, ROOM.nookH + (W - ROOM.nookH) / 2, -0.7, 0, 0, 0, 2.4)
  // nook corridor stubs (open into the abyss)
  const SH = ROOM.nookH, SY = SH / 2
  // west stub: side walls + top slab, x from OL to OL+1.6
  boxT(bins.wall, 1.6, SH, T, -OL - 0.8, SY, -0.55, 0, 0, 0, 2.4)
  boxT(bins.wall, 1.6, SH, T, -OL - 0.8, SY, 0.95, 0, 0, 0, 2.4)
  boxT(bins.ceil, 1.6, 0.08, ROOM.nookW + T * 0.6, -OL - 0.8, SH + 0.04, 0.2, 0, 0, 0, 2.4)
  // east stub
  boxT(bins.wall, 1.6, SH, T, OL + 0.8, SY, -1.45, 0, 0, 0, 2.4)
  boxT(bins.wall, 1.6, SH, T, OL + 0.8, SY, 0.05, 0, 0, 0, 2.4)
  boxT(bins.ceil, 1.6, 0.08, ROOM.nookW + T * 0.6, OL + 0.8, SH + 0.04, -0.7, 0, 0, 0, 2.4)

  // ── trims: skirting + cornice (the "no flat surfaces" rule for the room) ──
  const SK = 0.085 // skirting height
  const SKO = 0.035
  // north wall inner face z = 2.3
  boxT(bins.trim, OL * 2 - 0.0, SK, SKO, 0, SK / 2, ROOM.halfZ - SKO / 2 + 0.001, 0, 0, 0, 1)
  boxT(bins.trim, OL * 2, 0.075, 0.05, 0, W - 0.0375, ROOM.halfZ - 0.025, 0, 0, 0, 1)
  // south wall inner face z = -2.3
  boxT(bins.trim, OL * 2, SK, SKO, 0, SK / 2, -ROOM.halfZ + SKO / 2 - 0.001, 0, 0, 0, 1)
  boxT(bins.trim, OL * 2, 0.075, 0.05, 0, W - 0.0375, -ROOM.halfZ + 0.025, 0, 0, 0, 1)
  // west wall inner face x = -3.1
  boxT(bins.trim, SKO, SK, ROOM.halfZ * 2, -ROOM.halfX + SKO / 2 - 0.001, SK / 2, 0, 0, 0, 0, 1)
  boxT(bins.trim, 0.05, 0.075, ROOM.halfZ * 2, -ROOM.halfX + 0.025, W - 0.0375, 0, 0, 0, 0, 1)
  // east wall inner face x = 3.1
  boxT(bins.trim, SKO, SK, ROOM.halfZ * 2, ROOM.halfX - SKO / 2 + 0.001, SK / 2, 0, 0, 0, 0, 1)
  boxT(bins.trim, 0.05, 0.075, ROOM.halfZ * 2, ROOM.halfX - 0.025, W - 0.0375, 0, 0, 0, 0, 1)

  // colliders (2D AABBs)
  colliders.push(
    { minX: -OL, maxX: dL, minZ: ROOM.halfZ, maxZ: ROOM.halfZ + T },
    { minX: dR, maxX: OL, minZ: ROOM.halfZ, maxZ: ROOM.halfZ + T },
    { minX: -OL, maxX: OL, minZ: -ROOM.halfZ - T, maxZ: -ROOM.halfZ },
    { minX: -OL, maxX: -ROOM.halfX, minZ: wnA0, maxZ: wnA1 },
    { minX: -OL, maxX: -ROOM.halfX, minZ: wnB0, maxZ: wnB1 },
    { minX: ROOM.halfX, maxX: OL, minZ: enA0, maxZ: enA1 },
    { minX: ROOM.halfX, maxX: OL, minZ: enB0, maxZ: enB1 },
    { minX: -OL - 1.6, maxX: -OL, minZ: -0.55 - T / 2, maxZ: -0.55 + T / 2 },
    { minX: -OL - 1.6, maxX: -OL, minZ: 0.95 - T / 2, maxZ: 0.95 + T / 2 },
    { minX: OL, maxX: OL + 1.6, minZ: -1.45 - T / 2, maxZ: -1.45 + T / 2 },
    { minX: OL, maxX: OL + 1.6, minZ: 0.05 - T / 2, maxZ: 0.05 + T / 2 }
  )
  // the closed door blocks its own opening; removed when it opens
  const doorCollider = { minX: dL, maxX: dR, minZ: ROOM.halfZ - 0.06, maxZ: ROOM.halfZ + T }
  colliders.push(doorCollider)

  // ══════════ 3. the white door (the ritual door) ══════════
  const DOOR_W = ROOM.doorW, DOOR_H = ROOM.doorH
  const leafGroup = new THREE.Group()
  leafGroup.position.set(dL, 0, ROOM.halfZ + 0.045) // hinge on the west jamb
  group.add(leafGroup)
  {
    const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(DOOR_W - 0.04, DOOR_H - 0.02, 0.05)), doorMat)
    leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0)
    leaf.castShadow = true; leaf.receiveShadow = true
    leafGroup.add(leaf)
    // recessed panels on both faces
    for (const s of [-1, 1]) {
      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.62, 0.012)), panelMat)
      panel.position.set(DOOR_W / 2, 1.52, s * 0.031)
      leafGroup.add(panel)
      const panel2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.42, 0.012)), panelMat)
      panel2.position.set(DOOR_W / 2, 0.72, s * 0.031)
      leafGroup.add(panel2)
    }
    // brass lever on both sides
    for (const s of [-1, 1]) {
      const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.012)), brassMat)
      plate.position.set(DOOR_W - 0.14, 1.06, s * 0.038)
      leafGroup.add(plate)
      const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.155, 0.028, 0.028)), brassMat)
      lever.position.set(DOOR_W - 0.185, 1.06, s * 0.062)
      leafGroup.add(lever)
    }
  }
  // doorway architrave
  boxT(bins.trim, 0.1, DOOR_H + 0.12, 0.1, dL - 0.03, (DOOR_H + 0.12) / 2, ROOM.halfZ + 0.028, 0, 0, 0, 1)
  boxT(bins.trim, 0.1, DOOR_H + 0.12, 0.1, dR + 0.03, (DOOR_H + 0.12) / 2, ROOM.halfZ + 0.028, 0, 0, 0, 1)
  boxT(bins.trim, DOOR_W + 0.26, 0.1, 0.1, ROOM.doorX, DOOR_H + 0.06, ROOM.halfZ + 0.028, 0, 0, 0, 1)
  // black void behind the door (seen when it opens)
  addMesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), blackPlaneMat, ROOM.doorX, DOOR_H / 2, ROOM.halfZ + T + 0.06, Math.PI, false, false)

  // ══════════ 4. copycat doors in the abyss ══════════
  const copyMeshes = []
  for (const d of level.copycatDoors) {
    const door = makeDoorway(bins, panelMat, doorMat, brassMat, darkMat, d.x, d.z, d.yaw, 1)
    copyMeshes.push(door)
    colliders.push(doorColliderFor(d.x, d.z, d.yaw))
  }

  function makeDoorway(bins, trimMat, leafMat, brass, black, x, z, yaw, scale = 1) {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    g.scale.setScalar(scale)
    group.add(g)
    // freestanding: a door frame with nothing around it — the anomaly sells itself
    const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(DOOR_W - 0.04, DOOR_H - 0.02, 0.06)), leafMat)
    leaf.position.set(0, DOOR_H / 2, 0)
    leaf.castShadow = true
    g.add(leaf)
    for (const s of [-1, 1]) {
      const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.012)), brass)
      plate.position.set(DOOR_W / 2 - 0.14, 1.06, s * 0.043)
      g.add(plate)
      const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.155, 0.028, 0.028)), brass)
      lever.position.set(DOOR_W / 2 - 0.185, 1.06, s * 0.066)
      g.add(lever)
    }
    // architrave posts + header, slightly grimier (darker trim tint)
    const jambL = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, DOOR_H + 0.12, 0.1)), trimMat)
    jambL.position.set(-DOOR_W / 2 - 0.04, (DOOR_H + 0.12) / 2, 0.015); g.add(jambL)
    const jambR = jambL.clone(); jambR.position.x = DOOR_W / 2 + 0.04; g.add(jambR)
    const head = new THREE.Mesh(track(new THREE.BoxGeometry(DOOR_W + 0.28, 0.1, 0.1)), trimMat)
    head.position.set(0, DOOR_H + 0.055, 0.015); g.add(head)
    // void slab behind
    const voidPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(DOOR_W, DOOR_H)), black)
    voidPlane.position.set(0, DOOR_H / 2, 0.05)
    voidPlane.rotation.y = Math.PI
    g.add(voidPlane)
    return g
  }
  function doorColliderFor(x, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const ex = Math.abs(c) * 0.55 + Math.abs(s) * 0.35
    const ez = Math.abs(s) * 0.55 + Math.abs(c) * 0.35
    return { minX: x - ex, maxX: x + ex, minZ: z - ez, maxZ: z + ez }
  }

  // ══════════ 5. the table (with the hole underneath) ══════════
  const TT = TABLE
  boxT(bins.wood, TT.topW, 0.055, TT.topD, TT.x, TT.topY - 0.0275, TT.z, 0, 0, 0, 2)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    boxC(bins.wood, 0.085, TT.topY - 0.055, 0.085, 0.62, 0.52, 0.42, TT.x + sx * TT.legX, (TT.topY - 0.055) / 2, TT.z + sz * TT.legZ, 0, 0, 0, 1)
  }
  // apron rails under the top
  boxT(bins.wood, TT.topW - 0.3, 0.07, 0.04, TT.x, TT.topY - 0.09, TT.z - TT.topD / 2 + 0.02, 0, 0, 0, 1)
  boxT(bins.wood, TT.topW - 0.3, 0.07, 0.04, TT.x, TT.topY - 0.09, TT.z + TT.topD / 2 - 0.02, 0, 0, 0, 1)
  boxT(bins.wood, 0.04, 0.07, TT.topD - 0.3, TT.x - TT.topW / 2 + 0.02, TT.topY - 0.09, TT.z, 0, 0, 0, 1)
  boxT(bins.wood, 0.04, 0.07, TT.topD - 0.3, TT.x + TT.topW / 2 - 0.02, TT.topY - 0.09, TT.z, 0, 0, 0, 1)
  colliders.push({ minX: TT.x - 0.85, maxX: TT.x + 0.85, minZ: TT.z - 0.55, maxZ: TT.z + 0.55 })
  // the black hole under the table (r 0.40): absolute darkness
  const holeDisc = addMesh(new THREE.CircleGeometry(0.4, 28), darkMat, TT.x, 0.015, TT.z, 0, false, false)
  holeDisc.rotation.x = -Math.PI / 2
  const holeInner = addMesh(new THREE.CylinderGeometry(0.4, 0.34, 0.6, 24, 1, true), basic({ color: 0x000000, fog: false, side: THREE.BackSide }), TT.x, -0.3, TT.z, 0, false, false)

  // ══════════ 6. the chair (the ritual chair) ══════════
  const CH = CHAIR
  const chairGroup = new THREE.Group()
  chairGroup.position.set(CH.x, 0, CH.z)
  group.add(chairGroup)
  {
    const wood = std({ color: 0x6b5a44, roughness: 0.8, metalness: 0 })
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.05, 0.44)), wood)
    seat.position.y = CH.seatY - 0.025; seat.castShadow = true; seat.receiveShadow = true
    chairGroup.add(seat)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, CH.seatY - 0.05, 0.055)), wood)
      leg.position.set(sx * 0.185, (CH.seatY - 0.05) / 2, sz * 0.175)
      chairGroup.add(leg)
    }
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.52, 0.05)), wood)
    back.position.set(0, CH.seatY + 0.26, -0.195) // back on the south side, faces north
    back.castShadow = true
    chairGroup.add(back)
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.09, 0.055)), wood)
    rail.position.set(0, CH.seatY + 0.47, -0.195)
    chairGroup.add(rail)
  }
  colliders.push({ minX: CH.x - 0.27, maxX: CH.x + 0.27, minZ: CH.z - 0.27, maxZ: CH.z + 0.27 })

  // ══════════ 7. the wall clock (fast hands) ══════════
  const clockGroup = new THREE.Group()
  clockGroup.position.set(-0.9, 2.12, ROOM.halfZ - 0.012)
  clockGroup.rotation.y = Math.PI
  group.add(clockGroup)
  {
    const rim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.235, 0.235, 0.035, 28)), rimMat)
    rim.rotation.x = Math.PI / 2
    clockGroup.add(rim)
    const face = new THREE.Mesh(track(new THREE.CircleGeometry(0.205, 28)), faceMat)
    face.position.z = 0.02
    clockGroup.add(face)
    for (let i = 0; i < 12; i++) {
      const tick = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.045, 0.004)), rimMat)
      const a = (i / 12) * Math.PI * 2
      tick.position.set(Math.sin(a) * 0.165, Math.cos(a) * 0.165, 0.024)
      tick.rotation.z = -a
      clockGroup.add(tick)
    }
  }
  const hourGeo = track(new THREE.BoxGeometry(0.022, 0.115, 0.006)); hourGeo.translate(0, 0.048, 0)
  const minGeo = track(new THREE.BoxGeometry(0.016, 0.175, 0.006)); minGeo.translate(0, 0.077, 0)
  const hourHand = new THREE.Mesh(hourGeo, rimMat); hourHand.position.z = 0.03; clockGroup.add(hourHand)
  const minHand = new THREE.Mesh(minGeo, rimMat); minHand.position.z = 0.036; clockGroup.add(minHand)

  // ══════════ 8. bland furniture scatter in the abyss ══════════
  const FCOL = [ // bland, beaten-up palette: greys, dull browns, dead beiges
    [0.62, 0.58, 0.5], [0.55, 0.52, 0.47], [0.47, 0.44, 0.4], [0.68, 0.65, 0.58], [0.4, 0.36, 0.33]
  ]
  for (let i = 0; i < level.furniture.length; i++) {
    const f = level.furniture[i]
    const c = FCOL[Math.floor(hash3(seed, i, 21) * FCOL.length)]
    const sinkY = -f.sink
    const tiltX = f.tilt, tiltZ = f.tilt * 0.6
    if (f.kind === 'lamp') {
      // standing lamp, shade askew
      cylY(bins.wood, 0.16 * f.scale, 0.2 * f.scale, 0.05, f.x, sinkY, f.z, 10, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8)
      cylY(bins.steel, 0.028, 0.028, 1.35 * f.scale, f.x, sinkY + 0.05, f.z, 8, 0.45, 0.42, 0.38)
      xf(bins.wood, f.x, sinkY + 1.35 * f.scale, f.z, f.yaw, tiltX * 0.6, tiltZ, () => cylinder(bins.wood, 0.18 * f.scale, 0.27 * f.scale, 0.34 * f.scale, 10, c[0] * 1.1, c[1] * 1.08, c[2], true))
      colliders.push(aabb(f.x, f.z, 0.34 * f.scale))
    } else if (f.kind === 'chair') {
      xf(bins.wood, f.x, sinkY + 0.44 * f.scale, f.z, f.yaw, tiltX, tiltZ, () => box(bins.wood, 0.46 * f.scale, 0.05 * f.scale, 0.44 * f.scale, c[0], c[1], c[2], 1))
      xf(bins.wood, f.x, sinkY + 0.68 * f.scale, f.z - 0.19 * f.scale * Math.cos(f.yaw), f.yaw, tiltX, tiltZ, () => box(bins.wood, 0.44 * f.scale, 0.44 * f.scale, 0.05 * f.scale, c[0] * 0.92, c[1] * 0.92, c[2] * 0.92, 1))
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        xf(bins.wood, f.x + sx * 0.185 * f.scale * Math.cos(f.yaw) - sz * 0.175 * f.scale * Math.sin(f.yaw), sinkY + 0.21 * f.scale, f.z + sx * 0.185 * f.scale * Math.sin(f.yaw) + sz * 0.175 * f.scale * Math.cos(f.yaw), f.yaw, tiltX * 0.5, tiltZ * 0.5, () => box(bins.wood, 0.05 * f.scale, 0.42 * f.scale, 0.05 * f.scale, c[0] * 0.85, c[1] * 0.85, c[2] * 0.85, 1))
      }
      colliders.push(aabb(f.x, f.z, 0.42 * f.scale))
    } else if (f.kind === 'table') {
      xf(bins.wood, f.x, sinkY + 0.73 * f.scale, f.z, f.yaw, tiltX, tiltZ, () => box(bins.wood, 1.35 * f.scale, 0.055 * f.scale, 0.75 * f.scale, c[0], c[1], c[2], 1))
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        xf(bins.wood, f.x + sx * 0.57 * f.scale * Math.cos(f.yaw) - sz * 0.3 * f.scale * Math.sin(f.yaw), sinkY + 0.36 * f.scale, f.z + sx * 0.57 * f.scale * Math.sin(f.yaw) + sz * 0.3 * f.scale * Math.cos(f.yaw), f.yaw, tiltX * 0.5, tiltZ * 0.5, () => box(bins.wood, 0.07 * f.scale, 0.72 * f.scale, 0.07 * f.scale, c[0] * 0.85, c[1] * 0.85, c[2] * 0.85, 1))
      }
      colliders.push(aabb(f.x, f.z, 0.8 * f.scale))
    } else { // dresser
      xf(bins.wood, f.x, sinkY + 0.42 * f.scale, f.z, f.yaw, tiltX, tiltZ, () => box(bins.wood, 1.15 * f.scale, 0.84 * f.scale, 0.5 * f.scale, c[0], c[1], c[2], 1))
      xf(bins.wood, f.x, sinkY + 0.865 * f.scale, f.z, f.yaw, tiltX, tiltZ, () => box(bins.wood, 1.22 * f.scale, 0.05 * f.scale, 0.56 * f.scale, c[0] * 1.08, c[1] * 1.08, c[2] * 1.08, 1))
      // drawer seams on the front face — real lines, not painted bars
      const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw)
      for (const dy of [0.32, 0.56]) {
        xf(bins.wood, f.x + fx * 0.253 * f.scale, sinkY + dy * f.scale, f.z + fz * 0.253 * f.scale, f.yaw, tiltX * 0.7, tiltZ * 0.7, () => box(bins.wood, 1.0 * f.scale, 0.025 * f.scale, 0.012 * f.scale, c[0] * 0.55, c[1] * 0.55, c[2] * 0.55, 1))
      }
      colliders.push(aabb(f.x, f.z, 0.78 * f.scale))
    }
  }
  function aabb(x, z, half) {
    return { minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half }
  }

  // ══════════ 9. ceiling light rig ══════════
  const panel = addMesh(new THREE.PlaneGeometry(1.5, 0.85), screenMat, 0, W - 0.005, 0, 0, false, false)
  panel.rotation.x = Math.PI / 2 // faces down
  panel.rotation.y = 0
  // a downlight SpotLight over the table (warm white, real shadows)
  const spot = new THREE.SpotLight(0xfff4e0, 15, 9, 1.05, 0.55, 1.6)
  spot.position.set(0, W - 0.12, 0.1)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  spot.shadow.camera.near = 0.3
  spot.shadow.camera.far = 8
  spot.shadow.bias = -0.0006
  spot.shadow.normalBias = 0.02
  const spotTarget = new THREE.Object3D()
  spotTarget.position.set(0, 0.4, 0)
  group.add(spot, spotTarget)
  spot.target = spotTarget

  // ══════════ 10. pickups ══════════
  const noteGeo = track(new THREE.PlaneGeometry(0.24, 0.32))
  const noteMat = std({ map: tex.paper, roughness: 0.95, side: THREE.DoubleSide })
  const ringGeo = track(new THREE.RingGeometry(0.2, 0.3, 24).rotateX(-Math.PI / 2))
  const ringMat = basic({ color: 0xcfd6da, transparent: true, opacity: 0.3, depthWrite: false })
  function addPickup(type, x, y, z, noteId = null) {
    let mesh
    if (type === 'note') {
      mesh = new THREE.Group()
      const p = new THREE.Mesh(noteGeo, noteMat)
      p.rotation.set(-Math.PI / 2, 0, 0.4)
      p.position.y = 0.012
      mesh.add(p)
    }
    mesh.position.set(x, y, z)
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.position.set(x, y + 0.01, z)
    group.add(ring)
    group.add(mesh)
    const rec = { type, x, y: y + 0.01, z, mesh, ring, noteId, baseY: y, phase: 0, taken: false }
    pickups.push(rec)
    return rec
  }
  addPickup('note', 0.28, TABLE.topY + 0.005, 0.12, 'l12-matrix')

  // ══════════ 11. invisible interaction volumes ══════════
  const useBoxGeo = track(new THREE.BoxGeometry(1, 1, 1))
  const useMat = basic({})
  useMat.visible = false
  function addUse(kind, x, y, z, sx, sy, sz, prompt, range = 2.6, extra = {}) {
    const m = new THREE.Mesh(useBoxGeo, useMat)
    m.scale.set(sx, sy, sz)
    m.position.set(x, y, z)
    m.userData.use = { kind, prompt, range, ...extra }
    group.add(m)
    uses.push(m)
    return m
  }
  addUse('chair', CH.x, 0.7, CH.z, 0.8, 1.35, 0.8, '<b>Sit</b> on the chair', 2.2)
  addUse('door', ROOM.doorX, 1.1, ROOM.halfZ + 0.05, 1.3, 2.3, 0.8, '<b>Try the door</b>', 2.3)
  for (const d of level.copycatDoors) addUse('copycatDoor', d.x, 1.1, d.z, 1.7, 2.4, 1.7, '<b>Open the door</b>', 2.6, { id: d.id })

  // ══════════ 12. merge the bins ══════════
  for (const k of Object.keys(bins)) {
    const geo = bins[k].toGeometry()
    if (!geo) continue
    track(geo)
    const def = binDefs[k]
    const mesh = new THREE.Mesh(geo, def.mat)
    mesh.name = 'l12-bin-' + k
    mesh.castShadow = def.cast
    mesh.receiveShadow = def.receive
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    group.add(mesh)
  }

  // ══════════ 13. the ritual ══════════
  const S = {
    gameMin: 0, sitMin: 0, sitting: false,
    triedDoor: false, returnedAt: null, missedSent: false,
    sitDoneSent: false, opening: false, openT: 0, opened: false,
    fogT: 14 + hash3(seed, 91, 7) * 18, doorRattle: 0
  }
  const near = { sitting: false, sitMin: 0, sitDone: false, triedDoor: false, returned: false, phase: 'sit', waitMin: 0, doorOpening: false }
  const controllerEye = { x: level.spawnWorld.x, z: level.spawnWorld.z }
  const easeInOut = (k) => k * k * (3 - 2 * k)

  function canOpen() {
    if (S.returnedAt == null) return false
    const waited = S.gameMin - S.returnedAt
    return S.sitMin >= level.sitMinutesRequired && S.triedDoor && waited >= 55 && waited <= 65
  }

  function interact(rec) {
    if (!rec) return
    const kind = rec.kind
    if (kind === 'chair') {
      if (S.sitting) { S.sitting = false; events.push({ type: 'stood' }) }
      else { S.sitting = true; events.push({ type: 'sit' }) }
      return
    }
    if (kind === 'door') {
      if (S.opened || S.opening) return
      if (canOpen()) {
        S.opening = true
        // the door swings inward; the collider goes with it
        const idx = colliders.indexOf(doorCollider)
        if (idx >= 0) colliders.splice(idx, 1)
        events.push({ type: 'doorOpening' })
        return
      }
      S.triedDoor = true
      S.doorRattle = 1
      events.push({ type: 'doorLocked' })
      return
    }
    if (kind === 'copycatDoor') {
      if (S.returnedAt != null && S.gameMin - S.returnedAt <= 65) return // already came back once
      S.returnedAt = S.gameMin
      S.missedSent = false
      events.push({ type: 'copied', id: rec.id })
    }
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

  function update(dt, t, px, pz, camPos, optsIn) {
    const opts = optsIn || {}
    controllerEye.x = px; controllerEye.z = pz
    playerEffect.sanity = 0.12
    playerEffect.slow = 1

    if (opts.playing) {
      // 1 real second = 1 game minute
      S.gameMin += dt * (level.gameMinutesPerSecond || 1)
      // sitting accrues only while actually near the chair
      if (S.sitting) {
        const d = Math.hypot(px - CH.x, pz - CH.z)
        if (d > 1.2) { S.sitting = false; events.push({ type: 'stood' }) }
        else {
          S.sitMin += dt * (level.gameMinutesPerSecond || 1)
          if (!S.sitDoneSent && S.sitMin >= level.sitMinutesRequired) {
            S.sitDoneSent = true
            events.push({ type: 'sitDone' })
          }
        }
      }
      // hour window expired → the ritual resets ("if it doesn't open, repeat the steps")
      if (S.returnedAt != null && !S.opened && !S.missedSent && S.gameMin - S.returnedAt > 65) {
        S.missedSent = true
        S.sitMin = 0; S.triedDoor = false; S.returnedAt = null; S.sitDoneSent = false
        events.push({ type: 'missed' })
      }
      // the fogginess: a memory slips every half a minute or so
      S.fogT -= dt
      if (S.fogT <= 0) {
        S.fogT = 26 + hash3(seed, Math.floor(t * 13) & 0xffff, 913) * 24
        events.push({ type: 'fog' })
      }
    }
    // door leaf swing
    if (S.opening && !S.opened) {
      S.openT += dt
      const k = Math.min(1, S.openT / 2.3)
      leafGroup.rotation.y = 1.72 * easeInOut(k)
      if (k >= 1) { S.opened = true; events.push({ type: 'doorOpen' }) }
    }
    // locked rattle decay
    if (S.doorRattle > 0) {
      S.doorRattle = Math.max(0, S.doorRattle - dt * 1.6)
      leafGroup.rotation.y = Math.sin(t * 42) * 0.028 * S.doorRattle
    }
    // clock hands race at 60×
    hourHand.rotation.z = -(((S.gameMin / 60) % 12) / 12) * Math.PI * 2
    minHand.rotation.z = -((S.gameMin % 60) / 60) * Math.PI * 2

    // pickup bob
    for (const rec of pickups) {
      if (rec.taken) continue
      rec.mesh.position.y = rec.baseY + Math.sin(t * 1.7 + rec.phase) * 0.012
      rec.ring.position.y = rec.baseY + 0.004
    }

    // HUD-facing state
    near.sitting = S.sitting
    near.sitMin = S.sitMin
    near.sitDone = S.sitMin >= level.sitMinutesRequired
    near.triedDoor = S.triedDoor
    near.returned = S.returnedAt != null
    near.waitMin = S.returnedAt != null ? S.gameMin - S.returnedAt : 0
    near.doorOpening = S.opening
    if (S.opened) near.phase = 'open'
    else if (S.opening) near.phase = 'open'
    else if (S.returnedAt != null) near.phase = 'wait'
    else if (S.triedDoor) near.phase = 'outside'
    else if (S.sitMin >= level.sitMinutesRequired) near.phase = 'door'
    else near.phase = 'sit'
  }

  function dispose() {
    if (spot.shadow && spot.shadow.map) { spot.shadow.map.dispose(); spot.shadow.map = null }
    for (const g of disposables.geo) g.dispose?.()
    for (const m of disposables.mat) m.dispose?.()
    for (const t of disposables.tex) t.dispose?.()
  }

  const world = {
    group, colliders, fixtures, pickups, uses, interact, canReach,
    events, playerEffect,
    update, nearestOnFixture: () => null,
    gazeIntensity: () => 0, litNear: () => 1,
    inSafe: () => false, inManila: () => false,
    crossedExit: () => false, exitProximity: () => 0,
    exitPush: level.exitPush, exitPlane: null,
    spawn: level.spawnWorld,
    near,
    // main.js reads these every frame regardless of level; Level 12 has no
    // Smiler, no Flickering and no hallucination figure, so they stay inert.
    smiler: { active: false, dist: 999 },
    flicker: { active: false },
    figure: null,
    machinery: 0, jazzProx: 0,
    dispose
  }
  return world
}

export { buildLevel12 as buildWorld }
