// Level 8 — "Cave Systems" (Backrooms Wikidot, CC BY-SA 3.0). Data only.
//
// The level is the 9th Road: the M.E.G.'s marked route through the only
// stretch of the caves where space and gravity behave — the "islands of
// stability". It starts at the entrance pool (the lake you surface in out of
// Level 7's slot canyon, and out of Level 6 before that) and runs east to
// the mouth that opens onto Level 9. Off the road, the caves do not behave.
//
//   arrival    the pool, the M.E.G. welcome sign, a dead wanderer and his pack
//   tubes      15 m of low phreatic crawl — the eye-shaped passage
//   hyperlane  Hyperspace Lane: glowing walls, clear stream, light guides
//   rottnest   Rottnest Jungle: giant glowing fungi, ceiling vents + death
//              rats, the Amor Incrementum temple on its hill
//   movile     New Movile Cave: hot, humid, reeking, the air turns toxic
//   handyland  Handyland: a forest of stone hands, red moss, rain, aurora,
//              and the large human-shaped thing that watches from the edge
//   hive       The Hive (side): an arachnid colony around a Veiled glyph
//   outpost    M.E.G. Outpost "Hollow Nest" + the Harmouth camp — the fire
//   breakdown  a collapsed chamber: boulders that never reached the floor
//   gate       the mouth: rock, sand, gravel, asphalt.
//
// Geometry is organic: every chamber is a wobbled ellipse dome and every
// tunnel a swept arch, so the walls are the same curve for the mesh and for
// the colliders (a capsule chain). Nothing here is a box.

import { mulberry32 } from './level0.js'

export const CHAMBERS = [
  { id: 'arrival', name: 'The Arrival Pool', cx: -40, cz: 0, rx: 16, rz: 13, ceil: 13, zone: 'arrival' },
  { id: 'hyperlane', name: 'Hyperspace Lane', cx: -2, cz: 0, rx: 7, rz: 9, ceil: 7, zone: 'hyperlane' },
  // the road bends south of the temple hill so nobody has to walk on holy ground
  { id: 'rottnest', name: 'Rottnest Jungle', cx: 36, cz: -4, rx: 17, rz: 16, ceil: 24, zone: 'rottnest', via: [[26, 2], [34, 7], [44, 6], [50, 1]] },
  { id: 'movile', name: 'New Movile Cave', cx: 76, cz: 4, rx: 12, rz: 11, ceil: 10, zone: 'movile' },
  { id: 'handyland', name: 'Handyland', cx: 120, cz: -4, rx: 24, rz: 24, ceil: 30, zone: 'handyland' },
  { id: 'hive', name: 'The Hive', cx: 100, cz: 46, rx: 11, rz: 10, ceil: 9, zone: 'hive' },
  { id: 'outpost', name: 'Outpost Hollow Nest', cx: 160, cz: 2, rx: 11, rz: 10, ceil: 7, zone: 'outpost', via: [[153, 4], [160, 5.4], [167, 2]] },
  { id: 'breakdown', name: 'The Breakdown', cx: 190, cz: -2, rx: 13, rz: 13, ceil: 16, zone: 'breakdown' },
  { id: 'gate', name: 'The Mouth', cx: 216, cz: 2, rx: 9, rz: 8, ceil: 8, zone: 'gate' }
]

// The spine — the chambers the 9th Road actually passes through, in order.
export const SPINE = ['arrival', 'hyperlane', 'rottnest', 'movile', 'handyland', 'outpost', 'breakdown', 'gate']

