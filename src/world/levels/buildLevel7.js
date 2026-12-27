// Builds Level 7 "Thalassophobia": an ocean under a concrete ceiling.
//
// What is here, in build order:
//   1. the concrete ceiling lid (with the entrance room carved into it and
//      its doorway opening straight down) and its girders, drips and mineral
//      stalactites;
//   2. the entrance room — carpet, bookcase, coffee table, chair, ceiling
//      fluorescent, the puddle, the three steel risers down from Level 6 and
//      the daylight square of the doorway in its floor;
//   3. the sea: one ShaderMaterial plane (swells + chop + both sides) with a
//      pool of wake/drip ripple rings, marine snow and the air-pocket bubbles;
//   4. the three rock spires the guide cable is knotted to (each one an air
//      pocket), the islands (Fort Surrender and two barren rocks);
//   5. the tall mountain directly below the entrance room, with the slot
//      canyon that carries the cave (Level 8) and the ledge at -46 m;
//   6. the circle of pipes and pillars with the wooden door in the floor
//      (Level 9), its bell buoy and its field of bones;
//   7. the guide cable itself: taut segments between anchors, with knots that
//      hold a little light so the way down is findable in the Midnight zone;
//   8. pickups (notes, Almond Water, a battery);
//   9. the entities: Tiny circling the pipe circle and the Thing down in the
//      dark, both report-only — main.js decides what they cost you.
//
// Nothing here touches the sanity bar: the level's only sanity cost is the
// breath bar running out (main.js), which is exactly what the wiki's long
// breath-holding air is for.

import * as THREE from 'three'
import {
  WATER_Y, CEIL_Y, CEIL_UNDER, SEA_FLOOR_Y, ROOM, MOUNTAIN, PIPES, CABLE,
  SPIRES, ISLANDS, zoneAt
} from './level7.js'
import { BinBuilder, setTransform, box, cylinder, cone, blob } from '../geom/BinBuilder.js'
import { createWaterMaterial, waveHeightAt } from '../../shaders/waterSurface.js'
import { thermosMesh, batteryMesh } from '../props/propBuilders.js'

const STEP_UP = 0.42
const UP = new THREE.Vector3(0, 1, 0)
const TAU = Math.PI * 2

