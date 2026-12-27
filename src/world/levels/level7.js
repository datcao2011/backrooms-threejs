// Level 7 — "Thalassophobia" (Backrooms Wikidot, CC BY-SA 3.0).
//
// "An impossibly large ocean that seems to stretch infinitely in all
// directions", under a high concrete ceiling, with a dim natural light that has
// no source. The level is two rooms: the furnished **entrance room** at the
// bottom of Level 6's stairwell — bookcase, coffee table, one chair, a
// fluorescent ceiling lamp, carpet with a puddle no deeper than a puddle — and
// the **ocean** itself. The entrance room is carved into the ceiling lid, its
// floor flush with the lid's underside; the doorway is a hole in that floor,
// about 4.5 m above the water. The wiki is blunt about the only
// way back up: a rope or a ladder from the doorway to the surface. This level
// hangs a taut guide cable down the same line, knotted at three rock spires so
// the descent (and the way home) can be found in the dark.
//
// Depth zones, quoted from the page, are the level's lighting:
//   · Daylight (0–12 m) — the brightest part of the ocean, still barren.
//   · Twilight (12–45 m) — darker, colder, loose bones and rusted metal,
//     full skeletons with jaws too large and legs that end in flippers.
//   · Midnight (45–90 m) — completely dark; the skeletons are everywhere and
//     anything this deep is advised to leave as quickly as possible.
//   · The Abyss (below 90 m) — tar and rock in mountains, bubbles from below.
//
// Exits (both in the wiki):
//   · the underwater cave on a tall mountain almost directly below the
//     entrance room → **Level 8** (not built: the main route);
//   · the circle of "massive underwater pipes and stone pillars" roughly
//     150 m out and ~150 m down, with a wooden door built into the floor of a
//     circular stone platform → **Level 9** (built). The wiki warns that the
//     skeletons there mean it is where Tiny lives. Ours sits at 78 m, guarded.
//
// Entities: **The Thing On Level 7** (Midnight zone and upper Abyss; its life
// in perpetual darkness has left its eyes painfully sensitive to light) and
// **Tiny** (Daylight and Twilight, near the pipe circle; it hunts by hearing,
// so a loud noise pulls it away). The level itself is otherwise quiet: sanity
// only drains when a dive has gone on too long (the breath bar), never from
// the level merely existing.

import { mulberry32 } from './level0.js'

// ---- the two rooms ----------------------------------------------------------
export const WATER_Y = 0
export const CEIL_UNDER = 4.5        // underside of the concrete lid, over the water
export const CEIL_Y = 8.6            // top of the lid; the entrance room is carved into it
export const SEA_FLOOR_Y = -118
export const OCEAN_HALF = 320        // the water/ceiling square (fog hides the edge)

// The entrance room is recessed INTO the concrete ceiling (the wiki: built
// into the ceiling, the doorway opening straight down above the water). Its
// floor is flush with the lid's underside, 4.5 m over the sea, and its walls
// and ceiling sit inside the concrete mass — it is not a box on top of the lid.
export const ROOM = {
  x0: -3.4, x1: 3.4, z0: -2.6, z1: 3.6,
  floorY: CEIL_UNDER, ceilY: 7.6, wallT: 0.22,
  // the doorway: a hole straight through the slab, over the water
  hole: { x0: -1.15, x1: 1.15, z0: -1.9, z1: 0.1 },
  // three steel risers up to the Level 6 landing in the south-east corner
  stairs: { x0: 1.45, x1: 3.15, z0: 1.55, z1: 3.6, steps: 3, rise: 0.28, run: 0.5 },
  lamp: { x: 0.1, y: 7.3, z: 0.9 }
}

// ---- the tall mountain with the cave (Level 8) ------------------------------
// A squared-off rock massif standing out of the water: its cleft is a slot
// canyon that runs from the islet's crown straight down past the Midnight zone
// line. The wiki's cave is "on the side of a particularly tall mountain toward
// the bottom of the Midnight Zone"; the slot's ledge at -46 m is that cave.
export const MOUNTAIN = {
  x0: -20, x1: 20, z0: -92, z1: -52,
  peakY: 1.2,
  slot: { x0: -2.8, x1: 2.8, z0: -66, z1: -52 },
  caveY: -46,            // the ledge the wiki calls the cave mouth
  exitDepth: -40,        // you must be this deep inside the slot to cross
  exitZ: -58             // ...and this far in (the glow at the back is Level 8)
}

// ---- the pipe circle (Level 9) ---------------------------------------------
export const PIPES = {
  x: -95, z: -55, radius: 9.5, platformY: -78, platformR: 5.2,
  pillars: 10, pipes: 4, bell: { x: -95, y: 0.55, z: -55 }
}

