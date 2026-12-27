// Deep functional check for Level 7 beyond the generic smoke test:
// `node scripts/check-level7.mjs`.
//
// Verifies the things that make this level playable and that the smoke test
// cannot see: the entrance room's raised floor and its doorway hole, the water
// probe (surface height + depth), the swim physics through PlayerController,
// the breath bar and the sanity rule that hangs off it, both exits (the cave
// and the wooden door), every air pocket, the guide cable's knots, and that the
// mountain's colliders leave the slot canyon open.

globalThis.document = {
  createElement: () => ({ width: 8, height: 8, style: {}, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }), toDataURL: () => 'data:,' }),
  createElementNS: () => ({ style: {}, setAttribute() {}, appendChild() {} })
}
const THREE = await import('three')
const { makeTextures } = await import('../src/world/textures.js')
const { LevelManager } = await import('../src/world/LevelManager.js')
const { PlayerController } = await import('../src/player/PlayerController.js')
const { PlayerStats } = await import('../src/player/PlayerStats.js')

const tex = makeTextures()
const manager = new LevelManager(7)
manager.setTextures(tex)
const world = manager.useLevel('level7')
const level = manager.data

let fails = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${extra ? ' — ' + extra : ''}`)
  if (!ok) fails++
}

// ---------- 1. the two rooms ----------
const sp = level.spawnWorld
check('spawn stands on the Level 6 landing', Math.abs(world.groundAt(sp.x, sp.z, sp.y) - sp.y) < 0.01,
  `y=${sp.y.toFixed(2)} ground=${world.groundAt(sp.x, sp.z, sp.y).toFixed(2)}`)
check('the landing is a riser above the carpet', sp.y > level.ROOM.floorY + 0.5)
check('spawn is above the water', sp.y > 4 && sp.y < level.ROOM.ceilY)
const holeMid = { x: (level.ROOM.hole.x0 + level.ROOM.hole.x1) / 2, z: (level.ROOM.hole.z0 + level.ROOM.hole.z1) / 2 }
check('the doorway is a hole through the floor', world.groundAt(holeMid.x, holeMid.z, sp.y) === level.SEA_FLOOR_Y,
  `ground under the doorway = ${world.groundAt(holeMid.x, holeMid.z, sp.y)}`)
check('the room is a safe haven', world.inSafe(sp.x, sp.z) === true)
check('the entrance room is carved into the ceiling, not sitting on top of it',
  level.ROOM.floorY === level.CEIL_UNDER && level.CEIL_Y > level.ROOM.ceilY,
  `floor ${level.ROOM.floorY} / lid underside ${level.CEIL_UNDER} / lid top ${level.CEIL_Y} / room ceiling ${level.ROOM.ceilY}`)
check('the doorway is 4.5 m over the sea', Math.abs(level.ROOM.floorY - 4.5) < 0.01 &&
  world.groundAt(holeMid.x, holeMid.z, sp.y) === level.SEA_FLOOR_Y)

// ---------- 2. the water ----------
{
  const w = world.waterAt(0, -6, -3, 0)
  check('open ocean is water', w.inWater === true, JSON.stringify({ surface: +w.surfaceY.toFixed(2), floor: w.floorY }))
  const above = world.waterAt(0, -6, 6, 0)
  check('air over the ocean is not water', above.inWater === false)
  const isl = level.ISLANDS[0]
  const dry = world.waterAt(isl.x, isl.z, isl.top + 0.2, 0)
  check('an island shelf is dry land', dry.inWater === false, `top ${isl.top}`)
  // the surface follows the swell
  let min = 1e9, max = -1e9
  for (let i = 0; i < 400; i++) {
    const h = world.waveHeight(3, -9, i * 0.05)
    if (h < min) min = h; if (h > max) max = h
  }
  check('the surface heaves (swell amplitude > 0.2 m)', max - min > 0.2, `${(max - min).toFixed(2)} m peak-to-trough`)
}

// ---------- 3. swim physics through the real controller ----------
{
  const camera = new THREE.PerspectiveCamera()
  const controller = new PlayerController(camera, new THREE.Vector3(0, 0, -6), 0)
  const stats = new PlayerStats()
  let splashes = 0
  controller.onSplash = () => { splashes++ }
  const step = (dt, t, keys = []) => {
    controller.keys = new Set(keys)
    const water = world.waterAt(controller.pos.x, controller.pos.z, controller.pos.y, t)
    controller.update(dt, world.colliders, { groundAt: world.groundAt, water, staminaOk: true })
    stats.updateBreath(dt, {
      submerged: controller.submerged,
      depth: Math.max(0, controller.surfaceY - controller.pos.y),
      resting: !controller.submerged
    })
    return water
  }
  // drop in from above (the doorway is 4.5 m up): gravity until the water
  controller.pos.set(0, 4.2, -6)
  controller.velY = 0
  for (let i = 0; i < 260; i++) step(1 / 60, i / 60)
  check('falling in enters the water with a splash', splashes === 1 && controller.swimming, `splashes ${splashes}`)
  check('treading water keeps the eyes above the waterline', !controller.submerged,
    `eye ${(controller.pos.y + controller.eyeHeight).toFixed(2)} vs surface ${controller.surfaceY.toFixed(2)}`)

  // dive: hold the sprint key (the DIVE input) for three seconds
  const yStart = controller.pos.y
  for (let i = 0; i < 180; i++) step(1 / 60, 1.5 + i / 60, ['ShiftLeft'])
  check('holding DIVE sinks the player', controller.pos.y < yStart - 4,
    `${yStart.toFixed(1)} → ${controller.pos.y.toFixed(1)} m`)
  check('going under empties the breath bar', stats.breath < 95, `breath ${stats.breath.toFixed(1)}`)
  check('under water the eyes are submerged', controller.submerged)

  // rise: hold the jump key
  const yDeep = controller.pos.y
  for (let i = 0; i < 240; i++) step(1 / 60, 6 + i / 60, ['Space'])
  check('holding RISE brings the player back up', controller.pos.y > yDeep + 4,
    `${yDeep.toFixed(1)} → ${controller.pos.y.toFixed(1)} m`)
  check('the surface is a ceiling you cannot jump out of', controller.pos.y <= controller.surfaceY - 0.9 + 0.02,
    `y ${controller.pos.y.toFixed(2)} vs surface ${controller.surfaceY.toFixed(2)}`)

  // no dive input: buoyancy floats you back to the surface
  for (let i = 0; i < 120; i++) step(1 / 60, 10 + i / 60, ['ShiftLeft'])
  const sunk = controller.pos.y
  for (let i = 0; i < 600; i++) step(1 / 60, 20 + i / 60)
  check('letting go floats you back up', controller.pos.y > sunk + 0.3,
    `${sunk.toFixed(1)} → ${controller.pos.y.toFixed(1)} m`)
  for (let i = 0; i < 400; i++) step(1 / 60, 30 + i / 60)
  check('surfacing refills the breath bar', stats.breath > 90, `breath ${stats.breath.toFixed(1)}`)

  // out of air: the bar empties and stays empty under water
  controller.pos.set(0, -30, -6)
  controller.velY = 0
  stats.breath = 40
  let emptied = false
  for (let i = 0; i < 1400; i++) {
    step(1 / 60, 40 + i / 60, ['ShiftLeft'])
    if (stats.breath <= 0) emptied = true
  }
  check('a long dive empties the breath bar', emptied && stats.breath <= 0,
    `breath ${stats.breath.toFixed(1)} at ${(controller.surfaceY - controller.pos.y).toFixed(0)} m`)
  check('the breath bar only refills at the surface', stats.updateBreath(1 / 60, { submerged: true, depth: 30 }) === true)

  // the room floor: walking, not swimming
  controller.pos.set(sp.x, level.ROOM.floorY, sp.z)
  controller.velY = 0
  const roomWater = world.waterAt(controller.pos.x, controller.pos.z, controller.pos.y, 0)
  check('the entrance room is not water', roomWater.inWater === false)

  // walking through the doorway (not jumping across it) must fall into the
  // sea and stay there: no snap back up onto the room carpet when you drift
  // past the hole's edge while below the floor
  controller.pos.set(0, level.ROOM.floorY, 0.8)
  controller.velY = 0; controller.grounded = true; controller.yaw = 0
  controller.swimming = false
  let snapped = false
  for (let i = 0; i < 300; i++) {
    controller.keys = new Set(i > 5 ? ['KeyW'] : [])
    const w = world.waterAt(controller.pos.x, controller.pos.z, controller.pos.y, 40 + i / 60)
    controller.update(1 / 60, world.colliders, { groundAt: world.groundAt, water: w, staminaOk: true })
    if (i > 40 && controller.pos.y > level.ROOM.floorY - 0.5) snapped = true
  }
  check('walking into the doorway drops you into the sea (no teleport back to the room)',
    !snapped && controller.swimming && controller.pos.y < 0 && controller.pos.z < level.ROOM.z0,
    `y ${controller.pos.y.toFixed(2)} z ${controller.pos.z.toFixed(2)} swimming ${controller.swimming}`)

  // below the ceiling lid the room's walls do not exist: a diver can swim out
  // from under the room footprint
  controller.pos.set(0, -5, -1.5)
  controller.velY = 0; controller.swimming = true; controller.yaw = 0
  for (let i = 0; i < 240; i++) {
    controller.keys = new Set(['KeyW'])
    const w = world.waterAt(controller.pos.x, controller.pos.z, controller.pos.y, 60 + i / 60)
    controller.update(1 / 60, world.colliders, { groundAt: world.groundAt, water: w, staminaOk: true })
  }
  check('a diver under the room is not boxed in by the room walls',
    controller.pos.z < level.ROOM.z0 - 0.5, `z ${controller.pos.z.toFixed(2)}`)
}

// ---------- 4. the way down: guide cable + air pockets ----------
check('the guide cable is knotted (faint lights to follow)', (level.cableKnots || 0) > 12, `${level.cableKnots} knots`)
const airUses = world.uses.map((m) => m.userData.use).filter((r) => r && r.kind === 'air')
check('every air pocket has a use volume', airUses.length === level.airPockets.length, `${airUses.length} pockets`)
{
  world.events.length = 0
  for (const rec of airUses) world.interact(rec)
  const airs = world.events.filter((e) => e.type === 'air').length
  check('an air pocket fires its event', airs === airUses.length, `${airs} events`)
}

// ---------- 5. both exits ----------
check('the cave is Level 8 from below the Midnight line',
  world.crossedExit(0, -60, -50) === 'level8')
check('the cave refuses you at the surface', !world.crossedExit(0, -60, -2))
check('the cave refuses you outside the slot', !world.crossedExit(0, -20, -50))
check('the wooden door in the platform floor is Level 9',
  world.crossedExit(level.PIPES.x, level.PIPES.z, level.PIPES.platformY - 0.1) === 'level9')
check('the platform does not hand you Level 9 from up at 20 m',
  !world.crossedExit(level.PIPES.x, level.PIPES.z, -20))
{
  world.events.length = 0
  const doorRec = world.uses.map((m) => m.userData.use).find((r) => r && r.kind === 'exit9')
  world.interact(doorRec)
  check('the wooden door fires its use event', world.events.some((e) => e.type === 'exit9'))
  world.events.length = 0
  const climb = world.uses.map((m) => m.userData.use).find((r) => r && r.kind === 'climb')
  world.interact(climb)
  check('the rope ladder fires its climb event', world.events.some((e) => e.type === 'climb'))
}

// ---------- 6. the mountain's slot canyon is open ----------
function blockers(x, z) {
  return world.colliders.filter((c) => c.minX !== undefined &&
    x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4)
}
check('the slot canyon is swimmable (no collider in it)', blockers(0, -60).length === 0)
check('the mountain wall beside the slot is solid', blockers(8, -60).length > 0)
check('the rock behind the cave is solid', blockers(0, -70).length > 0)

// ---------- 7. the per-frame pass at depth, and the entities ----------
{
  const cam = new THREE.PerspectiveCamera()
  let thrown = ''
  try {
    // walk the descent: surface, spire A, spire B, spire C, the cave, the pipes
    const path = [
      [0.9, 0.2, -1.7], [0.6, -9.5, -16.6], [0.2, -24.5, -33.4],
      [-0.6, -38.5, -45.8], [0, -47, -60], [level.PIPES.x, -38, level.PIPES.z],
      [level.PIPES.x, -77, level.PIPES.z], [level.ISLANDS[0].x, 2.2, level.ISLANDS[0].z]
    ]
    let f = 0
    for (const [x, y, z] of path) {
      for (let i = 0; i < 120; i++) {
        const t = f++ / 60
        cam.position.set(x, y, z)
        world.update(1 / 60, t, x, z, cam.position, {
          playing: true, flashlightOn: i > 60, moving: i % 2 === 0, crouching: false,
          playerY: y, playerTop: y + 1.62
        })
        world.litNear(x, z)
        world.nearestOnFixture(x, z)
        world.exitProximity(x, z)
        world.events.splice(0)
      }
    }
  } catch (e) {
    thrown = e.message
  }
  check('300+ frames along the descent without a throw', !thrown, thrown)
  check('near-state reports the dive (depth/zone/breath data live)',
    typeof world.near.zone === 'string' && typeof world.near.eyeDepth === 'number')
  check('both entities are in the scene', !!world.tinyGroup && !!world.thingGroup)
  check('the entities never leave their zones for the surface',
    world.tinyGroup.position.y < -1 && world.thingGroup.position.y < -40,
    `tiny ${world.tinyGroup.position.y.toFixed(1)}, thing ${world.thingGroup.position.y.toFixed(1)}`)
}

// ---------- 8. draw-time material contract ----------
// This is the check that would have caught the bug that shipped: the room's
// wall material held `tex.l7Room` (the whole {map} set) in its `map` slot
// instead of `tex.l7Room.map`. Nothing throws at build time — three throws
// while DRAWING, in refreshMaterialUniforms() ->
// uniform.value.copy(map.matrix), because a plain object has no .matrix. One
// exception inside renderer.render() and the canvas freezes on its last
// image, which is exactly "the level is frozen as soon as you enter it".
{
  const SLOTS = [
    'map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
    'alphaMap', 'aoMap', 'lightMap', 'specularMap', 'specularColorMap',
    'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap',
    'sheenColorMap', 'sheenRoughnessMap', 'iridescenceMap',
    'iridescenceThicknessMap', 'transmissionMap', 'thicknessMap',
    'anisotropyMap', 'displacementMap', 'envMap', 'gradientMap'
  ]
  const bad = []
  const transform = new THREE.Matrix3()
  world.group.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
    for (const m of mats) {
      if (!m) continue
      for (const k of SLOTS) {
        const v = m[k]
        if (v === undefined || v === null) continue
        if (v.isTexture !== true) { bad.push(`${m.type}.${k} is ${v.constructor ? v.constructor.name : typeof v}`); continue }
        try { transform.copy(v.matrix) } catch (e) { bad.push(`${m.type}.${k}: ${e.message}`) }
      }
    }
  })
  check('every texture slot survives the draw-time matrix refresh', bad.length === 0, bad.join('; '))
}

// the one custom material: its uniforms have to be the types the GLSL declares
{
  const mat = world.water && world.water.material
  const u = mat && mat.uniforms
  check('the sea is the custom surface shader', !!(mat && mat.isShaderMaterial), mat && mat.type)
  check('the sea\'s wave arrays are vec4[5] + float[5]',
    !!u && u.uWaveA.value.length === 5 && u.uWaveA.value.every((v) => v.isVector4) &&
    u.uWaveW.value.length === 5 && u.uWaveW.value.every(Number.isFinite))
  check('the sea\'s colour uniforms are Colors',
    !!u && ['uDeep', 'uShallow', 'uCeil', 'uUnder'].every((k) => u[k].value.isColor) &&
    u.uLightDir.value.isVector3 && Number.isFinite(u.uAmp.value) && Number.isFinite(u.uOpacity.value))
  check('the sea draws both sides, fogged, with no alpha',
    mat.side === THREE.DoubleSide && mat.fog === true && mat.transparent === false)
}

// ---------- 9. the depth-driven lighting targets ----------
check('zone names match the wiki', level.zoneAt(-5).name === 'THE DAYLIGHT ZONE' &&
  level.zoneAt(-30).name === 'THE TWILIGHT ZONE' &&
  level.zoneAt(-60).name === 'THE MIDNIGHT ZONE' &&
  level.zoneAt(-100).name === 'THE ABYSS')

world.dispose()
console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL LEVEL 7 CHECKS PASSED')
process.exit(fails ? 1 : 0)