// Tunnels. `mid` are control points between the chamber centres; `tunnelLine`
// trims the part inside each chamber and resamples what is left.
export const TUNNELS = [
  { id: 'tubes', a: 'arrival', b: 'hyperlane', mid: [[-25, -2], [-17, -3], [-10, 1]], w: 3.0, h: 3.0, zone: 'tubes', spine: true },
  { id: 'lane', a: 'hyperlane', b: 'rottnest', mid: [[6, 2], [16, 3], [26, 1]], w: 3.4, h: 4.0, zone: 'hyperlane', spine: true },
  { id: 'jungle', a: 'rottnest', b: 'movile', mid: [[54, 0], [64, -2]], w: 3.8, h: 4.6, zone: 'road', spine: true },
  { id: 'mud', a: 'movile', b: 'handyland', mid: [[92, 3], [104, 2]], w: 3.6, h: 4.2, zone: 'road', spine: true },
  { id: 'hands', a: 'handyland', b: 'outpost', mid: [[140, -2], [150, -2]], w: 3.4, h: 4.0, zone: 'road', spine: true },
  { id: 'spill', a: 'outpost', b: 'breakdown', mid: [[174, 1], [182, -1]], w: 3.2, h: 3.8, zone: 'road', spine: true },
  { id: 'silt', a: 'breakdown', b: 'gate', mid: [[202, 1], [210, 2]], w: 3.6, h: 4.4, zone: 'road', spine: true },
  { id: 'hiveway', a: 'handyland', b: 'hive', mid: [[112, 14], [104, 28]], w: 3.0, h: 3.4, zone: 'hive', side: true },
  // The Loop: a phreatic tube that leaves Rottnest and comes back into it.
  // It looks straight from the inside. It is not straight.
  { id: 'loop', a: 'rottnest', b: 'rottnest', ctrl: [[27, -9], [24, -18], [16, -23], [7, -22], [2, -16], [3, -9], [8, -4], [16, -2], [23, -4], [26, -6]], w: 3.0, h: 3.6, zone: 'loop', side: true },
  // The mouth: past the gate chamber the road stops being cave at all.
  { id: 'mouth', a: 'gate', b: null, ctrl: [[216, 2], [227, 2], [236, 2], [240, 2]], w: 4.2, h: 4.4, zone: 'gate', spine: true }
]

export const ROAD_MARKER_EVERY = 50
export const MARKER_START = 68

export const LAKE = { cx: -47, cz: 0, rx: 10.5, rz: 8.6, y: 0.46 }

// The only places in the level that are warm, lit and sane. `r` is the
// radius of the safe circle: the outpost fire, and the temple hill.
export const SAFE = [
  { id: 'outpost', x: 160, z: -1.5, r: 9.5 },
  { id: 'temple', x: 36, z: -4, r: 8.5 }
]

// Gravity pockets: the unsteady caverns off the road. Inside one the camera
// tilts, the floor pulls at a slant, and the dark gets into your head.
export const GRAVITY = [
  { id: 'loop', x: 12, z: -18, r: 11, tilt: 0.34 },
  { id: 'breakdown', x: 190, z: -2, r: 13, tilt: -0.28 }
]

// The temple hill in the middle of Rottnest: a mound the Amor Incrementum
// raised, with the temple on top. `groundAt` walks you up it.
export const TEMPLE = { x: 36, z: -4, r: 6.8, height: 2.2 }

// Static pickups, hand placed on the road. Notes carry ids from ItemRegistry.
export const PICKUPS = [
  { type: 'note', id: 'l8-arrival', x: -33.2, z: 7.4, y: 0.52 },
  { type: 'battery', x: -33.8, z: 6.6, y: 0.5 },
  { type: 'almond', x: -36.4, z: -2.6, y: 0.44 },
  { type: 'note', id: 'l8-road', x: -1.2, z: 4.6, y: 0.6 },
  { type: 'almond', x: 30.4, z: -1.6, y: 0.44 },
  { type: 'note', id: 'l8-hive', x: 100.4, z: 42.2, y: 0.5 },
  { type: 'battery', x: 101.6, z: 41.4, y: 0.5 },
  { type: 'almond', x: 116.2, z: 6.2, y: 0.44 },
  { type: 'note', id: 'l8-outpost', x: 159.6, z: -3.8, y: 0.6 },
  { type: 'almond', x: 158.8, z: -5.4, y: 0.46 },
  { type: 'energy', x: 160.0, z: -5.2, y: 0.46 },
  { type: 'battery', x: 158.4, z: -3.4, y: 0.46 },
  { type: 'note', id: 'l8-road-end', x: 214.4, z: -0.4, y: 0.55 }
]