// ---- the guide cable: doorway → spires → cave mouth ------------------------
// Anchored at both ends (the doorway lip and a rock anchor above the cave), so
// it hangs taut in segments instead of one impossible straight line.
export const CABLE = [
  { x: 0.95, y: 4.35, z: -1.72 },   // the lip of the doorway
  { x: 0.95, y: 0.25, z: -1.72 },   // just under the ceiling, at the waterline
  { x: 0.60, y: -10.4, z: -16.6 },  // spire A
  { x: 0.20, y: -25.4, z: -33.4 },  // spire B
  { x: -0.60, y: -39.4, z: -45.8 }, // spire C
  { x: 0.00, y: -45.0, z: -52.6 }   // the cave-mouth anchor
]

// Rock spires the cable is tied to: each one gives an air pocket at its crown.
export const SPIRES = [
  { x: 0.6, z: -16.6, r: 3.6, top: -10.4, tier: 0 },
  { x: 0.2, z: -33.4, r: 4.2, top: -25.4, tier: 1 },
  { x: -0.6, z: -45.8, r: 3.0, top: -39.4, tier: 2 }
]

// ---- islands ---------------------------------------------------------------
export const ISLANDS = [
  {
    id: 'fort', x: 48, z: -18, r: 10.5, top: 1.5,
    // "a haphazardly constructed shelter composed of broken furniture held
    // together by tar" — Fort Surrender, population unknown, said to be hostile
    fort: { x: 48, z: -18, w: 6.2, d: 4.6, h: 2.6, yaw: 0.34 }
  },
  { id: 'barren', x: -58, z: 34, r: 7.2, top: 0.9 },
  { id: 'small', x: 26, z: 62, r: 4.6, top: 0.6 }
]

// ---- depth zones -----------------------------------------------------------
export const ZONES = [
  { id: 'daylight', name: 'THE DAYLIGHT ZONE', to: -12 },
  { id: 'twilight', name: 'THE TWILIGHT ZONE', to: -45 },
  { id: 'midnight', name: 'THE MIDNIGHT ZONE', to: -90 },
  { id: 'abyss', name: 'THE ABYSS', to: -Infinity }
]

export function zoneAt(y) {
  for (const z of ZONES) if (y >= z.to) return z
  return ZONES[ZONES.length - 1]
}

