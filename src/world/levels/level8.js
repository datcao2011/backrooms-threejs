// Level 8 — "Cave Systems" (Backrooms Wikidot, CC BY-SA 3.0).
//
// A sprawling, organic karst cave network: no grids, no flat walls. Twisting
// tunnels, tight crawlways and huge chambers, slopes, streams and pools,
// stalactites/stalagmites, floating rocks, bioluminescent accents. The
// 9th Road cuts through it from the arrival lake (west) to the stairwell
// (east) that leads to Level 9. Zones: Hyperspace Lane, Rottnest Jungle,
// New Movile Cave, Handyland, The Hive.

import { mulberry32 } from './level0.js'

// A hand-authored chain of chambers along an east-west spine. Each chamber
// has a centre (cx,cz), half-extents (rx,rz) and a ceiling height. Tunnels
// connect chamber[i] to chamber[i+1].
export const CHAMBERS = [
  { name: 'Arrival',       cx: 6,   cz: 0,   rx: 9,  rz: 7,  ceil: 7,  type: 'arrival' },
  { name: 'Hyperspace',    cx: 26,  cz: -2,  rx: 6,  rz: 14, ceil: 9,  type: 'hyperspace' },
  { name: 'Rottnest',      cx: 46,  cz: 4,   rx: 11, rz: 9,  ceil: 12, type: 'rottnest' },
  { name: 'NewMovile',     cx: 68,  cz: -3,  rx: 8,  rz: 10, ceil: 8,  type: 'movile' },
  { name: 'Handyland',     cx: 90,  cz: 2,   rx: 10, rz: 8,  ceil: 10, type: 'handyland' },
  { name: 'TheHive',       cx: 112, cz: -1,  rx: 9,  rz: 11, ceil: 11, type: 'hive' },
  { name: 'ExitTunnel',    cx: 132, cz: 0,   rx: 5,  rz: 5,  ceil: 6,  type: 'exit' }
]

export const ROAD_MARKER_EVERY = 50 // metres along the spine

export function generateLevel8(seed) {
  const rng = mulberry32(((seed >>> 0) ^ 0x8c08e7a9) >>> 0)

  const spawn = { x: CHAMBERS[0].cx - 4, z: CHAMBERS[0].cz }
  const spawnWorld = { x: spawn.x, z: spawn.z, yaw: 0 } // facing east

  // exit at the east end of the last chamber
  const last = CHAMBERS[CHAMBERS.length - 1]
  const exitX = last.cx + 2
  const exitZ = last.cz
  const exitFaceX = last.cx + 4
  const exitCross = {
    dirX: 1, dirZ: 0, perpX: 0, perpZ: 1,
    cx: exitFaceX - 1.6, cz: exitZ, half: 1.6, depth: 2.0, crossAt: 1.4
  }
  const exitPush = { x: 1, z: 0 }

  // 9th Road markers every ~50 m along the spine (x positions)
  const markers = []
  for (let x = 0; x <= last.cx + 4; x += ROAD_MARKER_EVERY) {
    const m = CHAMBERS.reduce((a, c) => (Math.abs(c.cx - x) < Math.abs(a.cx - x) ? c : a), CHAMBERS[0])
    markers.push({ x, z: m.cz + (rng() - 0.5) * 1.5, num: Math.round(x / 5) + 70 })
  }

  // streams: one through Hyperspace, one through Rottnest
  const streams = [
    { x0: 18, x1: 34, z: -2, width: 2.4 },
    { x0: 40, x1: 52, z: 5, width: 2.0 }
  ]

  // tar pools (Hands of Tar) — Handyland + a couple elsewhere
  const tarPools = [
    { x: 86, z: 4, r: 2.6 },
    { x: 94, z: -3, r: 2.0 },
    { x: 50, z: -6, r: 1.8 }
  ]

  // spider nests (cocoons) — New Movile + The Hive
  const spiderNests = [
    { x: 64, z: -6, n: 8 }, { x: 72, z: 4, n: 6 },
    { x: 108, z: -5, n: 10 }, { x: 116, z: 6, n: 7 }
  ]

  // light guides (glowing orbs) — Hyperspace Lane
  const lightGuides = []
  for (let i = 0; i < 14; i++) lightGuides.push({ x: 16 + i * 1.6, z: -2 + Math.sin(i * 0.9) * 3, y: 2 + (i % 3) * 0.6 })

  // mushrooms (Rottnest Jungle)
  const mushrooms = []
  for (let i = 0; i < 28; i++) mushrooms.push({
    x: 38 + (rng() * 14 - 7), z: 4 + (rng() * 12 - 6),
    h: 1.6 + rng() * 2.6, cap: 1.2 + rng() * 1.4
  })

  // stone hands (Handyland)
  const hands = []
  for (let i = 0; i < 18; i++) hands.push({
    x: 84 + rng() * 14, z: -4 + rng() * 10, rot: rng() * Math.PI * 2
  })

  // floating rocks scatter
  const floatRocks = []
  for (let i = 0; i < 40; i++) floatRocks.push({
    x: rng() * 128 + 4, z: (rng() - 0.5) * 24, y: 3 + rng() * 6, s: 0.6 + rng() * 1.8, rot: rng() * Math.PI * 2
  })

  // stalactites/stalagmites counts per chamber
  const stalCount = CHAMBERS.reduce((a, c) => a + Math.round((c.rx * c.rz) / 6), 0)

  return {
    seed, rng,
    spawn, spawnWorld,
    exitX, exitZ, exitFaceX, exitCross, exitPush,
    chambers: CHAMBERS, markers, streams, tarPools, spiderNests,
    lightGuides, mushrooms, hands, floatRocks, stalCount
  }
}

export { generateLevel8 as generateLevel }