// ---------------------------------------------------------------------------
// Geometry helpers — shared by the data (road / markers) and the builder (mesh
// + colliders), so the walls you see are the walls you hit.
// ---------------------------------------------------------------------------

export function chamberNorm(c, x, z) {
  const dx = (x - c.cx) / c.rx, dz = (z - c.cz) / c.rz
  return dx * dx + dz * dz
}

// Wobbled boundary radius at angle `th`: the ellipse radius times three
// low harmonics so no two chambers are the same shape.
export function chamberBoundary(c, th) {
  const cs = Math.cos(th), sn = Math.sin(th)
  const base = 1 / Math.sqrt((cs * cs) / (c.rx * c.rx) + (sn * sn) / (c.rz * c.rz))
  const wob = 1 + 0.10 * Math.sin(3 * th + c.ph1) + 0.06 * Math.sin(5 * th + c.ph2) + 0.04 * Math.sin(8 * th + c.ph3)
  return base * wob
}

export function smoothPath(ctrl, spacing = 1.2) {
  const out = []
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)]
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const steps = Math.max(1, Math.round(segLen / spacing))
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
      const z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
      out.push([x, z])
    }
  }
  out.push([ctrl[ctrl.length - 1][0], ctrl[ctrl.length - 1][1]])
  return out
}

export function resample(pts, spacing = 1.4) {
  if (pts.length < 2) return pts.slice()
  const out = [pts[0].slice()]
  let acc = 0
  for (let i = 1; i < pts.length; i++) {
    let [ax, az] = pts[i - 1]
    const [bx, bz] = pts[i]
    let seg = Math.hypot(bx - ax, bz - az)
    while (acc + seg >= spacing) {
      const t = (spacing - acc) / seg
      ax = ax + (bx - ax) * t; az = az + (bz - az) * t
      out.push([ax, az])
      seg = Math.hypot(bx - ax, bz - az)
      acc = 0
    }
    acc += seg
  }
  const last = pts[pts.length - 1]
  const tail = out[out.length - 1]
  if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > spacing * 0.45) out.push(last.slice())
  return out
}

// The centreline of a tunnel as it is actually built: smoothed, trimmed where
// it enters each chamber, then pushed 1.6 m back inside so the mouth cuts the
// dome wall instead of stopping at it.
export function tunnelLine(t, byId) {
  const A = byId[t.a]
  const B = t.b ? byId[t.b] : null
  const ctrl = t.ctrl ? t.ctrl : [[A.cx, A.cz], ...(t.mid || []), [B.cx, B.cz]]
  let pts = smoothPath(ctrl, 1.0)
  let i0 = 0
  while (i0 < pts.length - 1 && chamberNorm(A, pts[i0][0], pts[i0][1]) < 0.93) i0++
  let i1 = pts.length - 1
  if (B) while (i1 > i0 && chamberNorm(B, pts[i1][0], pts[i1][1]) < 0.93) i1--
  if (i1 <= i0) return resample(pts, 1.4)
  pts = pts.slice(i0, i1 + 1)
  // extend both ends back into their chambers
  const extend = (prev, cur, next) => {
    const dx = cur[0] - next[0], dz = cur[1] - next[1]
    const l = Math.hypot(dx, dz) || 1
    const d = 1.6
    return [[cur[0] + (dx / l) * d, cur[1] + (dz / l) * d]]
  }
  pts = [...extend(null, pts[0], pts[1]), ...pts, ...extend(null, pts[pts.length - 1], pts[pts.length - 2])]
  return resample(pts, 1.4)
}

