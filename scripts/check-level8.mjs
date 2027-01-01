// Level 8 contract check — `node scripts/check-level8.mjs`.
//
// The things the smoke test cannot see: that you surface in the lake, that the
// 9th Road is walkable end to end through the real PlayerController (no
// collider crosses the road, no chamber ring seals a tunnel mouth), that the
// markers really are ~50 m apart and on the road, that every spine chamber is
// reached, that the exit crossing at the mouth fires, that the safe fires are
// safe, that the temple hill is a walkable platform, and that the level's
// hazards report themselves in `world.near`.

globalThis.document = {
  createElement: () => ({
    width: 8, height: 8, style: {},
    getContext: () => new Proxy({}, {
      get: (t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient')
        ? () => ({ addColorStop() {} })
        : (k === 'measureText' ? () => ({ width: 10 }) : () => {})
    }),
    toDataURL: () => 'data:,'
  }),
  createElementNS: () => ({ style: {}, setAttribute() {}, appendChild() {} })
}

const THREE = await import('three')
const { makeTextures } = await import('../src/world/textures.js')
const { LevelManager } = await import('../src/world/LevelManager.js')
const { PlayerController } = await import('../src/player/PlayerController.js')

const tex = makeTextures()
const manager = new LevelManager(7)
manager.setTextures(tex)
const world = manager.useLevel('level8')
const level = manager.data
const GL = await import('../src/world/levels/level8.js')

let fails = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${extra ? ' — ' + extra : ''}`)
  if (!ok) fails++
}

const R = 0.34
function blockedAt(x, z) {
  for (const c of world.colliders) {
    if (c.seg) {
      const s = c.seg
      const ex = s.bx - s.ax, ez = s.bz - s.az
      const l2 = ex * ex + ez * ez || 1
      const u = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / l2))
      const d = Math.hypot(x - s.ax - ex * u, z - s.az - ez * u)
      if (d < R + s.r - 0.02) return true
    } else if (x > c.minX - R + 0.02 && x < c.maxX + R - 0.02 && z > c.minZ - R + 0.02 && z < c.maxZ + R - 0.02) {
      return true
    }
  }
  return false
}

// ---------- 1. the arrival ----------
const sp = world.spawn
check('the level starts in the lake', world.inWater(sp.x, sp.z) === true, `spawn ${sp.x.toFixed(1)},${sp.z.toFixed(1)}`)
check('the spawn point is not inside a collider', !blockedAt(sp.x, sp.z))
check('the welcome sign exists and is readable', world.uses.some((m) => m.userData.use.signId === 'welcome'))

// ---------- 2. the 9th Road is walkable ----------
{
  const road = level.road
  let blocked = 0, firstBlocked = null
  let prev = road[0], acc = 0
  for (let i = 0; i < road.length; i++) {
    const p = road[i]
    const seg = Math.hypot(p[0] - prev[0], p[1] - prev[1])
    const steps = Math.max(1, Math.ceil(seg / 0.35))
    for (let s = 1; s <= steps; s++) {
      const x = prev[0] + (p[0] - prev[0]) * s / steps
      const z = prev[1] + (p[1] - prev[1]) * s / steps
      if (blockedAt(x, z)) { blocked++; if (!firstBlocked) firstBlocked = [x, z] }
    }
    acc += seg
    prev = p
  }
  check('the 9th Road is clear of colliders end to end', blocked === 0,
    `${blocked} blocked samples${firstBlocked ? ` (first at ${firstBlocked[0].toFixed(1)},${firstBlocked[1].toFixed(1)})` : ''}`)
  check('the road is ~250 m or more of walking', acc > 250, `${acc.toFixed(0)} m`)
}

// ---------- 3. every spine chamber is on the road ----------
{
  const visited = new Set()
  for (const p of level.road) visited.add(level.zoneAt(p[0], p[1]))
  const want = ['arrival', 'hyperlane', 'rottnest', 'movile', 'handyland', 'outpost', 'breakdown', 'gate']
  const missing = want.filter((w) => !visited.has(w))
  check('the road passes through every chamber', missing.length === 0, missing.join(',') || visited.size + ' zones seen')
  check('every chamber is reachable as a zone', level.chambers.length === 9,
    level.chambers.map((c) => c.id).join(' '))
  check('the Hive is off the road', !visited.has('hive'))
}

// ---------- 4. markers ----------
{
  const m = level.markers
  check('the 9th Road has marker plates', m.length >= 5, `${m.length} markers: #${m[0]?.num} … #${m[m.length - 1]?.num}`)
  let gapsOk = true
  for (let i = 1; i < m.length; i++) {
    const d = m[i].along - m[i - 1].along
    if (Math.abs(d - GL.ROAD_MARKER_EVERY) > 2) gapsOk = false
  }
  check('markers are about 50 m apart', gapsOk)
  const off = m.filter((k) => {
    let best = 1e9
    for (const p of level.road) best = Math.min(best, Math.hypot(p[0] - k.x, p[1] - k.z))
    return best > 2.5
  })
  check('every marker stands beside the road', off.length === 0, `${off.length} off-road`)
}

// ---------- 5. the way out ----------
{
  const ec = level.exitCross
  check('the exit crossing sits at the mouth', world.crossedExit(ec.cx + 1.0, ec.cz) === true)
  check('the road\u2019s last point is past the exit line', level.road[level.road.length - 1][0] > ec.cx + 1)
  check('and it is not crossed in the middle of the level', world.crossedExit(120, -4) === false)
  check('exit proximity fires near the mouth', world.exitProximity(ec.cx - 1, ec.cz) > 0.2)
}