const hash2 = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function generateLevel7(seed) {
  const rng = mulberry32(((seed >>> 0) ^ 0x7a17e5b3) >>> 0)

  // ---- spawn: the Level 6 landing, looking north at the doorway -------------
  const landingY = ROOM.floorY + ROOM.stairs.steps * ROOM.stairs.rise
  const spawn = { x: 2.3, y: landingY, z: 3.05 }
  const spawnWorld = { x: spawn.x, y: landingY, z: spawn.z, yaw: 0 }

  // ---- the guide-cable air pockets (one per spire crown) --------------------
  const airPockets = SPIRES.map((s, i) => ({
    id: 'spire' + i, x: s.x, y: s.top + 0.9, z: s.z, r: 2.4, spire: i
  }))
  // ...and one on the pipe circle, halfway down the Level 9 descent
  airPockets.push({ id: 'pipes', x: PIPES.x + 6.4, y: -38, z: PIPES.z + 2.2, r: 2.8, spire: -1 })

  // ---- bones, rusted metal and tar ----------------------------------------
  // Twilight and Midnight are defined by what is lying in them, so the level
  // scatters them along the descent (where they can be seen at all) and piles
  // them at the pipe circle, where the wiki says Tiny lives.
  const bones = []
  const rust = []
  const tar = []
  const skeletons = []
  const nearLine = (x, z, r) => SPIRES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r)
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2
    // most of the scatter hangs around the cable's spires, the rest anywhere
    const anchor = SPIRES[(rng() * SPIRES.length) | 0]
    const spread = 4 + rng() * 22
    const x = anchor.x + Math.cos(a) * spread + (rng() - 0.5) * 10
    const z = anchor.z + Math.sin(a) * spread + (rng() - 0.5) * 10
    const y = -14 - rng() * 66
    if (rng() < 0.56) bones.push({ x, y, z, yaw: rng() * Math.PI * 2, s: 0.7 + rng() * 0.7 })
    else rust.push({ x, y, z, yaw: rng() * Math.PI * 2, s: 0.6 + rng() * 0.9 })
  }
  // the pipe circle: a high density of bones, exactly as the page describes
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2, rr = 2 + rng() * (PIPES.radius + 4)
    bones.push({
      x: PIPES.x + Math.cos(a) * rr, y: -70 - rng() * 12, z: PIPES.z + Math.sin(a) * rr,
      yaw: rng() * Math.PI * 2, s: 0.8 + rng() * 0.6
    })
  }
  // full skeletons with the wrong jaws (and flippers where the feet should be)
  for (const s of [
    { x: PIPES.x - 3.4, y: PIPES.platformY + 0.05, z: PIPES.z + 2.6, yaw: 0.7 },
    { x: PIPES.x + 4.1, y: PIPES.platformY + 0.05, z: PIPES.z - 3.2, yaw: 2.1 },
    { x: 3.4, y: -46.2, z: -55.6, yaw: 1.2 },
    { x: -3.1, y: -45.8, z: -58.4, yaw: 4.0 },
    { x: 7.5, y: -34.2, z: -30.9, yaw: 2.8 }
  ]) skeletons.push(s)
  // the Abyss: mountains of tar and rock, and bubbles from something below
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2, rr = 8 + rng() * 90
    tar.push({ x: Math.cos(a) * rr, y: SEA_FLOOR_Y + 1 + rng() * 9, z: -40 + Math.sin(a) * rr, s: 2.4 + rng() * 5.5 })
  }

  // ---- loose rock on the mountain: the silhouette, not the collider ---------
  const rockBlobs = []
  for (let i = 0; i < 58; i++) {
    const side = (rng() * 4) | 0
    const y = -46 - rng() * 66
    let x, z
    if (side === 0) { x = MOUNTAIN.x0 + rng() * 40; z = MOUNTAIN.z1 - rng() * 3 }
    else if (side === 1) { x = MOUNTAIN.x0 + rng() * 40; z = MOUNTAIN.z0 + rng() * 3 }
    else if (side === 2) { x = MOUNTAIN.x0 + rng() * 3; z = MOUNTAIN.z0 + rng() * 40 }
    else { x = MOUNTAIN.x1 - rng() * 3; z = MOUNTAIN.z0 + rng() * 40 }
    rockBlobs.push({ x, y, z, s: 1.6 + rng() * 5.0 })
  }
  // the crown of the islet and the lip of its slot
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2
    rockBlobs.push({
      x: MOUNTAIN.x0 + 4 + rng() * 32, y: -3 - rng() * 26,
      z: MOUNTAIN.z0 + 4 + rng() * 34, s: 2.5 + rng() * 6
    })
  }

  // ---- pickups: the room is the only place with supplies worth carrying ----
  const pickups = [
    // both resting on the coffee table (its top is 0.47 above the carpet)
    { type: 'note', x: -1.15, y: ROOM.floorY + 0.485, z: 1.72, noteId: 'l7-arrival' },
    { type: 'almond', x: -1.95, y: ROOM.floorY + 0.47, z: 1.78 },
    { type: 'almond', x: 47.2, y: 1.85, z: -17.2 },
    { type: 'battery', x: 49.4, y: 1.85, z: -19.4 },
    { type: 'note', x: 48.6, y: 1.85, z: -18.6, noteId: 'l7-fort' },
    { type: 'note', x: 0.62, y: -24.4, z: -33.2, noteId: 'l7-cable' }
  ]

  // ---- Tiny's water: a slow beat around the pipe circle --------------------
  const tiny = {
    home: { x: PIPES.x, z: PIPES.z }, y: -8,
    patrolR: 27, speed: 3.15, chaseSpeed: 4.05, hearing: 46, quietHearing: 17
  }
  // ---- the Thing: it keeps the Midnight zone and the upper Abyss -----------
  const thing = {
    home: { x: 0, z: -58 }, y: -74, speed: 2.5, eyes: { x: 0, y: -30, z: -40 }
  }

  // ---- Fort Surrender's own hostile population ----------------------------
  // The page says the outpost is rumoured to be hostile. Nothing steps out of
  // it in this build (there is no entity to model there), but the shelter is
  // real, the tar is real, and so are the marks on the floor.
  const notes = {
    fort: { x: 48.6, y: 1.85, z: -18.6 }
  }

  return {
    seed,
    WATER_Y, CEIL_Y, CEIL_UNDER, SEA_FLOOR_Y, OCEAN_HALF,
    ROOM, MOUNTAIN, PIPES, CABLE, SPIRES, ISLANDS, ZONES,
    WALL_H: CEIL_UNDER, // main.js puts the overhead shadow under the ceiling
    spawn, spawnWorld, landingY,
    airPockets, bones, rust, tar, skeletons, rockBlobs, pickups, notes,
    tiny, thing,
    zoneAt,
    hash2: (a, b) => hash2(seed + 13, a * 977 + b)
  }
}

export { generateLevel7 as generateLevel }
