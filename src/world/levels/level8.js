// Level 8 — "Cave Systems" (Backrooms Wikidot, CC BY-SA 3.0).
//
// A sprawling network of organic karst caves: cold, dark, and fraught with
// peril. The 9th Road runs through islands of stability from the entrance pool
// (Level 7's slot canyon) out to the exit at Level 9. This build is a tight,
// seeded cave maze of rock tunnels; the exit is a stairwell cut into the east
// wall of the far cell, leading down to Level 9.

import { mulberry32 } from './level0.js'

export const COLS = 12
export const ROWS = 12
export const CELL = 3.6
export const WALL_H = 3.4
export const HALF_T = 0.35 // rock wall half-thickness

const idx = (x, z) => z * COLS + x

export function generateLevel8(seed) {
  const rng = mulberry32(((seed >>> 0) ^ 0x8c08e7a9) >>> 0)

  const vWall = Array.from({ length: COLS + 1 }, () => new Array(ROWS).fill(true))
  const hWall = Array.from({ length: COLS }, () => new Array(ROWS + 1).fill(true))

  const openV = (x, z) => { vWall[x][z] = false }
  const openH = (x, z) => { hWall[x][z] = false }
  const carve = (x1, z1, x2, z2) => {
    const dx = x2 - x1, dz = z2 - z1
    if (dx === 1) openV(x1 + 1, z1)
    else if (dx === -1) openV(x1, z1)
    else if (dz === 1) openH(x1, z1 + 1)
    else if (dz === -1) openH(x1, z1)
  }
  const openDirs = (x, z) => {
    const out = []
    if (x > 0 && !vWall[x][z]) out.push({ dx: -1, dz: 0 })
    if (x < COLS - 1 && !vWall[x + 1][z]) out.push({ dx: 1, dz: 0 })
    if (z > 0 && !hWall[x][z]) out.push({ dx: 0, dz: -1 })
    if (z < ROWS - 1 && !hWall[x][z + 1]) out.push({ dx: 0, dz: 1 })
    return out
  }

  // recursive backtracker
  const visited = new Uint8Array(COLS * ROWS)
  const stack = [[0, 0]]
  visited[0] = 1
  while (stack.length) {
    const [cx, cz] = stack[stack.length - 1]
    const opts = []
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz
      if (nx < 0 || nz < 0 || nx >= COLS || nz >= ROWS) continue
      if (visited[idx(nx, nz)]) continue
      opts.push([nx, nz])
    }
    if (!opts.length) { stack.pop(); continue }
    const [nx, nz] = opts[Math.floor(rng() * opts.length)]
    carve(cx, cz, nx, nz)
    visited[idx(nx, nz)] = 1
    stack.push([nx, nz])
  }
  // light braiding for loops
  for (let i = 0; i < COLS * ROWS * 0.25; i++) {
    const x = Math.floor(rng() * COLS), z = Math.floor(rng() * ROWS)
    const walls = []
    if (x > 0 && vWall[x][z]) walls.push(['v', x, z])
    if (x + 1 < COLS && vWall[x + 1][z]) walls.push(['v', x + 1, z])
    if (z > 0 && hWall[x][z]) walls.push(['h', x, z])
    if (z + 1 < ROWS && hWall[x][z + 1]) walls.push(['h', x, z + 1])
    if (!walls.length) continue
    const w = walls[Math.floor(rng() * walls.length)]
    if (w[0] === 'v') vWall[w[1]][w[2]] = false
    else hWall[w[1]][w[2]] = false
  }

  const spawnCell = { x: 0, z: 0 }
  const exitCell = { x: COLS - 1, z: ROWS - 1 }

  const spawnDirs = openDirs(spawnCell.x, spawnCell.z)
  let spawnDir = spawnDirs[0] || { dx: 1, dz: 0 }
  if (spawnDirs.length > 1) spawnDir = spawnDirs[Math.floor(rng() * spawnDirs.length)]
  const spawnYaw = spawnDir.dx === 1 ? -Math.PI / 2
    : spawnDir.dx === -1 ? Math.PI / 2
      : spawnDir.dz === 1 ? Math.PI : 0
  const spawn = { x: (spawnCell.x + 0.5) * CELL, z: (spawnCell.z + 0.5) * CELL }
  const spawnWorld = { x: spawn.x, z: spawn.z, yaw: spawnYaw }

  const exitZ = (exitCell.z + 0.5) * CELL
  const exitFaceX = COLS * CELL - HALF_T
  const exitCross = {
    dirX: 1, dirZ: 0, perpX: 0, perpZ: 1,
    cx: exitFaceX - 2.3, cz: exitZ, half: 1.2, depth: 2.3, crossAt: 1.55
  }
  const exitPush = { x: 1, z: 0 }

  const cellCenter = (c) => ({ x: (c.x + 0.5) * CELL, z: (c.z + 0.5) * CELL })

  return {
    seed, COLS, ROWS, CELL, WALL_H, HALF_T,
    W: COLS, H: ROWS,
    vWall, hWall, openDirs,
    spawn, spawnWorld, spawnCell,
    exitCell, exitZ, exitFaceX, exitCross, exitPush,
    cellCenter
  }
}

export { generateLevel8 as generateLevel }