// ---------- 6. safe ground ----------
{
  check('Outpost Hollow Nest is a safe haven', world.inSafe(160, 2) === true)
  check('the Amor Incrementum temple is safe ground', world.inSafe(36, -4) === true)
  check('the road through Handyland is not', world.inSafe(120, -4) === false)
  const h = world.groundAt(36, -4)
  check('the temple hill is a raised platform', h > 1.8 && h <= level.temple.height + 0.05, `ground ${h.toFixed(2)} m`)
  check('the hill edge is flat (no cliff)', world.groundAt(36 + level.temple.r, -4) < 0.05)
}

// ---------- 7. pickups are reachable ----------
{
  const bad = []
  for (const p of world.pickups) {
    if (blockedAt(p.x, p.z)) bad.push(`${p.type}@${p.x.toFixed(0)},${p.z.toFixed(0)}`)
  }
  check('no pickup is buried in a collider', bad.length === 0, bad.join(' '))
  const notes = world.pickups.filter((p) => p.type === 'note')
  check('the level carries its notes', notes.length >= 4, `${notes.length} notes`)
  const uniq = new Set(world.pickups.map((p) => p.x + ',' + p.z))
  check('pickups are distinct positions', uniq.size === world.pickups.length)
}

// ---------- 8. the hazards report themselves ----------
{
  const o = { flashlightOn: true, fwd: { x: 1, z: 0 }, camYaw: 0, playing: true }
  const run = (x, z, frames = 2, opts = o) => {
    for (let i = 0; i < frames; i++) world.update(1 / 60, i / 60, x, z, new THREE.Vector3(x, 1.6, z), opts)
    const n = world.near
    world.events.splice(0)
    return n
  }
  const lake = run(sp.x, sp.z)
  check('standing in the lake is wet and slows you', lake.wet === true && world.playerEffect.slow < 1)
  const gas = run(76, 4, 1400)
  check('New Movile gas builds while you linger', gas.gas > 16, `gas ${gas.gas.toFixed(1)} s`)
  check('gas raises the sanity drain', world.playerEffect.sanity > 0.4, `drain ${world.playerEffect.sanity.toFixed(2)}/s`)
  const grav = run(12, -18, 2)
  check('a gravity pocket tilts the camera', Math.abs(world.playerEffect.tilt) > 0.1, `tilt ${world.playerEffect.tilt.toFixed(2)} rad`)
  const hive = run(100, 46, 2)
  check('the Hive is its own zone', hive.zone === 'hive')
  const safe = run(160, 2, 2)
  check('the outpost fire holds sanity still', world.playerEffect.sanity === 0 && safe.inSafe === true)
  const off = run(-2, 0, 2, { ...o, flashlightOn: false })
  check('light matters: no flashlight costs more', world.playerEffect.sanity > 0.4, `drain ${world.playerEffect.sanity.toFixed(2)}/s`)
  void off
}

// ---------- 9. walk it with the real controller ----------
{
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 100)
  const controller = new PlayerController(camera, new THREE.Vector3(sp.x, 0, sp.z), sp.yaw)
  const road = level.road
  controller.pos.set(sp.x, 0, sp.z)
  let idx = 0, time = 0, stuck = 0
  const dt = 1 / 60
  const start = controller.pos.clone()
  while (time < 420 && idx < road.length) {
    const tx = road[idx][0], tz = road[idx][1]
    const dx = tx - controller.pos.x, dz = tz - controller.pos.z
    const d = Math.hypot(dx, dz)
    if (d < 2.2) { idx++; continue }
    controller.yaw = Math.atan2(-dx, -dz)
    controller.keys = new Set(['KeyW', 'ShiftLeft'])
    controller.update(dt, world.colliders, { groundAt: world.groundAt, staminaOk: true, slowFactor: 1 })
    time += dt
    if (idx > 2 && controller.pos.distanceTo(new THREE.Vector3(tx, 0, tz)) > 40) stuck++
    if (world.crossedExit(controller.pos.x, controller.pos.z)) break
  }
  const dist = Math.hypot(controller.pos.x - start.x, controller.pos.z - start.z)
  check('a walker following the markers gets out of the caves', world.crossedExit(controller.pos.x, controller.pos.z) === true,
    `reached ${controller.pos.x.toFixed(0)},${controller.pos.z.toFixed(0)} in ${time.toFixed(0)} s of walking, waypoint ${idx}/${road.length}`)
  check('and it only took a few minutes', time < 240, `${time.toFixed(0)} s`)
  check('the walker travelled the whole level', dist > 200, `${dist.toFixed(0)} m`)
}

// ---------- 10. the shape of the level ----------
{
  const spread = (arr) => Math.max(...arr) - Math.min(...arr)
  check('chambers are not all the same size', spread(level.chambers.map((c) => c.rx)) > 10)
  check('there is a loop off the road', level.tunnels.some((t) => t.id === 'loop'))
  check('every chamber has a zone name', level.chambers.every((c) => c.zone))
}

console.log(fails ? `\ncheck:l8: ${fails} failure(s)` : '\ncheck:l8: all good')
process.exit(fails ? 1 : 0)