// The 9th Road as one polyline: chamber centres joined by the spine tunnels.
export function roadPolyline(chambers, tunnels) {
  const byId = Object.fromEntries(chambers.map((c) => [c.id, c]))
  const road = []
  const spine = tunnels.filter((t) => t.spine)
  const first = byId[spine[0].a]
  for (const p of (first.via || [[first.cx, first.cz]])) road.push(p)
  for (const t of spine) {
    for (const p of tunnelLine(t, byId)) road.push(p)
    const b = t.b ? byId[t.b] : null
    if (b) for (const p of (b.via || [[b.cx, b.cz]])) road.push(p)
  }
  return resample(road, 1.4)
}

// ---------------------------------------------------------------------------
// generateLevel8 — pure data for one seed.
// ---------------------------------------------------------------------------

export function generateLevel8(seed) {
  const rng = mulberry32(((seed >>> 0) ^ 0x8c08e7a9) >>> 0)

  const chambers = CHAMBERS.map((c) => ({
    ...c,
    ph1: rng() * Math.PI * 2, ph2: rng() * Math.PI * 2, ph3: rng() * Math.PI * 2
  }))
  const byId = Object.fromEntries(chambers.map((c) => [c.id, c]))

  const spawn = { x: LAKE.cx + 1.5, z: LAKE.cz - 0.5 }
  const spawnWorld = { x: spawn.x, z: spawn.z, yaw: -Math.PI / 2 } // facing east, out of the lake

  // ---- the 9th Road: markers every 50 m, numbered from the welcome sign ----
  const road = roadPolyline(chambers, TUNNELS)
  const markers = []
  {
    let acc = 0
    for (let i = 1; i < road.length; i++) {
      const dx = road[i][0] - road[i - 1][0], dz = road[i][1] - road[i - 1][1]
      const seg = Math.hypot(dx, dz)
      if (acc + seg >= 10 + markers.length * ROAD_MARKER_EVERY) {
        // left of travel: travel is (dx,dz); left is (dz,-dx)
        const l = seg || 1
        const nx = dz / l, nz = -dx / l
        markers.push({
          x: road[i][0] + nx * 1.1, z: road[i][1] + nz * 1.1,
          tx: dx / l, tz: dz / l,
          num: MARKER_START + markers.length,
          along: acc + seg
        })
      }
      acc += seg
    }
  }

  // ---- the exit: the mouth tunnel, past the gate chamber ----
  const exitCross = { dirX: 1, dirZ: 0, perpX: 0, perpZ: 1, cx: 233, cz: 2, half: 3.2, depth: 3.0, crossAt: 1.6 }
  const exitPush = { x: 1, z: 0 }

  // ---- the dead wanderer at the water's edge (his pack is the first loot) ----
  const deadMan = { x: -34.4, z: 7.6, yaw: 0.9 }

  const level = {
    seed, rng,
    chambers, byId,
    tunnels: TUNNELS,
    spine: SPINE,
    road, markers,
    lake: LAKE,
    safe: SAFE,
    gravity: GRAVITY,
    temple: TEMPLE,
    pickups: PICKUPS,
    deadMan,
    spawn, spawnWorld,
    exitCross, exitPush
  }

  // ---- zone lookup: chamber (largest first) → tunnel corridor → 'cave' ----
  const byArea = [...chambers].sort((a, b) => b.rx * b.rz - a.rx * a.rz)
  const lines = TUNNELS.map((t) => ({ t, line: tunnelLine(t, byId) }))
  level.zoneAt = (x, z) => {
    for (const c of byArea) {
      if (chamberNorm(c, x, z) < 0.96) return c.zone
    }
    for (const { t, line } of lines) {
      const hw = t.w / 2 + 1.0
      for (let i = 1; i < line.length; i++) {
        const ax = line[i - 1][0], az = line[i - 1][1]
        const ex = line[i][0] - ax, ez = line[i][1] - az
        const l2 = ex * ex + ez * ez || 1
        const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2))
        if (Math.hypot(x - ax - ex * u, z - az - ez * u) < hw) return t.zone
      }
    }
    return 'cave'
  }
  level.tunnelsBuilt = lines
  return level
}

export { generateLevel8 as generateLevel }
