// Level 12 — "Matrix" (Backrooms Wikidot, CC BY-SA 3.0).
//
// "A small, brightly lit, white-painted room containing nothing more than a
// table and a chair, as well [as] an adjacent locked door." Expeditions found
// the room does not end: it is "an infinite white abyss" of "blandest shit…
// lamps, chairs, tables, drawers. Some are… halfway through the floor." There
// is "some sort of hole under the table — inaccessible, the table won't move."
// The doors out there in the abyss "bring you back there if you walk through
// 'em."
//
// The escape, transcribed by Cmdr. Harris:
//   1. Sit on the original, main room chair for ~15 minutes.
//   2. Get up, walk to the door, try to open it (it is locked).
//   3. Return to the room's nook and step into the white open area.
//   4. Find one of the copycat doors. Open it — you end up back in the room.
//   5. Wait exactly one hour, then try the door again. If it isn't open,
//      repeat the steps. The wait begins from when you came back through.
//
// Generation of the room is fixed (it is the same table everywhere); only the
// furniture scatter and the copycat-door layout in the abyss are seeded.

export const ROOM = {
  halfX: 3.1, // interior x ∈ [-3.1, 3.1]
  halfZ: 2.3, // interior z ∈ [-2.3, 2.3]
  WALL_H: 3.1,
  T: 0.36,
  doorX: 1.35, // door centre on the north wall
  doorW: 1.02,
  doorH: 2.15,
  nookW: 1.5, // nook opening width
  nookH: 2.35,
  nookZ: [0.2, -0.7], // west / east nook centre z (west, east)
}

export const TABLE = { x: 0, z: 0, topY: 0.78, topW: 1.55, topD: 0.95, legX: 0.66, legZ: 0.37 }
export const CHAIR = { x: 0, z: -0.78, seatY: 0.46 }

export function generateLevel12(seed) {
  const s = (seed >>> 0) || 1

  // ---- deterministic tiny hash for the abyss scatter ----
  const hash3 = (a, b, c) => {
    let h = (a >>> 0) ^ 0x9e3779b1
    h = Math.imul(h ^ (b >>> 0), 0x85ebca77) >>> 0
    h = Math.imul(h ^ (c >>> 0), 0xc2b2ae3d) >>> 0
    h ^= h >>> 13
    h = Math.imul(h, 0x27d4eb2f) >>> 0
    h ^= h >>> 15
    return (h >>> 0) / 4294967296
  }

  // ---- copycat doors: six around the compass, radius 26–74 m ----
  const copycatDoors = []
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + (hash3(s, i, 0xd00) - 0.5) * 0.6
    const radius = 26 + hash3(s, i, 11) * 48
    copycatDoors.push({
      id: i,
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      yaw: Math.PI / 2 - angle, // local -z (the doorway's front) faces the origin room
    })
  }

  // ---- abyss furniture scatter (bland, beaten up, half-sunk) ----
  // 170 pieces; placed by hash3(seed, i, k); colliders produced in the builder.
  const FURNITURE_COUNT = 170
  const furniture = []
  const abyssMinR = 6.5 // keep the room and its nooks clear
  for (let i = 0; i < FURNITURE_COUNT; i++) {
    const kind = ['lamp', 'chair', 'table', 'dresser'][Math.floor(hash3(s, i, 1) * 4)]
    const angle = hash3(s, i, 2) * Math.PI * 2
    const radius = abyssMinR + hash3(s, i, 3) * 138
    const scale = 0.8 + hash3(s, i, 4) * 0.5
    const yaw = hash3(s, i, 5) * Math.PI * 2
    const tilt = (hash3(s, i, 6) - 0.5) * 0.44
    // sink: everything settles a little; far pieces are half-swallowed
    const sink = 0.05 + hash3(s, i, 7) * 0.25 + smoothstep(55, 140, radius) * (0.3 + hash3(s, i, 8) * 0.35)
    // keep the copycat doors approachable: clear a 2.2 m bubble around each
    let tooClose = false
    for (const d of copycatDoors) {
      const dx = Math.cos(angle) * radius - d.x, dz = Math.sin(angle) * radius - d.z
      if (dx * dx + dz * dz < 4.8) { tooClose = true; break }
    }
    if (tooClose) continue
    furniture.push({ kind, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, scale, yaw, tilt, sink })
  }

  return {
    seed: s,
    ROOM,
    TABLE,
    CHAIR,
    spawnWorld: { x: 0, y: 0, z: -1.4, yaw: Math.PI },
    exitPush: { x: 0, z: 1 },
    exitCross: { dirX: 0, dirZ: 1, perpX: 1, perpZ: 0, cx: 0, cz: 99, half: 0.5, depth: 0.5, crossAt: 99 },
    copycatDoors,
    furniture,
    // game-time: 60 real-seconds = one in-game hour (1 s = 1 game minute)
    gameMinutesPerSecond: 1,
    sitMinutesRequired: 15,
    hourSeconds: 60,
    safeSanity: false,
  }
}

function smoothstep(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

export { generateLevel12 as generateLevel }