// Deterministic per-feature dressing (never the shared rng: the cable, the
// mountain and the islands must build the same on every seed's walk).
function hash2(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function buildLevel7(level, tex) {
  const group = new THREE.Group()
  group.name = 'level7'
  const colliders = [], events = [], uses = [], pickups = [], fixtures = []
  const playerEffect = { sanity: 0, slow: 1 }
  const disposables = { geo: [], mat: [], tex: [] }
  const track = (o) => {
    if (!o) return o
    if (o.isBufferGeometry) disposables.geo.push(o)
    else if (o.isMaterial) disposables.mat.push(o)
    else disposables.tex.push(o)
    return o
  }
  const std = (o) => track(new THREE.MeshStandardMaterial(o))
  const stdVC = (o) => track(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }))
  const basic = (o) => track(new THREE.MeshBasicMaterial(o))
  const phys = (o) => track(new THREE.MeshPhysicalMaterial(o))
  const seed = (level.seed | 0) || 1
  const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b] }
  const tint = (hex, k) => { const c = new THREE.Color(hex).multiplyScalar(k); return [c.r, c.g, c.b] }

  // ============================ materials ============================
  const MAT = {}
  MAT.rock = stdVC({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, bumpScale: 0.55, roughness: 0.93, metalness: 0.03 })
  MAT.rockWet = stdVC({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, bumpScale: 0.35, roughness: 0.52, metalness: 0.14 })
  MAT.ceil = stdVC({ map: tex.l7Ceil.map, bumpMap: tex.l7Ceil.bump, bumpScale: 0.3, roughness: 0.88, metalness: 0.02 })
  MAT.room = stdVC({ map: tex.l7Room.map, roughness: 0.9, metalness: 0.02 })
  MAT.carpet = stdVC({ map: tex.carpetMap, bumpMap: tex.carpetBump, bumpScale: 0.05, roughness: 0.96, metalness: 0 })
  MAT.seafloor = stdVC({ map: tex.carpetMap, bumpMap: tex.carpetBump, bumpScale: 0.08, roughness: 0.98, metalness: 0 })
  MAT.steel = stdVC({ map: tex.rust, roughness: 0.52, metalness: 0.55 })
  MAT.steelPaint = stdVC({ map: tex.paintMetal, roughness: 0.6, metalness: 0.35 })
  MAT.wood = stdVC({ map: tex.wood, roughness: 0.86, metalness: 0.02 })
  MAT.bone = stdVC({ roughness: 0.78, metalness: 0.02 })
  MAT.tar = stdVC({ roughness: 0.28, metalness: 0.12 })
  MAT.rope = stdVC({ roughness: 0.92, metalness: 0.02 })
  MAT.paper = stdVC({ map: tex.paper, roughness: 0.94, side: THREE.DoubleSide })
  MAT.glow = basic({ color: 0x9de8c6, toneMapped: false })
  MAT.glowWire = basic({ color: 0xc8f6e0, toneMapped: false, transparent: true, opacity: 0.55, depthWrite: false })

  const binDefs = {
    rock: { mat: MAT.rock, cast: true, receive: true },
    rockWet: { mat: MAT.rockWet, cast: true, receive: true },
    ceil: { mat: MAT.ceil, cast: false, receive: true },
    room: { mat: MAT.room, cast: false, receive: true },
    carpet: { mat: MAT.carpet, cast: false, receive: true },
    seafloor: { mat: MAT.seafloor, cast: false, receive: true },
    steel: { mat: MAT.steel, cast: true, receive: true },
    paint: { mat: MAT.steelPaint, cast: true, receive: true },
    wood: { mat: MAT.wood, cast: true, receive: true },
    bone: { mat: MAT.bone, cast: false, receive: true },
    tar: { mat: MAT.tar, cast: false, receive: true },
    rope: { mat: MAT.rope, cast: false, receive: true },
    paper: { mat: MAT.paper, cast: false, receive: false },
    glow: { mat: MAT.glow, cast: false, receive: false }
  }
  const bins = {}
  for (const k of Object.keys(binDefs)) bins[k] = new BinBuilder('l7:' + k)
  const B = (k) => bins[k]

  // transform helper (rotation about Y + optional Z/X), then a primitive
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler()
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1)
  function xf(bin, x, y, z, ry, rx, rz, fn) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(1, 1, 1)
    _m.compose(_p, _q, _s); setTransform(bin, _m)
    fn(); setTransform(bin, null)
  }
  // box centred at (x,y,z)
  const bx = (bin, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, uvPer = 2.6, c = [1, 1, 1]) =>
    xf(bin, x, y, z, ry, rx, rz, () => box(bin, w, h, d, c[0], c[1], c[2], uvPer))
  // cylinder, base at y
  const cyl = (bin, r0, r1, len, x, y, z, seg = 12, c = [1, 1, 1], caps = true) =>
    xf(bin, x, y, z, 0, 0, 0, () => cylinder(bin, r0, r1, len, seg, c[0], c[1], c[2], caps))
  const _bm = new THREE.Matrix4()
  const blobAt = (bin, r, x, y, z, c = [1, 1, 1], sy = 1) => {
    _e.set(0, 0, 0, 'YXZ'); _q.setFromEuler(_e)
    _p.set(x, y, z); _s.set(1, sy, 1)
    _bm.compose(_p, _q, _s)
    setTransform(bin, _bm)
    blob(bin, r, c[0], c[1], c[2])
    setTransform(bin, null)
  }
  // cylinder between two points (the guide cable, pipes, rope)
  const cylBetween = (bin, ax, ay, az, bxx, by, bz, r, c = [1, 1, 1], seg = 6) => {
    const d = new THREE.Vector3(bxx - ax, by - ay, bz - az)
    const len = d.length()
    if (len < 1e-4) return
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())
    _m.compose(new THREE.Vector3(ax, ay, az), q, new THREE.Vector3(1, 1, 1))
    setTransform(bin, _m)
    cylinder(bin, r, r, len, seg, c[0], c[1], c[2], false)
    setTransform(bin, null)
  }

  const rockCol = col(0x8e9c95)
  const rockDeepCol = col(0x53615c)
  const boneCol = col(0xd9d6c2)
  const darkCol = col(0x1a2222)

  // ============================ 1. ceiling slab ============================
  // The concrete lid is a thick mass over the whole sea (CEIL_UNDER → CEIL_Y)
  // and the entrance room is carved INTO it: its floor is flush with the
  // lid's underside (the doorway is a hole in that floor, 4.5 m over the
  // water), its walls line the cavity, and a concrete roof sits over its
  // ceiling. Nothing stands on top of the lid, and from the sea you only ever
  // see the concrete underside and the doorway. The slab is five boxes around
  // the room cavity.
  const H = ROOM.hole
  const R = ROOM
  const HALFOC = 320
  const t = R.wallT
  const floorY = R.floorY
  const slabMid = (CEIL_UNDER + CEIL_Y) / 2
  const slabH = CEIL_Y - CEIL_UNDER
  const ceilC = col(0xb9c6bd)
  const cx0 = R.x0 - t, cx1 = R.x1 + t, cz0 = R.z0 - t, cz1 = R.z1 + t
  const cavTop = R.ceilY + 0.18
  // west and east of the room: full depth
  bx(B('ceil'), HALFOC + cx0, slabH, 2 * HALFOC, (-HALFOC + cx0) / 2, slabMid, 0, 0, 0, 0, 3.2, ceilC)
  bx(B('ceil'), HALFOC - cx1, slabH, 2 * HALFOC, (HALFOC + cx1) / 2, slabMid, 0, 0, 0, 0, 3.2, ceilC)
  // north and south of the room, across only the room's own width
  bx(B('ceil'), cx1 - cx0, slabH, HALFOC + cz0, (cx0 + cx1) / 2, slabMid, (-HALFOC + cz0) / 2, 0, 0, 0, 3.2, ceilC)
  bx(B('ceil'), cx1 - cx0, slabH, HALFOC - cz1, (cx0 + cx1) / 2, slabMid, (HALFOC + cz1) / 2, 0, 0, 0, 3.2, ceilC)
  // the concrete roof over the room's ceiling
  bx(B('ceil'), cx1 - cx0, CEIL_Y - cavTop, cz1 - cz0, (cx0 + cx1) / 2, (CEIL_Y + cavTop) / 2, (cz0 + cz1) / 2, 0, 0, 0, 3.2, ceilC)
  // girders every 16 m, both ways, a little below the slab (the two centre
  // ones are skipped: they would run straight across the doorway hole)
  for (let i = -18; i <= 18; i++) {
    if (i === 0) continue
    bx(B('ceil'), 2 * HALFOC, 0.22, 0.5, 0, CEIL_UNDER - 0.11, i * 16, 0, 0, 0, 3.2, tint(0x8f9a92, 0.9))
    bx(B('ceil'), 0.5, 0.22, 2 * HALFOC, i * 16, CEIL_UNDER - 0.11, 0, 0, 0, 0, 3.2, tint(0x8f9a92, 0.9))
  }
  // stalactites of hardened mineral, and the marks where water gets through
  for (let i = 0; i < 70; i++) {
    const x = (hash2(seed + 11, i * 3 + 1) - 0.5) * 260
    const z = (hash2(seed + 11, i * 3 + 2) - 0.5) * 260
    if (Math.abs(x) < 8 && Math.abs(z) < 8) continue // keep the doorway clear
    const len = 0.25 + hash2(seed + 11, i * 3 + 3) * 1.5
    xf(B('ceil'), x, CEIL_UNDER - len / 2, z, 0, Math.PI, 0, () => cone(B('ceil'), 0.12 + len * 0.1, len, 7, 0.62, 0.68, 0.64))
  }

  // ============================ 2. the entrance room ============================
  const wallH = R.ceilY - R.floorY
  const roomWall = col(0x8e9c8c)
  // carpet: four patches around the doorway hole
  bx(B('carpet'), R.x1 - R.x0, 0.03, H.z0 - R.z0, 0, floorY + 0.015, (R.z0 + H.z0) / 2, 0, 0, 0, 1.6, col(0x8b7f66))
  bx(B('carpet'), R.x1 - R.x0, 0.03, R.z1 - H.z1, 0, floorY + 0.015, (H.z1 + R.z1) / 2, 0, 0, 0, 1.6, col(0x8b7f66))
  bx(B('carpet'), H.x0 - R.x0, 0.03, H.z1 - H.z0, (R.x0 + H.x0) / 2, floorY + 0.015, (H.z0 + H.z1) / 2, 0, 0, 0, 1.6, col(0x8b7f66))
  bx(B('carpet'), R.x1 - H.x1, 0.03, H.z1 - H.z0, (H.x1 + R.x1) / 2, floorY + 0.015, (H.z0 + H.z1) / 2, 0, 0, 0, 1.6, col(0x8b7f66))
  // walls: north, west, east, and the south wall split for the Level 6 door
  const wallY = floorY + wallH / 2
  const doorW = 1.0, doorTop = R.stairs.steps * R.stairs.rise + 2.05
  bx(B('room'), R.x1 - R.x0 + t * 2, wallH, t, (R.x0 + R.x1) / 2, wallY, R.z0 - t / 2, 0, 0, 0, 2.2, roomWall)
  bx(B('room'), t, wallH, R.z1 - R.z0, R.x0 - t / 2, wallY, (R.z0 + R.z1) / 2, 0, 0, 0, 2.2, roomWall)
  bx(B('room'), t, wallH, R.z1 - R.z0, R.x1 + t / 2, wallY, (R.z0 + R.z1) / 2, 0, 0, 0, 2.2, roomWall)
  {
    const sxc = 2.3
    const westW = (sxc - doorW / 2) - R.x0
    const eastW = R.x1 - (sxc + doorW / 2)
    bx(B('room'), westW, wallH, t, R.x0 + westW / 2, wallY, R.z1 + t / 2, 0, 0, 0, 2.2, roomWall)
    bx(B('room'), eastW, wallH, t, R.x1 - eastW / 2, wallY, R.z1 + t / 2, 0, 0, 0, 2.2, roomWall)
    const lintelH = wallH - doorTop
    bx(B('room'), doorW, lintelH, t, sxc, floorY + doorTop + lintelH / 2, R.z1 + t / 2, 0, 0, 0, 2.2, roomWall)
  }
  // room ceiling
  bx(B('room'), R.x1 - R.x0 + t * 2, 0.18, R.z1 - R.z0 + t * 2, (R.x0 + R.x1) / 2, R.ceilY + 0.09, (R.z0 + R.z1) / 2, 0, 0, 0, 2.4, tint(0xa4b0a2, 0.9))
  // skirtings
  bx(B('paint'), R.x1 - R.x0, 0.12, 0.04, (R.x0 + R.x1) / 2, floorY + 0.06, R.z0 + 0.02, 0, 0, 0, 1.2, col(0x3c4a44))
  // the doorway: a steel lip around the hole so the drop reads as built
  const lipC = col(0x59635e)
  bx(B('steel'), H.x1 - H.x0 + 0.24, 0.1, 0.12, (H.x0 + H.x1) / 2, floorY + 0.02, H.z0 - 0.06, 0, 0, 0, 1.2, lipC)
  bx(B('steel'), H.x1 - H.x0 + 0.24, 0.1, 0.12, (H.x0 + H.x1) / 2, floorY + 0.02, H.z1 + 0.06, 0, 0, 0, 1.2, lipC)
  bx(B('steel'), 0.12, 0.1, H.z1 - H.z0, H.x0 - 0.06, floorY + 0.02, (H.z0 + H.z1) / 2, 0, 0, 0, 1.2, lipC)
  bx(B('steel'), 0.12, 0.1, H.z1 - H.z0, H.x1 + 0.06, floorY + 0.02, (H.z0 + H.z1) / 2, 0, 0, 0, 1.2, lipC)

  // ---- the steel risers down from Level 6, and the door back up ----
  const S = R.stairs
  const stepRun = (S.z1 - S.z0) / S.steps
  for (let i = 0; i < S.steps; i++) {
    const top = floorY + (i + 1) * S.rise
    const z0i = S.z0 + i * stepRun
    bx(B('steel'), S.x1 - S.x0, top - floorY, stepRun + 0.01, (S.x0 + S.x1) / 2, (floorY + top) / 2, z0i + stepRun / 2, 0, 0, 0, 1.6, col(0x6c7770))
    // nosing
    bx(B('steel'), S.x1 - S.x0, 0.05, 0.07, (S.x0 + S.x1) / 2, top + 0.02, z0i + 0.035, 0, 0, 0, 1, col(0x8d9891))
  }
  // the landing to the door
  bx(B('steel'), S.x1 - S.x0, 0.1, R.z1 - S.z1, (S.x0 + S.x1) / 2, floorY + S.steps * S.rise - 0.05, (S.z1 + R.z1) / 2, 0, 0, 0, 1.4, col(0x6c7770))
  // the Level 6 door itself
  {
    const dx = 2.3, dz = R.z1 + 0.02
    const dy = floorY + S.steps * S.rise
    bx(B('steel'), 0.96, 2.0, 0.06, dx, dy + 1.0, dz, 0, 0, 0, 1.4, col(0x4e5a55))
    bx(B('steel'), 1.12, 0.1, 0.1, dx, dy + 2.05, dz, 0, 0, 0, 1, col(0x39423e))
    for (const sx of [-0.53, 0.53]) bx(B('steel'), 0.08, 2.1, 0.1, dx + sx, dy + 1.05, dz, 0, 0, 0, 1, col(0x39423e))
    // a lamp over it, dead
    bx(B('steel'), 0.3, 0.08, 0.12, dx, dy + 2.2, dz - 0.1, 0, 0, 0, 1, col(0x2b3331))
  }

  // ---- furniture: bookcase, coffee table, chair, the puddle ----
  {
    // bookcase against the west wall
    const bxx = R.x0 + 0.28, bzz = 0.1, bw = 0.42, bd = 2.5
    bx(B('wood'), bw, 2.1, bd, bxx, floorY + 1.05, bzz, 0, 0, 0, 1.4, col(0x6b5236))
    for (let s = 0; s < 5; s++) {
      bx(B('wood'), bw * 0.9, 0.05, bd - 0.1, bxx, floorY + 0.3 + s * 0.42, bzz, 0, 0, 0, 1.2, col(0x7a5f3e))
      // books: a different handful on each shelf
      for (let k = 0; k < 7; k++) {
        if (hash2(seed + 91, s * 11 + k) < 0.28) continue
        const bh = 0.2 + hash2(seed + 93, s * 13 + k) * 0.12
        const bwd = 0.05 + hash2(seed + 97, s * 17 + k) * 0.05
        const bz = bzz - bd / 2 + 0.14 + k * 0.3 + hash2(seed + 99, s * 19 + k) * 0.05
        const hues = [0x6b3a2a, 0x2f4a3a, 0x53412c, 0x3a3550, 0x6a5a30, 0x4a2f35]
        const c = col(hues[(hash2(seed + 101, s * 23 + k) * hues.length) | 0])
        bx(B('paper'), bwd, bh, 0.19, bxx + 0.02, floorY + 0.3 + s * 0.42 + bh / 2 + 0.025, bz, 0, 0, 0, 0.6, c)
      }
    }
    // coffee table
    const tx = -1.55, tz = 1.7
    bx(B('wood'), 1.5, 0.06, 0.9, tx, floorY + 0.44, tz, 0, 0, 0, 1.2, col(0x6a5033))
    for (const [sx, sz] of [[-0.64, -0.36], [0.64, -0.36], [-0.64, 0.36], [0.64, 0.36]]) {
      bx(B('wood'), 0.07, 0.44, 0.07, tx + sx, floorY + 0.22, tz + sz, 0, 0, 0, 1, col(0x5d472e))
    }
    // chair, turned to face the doorway
    const cx = -2.6, cz = 2.5
    bx(B('wood'), 0.5, 0.06, 0.5, cx, floorY + 0.45, cz, 0.3, 0, 0, 1, col(0x6a5033))
    bx(B('wood'), 0.5, 0.62, 0.06, cx, floorY + 0.76, cz - 0.22, 0.3, 0, 0, 1, col(0x6a5033))
    for (const [sx, sz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
      bx(B('wood'), 0.05, 0.45, 0.05, cx + sx, floorY + 0.225, cz + sz, 0, 0, 0, 1, col(0x54402a))
    }
    // a shallow pool of water on the carpet, no deeper than a puddle
    const puddle = new THREE.Mesh(
      track(new THREE.CircleGeometry(1.9, 40).rotateX(-Math.PI / 2)),
      phys({ color: 0x1d2a26, roughness: 0.06, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.72, envMapIntensity: 0.9 })
    )
    puddle.position.set(0.4, floorY + 0.028, -0.9)
    puddle.receiveShadow = true
    group.add(puddle)
    const puddle2 = puddle.clone()
    puddle2.material = puddle.material
    puddle2.geometry = track(new THREE.CircleGeometry(1.1, 28).rotateX(-Math.PI / 2))
    puddle2.position.set(-2.3, floorY + 0.028, 0.3)
    group.add(puddle2)

    // The room is the one dry floor in the level, so it has to keep you in it:
    // four wall boxes (the door back up to Level 6 is shut — it is a `use`
    // volume, not a hole) plus the bookcase and the table you can walk around.
    // `minY` keeps them to the room's storey: below the floor you are in the
    // sea under the ceiling lid, and those walls must not box a diver in.
    const minY = floorY - 0.5
    colliders.push(
      { minX: R.x0 - t, maxX: R.x1 + t, minZ: R.z0 - t, maxZ: R.z0, minY },   // north
      { minX: R.x0 - t, maxX: R.x0, minZ: R.z0 - t, maxZ: R.z1 + t, minY },   // west
      { minX: R.x1, maxX: R.x1 + t, minZ: R.z0 - t, maxZ: R.z1 + t, minY },   // east
      { minX: R.x0 - t, maxX: R.x1 + t, minZ: R.z1, maxZ: R.z1 + t, minY },   // south (the shut door)
      { minX: R.x0, maxX: R.x0 + 0.54, minZ: -1.2, maxZ: 1.42, minY },        // bookcase
      { minX: -2.34, maxX: -0.76, minZ: 1.24, maxZ: 2.16, minY },             // coffee table
      { minX: -3.0, maxX: -2.2, minZ: 2.1, maxZ: 2.9, minY }                  // chair
    )
  }

  // ---- the ceiling fluorescent (the level's one working light) ----
  {
    const L = R.lamp
    bx(B('steel'), 1.35, 0.08, 0.34, L.x, L.y, L.z, 0, 0, 0, 1, col(0x6d7873))
    bx(B('steel'), 1.2, 0.03, 0.26, L.x, L.y - 0.05, L.z, 0, 0, 0, 1, col(0xd8e6d4))
    // a pull cord, because of course there is one
    cyl(B('rope'), 0.008, 0.008, 1.1, L.x + 0.45, L.y - 1.15, L.z, 5, col(0x2b302c))
  }
  const roomLamp = new THREE.SpotLight(0xd2ead8, 26, 10, 1.05, 0.72, 1.4)
  roomLamp.position.set(R.lamp.x, R.lamp.y - 0.08, R.lamp.z)
  roomLamp.target.position.set(R.lamp.x, floorY, R.lamp.z - 0.4)
  roomLamp.castShadow = true
  roomLamp.shadow.mapSize.set(1024, 1024)
  roomLamp.shadow.camera.near = 0.4
  roomLamp.shadow.camera.far = 11
  roomLamp.shadow.bias = -0.0006
  roomLamp.shadow.normalBias = 0.02
  group.add(roomLamp, roomLamp.target)
  // the lamp's light spilling down the doorway onto the sea
  const doorwayLight = new THREE.PointLight(0xc6e6da, 9, 16, 1.8)
  doorwayLight.position.set((H.x0 + H.x1) / 2, CEIL_UNDER - 0.15, (H.z0 + H.z1) / 2)
  group.add(doorwayLight)

  fixtures.push({
    x: R.lamp.x, z: R.lamp.z, y: R.lamp.y, value: 1, state: 'on', tubeIdx: null,
    color: 0xd2ead8, room: true
  })

  // ============================ 3. the sea ============================
  const waterMat = track(createWaterMaterial({
    deep: 0x08201f, shallow: 0x1b4a44, ceil: 0xa9bcb2, under: 0x123436,
    amp: 1, foam: 0.5
  }))
  const waterGeo = track(new THREE.PlaneGeometry(640, 640, 158, 158).rotateX(-Math.PI / 2))
  const water = new THREE.Mesh(waterGeo, waterMat)
  water.position.y = WATER_Y
  water.name = 'l7-sea'
  water.frustumCulled = false
  group.add(water)

  // ---- wake + drip ripple rings (a small pool, reused) ----
  const RING_MAX = 12
  const rippleGeo = track(new THREE.RingGeometry(0.72, 1.0, 34).rotateX(-Math.PI / 2))
  const rings = []
  for (let i = 0; i < RING_MAX; i++) {
    const m = basic({ color: 0xa8c8c0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    const mesh = new THREE.Mesh(rippleGeo, m)
    mesh.visible = false
    mesh.renderOrder = 4
    group.add(mesh)
    rings.push({ mesh, mat: m, life: 0, max: 1, r0: 0.7, r1: 4, x: 0, z: 0 })
  }
  let ringIdx = 0
  function spawnRing(x, z, r0, r1, life, alpha, t) {
    const r = rings[ringIdx++ % RING_MAX]
    r.mesh.visible = true
    r.life = 0; r.max = life; r.r0 = r0; r.r1 = r1; r.x = x; r.z = z
    r.alpha = alpha
    r.mesh.position.set(x, waveHeightAt(x, z, t) + 0.05, z)
    r.mesh.scale.setScalar(r0)
  }

  // ---- marine snow: a box of motes that travels with the camera ----
  const SNOW = 340
  const snowPos = new Float32Array(SNOW * 3)
  for (let i = 0; i < SNOW; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 30
    snowPos[i * 3 + 1] = (Math.random() - 0.5) * 22
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 30
  }
  const snowGeo = track(new THREE.BufferGeometry())
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
  const snowMat = track(new THREE.PointsMaterial({
    map: tex.l7Mote, color: 0xa9c4bc, size: 0.13, sizeAttenuation: true,
    transparent: true, opacity: 0.0, depthWrite: false, fog: true
  }))
  const snow = new THREE.Points(snowGeo, snowMat)
  snow.frustumCulled = false
  group.add(snow)

  // ---- bubbles: one cloud, rising at whichever air pocket you are near ----
  const BUB = 110
  const bubPos = new Float32Array(BUB * 3)
  const bubSeed = []
  for (let i = 0; i < BUB; i++) {
    bubSeed.push({ o: Math.random(), a: Math.random() * TAU, r: Math.random() * 0.85 })
  }
  const bubGeo = track(new THREE.BufferGeometry())
  bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3))
  const bubMat = track(new THREE.PointsMaterial({
    map: tex.l7Mote, color: 0xd2ece4, size: 0.19, sizeAttenuation: true,
    transparent: true, opacity: 0.5, depthWrite: false, fog: true
  }))
  const bubbles = new THREE.Points(bubGeo, bubMat)
  bubbles.frustumCulled = false
  group.add(bubbles)

  // ============================ 4. spires + islands ============================
  // Rock spire: a tapered column from the abyss carpet up to its crown, with
  // broken shoulders. Its top is in `groundAt`, so a diver can settle on it;
  // it is NOT a collider, so the surface swimmer passes straight over.
  function buildSpire(s, i) {
    const baseR = s.r * 2.1
    const steps = 4
    for (let k = 0; k < steps; k++) {
      const y0 = SEA_FLOOR_Y + (s.top - SEA_FLOOR_Y) * (k / steps)
      const y1 = SEA_FLOOR_Y + (s.top - SEA_FLOOR_Y) * ((k + 1) / steps)
      const r0 = baseR + (s.r - baseR) * (k / steps)
      const r1 = baseR + (s.r - baseR) * ((k + 1) / steps)
      cyl(B('rock'), r0 * 0.94, r1, y1 - y0, s.x, y0, s.z, 14, rockDeepCol)
    }
    // crown + shoulders
    blobAt(B('rock'), s.r * 0.95, s.x, s.top - s.r * 0.55, s.z, tint(0x6f7f78, 1.05), 0.75)
    for (let k = 0; k < 9; k++) {
      const a = hash2(seed + 211, i * 31 + k) * TAU
      const rr = s.r * (0.7 + hash2(seed + 213, i * 37 + k) * 0.9)
      const yy = s.top - 1.2 - hash2(seed + 217, i * 41 + k) * 16
      blobAt(B('rock'), 0.7 + hash2(seed + 219, i * 43 + k) * 1.7,
        s.x + Math.cos(a) * rr, yy, s.z + Math.sin(a) * rr, rockCol, 0.8)
    }
    // a pale band of mineral at the crown, where the air pocket is
    cyl(B('rockWet'), s.r * 0.72, s.r * 0.62, 0.3, s.x, s.top - 0.3, s.z, 12, tint(0xb9c6bb, 1.0))
  }
  SPIRES.forEach(buildSpire)

  function buildIsland(isl, i) {
    const baseR = isl.r * 1.5
    for (let k = 0; k < 5; k++) {
      const y0 = SEA_FLOOR_Y + (isl.top - SEA_FLOOR_Y) * (k / 5)
      const y1 = SEA_FLOOR_Y + (isl.top - SEA_FLOOR_Y) * ((k + 1) / 5)
      const r0 = baseR + (isl.r - baseR) * (k / 5)
      const r1 = baseR + (isl.r - baseR) * ((k + 1) / 5)
      cyl(B('rock'), r0, r1, y1 - y0, isl.x, y0, isl.z, 16, rockDeepCol)
    }
    // the shelf you can wade out onto
    cyl(B('rockWet'), isl.r, isl.r * 0.98, 0.4, isl.x, isl.top - 0.4, isl.z, 16, tint(0x8c9a90, 1.05))
    for (let k = 0; k < 14; k++) {
      const a = hash2(seed + 311, i * 53 + k) * TAU
      const rr = isl.r * (0.55 + hash2(seed + 313, i * 59 + k) * 0.7)
      blobAt(B('rock'), 0.5 + hash2(seed + 317, i * 61 + k) * 1.5,
        isl.x + Math.cos(a) * rr, isl.top + 0.08, isl.z + Math.sin(a) * rr, rockCol, 0.45)
    }
    // bones the sea has left on the rock
    for (let k = 0; k < 5; k++) {
      const a = hash2(seed + 331, i * 67 + k) * TAU
      const rr = isl.r * 0.4 + hash2(seed + 337, i * 71 + k) * isl.r * 0.4
      const bxp = isl.x + Math.cos(a) * rr, bzp = isl.z + Math.sin(a) * rr
      xf(B('bone'), bxp, isl.top + 0.06, bzp, hash2(seed + 341, i * 73 + k) * TAU, 0, 0, () =>
        cylinder(B('bone'), 0.05, 0.04, 0.36, 5, boneCol[0], boneCol[1], boneCol[2], true))
    }
  }
  ISLANDS.forEach(buildIsland)

  // ---- Fort Surrender: broken furniture, tar, and nobody answering ----
  {
    const isl = ISLANDS[0]
    const F = isl.fort
    const gy = isl.top
    // the floor of the outpost: planks thrown down
    for (let i = 0; i < 7; i++) {
      const z = F.z - F.d / 2 + 0.3 + i * (F.d - 0.6) / 6
      bx(B('wood'), F.w, 0.06, 0.5, F.x, gy + 0.03, z, F.yaw + (hash2(seed + 401, i) - 0.5) * 0.2, 0, 0, 1.2, tint(0x6f5942, 0.9 + hash2(seed + 403, i) * 0.2))
    }
    // four leaning walls of furniture, split at a doorway in the south
    const wallH2 = F.h
    const mkWall = (x0, z0, x1, z1, ry) => {
      const len = Math.hypot(x1 - x0, z1 - z0)
      const ang = Math.atan2(x1 - x0, z1 - z0)
      for (let k = 0; k < Math.max(2, Math.round(len / 0.7)); k++) {
        const f = (k + 0.5) / Math.max(2, Math.round(len / 0.7))
        const px = x0 + (x1 - x0) * f, pz = z0 + (z1 - z0) * f
        const hh = wallH2 * (0.7 + hash2(seed + 411, k + ry * 17) * 0.4)
        bx(B('wood'), 0.62, hh, 0.14, px, gy + hh / 2, pz, ang + (hash2(seed + 413, k) - 0.5) * 0.24, 0, (hash2(seed + 417, k) - 0.5) * 0.12, 1.1,
          tint(0x6a5540, 0.82 + hash2(seed + 419, k) * 0.3))
      }
    }
    const hw = F.w / 2, hd = F.d / 2
    const x0 = F.x - hw, x1 = F.x + hw, z0 = F.z - hd, z1 = F.z + hd
    mkWall(x0, z0, x1, z0, 1) // north
    mkWall(x0, z0, x0, z1, 2) // west
    mkWall(x1, z0, x1, z1, 3) // east
    mkWall(x0, z1, F.x - 0.75, z1, 4) // south, west of the doorway
    mkWall(F.x + 0.75, z1, x1, z1, 5) // south, east of the doorway
    // a tar roof: a lumpy black sheet, sagging
    for (let i = 0; i < 10; i++) {
      blobAt(B('tar'), 1.1 + hash2(seed + 421, i) * 0.8,
        F.x + (hash2(seed + 423, i) - 0.5) * F.w, gy + wallH2 + 0.1 + hash2(seed + 427, i) * 0.3,
        F.z + (hash2(seed + 429, i) - 0.5) * F.d, tint(0x14191a, 1), 0.3)
    }
    // tar beads down the furniture: this is what holds it together
    for (let i = 0; i < 18; i++) {
      blobAt(B('tar'), 0.1 + hash2(seed + 431, i) * 0.14,
        F.x + (hash2(seed + 433, i) - 0.5) * F.w, gy + 0.3 + hash2(seed + 437, i) * wallH2 * 0.8,
        F.z + (hash2(seed + 439, i) - 0.5) * F.d, tint(0x111617, 1), 1)
    }
    // a chair facing the doorway, and the marks on the floor
    bx(B('wood'), 0.5, 0.06, 0.5, F.x + 0.6, gy + 0.45, F.z - 0.5, F.yaw, 0, 0, 1, col(0x6a5033))
    bx(B('wood'), 0.5, 0.6, 0.06, F.x + 0.6, gy + 0.76, F.z - 0.74, F.yaw, 0, 0, 1, col(0x6a5033))
    colliders.push(
      { minX: x0, maxX: x1, minZ: z0 - 0.12, maxZ: z0 + 0.12 },
      { minX: x0 - 0.12, maxX: x0 + 0.12, minZ: z0, maxZ: z1 },
      { minX: x1 - 0.12, maxX: x1 + 0.12, minZ: z0, maxZ: z1 },
      { minX: x0, maxX: F.x - 0.75, minZ: z1 - 0.12, maxZ: z1 + 0.12 },
      { minX: F.x + 0.75, maxX: x1, minZ: z1 - 0.12, maxZ: z1 + 0.12 }
    )
  }

  // ============================ 5. the mountain ============================
  let caveGlow = null
  {
    const M = MOUNTAIN
    const topY = M.peakY
    const slot = M.slot
    const massC = tint(0x6f7d76, 1)
    // three masses: west of the slot, east of it, and the wall behind it
    bx(B('rock'), slot.x0 - M.x0, topY - SEA_FLOOR_Y, M.z1 - M.z0,
      (M.x0 + slot.x0) / 2, (SEA_FLOOR_Y + topY) / 2, (M.z0 + M.z1) / 2, 0, 0, 0, 6, massC)
    bx(B('rock'), M.x1 - slot.x1, topY - SEA_FLOOR_Y, M.z1 - M.z0,
      (slot.x1 + M.x1) / 2, (SEA_FLOOR_Y + topY) / 2, (M.z0 + M.z1) / 2, 0, 0, 0, 6, massC)
    bx(B('rock'), slot.x1 - slot.x0, topY - SEA_FLOOR_Y, slot.z0 - M.z0,
      0, (SEA_FLOOR_Y + topY) / 2, (M.z0 + slot.z0) / 2, 0, 0, 0, 6, massC)
    // the outer faces, broken up by everything the sea has done to them
    for (const b of level.rockBlobs) blobAt(B('rock'), b.s, b.x, b.y, b.z, rockCol, 0.8)
    // the crown of the islet: jagged, and the slot runs right through it
    for (let i = 0; i < 16; i++) {
      const a = hash2(seed + 501, i) * TAU
      const rr = 6 + hash2(seed + 503, i) * 13
      const x = Math.cos(a) * rr, z = M.z0 + 20 + Math.sin(a) * rr
      if (Math.abs(x) < 4.2) continue
      blobAt(B('rockWet'), 1.6 + hash2(seed + 507, i) * 3.4, x, topY - 0.4 + hash2(seed + 509, i) * 0.7, z,
        tint(0x93a096, 1.05), 0.65)
    }
    // the slot's lips: two long wet shoulders either side of the crack
    bx(B('rockWet'), 1.4, 0.5, slot.z1 - slot.z0, slot.x0 - 0.7, topY - 0.15, (slot.z0 + slot.z1) / 2, 0, 0, 0, 3, tint(0x8d9a90, 1))
    bx(B('rockWet'), 1.4, 0.5, slot.z1 - slot.z0, slot.x1 + 0.7, topY - 0.15, (slot.z0 + slot.z1) / 2, 0, 0, 0, 3, tint(0x8d9a90, 1))
    // the cave: a ledge inside the slot at -46 m, with a light in it that is
    // not yours (Level 8 is through there, whatever the wiki says about it)
    const caveY = M.caveY
    bx(B('rockWet'), slot.x1 - slot.x0, 0.7, 3.2, 0, caveY - 0.35, -62.4, 0, 0, 0, 2.4, tint(0x84938a, 1))
    bx(B('rock'), slot.x1 - slot.x0, 0.4, 0.5, 0, caveY + 1.9, -62.2, 0, 0, 0, 2, massC)
    // mineral teeth hanging over it
    for (let i = 0; i < 9; i++) {
      const x = -2.4 + i * 0.6
      xf(B('rock'), x, caveY + 1.7, -62 + (hash2(seed + 521, i) - 0.5) * 1.6, 0, Math.PI, 0, () =>
        cone(B('rock'), 0.16, 0.7 + hash2(seed + 523, i) * 0.7, 6, rockCol[0], rockCol[1], rockCol[2]))
    }
    // the glow at the back of the cave
    caveGlow = new THREE.PointLight(0x86e3c0, 7, 20, 1.6)
    caveGlow.position.set(0, caveY + 1.2, -63.6)
    group.add(caveGlow)
    const cavePanel = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 2.6)), MAT.glowWire.clone())
    track(cavePanel.material)
    cavePanel.position.set(0, caveY + 1.3, -64.6)
    group.add(cavePanel)
    // the walls of the cave are the slot; the exit is the dark at the back
    colliders.push(
      { minX: M.x0, maxX: slot.x0, minZ: M.z0, maxZ: M.z1 },
      { minX: slot.x1, maxX: M.x1, minZ: M.z0, maxZ: M.z1 },
      { minX: slot.x0, maxX: slot.x1, minZ: M.z0, maxZ: slot.z0 }
    )
    // a rock anchor for the guide cable, on the slot's west lip
    blobAt(B('rockWet'), 0.5, -2.2, -45.4, -52.8, tint(0x93a096, 1), 0.9)
  }

  // ============================ 6. the pipe circle ============================
  const pipeCenterY = PIPES.platformY
  const doorPos = { x: PIPES.x, y: pipeCenterY + 0.12, z: PIPES.z }
  {
    const P = PIPES
    // stone pillars in a ring
    for (let i = 0; i < P.pillars; i++) {
      const a = (i / P.pillars) * TAU
      const x = P.x + Math.cos(a) * P.radius
      const z = P.z + Math.sin(a) * P.radius
      const h = 26 + hash2(seed + 601, i) * 18
      cyl(B('rock'), 1.15, 0.85, h, x, SEA_FLOOR_Y + 30, z, 10, rockDeepCol)
      // a capstone, tilted the way old stonework tilts
      blobAt(B('rock'), 1.25, x, SEA_FLOOR_Y + 30 + h, z, rockCol, 0.55)
      colliders.push({ minX: x - 1.0, maxX: x + 1.0, minZ: z - 1.0, maxZ: z + 1.0 })
    }
    // the massive pipes, four of them, two breaking the surface
    for (let i = 0; i < P.pipes; i++) {
      const a = (i / P.pipes) * TAU + 0.6
      const rr = P.radius * 0.62
      const x = P.x + Math.cos(a) * rr, z = P.z + Math.sin(a) * rr
      const top = i % 2 === 0 ? 1.1 : -6 - i * 3
      cyl(B('steel'), 0.95, 0.9, top - SEA_FLOOR_Y, x, SEA_FLOOR_Y, z, 12, tint(0x8a7a63, 1))
      // flanges
      for (let k = 0; k < 4; k++) {
        cyl(B('steel'), 1.12, 1.12, 0.22, x, -10 - k * 26, z, 12, tint(0x746a5a, 1))
      }
      if (top > 0) {
        cyl(B('steel'), 1.3, 1.15, 0.4, x, top, z, 12, tint(0x6c6252, 1))
      }
      colliders.push({ minX: x - 1.0, maxX: x + 1.0, minZ: z - 1.0, maxZ: z + 1.0 })
    }
    // the circular stone platform, and the wooden door built into its floor
    cyl(B('rockWet'), P.platformR, P.platformR * 0.94, 0.5, P.x, pipeCenterY - 0.5, P.z, 22, tint(0x8f9c92, 1.02))
    // planks of the door, a dark seam around it
    bx(B('wood'), 1.7, 0.12, 1.7, P.x, pipeCenterY + 0.06, P.z, 0.2, 0, 0, 1.2, tint(0x6d5942, 1))
    for (let i = 0; i < 5; i++) {
      bx(B('wood'), 1.6, 0.14, 0.28, P.x, pipeCenterY + 0.08, P.z - 0.66 + i * 0.33, 0.2, 0, 0, 1, tint(0x63503c, 1))
    }
    bx(B('steel'), 0.16, 0.16, 0.4, P.x + 0.55, pipeCenterY + 0.1, P.z, 0.2, 0, 0, 1, tint(0x594f44, 1))
    // a lantern burning green on a pillar above the platform (it is not a
    // lantern, but there is light in it)
    const pipeGlow = new THREE.PointLight(0x7fd6b4, 5.5, 16, 1.7)
    pipeGlow.position.set(P.x, pipeCenterY + 3.2, P.z)
    group.add(pipeGlow)
    // skeletons and bones all around the platform
    for (const s of level.skeletons.filter((k) => k.z < 0 && k.y < -60)) {
      buildSkeleton(s)
    }
    for (const b of level.bones.filter((k) => k.y < -60 && Math.hypot(k.x - P.x, k.z - P.z) < 26)) {
      xf(B('bone'), b.x, b.y, b.z, b.yaw, 0, 0, () =>
        cylinder(B('bone'), 0.06 * b.s, 0.05 * b.s, 0.5 * b.s, 5, boneCol[0], boneCol[1], boneCol[2], true))
    }
    for (const r of level.rust.filter((k) => Math.hypot(k.x - P.x, k.z - P.z) < 26)) {
      bx(B('steel'), 0.9 * r.s, 0.08, 0.5 * r.s, r.x, r.y, r.z, r.yaw, 0.2, 0.1, 1, tint(0x6d6152, 1))
    }
    // the bell buoy: a rusted float on a cable, with a clapper you can swing
    const bell = { x: P.x - 3.4, y: 0.45, z: P.z + 2.6 }
    cyl(B('steel'), 0.62, 0.5, 0.5, bell.x, -0.05, bell.z, 12, tint(0x7d6f5a, 1))
    cyl(B('steel'), 0.16, 0.2, 1.0, bell.x, 0.45, bell.z, 8, tint(0x6d6152, 1))
    blobAt(B('steel'), 0.34, bell.x, 1.45, bell.z, tint(0x8a7a63, 1), 0.9)
    cyl(B('rope'), 0.02, 0.02, 0.9, bell.x, 1.7, bell.z, 5, col(0x9aa79c))
    // the air pocket on the ring of pillars, high up
    const pk = level.airPockets.find((a) => a.id === 'pipes')
    cyl(B('rockWet'), 1.5, 1.2, 0.6, pk.x, pk.y - 0.6, pk.z, 10, tint(0x9fad9f, 1))
    // Tiny's bones: the bones that are not bones
    buildSkeleton({ x: P.x - 1.2, y: pipeCenterY + 0.06, z: P.z + 1.5, yaw: 0.4 })
  }

  function buildSkeleton(s) {
    const c = boneCol
    const yaw = s.yaw || 0
    // spine
    for (let i = 0; i < 6; i++) {
      bx(B('bone'), 0.1, 0.1, 0.22, s.x + Math.sin(yaw) * (i * 0.22 - 0.6), s.y + 0.08, s.z + Math.cos(yaw) * (i * 0.22 - 0.6), yaw, 0, 0, 1, c)
    }
    // ribs
    for (let i = 0; i < 5; i++) {
      xf(B('bone'), s.x + Math.sin(yaw) * (i * 0.24 - 0.5), s.y + 0.12, s.z + Math.cos(yaw) * (i * 0.24 - 0.5),
        yaw, 0, Math.PI / 2, () => cylinder(B('bone'), 0.035, 0.035, 0.5, 5, c[0], c[1], c[2], true))
    }
    // skull with a jaw that is much too large for it
    blobAt(B('bone'), 0.2, s.x + Math.sin(yaw) * 0.75, s.y + 0.16, s.z + Math.cos(yaw) * 0.75, c, 0.85)
    bx(B('bone'), 0.18, 0.1, 0.42, s.x + Math.sin(yaw) * 0.95, s.y + 0.08, s.z + Math.cos(yaw) * 0.95, yaw, 0, 0, 1, c)
    for (let i = 0; i < 7; i++) {
      const off = (i - 3) * 0.05
      xf(B('bone'), s.x + Math.sin(yaw) * (1.1 + off) + Math.cos(yaw) * off, s.y + 0.14,
        s.z + Math.cos(yaw) * (1.1 + off) - Math.sin(yaw) * off, yaw, 0, Math.PI, () =>
        cone(B('bone'), 0.018, 0.09, 4, c[0], c[1], c[2]))
    }
    // legs ending in flippers
    for (const side of [-1, 1]) {
      const ox = Math.cos(yaw) * side * 0.22, oz = -Math.sin(yaw) * side * 0.22
      xf(B('bone'), s.x + ox - Math.sin(yaw) * 0.5, s.y + 0.1, s.z + oz - Math.cos(yaw) * 0.5,
        yaw, 0, Math.PI / 2.4, () => cylinder(B('bone'), 0.04, 0.03, 0.55, 5, c[0], c[1], c[2], true))
      blobAt(B('bone'), 0.3, s.x + ox - Math.sin(yaw) * 1.05, s.y + 0.07, s.z + oz - Math.cos(yaw) * 1.05, c, 0.14)
    }
  }
  // the loose bones and rust of the Twilight and Midnight zones, along the line
  for (const b of level.bones) {
    if (b.y < -60 && Math.hypot(b.x - PIPES.x, b.z - PIPES.z) < 26) continue
    xf(B('bone'), b.x, b.y, b.z, b.yaw, 0, 0, () =>
      cylinder(B('bone'), 0.055 * b.s, 0.045 * b.s, 0.5 * b.s, 5, boneCol[0], boneCol[1], boneCol[2], true))
  }
  for (const s of level.skeletons.filter((k) => !(k.z < 0 && k.y < -60))) buildSkeleton(s)
  for (const r of level.rust) {
    if (Math.hypot(r.x - PIPES.x, r.z - PIPES.z) < 26) continue
    bx(B('steel'), 1.1 * r.s, 0.09, 0.62 * r.s, r.x, r.y, r.z, r.yaw, 0.15, 0.1, 1, tint(0x6d6152, 1))
  }
  // the Abyss: mountains of tar and rock, and something bubbling below
  for (const t of level.tar) {
    blobAt(B('tar'), t.s, t.x, t.y - t.s * 0.4, t.z, tint(0x121718, 1), 0.62)
  }
  // the ocean floor is carpeted — the wiki's one detail about the bottom
  bx(B('seafloor'), 260, 0.2, 260, 0, SEA_FLOOR_Y - 0.1, -30, 0, 0, 0, 6, tint(0x39443f, 1))

  // ============================ 7. the guide cable ============================
  // Taut between anchors, knotted at every spire, with a little light in the
  // knots so it can be followed down through the Midnight zone to the cave.
  {
    const ropeCol = col(0xb9c4b4)
    let knot = 0
    for (let s = 0; s < CABLE.length - 1; s++) {
      const a = CABLE[s], b = CABLE[s + 1]
      const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
      const segs = Math.max(2, Math.round(len / 1.6))
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs, f1 = (i + 1) / segs
        cylBetween(B('rope'),
          a.x + (b.x - a.x) * f0, a.y + (b.y - a.y) * f0, a.z + (b.z - a.z) * f0,
          a.x + (b.x - a.x) * f1, a.y + (b.y - a.y) * f1, a.z + (b.z - a.z) * f1,
          0.035, ropeCol, 5)
      }
      // knots every ~4 m: pale, faintly lit beads
      const kn = Math.max(1, Math.round(len / 4))
      for (let i = 0; i <= kn; i++) {
        const f = i / kn
        const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f
        blobAt(B('glow'), 0.075, x, y, z, [0.62, 0.92, 0.78], 1)
        knot++
      }
    }
    level.cableKnots = knot
  }

  // ---- the rope ladder from the doorway to the waterline ----
  {
    const x = 0.95, z = -1.72
    for (let i = 0; i < 12; i++) {
      const y = floorY - 0.25 - i * 0.36
      bx(B('rope'), 0.5, 0.035, 0.035, x, y, z, 0, 0, 0, 0.5, col(0xb9b09a))
    }
    for (const sx of [-0.24, 0.24]) cyl(B('rope'), 0.022, 0.022, floorY + 0.2, x + sx, -0.2, z, 5, col(0xa89f8a))
    // the anchor plate the cable and ladder both hang from
    bx(B('steel'), 0.5, 0.09, 0.4, x, floorY + 0.05, z - 0.1, 0, 0, 0, 1, col(0x5c665f))
  }

  // ============================ 8. pickups + use volumes ============================
  const noteGeo = track(new THREE.PlaneGeometry(0.24, 0.32))
  const noteMat = std({ map: tex.paper, roughness: 0.95, side: THREE.DoubleSide })
  const ringGeo = track(new THREE.RingGeometry(0.2, 0.28, 24).rotateX(-Math.PI / 2))
  const ringMat = basic({ color: 0x9fd8c4, transparent: true, opacity: 0.26, depthWrite: false })
  let pickupIdx = 0
  function addPickup(p) {
    let mesh
    if (p.type === 'note') {
      mesh = new THREE.Group()
      const page = new THREE.Mesh(noteGeo, noteMat)
      page.rotation.set(-Math.PI / 2, 0, hash2(seed + 733, pickupIdx) * TAU)
      page.position.y = 0.015
      mesh.add(page)
    } else if (p.type === 'battery') {
      mesh = batteryMesh()
    } else {
      mesh = thermosMesh(() => hash2(seed + 751, pickupIdx)); mesh.rotation.y = hash2(seed + 757, pickupIdx) * TAU
    }
    mesh.position.set(p.x, p.y, p.z)
    const rec = { type: p.type, mesh, x: p.x, z: p.z, baseY: p.y, phase: pickupIdx * 1.7, taken: false, spin: p.type !== 'note', noteId: p.noteId || null }
    const ring = rec.ring = new THREE.Mesh(ringGeo, ringMat)
    ring.position.set(p.x, p.y + 0.035, p.z)
    ring.renderOrder = 5
    mesh.userData.pickup = rec
    group.add(mesh, ring)
    pickups.push(rec)
    pickupIdx++
    return rec
  }
  level.pickups.forEach(addPickup)

  // A use volume: an invisible-ish target for the interaction ray.
  function addUse(rec, x, y, z, size = 0.5, visual = null) {
    const mesh = visual || new THREE.Mesh(
      track(new THREE.SphereGeometry(size, 10, 8)),
      basic({ color: 0x9fd8c4, transparent: true, opacity: 0.12, depthWrite: false })
    )
    mesh.position.set(x, y, z)
    mesh.userData.use = rec
    group.add(mesh)
    uses.push(mesh)
    return mesh
  }

  // the doorway rope: climb back into the entrance room
  addUse({
    kind: 'climb',
    prompt: 'Climb the <b>rope ladder</b> into the entrance room',
    range: 3.2
  }, 0.95, 0.9, -1.72, 0.6)
  // the Level 6 door, from the landing
  addUse({ kind: 'back', prompt: 'Climb back up to <b>Level 6</b>', range: 2.6 },
    2.3, floorY + S.steps * S.rise + 1.2, R.z1 - 0.12, 0.7)
  // the wooden door in the platform (Level 9)
  addUse({
    kind: 'exit9',
    prompt: 'Open the <b>wooden door</b> in the floor — Level 9',
    range: 3.0
  }, doorPos.x, doorPos.y + 0.4, doorPos.z, 0.8)
  // the bell buoy: a loud noise, and Tiny's ears
  addUse({
    kind: 'bell',
    prompt: 'Swing the <b>bell</b> on its cable',
    range: 3.0
  }, PIPES.bell.x, PIPES.bell.y + 1.5, PIPES.bell.z, 0.7)
  // the air pockets
  for (const pk of level.airPockets) {
    const vis = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.75, 12, 9)),
      basic({ color: 0xcaf0e2, transparent: true, opacity: 0.16, depthWrite: false })
    )
    addUse({
      kind: 'air',
      prompt: pk.id === 'pipes' ? 'Breathe at the <b>vent</b> in the pillar' : 'Breathe at the <b>air pocket</b> on the spire',
      range: 3.2
    }, pk.x, pk.y + 0.55, pk.z, 0.8, vis)
  }
  // the back of the cave: a use volume so the exit never needs pixel-hunting
  addUse({ kind: 'exit8', prompt: 'Swim into the <b>cave</b> — Level 8', range: 4.0 },
    0, MOUNTAIN.caveY + 1.2, -62.6, 1.1)

  // ============================ 9. entities ============================
  // ---- Tiny: a long pale thing that circles the pipe circle ----
  const tinyGroup = new THREE.Group()
  {
    const bodyMat = std({ color: 0xc8cfc0, roughness: 0.62, metalness: 0.05, emissive: 0x101614, emissiveIntensity: 1 })
    const finMat = std({ color: 0x9aa79a, roughness: 0.8, metalness: 0.02, side: THREE.DoubleSide })
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(1, 18, 12)), bodyMat)
    body.scale.set(1.15, 1.5, 4.4)
    const tail = new THREE.Mesh(track(new THREE.ConeGeometry(1.5, 3.2, 12)), finMat)
    tail.rotation.x = -Math.PI / 2
    tail.position.z = 5.1
    const dors = new THREE.Mesh(track(new THREE.ConeGeometry(1.3, 2.4, 10)), finMat)
    dors.position.set(0, 1.3, 0.4)
    dors.rotation.x = 0.18
    const eyeMat = basic({ color: 0xe8f4e8, toneMapped: false })
    for (const sx of [-0.5, 0.5]) {
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 10, 8)), eyeMat)
      eye.position.set(sx, 0.45, -3.4)
      tinyGroup.add(eye)
    }
    const finL = new THREE.Mesh(track(new THREE.ConeGeometry(1.1, 2.6, 8)), finMat)
    finL.rotation.z = Math.PI / 2.2; finL.position.set(-1.7, -0.2, 0.8)
    const finR = finL.clone(); finR.rotation.z = -Math.PI / 2.2; finR.position.x = 1.7
    tinyGroup.add(body, tail, dors, finL, finR)
  }
  tinyGroup.position.set(level.tiny.home.x, level.tiny.y, level.tiny.home.z)
  group.add(tinyGroup)

  // ---- the Thing On Level 7: the dark itself, with two eyes in it ----
  const thingGroup = new THREE.Group()
  const thingEyes = []
  {
    const bodyMat = std({ color: 0x0a0d0d, roughness: 0.35, metalness: 0.1 })
    const mass = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1, 1)), bodyMat)
    mass.scale.set(4.6, 3.4, 7.4)
    thingGroup.add(mass)
    for (let i = 0; i < 5; i++) {
      const limb = new THREE.Mesh(track(new THREE.ConeGeometry(0.42, 9 + i, 7)), bodyMat)
      limb.rotation.set(Math.PI / 2 + (i - 2) * 0.16, (i / 5) * TAU, (i - 2) * 0.2)
      limb.position.set(Math.cos(i * 1.7) * 2.4, -1.2, Math.sin(i * 1.7) * 3.4)
      thingGroup.add(limb)
    }
    const eyeMat = basic({ color: 0xbcdce4, toneMapped: false })
    for (const sx of [-1.1, 1.1]) {
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 12, 10)), eyeMat)
      eye.position.set(sx, 1.0, 5.6)
      thingGroup.add(eye)
      thingEyes.push(eye)
    }
  }
  thingGroup.position.set(level.thing.home.x, level.thing.y, level.thing.home.z)
  group.add(thingGroup)

  // ============================ 10. flush the bins ============================
  for (const k of Object.keys(bins)) {
    const geo = bins[k].toGeometry()
    if (!geo) continue
    track(geo)
    const def = binDefs[k]
    const mesh = new THREE.Mesh(geo, def.mat)
    mesh.name = 'l7-bin-' + k
    mesh.castShadow = def.cast
    mesh.receiveShadow = def.receive
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    group.add(mesh)
  }

  // ============================ 11. the world's queries ============================
  const eye = { x: level.spawnWorld.x, y: level.spawnWorld.y, z: level.spawnWorld.z }
  const inHole = (x, z) => x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1
  const inRoomXZ = (x, z) => x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1
  // "In the room" means over the carpet (not the doorway hole) and at floor
  // height: below `floorY` you are in the sea, under the ceiling lid.
  const inRoom = (x, z, y) => inRoomXZ(x, z) && !inHole(x, z) &&
    (y === undefined || y > floorY - 0.1)
  function stairTop(x, z) {
    if (x < S.x0 || x > S.x1 || z < S.z0 || z > R.z1) return 0
    if (z >= S.z1) return floorY + S.steps * S.rise
    const i = Math.min(S.steps - 1, Math.max(0, Math.floor((z - S.z0) / stepRun)))
    return floorY + (i + 1) * S.rise
  }
  function islandAt(x, z) {
    for (const isl of ISLANDS) {
      if (Math.hypot(x - isl.x, z - isl.z) < isl.r * 1.02) return isl
    }
    return null
  }
  // The floor under your feet: the room slab (with its doorway cut out), the
  // stair risers, an island shelf, a spire crown, the stone platform, or the
  // carpeted abyss floor.
  function groundAt(x, z, y) {
    // The room floor is only ever handed back when you are at or above it:
    // falling through the doorway (or swimming under the lid) must never be
    // snapped back up onto the carpet.
    const underLid = y !== undefined && y < floorY - 0.1
    if (!underLid && inRoom(x, z)) {
      const st = stairTop(x, z)
      return st > 0 ? Math.max(st, floorY) : floorY
    }
    let best = SEA_FLOOR_Y
    const isl = islandAt(x, z)
    if (isl && (y === undefined || y > isl.top - 3)) best = Math.max(best, isl.top)
    for (const s of SPIRES) {
      if (Math.hypot(x - s.x, z - s.z) < s.r * 0.92 && (y === undefined || y > s.top - 3)) best = Math.max(best, s.top)
    }
    if (Math.hypot(x - PIPES.x, z - PIPES.z) < PIPES.platformR && (y === undefined || y > pipeCenterY - 2)) {
      best = Math.max(best, pipeCenterY + 0.12)
    }
    return best
  }
  // What the water is doing at a point, for the swim physics in
  // PlayerController: `surfaceY` is the wave under you this frame.
  function waterAt(x, z, y, t) {
    const surfaceY = waveHeightAt(x, z, t)
    const floor = groundAt(x, z, y)
    const dry = floor > surfaceY - 0.3
    const above = y !== undefined && y > surfaceY + 0.25
    if (dry || above) return { inWater: false, surfaceY, floorY: floor, wave: surfaceY, depth: 0 }
    return {
      inWater: true, surfaceY, floorY: Math.max(floor, SEA_FLOOR_Y),
      wave: surfaceY, depth: Math.max(0, surfaceY - y)
    }
  }
  const inWaterXZ = (x, z) => !inRoom(x, z) && !islandAt(x, z)

  function inSafe(x, z) { return inRoom(x, z, eye.y) }
  function nearestOnFixture(x, z) {
    if (!inRoom(x, z, eye.y)) return null
    const d = Math.hypot(x - R.lamp.x, z - R.lamp.z)
    return { dist: d, fixture: fixtures[0] }
  }
  function litNear(x, z) {
    if (inRoom(x, z, eye.y)) return 1
    // the dim, sourceless daylight of the level: brightest at the surface,
    // gone before the Twilight zone
    const depth = Math.max(0, WATER_Y - eye.y)
    const k = THREE.MathUtils.clamp(1 - depth / 13, 0, 1)
    return 0.05 + 0.5 * k * k
  }

  function exitProximity(px, pz) {
    const dCave = Math.hypot(px, pz - (-52.6))
    const dPipes = Math.hypot(px - PIPES.x, pz - PIPES.z)
    return Math.max(
      THREE.MathUtils.clamp(1 - (dCave - 6) / 26, 0, 1),
      THREE.MathUtils.clamp(1 - (dPipes - 5) / 22, 0, 1) * 0.9
    )
  }
  // The two ways out. Both need depth as well as position: the cave is in the
  // back of the mountain's slot, the wooden door is in the platform's floor.
  function crossedExit(px, pz, py) {
    const y = py === undefined ? eye.y : py
    if (y <= MOUNTAIN.exitDepth && y > -70 &&
        px > MOUNTAIN.slot.x0 && px < MOUNTAIN.slot.x1 &&
        pz > MOUNTAIN.slot.z0 && pz < MOUNTAIN.exitZ) return 'level8'
    if (y <= PIPES.platformY + 4 && Math.hypot(px - PIPES.x, pz - PIPES.z) < PIPES.platformR - 0.6) return 'level9'
    return false
  }
  const exitPush = { x: 0, z: -1 }

  // ============================ 12. interaction ============================
  const STATE = {
    inWater: false, submerged: false, atSurface: false, depth: 0, eyeDepth: 0,
    zone: 'THE DAYLIGHT ZONE', zoneId: 'daylight', surfaceY: 0,
    caveDist: 0, caveDepth: 0, pipeDist: 0, airDist: 999, airId: null,
    tinyDist: 999, tinyMode: 'patrol', tinyAlert: 0,
    thingDist: 999, thingThreat: 0, thingMode: 'lurk',
    silenced: 0, inRoom: false, atCave: false, atPipes: false,
    knots: level.cableKnots || 0
  }
  let silenced = 0
  let climbCooldown = 0

  function interact(rec) {
    if (!rec) return
    if (rec.kind === 'climb') {
      if (climbCooldown > 0) return
      climbCooldown = 1.2
      events.push({ type: 'climb' })
    } else if (rec.kind === 'back') {
      events.push({ type: 'back' })
    } else if (rec.kind === 'exit9') {
      events.push({ type: 'exit9' })
    } else if (rec.kind === 'exit8') {
      events.push({ type: 'exit8' })
    } else if (rec.kind === 'bell') {
      events.push({ type: 'bell', x: PIPES.bell.x, z: PIPES.bell.z })
    } else if (rec.kind === 'air') {
      events.push({ type: 'air' })
    }
  }
  const canReach = () => true
  function pourSilence() {
    silenced = 22
    STATE.silenced = silenced
  }

  // ============================ 13. the per-frame pass ============================
  // entity state
  const tiny = {
    x: level.tiny.home.x, z: level.tiny.home.z, y: level.tiny.y,
    a: 0, mode: 'patrol', alert: 0, luredT: 0, withdrawT: 0, nearT: 0, caughtT: 0,
    tx: level.tiny.home.x, tz: level.tiny.home.z, ty: level.tiny.y
  }
  const thing = {
    x: level.thing.home.x, z: level.thing.home.z, y: level.thing.y,
    threat: 0, mode: 'lurk', stirT: 0, fleeT: 0, cooldown: 0
  }
  let dripT = 2.5
  let wakeT = 0
  let tickT = 0

  function update(dt, t, px, pz, camPos, optsIn) {
    const opts = optsIn || {}
    eye.x = px; eye.z = pz
    if (camPos) eye.y = camPos.y
    playerEffect.sanity = 0
    playerEffect.slow = 1
    climbCooldown = Math.max(0, climbCooldown - dt)
    silenced = Math.max(0, silenced - dt)

    // ---- water ----
    waterMat.uniforms.uTime.value = t
    const wave = waveHeightAt(px, pz, t)
    const surfaceY = wave
    const submerged = eye.y < surfaceY - 0.08
    const inRoomNow = inRoom(px, pz, eye.y)
    const boat = inRoomNow ? floorY : groundAt(px, pz, eye.y)
    const wet = !inRoomNow && boat <= surfaceY - 0.3 && eye.y <= surfaceY + 0.6
    STATE.inWater = wet
    STATE.submerged = submerged
    STATE.atSurface = wet && !submerged
    STATE.surfaceY = surfaceY
    STATE.inRoom = inRoomNow
    STATE.depth = Math.max(0, surfaceY - Math.min(eye.y, surfaceY))
    STATE.eyeDepth = Math.max(0, surfaceY - eye.y)
    const z = zoneAt(eye.y)
    STATE.zone = z.name
    STATE.zoneId = z.id
    STATE.silenced = silenced
    STATE.caveDist = Math.hypot(px, pz + 52.6)
    STATE.caveDepth = Math.max(0, -eye.y)
    STATE.pipeDist = Math.hypot(px - PIPES.x, pz - PIPES.z)
    STATE.atCave = STATE.caveDist < 24
    STATE.atPipes = STATE.pipeDist < 22

    // nearest air pocket (the HUD and the objective line both want it)
    let airD = 999, airId = null
    for (const pk of level.airPockets) {
      const d = Math.hypot(px - pk.x, (eye.y) - pk.y, pz - pk.z)
      if (d < airD) { airD = d; airId = pk.id }
    }
    STATE.airDist = airD
    STATE.airId = airId

    // ---- marine snow + bubbles ----
    const snowOpacity = submerged ? Math.min(0.62, 0.16 + STATE.eyeDepth * 0.06) : 0
    snowMat.opacity += (snowOpacity - snowMat.opacity) * Math.min(1, dt * 3)
    snow.visible = snowMat.opacity > 0.01
    if (snow.visible && camPos) {
      snow.position.set(camPos.x, camPos.y, camPos.z)
      const p = snowGeo.attributes.position
      for (let i = 0; i < SNOW; i++) {
        let y = p.getY(i) - dt * (0.10 + (i % 7) * 0.02)
        if (y < -11) y += 22
        let x = p.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.06
        if (x > 15) x -= 30
        p.setY(i, y); p.setX(i, x)
      }
      p.needsUpdate = true
    }
    {
      // bubbles rise from the nearest air pocket (and always a little from
      // the pipe circle's vent, which is the one you can see from far off)
      const pk = level.airPockets.find((a) => a.id === airId) || level.airPockets[0]
      const bp = bubGeo.attributes.position
      for (let i = 0; i < BUB; i++) {
        const s = bubSeed[i]
        const life = (t * (0.16 + s.r * 0.12) + s.o) % 1
        const rad = s.r * 1.5 * (0.4 + life)
        bp.setXYZ(i,
          pk.x + Math.cos(s.a + life * 5) * rad,
          pk.y + 0.4 + life * 9,
          pk.z + Math.sin(s.a + life * 5) * rad)
      }
      bp.needsUpdate = true
      bubbles.visible = airD < 46 || STATE.pipeDist < 46
    }

    // ---- wake + drip ripples ----
    for (const r of rings) {
      if (!r.mesh.visible) continue
      r.life += dt
      const f = r.life / r.max
      if (f >= 1) { r.mesh.visible = false; r.mat.opacity = 0; continue }
      const s = r.r0 + (r.r1 - r.r0) * f
      r.mesh.scale.setScalar(s)
      r.mat.opacity = r.alpha * (1 - f) * (1 - f)
      r.mesh.position.y = waveHeightAt(r.x, r.z, t) + 0.05
    }
    if (!inRoomNow && wet && !submerged && opts.playing) {
      wakeT -= dt
      const speed = opts.moving ? 1 : 0.24
      if (wakeT <= 0) {
        wakeT = 0.30 / Math.max(0.35, speed)
        spawnRing(px + (Math.random() - 0.5) * 0.5, pz + (Math.random() - 0.5) * 0.5,
          0.5, 3.4 + Math.random(), 1.5 + Math.random() * 0.7, 0.20 + speed * 0.1, t)
      }
    }
    if (opts.playing) {
      dripT -= dt
      if (dripT <= 0) {
        dripT = 1.4 + Math.random() * 3.6
        const dx = px + (Math.random() - 0.5) * 26, dz = pz + (Math.random() - 0.5) * 26
        if (eye.y > surfaceY - 1.2) spawnRing(dx, dz, 0.25, 2.2 + Math.random() * 1.6, 2.0, 0.16, t)
        events.push({ type: 'drip', x: dx, z: dz, mid: false })
      }
    }

    // ---- pickups idle ----
    for (const rec of pickups) {
      if (rec.taken) continue
      rec.mesh.position.y = rec.baseY + Math.sin(t * 1.6 + rec.phase) * 0.012
    }

    // ---- the entities ----
    const eyeDepth = STATE.eyeDepth
    const hearing = silenced > 0 ? 0 : (submerged ? level.tiny.quietHearing : level.tiny.hearing)
    const playerNoise = silenced > 0 ? 0 : (opts.moving ? (submerged ? 0.7 : 1) : 0.14)
    const dTiny = Math.hypot(px - tiny.x, pz - tiny.z, (eye.y + 1) - tiny.y)

    if (tiny.withdrawT > 0) {
      tiny.withdrawT -= dt
      tiny.mode = 'withdraw'
    } else if (tiny.luredT > 0) {
      tiny.luredT -= dt
      tiny.mode = 'lured'
      tiny.tx = PIPES.bell.x; tiny.tz = PIPES.bell.z; tiny.ty = -2.5
      if (tiny.luredT <= 0) tiny.mode = 'patrol'
    } else {
      // it hears you when you are loud and close; swimming quietly (Liquid
      // Silence, or barely moving) never brings it
      if (hearing > 0 && dTiny < hearing && playerNoise > 0.4) {
        tiny.alert = Math.min(1, tiny.alert + dt * (0.55 + playerNoise * 0.5))
      } else {
        tiny.alert = Math.max(0, tiny.alert - dt * 0.34)
      }
      if (tiny.alert > 0.55) {
        tiny.mode = 'chase'
        tiny.tx = px; tiny.tz = pz; tiny.ty = Math.max(-34, Math.min(-2.4, eye.y))
      } else {
        tiny.mode = 'patrol'
        tiny.a += dt * 0.14
        tiny.tx = level.tiny.home.x + Math.cos(tiny.a) * level.tiny.patrolR
        tiny.tz = level.tiny.home.z + Math.sin(tiny.a) * level.tiny.patrolR * 0.8
        tiny.ty = level.tiny.y + Math.sin(t * 0.28) * 2.2
      }
    }
    {
      const speed = tiny.mode === 'chase' ? level.tiny.chaseSpeed : tiny.mode === 'patrol' ? level.tiny.speed * 0.55 : level.tiny.speed
      const dx = tiny.tx - tiny.x, dz = tiny.tz - tiny.z, dy = tiny.ty - tiny.y
      const d = Math.hypot(dx, dz, dy) || 1
      const step = Math.min(d, speed * dt)
      tiny.x += (dx / d) * step; tiny.z += (dz / d) * step; tiny.y += (dy / d) * step
      tinyGroup.position.set(tiny.x, tiny.y, tiny.z)
      // it swims along its own direction of travel
      if (d > 0.2) {
        const yaw = Math.atan2(dx, dz)
        tinyGroup.rotation.y += (yaw - tinyGroup.rotation.y) * Math.min(1, dt * 2.4)
        tinyGroup.rotation.z = Math.sin(t * 1.4) * 0.06
        tinyGroup.rotation.x = Math.sin(t * 0.9) * 0.03
      }
      tiny.caughtT = Math.max(0, tiny.caughtT - dt)
      if (dTiny < 3.4 && tiny.mode === 'chase' && tiny.caughtT <= 0) {
        tiny.caughtT = 26
        tiny.withdrawT = 20
        tiny.alert = 0
        events.push({ type: 'tinyCaught', x: tiny.x, z: tiny.z })
      }
      tiny.nearT = Math.max(0, tiny.nearT - dt)
      if (dTiny < 24 && tiny.mode === 'chase' && tiny.nearT <= 0) {
        tiny.nearT = 6
        events.push({ type: 'tinyNear', x: tiny.x, z: tiny.z })
      }
    }
    STATE.tinyDist = dTiny
    STATE.tinyMode = tiny.mode
    STATE.tinyAlert = tiny.alert

    // ---- the Thing: the Midnight zone, and the light ----
    const deepEnough = eye.y < -30
    thing.cooldown = Math.max(0, thing.cooldown - dt)
    const lightOn = !!opts.flashlightOn
    const dThing = Math.hypot(px - thing.x, pz - thing.z, eye.y - thing.y)
    if (thing.cooldown <= 0 && deepEnough) {
      let grow = 0.05 + Math.max(0, (-eye.y - 30)) * 0.0016
      if (lightOn && dThing < 24) grow -= 0.5
      if (silenced > 0) grow *= 0.7
      thing.threat = Math.max(0, Math.min(1, thing.threat + grow * dt))
      if (lightOn && dThing < 20 && thing.threat > 0.12) {
        thing.mode = 'flee'
        thing.fleeT = 1.2
        thing.threat = Math.max(0, thing.threat - dt * 0.18)
        if (thing.stirT <= 0) { thing.stirT = 8; events.push({ type: 'thingFlee' }) }
      } else {
        thing.mode = thing.threat > 0.25 ? 'stalk' : 'lurk'
      }
      // it rises toward you as it gets bolder, and it never leaves the dark
      const wantY = -74 + thing.threat * 26
      thing.y += (Math.min(-48, wantY) - thing.y) * Math.min(1, dt * 0.5)
      const wantX = px + Math.sin(t * 0.21) * 5
      const wantZ = pz + Math.cos(t * 0.17) * 4
      thing.x += (wantX - thing.x) * Math.min(1, dt * 0.16)
      thing.z += (wantZ - thing.z) * Math.min(1, dt * 0.16)
      if (thing.threat >= 1 && dThing < 26) {
        thing.cooldown = 26
        thing.threat = 0
        thing.y = -74
        events.push({ type: 'thingCaught' })
      }
      if (thing.threat > 0.35 && thing.stirT <= 0) {
        thing.stirT = 7
        events.push({ type: 'thingStir' })
      }
    } else {
      thing.threat = Math.max(0, thing.threat - dt * 0.22)
      thing.mode = 'lurk'
      thing.y += (-78 - thing.y) * Math.min(1, dt * 0.4)
    }
    thing.stirT = Math.max(0, thing.stirT - dt)
    thing.fleeT = Math.max(0, thing.fleeT - dt)
    thingGroup.position.set(thing.x, thing.y, thing.z)
    // the eyes only exist when it is close enough to be the thing you saw
    const eyeK = THREE.MathUtils.clamp(1 - (dThing - 8) / 40, 0, 1)
    for (const e of thingEyes) e.material.color.setRGB(0.55 * eyeK + 0.02, 0.78 * eyeK + 0.02, 0.82 * eyeK + 0.03)
    thingGroup.rotation.y = Math.sin(t * 0.07) * 0.4
    STATE.thingDist = dThing
    STATE.thingThreat = thing.threat
    STATE.thingMode = thing.mode

    // a soft pulse on the two landmark lights, so they read as alive
    caveGlow.intensity = 6 + Math.sin(t * 0.7) * 1.4
    doorwayLight.intensity = 8.4 + Math.sin(t * 2.3) * 0.5 + Math.sin(t * 7.7) * 0.18
    roomLamp.intensity = 25 + Math.sin(t * 5.1) * 0.9 + Math.sin(t * 17.3) * 0.3

    // the level labels itself once you are in the water
    tickT -= dt
    if (tickT <= 0) {
      tickT = 1
      STATE.label = `${zoneAt(eye.y).name}`
    }
  }

  function dispose() {
    for (const g of disposables.geo) g.dispose?.()
    for (const m of disposables.mat) m.dispose?.()
    for (const t of disposables.tex) t.dispose?.()
  }

  const world = {
    group, colliders, fixtures, pickups, uses, interact, canReach,
    figure: null, smiler: { active: false, dist: 999 }, flicker: { active: false },
    events, playerEffect, machinery: 0, near: STATE,
    update, nearestOnFixture, gazeIntensity: () => 0, litNear,
    groundAt, waterAt, inWater: inWaterXZ, waveHeight: (x, z, t) => waveHeightAt(x, z, t),
    inSafe, inManila: (x, z) => false,
    crossedExit, exitProximity, exitPush, pourSilence,
    water, roomLamp, caveGlow, tinyGroup, thingGroup,
    dispose
  }
  return world
}

export { buildLevel7 as buildWorld }
