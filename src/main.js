import * as THREE from 'three'
import './style.css'
import { makeTextures } from './world/textures.js'
import { LevelManager } from './world/LevelManager.js'
import { PlayerController } from './player/PlayerController.js'
import { PCControls } from './player/PCControls.js'
import { MobileControls } from './player/MobileControls.js'
import { PlayerStats } from './player/PlayerStats.js'
import { AudioEngine } from './audio/AudioEngine.js'
import { Hotbar } from './inventory/HotbarUI.js'
import { ITEM_DEFS, NOTE_TEXTS } from './inventory/ItemRegistry.js'
import { InteractionSystem } from './inventory/InteractionSystem.js'
import { silenceMesh } from './world/props/propBuilders.js'
import { BeamShader } from './shaders/volumetricLight.js'
import { createComposer } from './postprocessing/composer.js'
import { getSettings, setSetting, resetSettings, onSettingsChange } from './ui/Settings.js'
import { initKeybindSettings } from './ui/KeybindSettings.js'
import { LEVEL_COPY, DEFAULT_LEVEL_ID } from './ui/levelCatalog.js'
import { initLevelSelect } from './ui/LevelSelect.js'
import { installDiagnostics, noteError, beat, DIAG_MODE, SAFE_MODE, NOWATER_MODE } from './ui/Diagnostics.js'
import { formatKey } from './ui/Keybinds.js'
import menuSongUrl from './audio/menu.mp3'
import level5SongUrl from './audio/level_5_hotel_song.mp3'

// ============================ seed / state ============================
const params = new URLSearchParams(location.search)
let seed = parseInt(params.get('seed') || '', 10)
if (!Number.isFinite(seed)) {
  seed = (Math.random() * 1e9) | 0
  history.replaceState(null, '', `${location.pathname}?seed=${seed}`)
}
document.getElementById('seedLabel').textContent = `SEED #${seed}`

const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0
if (isTouch) document.body.classList.add('touch')

const $ = (id) => document.getElementById(id)
const randSeed = () => (Math.random() * 1e9) | 0

// ============================ renderer ============================
const container = $('game')
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 1.75))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.0
renderer.outputColorSpace = THREE.SRGBColorSpace
container.appendChild(renderer.domElement)
const canvas = renderer.domElement

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x77602f)
scene.fog = new THREE.FogExp2(0x86703d, 0.036)

const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 140)
camera.rotation.order = 'YXZ'
scene.add(camera)

// image-based ambience: tiny custom PMREM room (warm ceiling glow strips)
{
  const envScene = new THREE.Scene()
  const grad = []
  const geo = new THREE.SphereGeometry(10, 24, 16)
  const posA = geo.attributes.position
  const cols = new Float32Array(posA.count * 3)
  const top = new THREE.Color(0xffe6a8), mid = new THREE.Color(0x8a6f34), bot = new THREE.Color(0x2e2108)
  const tc = new THREE.Color()
  for (let i = 0; i < posA.count; i++) {
    const y = posA.getY(i) / 10
    if (y > 0) tc.lerpColors(mid, top, y * y); else tc.lerpColors(mid, bot, -y)
    cols[i * 3] = tc.r; cols[i * 3 + 1] = tc.g; cols[i * 3 + 2] = tc.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  envScene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })))
  for (let i = 0; i < 3; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 3.8, 2.2) }))
    strip.rotation.x = Math.PI / 2
    strip.position.set(-4 + i * 4, 9.4, (i - 1) * 3)
    envScene.add(strip)
  }
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(envScene, 0.05).texture
  pmrem.dispose()
}

// ============================ lights (global) ============================
const hemi = new THREE.HemisphereLight(0xfff0c0, 0x6b5527, 0.22)
const amb = new THREE.AmbientLight(0x66552a, 0.05)
scene.add(hemi); scene.add(amb)
// soft overhead shadow caster that follows the player (cheap fake of
// many real shadow lights; flashlight below adds a second shadow map)
const overheadShadow = new THREE.SpotLight(0xffe2ae, 9, 10, 0.95, 1.0, 1.5)
overheadShadow.castShadow = true
overheadShadow.shadow.mapSize.set(1024, 1024)
overheadShadow.shadow.camera.near = 0.3
overheadShadow.shadow.camera.far = 9
overheadShadow.shadow.bias = -0.0005
overheadShadow.shadow.normalBias = 0.03
scene.add(overheadShadow); scene.add(overheadShadow.target)

// ============================ world ============================
const levelManager = new LevelManager(seed)
const tex = makeTextures()
levelManager.setTextures(tex)
let levelName = 'level0'
let level = null, world = null
const spawnPos = new THREE.Vector3(0, 0, 0)
const controller = new PlayerController(camera, spawnPos, 0)
// headless-test hook: expose the live player transform with ?debugpos
if (new URLSearchParams(location.search).has('debugpos')) {
  window.__game = () => ({ x: controller.pos.x, z: controller.pos.z, yaw: controller.yaw, pitch: controller.pitch, level: levelName, state: game.state })
  window.__tp = (x, z, yaw = controller.yaw) => { controller.pos.x = x; controller.pos.z = z; controller.yaw = yaw }
  window.__stats = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs.length })
  // hand yourself an item (flashlight for a lighting check, notes to read them)
  window.__give = (id, n = 1) => {
    hotbar.add(id, n)
    const i = hotbar.slots.findIndex((s) => s && s.id === id)
    if (i >= 0) hotbar.select(i)
    hotbar.refresh()
    return hotbar.slots.filter(Boolean).map((s) => s.id + '×' + s.count)
  }
  window.__light = (on = true) => { game.flashlightOn = !!on; return game.flashlightOn }
}
const audio = new AudioEngine()
audio.setMasterVolume(getSettings().volume)
const stats = new PlayerStats()

function applyLevelMood(name) {
  // Level 6 is the one truly lightless level: kill even the global image-based
  // ambience (warm PMREM strips) so zero lights really renders black.
     scene.environmentIntensity = name === 'level6' ? 0 : name === 'level7' ? 0.22 : name === 'level8' ? 0.12 : name === 'level12' ? 0.55 : 1
  // deep-dark moods: unlit stretches read near-black until the flashlight
  // sweeps them; pools of tube light carry the contrast
  if (name === 'level1') {
    scene.background.set(0x111513)
    scene.fog.color.set(0x171c1a); scene.fog.density = 0.045
    hemi.color.set(0x9fb4ac); hemi.groundColor.set(0x11150f); hemi.intensity = 0.012
    amb.color.set(0x2c3532); amb.intensity = 0.007
    overheadShadow.color.set(0xdfe8e2)
  } else if (name === 'level2') {
    scene.background.set(0x0d0c0a)
    scene.fog.color.set(0x14120e); scene.fog.density = 0.052
    hemi.color.set(0xa89f8c); hemi.groundColor.set(0x14110c); hemi.intensity = 0.012
    amb.color.set(0x332f28); amb.intensity = 0.007
    overheadShadow.color.set(0xe6e4d8)
  } else if (name === 'level3') {
    scene.background.set(0x0e0c0a)
    scene.fog.color.set(0x171310); scene.fog.density = 0.055
    hemi.color.set(0xb0a294); hemi.groundColor.set(0x16120e); hemi.intensity = 0.012
    amb.color.set(0x37302a); amb.intensity = 0.007
    overheadShadow.color.set(0xe8e2d2)
  } else if (name === 'level4') {
    scene.background.set(0x101214)
    scene.fog.color.set(0x454b47); scene.fog.density = 0.026
    hemi.color.set(0xbcc2bc); hemi.groundColor.set(0x2e302c); hemi.intensity = 0.03
    amb.color.set(0x50534e); amb.intensity = 0.01
    overheadShadow.color.set(0xf2f0e6)
  } else if (name === 'level154') {
    // black stone, near-zero ambient: you live by the flashlight and the bulbs
    scene.background.set(0x040404)
    scene.fog.color.set(0x050505); scene.fog.density = 0.055
    hemi.color.set(0x3a3a34); hemi.groundColor.set(0x0a0a08); hemi.intensity = 0.008
    amb.color.set(0x14140f); amb.intensity = 0.004
    overheadShadow.color.set(0xd8d2c0)
  } else if (name === 'level69') {
    // an interstate in fog: a cold grey wash with no ambient worth the name,
    // and fog thick enough that the far lane is only a rumour
    scene.background.set(0x0a0d10)
    scene.fog.color.set(0x2b3136); scene.fog.density = 0.055
    hemi.color.set(0x93a5b2); hemi.groundColor.set(0x0c0f11); hemi.intensity = 0.018
    amb.color.set(0x28323a); amb.intensity = 0.006
    overheadShadow.color.set(0xcfdbe4)
  } else if (name === 'level9') {
    // a suburb at midnight: a cold green-black overcast, wet asphalt, and
    // nothing warm in the frame but the porch lights and the lamps that still
    // have power. The green is the trees and the old mercury lamps doing it.
    scene.background.set(0x05080a)
    scene.fog.color.set(0x16201f); scene.fog.density = 0.024
    hemi.color.set(0x94a894); hemi.groundColor.set(0x0b100c); hemi.intensity = 0.055
    amb.color.set(0x2c3a38); amb.intensity = 0.018
    overheadShadow.color.set(0xd8e6dc)
  } else if (name === 'level10') {
    // flat overcast daylight: no sun, no shadow direction worth the name, a
    // sky the colour of a tin roof and fog that never quite lifts
    scene.background.set(0xa9aea2)
    scene.fog.color.set(0xb3b8ab); scene.fog.density = 0.03
    hemi.color.set(0xe2e7d8); hemi.groundColor.set(0x6e6f56); hemi.intensity = 0.62
    amb.color.set(0xa8b0a2); amb.intensity = 0.26
    overheadShadow.color.set(0xf2f4ea)
  } else if (name === 'level11') {
    // quiet empty metropolis: bright hazy daylight — pale blue-grey zenith
    // sinking into a warm haze band, soft wash over the far avenues,
    // streetlamps still warm when they run
    scene.background.set(0xd8dbd2)
    scene.fog.color.set(0xc6cdc9); scene.fog.density = 0.011
    hemi.color.set(0xdde6ee); hemi.groundColor.set(0x565a58); hemi.intensity = 0.72
    amb.color.set(0x99a3ad); amb.intensity = 0.3
    overheadShadow.color.set(0xf4f7fa)
  } else if (name === 'level6') {
    // Lights Out: no ambient light exists in this level at all. The title
    // screen's single preview lamp is the only light that is ever here, and
    // it is disposed the moment play starts.
    scene.background.set(0x000000)
    scene.fog.color.set(0x000000); scene.fog.density = 0.07
    hemi.color.set(0x000000); hemi.groundColor.set(0x000000); hemi.intensity = 0
    amb.color.set(0x000000); amb.intensity = 0
    overheadShadow.color.set(0xcfe0ee)
  } else if (name === 'level7') {
    // an ocean under a concrete lid: a cold green-grey haze with no sun in it.
    // updateLevel7 re-tints all of this with depth, from the surface's dim
    // daylight down to the Midnight zone's total black.
    scene.background.set(0x24352f)
    scene.fog.color.set(0x24352f); scene.fog.density = 0.014
    hemi.color.set(0xa8bdb2); hemi.groundColor.set(0x14201d); hemi.intensity = 0.5
    amb.color.set(0x3a4c46); amb.intensity = 0.12
    overheadShadow.color.set(0xd4e6dc)
  } else if (name === 'level8') {
    // Cave Systems: no sun, no mains light. The fog is the rock going out of
    // sight, and the only light in the level is the flashlight, the glowing
    // bacteria in Hyperspace Lane, the fungi, the moss, the temple and the
    // outpost fire. Keep the ambient ice-cold and barely there.
    scene.background.set(0x070908)
    scene.fog.color.set(0x0c110e); scene.fog.density = 0.042
    hemi.color.set(0x7d9088); hemi.groundColor.set(0x080b09); hemi.intensity = 0.07
    amb.color.set(0x27332e); amb.intensity = 0.035
    overheadShadow.color.set(0xcfe0d4)
  } else if (name === 'level5') {
    // warm 1930s hotel: amber ambient, soft golden fog, lamplight everywhere
    scene.background.set(0x1a120a)
    scene.fog.color.set(0x2a1c10); scene.fog.density = 0.03
    hemi.color.set(0xd8b878); hemi.groundColor.set(0x2a1c10); hemi.intensity = 0.05
    amb.color.set(0x6a4e28); amb.intensity = 0.03
    overheadShadow.color.set(0xffe0b0)
  } else if (name === 'level12') {
    // Matrix: a showroom nobody built, lit like an operating room. The fog
    // out in the abyss is total white — anything past ~40 m simply isn't
    // there anymore.
    scene.background.set(0xeae8e4)
    scene.fog.color.set(0xe9e7e3); scene.fog.density = 0.048
    hemi.color.set(0xf6f4f0); hemi.groundColor.set(0xb9b7b2); hemi.intensity = 1.25
    amb.color.set(0xe4e2dd); amb.intensity = 0.6
    overheadShadow.color.set(0xf4f4ee)
  } else {
    scene.background.set(0x161006)
    scene.fog.color.set(0x241b0c); scene.fog.density = 0.05
    hemi.color.set(0xcfae55); hemi.groundColor.set(0x2a2210); hemi.intensity = 0.015
    amb.color.set(0x4a3d1c); amb.intensity = 0.005
    overheadShadow.color.set(0xffe2ae)
  }
}

// HUD copy (objective / toast / collapse) for every level now lives in the
// catalogue with the rest of the level data — imported at the top.
// where each level's exit leads (null: nothing built past it yet)
// Level 69 is a side level: it hangs off the unmarked door in Level 3, so
// Level 3's own way on is still the elevator, and the road ends in nothing yet.
const NEXT_LEVEL = { level0: 'level1', level1: 'level2', level2: 'level3', level3: 'level4', level4: 'level5', level5: 'level6', level6: 'level7', level7: 'level8', level8: 'level9', level9: 'level11', level10: 'level11', level11: null, level69: 'level11', level154: 'level1', level12: null }
const defaultObjective = () => LEVEL_COPY[levelName].objectiveAlt || LEVEL_COPY[levelName].objective

function activateLevel(name) {
  if (world) scene.remove(world.group) // LevelManager disposes it
  levelName = name
  world = levelManager.useLevel(name)
  level = levelManager.data
  scene.add(world.group)
  // tame IBL on standard materials (puddles keep strong reflections)
  world.group.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial) {
      if (o.material.envMapIntensity === undefined || o.material.envMapIntensity === 1) o.material.envMapIntensity = 0.03
    }
    if (o.isMesh && o.material && o.material.isMeshPhysicalMaterial) o.material.envMapIntensity = 0.5
  })
  applyLevelMood(name)
  // ?nowater — bisect tool for a freeze that only happens on a real GPU: keep
  // every object and every metre of the level, replace ONLY the one custom
  // shader in it (the sea) with three's own water-ish standard material.
  if (NOWATER_MODE && name === 'level7') {
    world.group.traverse((o) => {
      if (o.name === 'l7-sea' && o.material && o.material.isShaderMaterial) {
        o.material = new THREE.MeshStandardMaterial({
          color: 0x0d2a28, roughness: 0.22, metalness: 0.15,
          transparent: true, opacity: 0.92, side: THREE.DoubleSide
        })
      }
    })
  }
  const sp = level.spawnWorld
  spawnPos.set(sp.x, sp.y || 0, sp.z)
  controller.pos.copy(spawnPos)
  controller.velY = 0
  controller.grounded = true
  // water UI lives on the body: the DIVE button and the underwater tint are
  // only ever shown on Level 7
  stats.breath = 100
  document.body.classList.remove('in-water')
  $('waterTint').style.opacity = '0'
  $('waterTint').classList.remove('deep')
  audio.setUnderwater(0)
  controller.yaw = sp.yaw; controller.pitch = 0
  // A streamed level hands over a *live* array (Level 9 builds its world in
  // 36 m tiles around you, so its uses and pickups come and go while you play);
  // a fixed level keeps the old snapshot.
  let roots = world.interactionRoots
  if (!roots) {
    roots = world.pickups.map((p) => p.mesh)
    if (world.exitPlane) roots.push(world.exitPlane)
    if (world.uses) roots.push(...world.uses)
  }
  interaction.roots = roots
  interaction.canReach = world.canReach || null
  audio.setAmbience(name)
  game.levelRunTime = 0
  game.flickerSeen = false
  game.corridorFound = false
  game.smilerSeen = false
  game.clangTimer = 9
  game.exitHinted = false
  game.told = new Set()
  // Level 6 "Lights Out": no carried-in light works here, and its one preview
  // lamp exists ONLY while the title screen is showing this level. Entering
  // play disposes it (the ENTER handler calls menuLight.enter() for the 1 s
  // flicker-out first); coming back to the title re-enables a fresh one.
  if (name === 'level6') {
    game.flashlightOn = false
    if (game.state === 'title') world.menuLight?.enable?.()
    else world.menuLight?.disable?.()
  }
  if (game.state !== 'title') setObjective(LEVEL_COPY[name].objective)
}

// ============================ view models ============================
const vmGroup = new THREE.Group()
camera.add(vmGroup)
function vmThermos() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.037, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0xd8cfb8, metalness: 0.7, roughness: 0.35 }))
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.035, 0.035, 16), body.material)
  band.position.y = 0.095
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x8a3324, metalness: 0.3, roughness: 0.5 }))
  cap.position.y = 0.13
  g.add(body, band, cap)
  return g
}
function vmFlashlight() {
  const g = new THREE.Group()
  const dark = new THREE.MeshStandardMaterial({ color: 0x242428, metalness: 0.7, roughness: 0.4 })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.021, 0.13, 14), dark)
  body.rotation.x = Math.PI / 2
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.045, 14), dark)
  head.rotation.x = Math.PI / 2; head.position.z = -0.085
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffdf8a, emissiveIntensity: 0, roughness: 0.2 })
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), lensMat)
  lens.position.z = -0.109; lens.rotation.y = Math.PI
  g.add(body, head, lens)
  g.userData.lensMat = lensMat
  return g
}
function vmCamcorder() {
  const g = new THREE.Group()
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d1d20, metalness: 0.4, roughness: 0.55 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.085, 0.07), dark)
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.031, 0.04, 16), dark)
  lens.rotation.x = Math.PI / 2; lens.position.set(-0.045, 0.005, -0.05)
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0x88bbff, emissive: 0x2a4a88, emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.1 }))
  glass.position.set(-0.045, 0.005, -0.071); glass.rotation.y = Math.PI
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0a0f0a, emissive: 0x3d5c40, emissiveIntensity: 0.35, roughness: 0.3 })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.045), screenMat)
  screen.position.set(0.045, 0.008, -0.036); screen.rotation.y = Math.PI
  const tallyMat = new THREE.MeshBasicMaterial({ color: 0x330000 })
  const tally = new THREE.Mesh(new THREE.CircleGeometry(0.006, 8), tallyMat)
  tally.position.set(-0.045, 0.042, -0.036); tally.rotation.y = Math.PI
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.022), dark)
  handle.position.y = 0.055
  g.add(body, lens, glass, screen, handle, tally)
  g.userData.screenMat = screenMat; g.userData.tallyMat = tallyMat
  return g
}
function vmNote() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.22),
    new THREE.MeshStandardMaterial({ map: tex.paper, roughness: 0.95, side: THREE.DoubleSide }))
  return m
}
function vmEnergy() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xa8232a, roughness: 0.45, metalness: 0.25 }))
  return m
}
function vmBattery() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 14),
    new THREE.MeshStandardMaterial({ color: 0x2c2c30, metalness: 0.6, roughness: 0.4 }))
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.028, 14),
    new THREE.MeshStandardMaterial({ color: 0xe8c96a, metalness: 0.4, roughness: 0.5 }))
  band.position.y = 0.004
  g.add(body, band)
  return g
}
const VM_BUILDERS = {
  almond: () => vmThermos(), flashlight: () => vmFlashlight(), camcorder: () => vmCamcorder(),
  note: () => vmNote(), energy: () => vmEnergy(), battery: () => vmBattery(),
  silence: () => { const m = silenceMesh(); m.scale.setScalar(0.62); return m }
}
const vmModels = {}
for (const id of Object.keys(VM_BUILDERS)) {
  const m = VM_BUILDERS[id]()
  m.position.set(0.27, -0.27, -0.48)
  m.rotation.set(-0.35, 0.25, 0.12)
  if (id === 'note') { m.position.set(0.2, -0.2, -0.45); m.rotation.set(-0.5, 0.15, 0.1) }
  if (id === 'energy') m.rotation.set(-0.4, 0.5, 0.2)
  m.visible = false
  vmGroup.add(m)
  vmModels[id] = m
}
vmGroup.traverse((o) => { if (o.isMesh) o.castShadow = false })

// flashlight beam light (child of camera) + fake volumetric cone
const flashlight = new THREE.SpotLight(0xffeec4, 0, 30, 0.46, 0.5, 1.6)
flashlight.position.set(0.24, -0.18, 0.05)
flashlight.castShadow = true
flashlight.shadow.mapSize.set(1024, 1024)
flashlight.shadow.camera.near = 0.2; flashlight.shadow.camera.far = 30
flashlight.shadow.bias = -0.0004; flashlight.shadow.normalBias = 0.02
camera.add(flashlight)
flashlight.target.position.set(0.1, -0.1, -6)
camera.add(flashlight.target)
const beamMat = new THREE.ShaderMaterial({
  ...BeamShader,
  uniforms: THREE.UniformsUtils.clone(BeamShader.uniforms),
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
})
const beamGeo = new THREE.ConeGeometry(1.7, 8, 24, 1, true)
beamGeo.rotateX(-Math.PI / 2); beamGeo.translate(0, 0, -4)
const beam = new THREE.Mesh(beamGeo, beamMat)
beam.position.set(0.27, -0.26, -0.55)
beam.renderOrder = 8
beam.visible = false
camera.add(beam)

// ============================ post ============================
const { composer, bloom, bokeh, filmPass } = createComposer(renderer, scene, camera, { mobile: isTouch })
const filmU = filmPass.uniforms

// ============================ render settings (SETTINGS modal) ============================
// Graphics quality caps the device pixel ratio; the resolution-scale slider
// multiplies it. Bokeh (DOF) and shadows are dropped on LOW. The adaptive
// FPS governor further down still respects the user's scale.
function qualityPixelCap(q) {
  if (q === 'low') return 1.0
  if (q === 'high') return isTouch ? 1.5 : 1.75
  return isTouch ? 1.25 : 1.5 // med
}
function applyRenderSettings() {
  const s = getSettings()
  const pr = Math.max(0.5, Math.min(devicePixelRatio, qualityPixelCap(s.quality)) * s.resolutionScale)
  renderer.setPixelRatio(pr)
  renderer.shadowMap.enabled = s.quality !== 'low'
  if (bokeh) bokeh.enabled = s.quality !== 'low'
  bloom.strength = s.quality === 'low' ? 0.28 : 0.36
  onResize()
  // ?safe — the "is it the post-processing stack or the shadows?" build. Same
  // game, one forward pass: no bloom, no depth of field, no shadow maps, and
  // one device pixel per pixel. Used to bisect a freeze that only shows up on
  // a real GPU (see src/ui/Diagnostics.js).
  if (SAFE_MODE) {
    renderer.shadowMap.enabled = false
    renderer.setPixelRatio(1)
    if (bloom) bloom.enabled = false
    if (bokeh) bokeh.enabled = false
    onResize()
  }
}
applyRenderSettings()

// ============================ inventory / HUD ============================
const game = {
  state: 'title', // title | playing | reading | ending | soon
  flashlightOn: false, camcorderOn: false, vhsAmt: 0,
  runTime: 0, levelRunTime: 0, distance: 0, collapses: 0,
  manilaFound: false, exitHinted: false, hinted2min: false,
  cratesOpened: 0, flickerSeen: false, corridorFound: false, smilerSeen: false,
  clangTimer: 9, arriveFade: 0, blink: 0,
  holdToast: 0, told: new Set(), // one-off Level 2 warnings already given
  endTarget: null, endPush: null, // where the current exit leads, and which way
  notesRead: new Set(),
  afterimage: 0, glitchSpike: 0, glitchTimer: 8,
  endingT: 0, collapseT: -1, drinkT: -1,
  whisperTimer: 25, scratchTimer: 35, figureTimer: 40,
  figure: { active: false, gazeTime: 0, life: 0 },
  nearestFlickerDist: 999, nearestInfo: null, infoTimer: 0,
  qualityStep: 0, fpsTimer: 0, fpsAcc: 0, fpsFrames: 0
}

const hotbar = new Hotbar($('hotbar'), (i, cur) => {
  if (cur) showItemName(ITEM_DEFS[cur.id].name)
  refreshVM()
})
hotbar.batteryGetter = () => stats.battery
function refreshVM() {
  const id = hotbar.currentId()
  for (const k of Object.keys(vmModels)) vmModels[k].visible = (k === id && game.state === 'playing')
  vmGroup.visible = game.state !== 'reading'
  $('batteryRow').classList.toggle('hidden', !hotbar.has('flashlight'))
}
let itemNameTimer = null
// The freeze reporter. Installed once, before the first frame; it only draws
// anything after something has actually gone wrong (see ui/Diagnostics.js).
installDiagnostics({
  canvas,
  renderer,
  level: () => levelName,
  state: () => game.state
})
if (SAFE_MODE || NOWATER_MODE) {
  noteError('mode', `diagnostic build: ${SAFE_MODE ? 'safe (no bloom/DOF/shadows)' : ''}${SAFE_MODE && NOWATER_MODE ? ' + ' : ''}${NOWATER_MODE ? 'plain sea material' : ''}`)
}

function showItemName(text) {
  const el = $('itemName')
  el.textContent = text
  el.classList.remove('hidden')
  el.style.opacity = 1
  clearTimeout(itemNameTimer)
  itemNameTimer = setTimeout(() => {
    el.style.transition = 'opacity .5s'
    el.style.opacity = 0
    setTimeout(() => el.classList.add('hidden'), 550)
  }, 1300)
}
let toastTimer = null
function toast(text, ms = 2800) {
  const el = $('toast')
  el.textContent = text
  el.classList.remove('hidden')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms)
}
function setObjective(text) {
  const el = $('objective')
  if (el.textContent !== text) el.textContent = text
}

// ============================ interaction ============================
const interaction = new InteractionSystem({
  roots: [], camera,
  promptEl: $('interactPrompt'), glowEl: $('btnInteract'), isTouch
})
activateLevel('level0')

function takePickup(rec) {
  // Level 1 supply crates: pry open, roll loot, leave the shell
  if (rec.type === 'crate') {
    if (rec.opened) return
    rec.opened = true
    rec.taken = false
    rec.ring.visible = false
    audio.crateOpen()
    game.cratesOpened++
    const grabbed = []
    const want = (p) => Math.random() < p
    const give = (id, label) => {
      if (hotbar.add(id, 1)) { grabbed.push(label) } else if (id === 'flashlight') {
        stats.chargeBattery(0.5); grabbed.push('battery +50%')
      }
    }
    if (want(0.8)) give('almond', 'Almond Water')
    if (want(0.55)) give('energy', 'Energy Bar')
    if (want(0.45)) give('battery', 'Battery')
    if (want(hotbar.has('flashlight') ? 0.06 : 0.55)) give('flashlight', 'Flashlight')
    if (levelName === 'level2' && want(0.3)) give('silence', 'Liquid Silence')
    if (levelName === 'level3') { // the abundance anomaly — this level restocks itself
      if (want(0.65)) give('firesalt', 'Firesalt')
      if (want(0.25)) give('silence', 'Liquid Silence')
      if (want(0.3)) give('almond', 'Almond Water')
    }
    if (want(0.35)) {
      const ids = levelName === 'level3'
        ? ['l3-generator', 'l3-boiler', 'l3-assembly', 'l3-sanctum', 'l3-purpified', 'l3-hotspot', 'l3-hounds', 'l3-bars', 'l3-firesalt', 'cookbook']
        : levelName === 'level2'
          ? ['l2-circuits', 'l2-clump', 'l2-doors', 'l2-smilers', 'l2-tramway']
          : ['meg-crate', 'corridor-camp', 'pipes-hint', 'flicker-warning']
      const id = ids[(Math.random() * ids.length) | 0]
      hotbar.add('note', 1)
      grabbed.push('a note')
      setTimeout(() => openNote(id), 650)
    }
    toast(grabbed.length ? `Crate: ${grabbed.join(', ')}` : 'Crate: empty. It hums, disappointed.')
    refreshVM()
    return
  }
  rec.taken = true
  rec.mesh.visible = false
  rec.ring.visible = false
  if (rec.type === 'note') {
    audio.paper()
    hotbar.add('note', 1)
    openNote(rec.noteId || 'scrap1')
    return
  }
  let ok = true
  if (rec.type === 'flashlight' && hotbar.has('flashlight')) {
    stats.battery = Math.min(1, stats.battery + 0.5)
    toast('Spare flashlight → battery +50%')
  } else {
    ok = hotbar.add(rec.type, 1)
    if (ok && (rec.type === 'flashlight' || rec.type === 'camcorder')) {
      const slotIdx = hotbar.slots.findIndex((s) => s && s.id === rec.type)
      if (slotIdx >= 0) hotbar.select(slotIdx)
    }
  }
  if (!ok) { rec.taken = false; rec.mesh.visible = true; rec.ring.visible = true; toast('Hotbar full!'); return }
  audio.pickup()
  const useKeys = getSettings().keybinds.use.map(formatKey).join(' / ') || 'F'
  const names = { almond: 'Almond Water — Object 1', energy: 'Energy Bar', battery: 'Battery', flashlight: `Flashlight [${useKeys} to toggle]`, camcorder: `VHS Camcorder [${useKeys} to toggle]`, silence: `Liquid Silence — Object 17 [${useKeys} to pour]`, firesalt: `Firesalt — burn [${useKeys}]` }
  toast(`Picked up ${names[rec.type] || rec.type}`)
  if (rec.type === 'flashlight') setTimeout(() => {
    toast(`${useKeys} / RIGHT CLICK — toggle the flashlight. Batteries die. So does sanity.`, 3600)
  }, 2900)
  refreshVM()
}

function doInteract() {
  const t = interaction.targeted
  if (!t) return
  if (t.type === 'exit') startNoclip()
  else if (t.type === 'use') world.interact(t.rec)
  else if (t.type === 'pickup') takePickup(t.rec)
}

// ============================ item use ============================
function useItem() {
  if (game.state !== 'playing') return
  const id = hotbar.currentId()
  if (!id) return
  if (id === 'almond') {
    if (!hotbar.consume('almond')) return
    stats.sanity = Math.min(100, stats.sanity + 38)
    stats.stamina = 100
    audio.drink()
    game.drinkT = 0
    toast('Almond Water. Tastes like almonds and static. +Sanity')
  } else if (id === 'energy') {
    if (!hotbar.consume('energy')) return
    stats.stamina = Math.min(100, stats.stamina + 65)
    stats.sanity = Math.min(100, stats.sanity + 8)
    audio.eatBar()
    toast('Energy Bar. Cardboard, mostly. +Stamina')
  } else if (id === 'battery') {
    if (stats.battery >= 0.99) { toast('Flashlight battery already full'); return }
    if (!hotbar.consume('battery')) return
    stats.battery = Math.min(1, stats.battery + 0.55)
    audio.click()
    toast('Battery swapped. +Flashlight charge')
    hotbar.refresh()
  } else if (id === 'flashlight') {
    if (levelName === 'level6') {
      audio.click()
      toast('Level 6 eats light. The switch clicks, the bulb stays cold — put it away.', 3600)
      refreshVM()
      return
    }
    if (!game.flashlightOn && stats.battery <= 0.01) { toast('The flashlight is dead. It needs a battery.'); audio.click(); return }
    game.flashlightOn = !game.flashlightOn
    audio.click()
    if (levelName === 'level7') {
      // the one level where the beam is a weapon: the Thing cannot stand it
      toast(game.flashlightOn
        ? 'Flashlight on. Down here the beam is not a comfort — the Thing that keeps the Midnight zone folds away from light. It also tells anything hunting by ear exactly where you are.'
        : 'Flashlight off. The dark gets bigger — and whatever was sinking away from the beam stops sinking.', 4800)
    } else {
      toast(game.flashlightOn ? 'Flashlight on — the dark gets smaller.' : 'Flashlight off.')
    }
  } else if (id === 'camcorder') {
    game.camcorderOn = !game.camcorderOn
    audio.click()
    if (levelName === 'level12') {
      // lore: footage of Level 12 never survives — it comes out white (or
      // noise), the file name goes with it. uploads become an SMPTE test
      // card with no colour in it.
      game.arriveFade = 0.9
      game.glitchSpike = 1
      toast('The camcorder clicks over. The playback is already up: pure white, edge to edge — and the file has no name.', 4600)
    } else {
      toast(game.camcorderOn ? 'Camcorder rolling. If something happens, at least it\'s on tape.' : 'Camcorder off.')
    }
  } else if (id === 'silence') {
    if (!world.pourSilence) { toast('Nothing on this level hunts by ear. Keep the lid on.'); return }
    if (!hotbar.consume('silence')) return
    world.pourSilence(controller.pos.x, controller.pos.z, 20)
    audio.hush(20)
    toast('Liquid Silence. The room goes deaf. So does whatever is in it.', 3600)
  } else if (id === 'firesalt') {
    if (!hotbar.consume('firesalt')) return
    audio.firesalt()
    stats.sanity = Math.min(100, stats.sanity + 5)
    let scared = 0
    if (world.hounds) for (const h of world.hounds) {
      if (Math.hypot(h.x - controller.pos.x, h.z - controller.pos.z) < 15) {
        h.state = 'lurk'; h.path = []; h.lastKnown = null; h.lastStimT = -99; h.cooldown = 3; scared++
      }
    }
    toast(scared ? 'Firesalt blooms cold orange. The Hounds reconsider their evening.' : 'Firesalt burns cold and orange, briefly. It smells of struck matches and old pennies.', 3400)
  } else if (id === 'note') {
    audio.paper()
    openNote('manila')
  }
  refreshVM()
}

// ============================ notes ============================
function openNote(id) {
  const n = NOTE_TEXTS[id] || NOTE_TEXTS.intro
  $('noteTitle').textContent = n.title
  $('noteBody').textContent = n.body
  $('noteReader').classList.remove('hidden')
  game.notesRead.add(id)
  const wasPlaying = game.state === 'playing'
  game.state = 'reading'
  if (!isTouch && document.pointerLockElement) document.exitPointerLock()
  if (wasPlaying) refreshVM()
}
function closeNote() {
  $('noteReader').classList.add('hidden')
  if (game.state === 'reading') game.state = 'playing'
  refreshVM()
  if (!isTouch) pcControls.lockPointer()
}
$('noteClose').addEventListener('pointerdown', (e) => { e.preventDefault(); closeNote() })
// Tapping/clicking the dimmed backdrop around the paper also closes it —
// an always-available exit on touch screens where the button might be
// below the fold on short viewports.
$('noteReader').addEventListener('pointerdown', (e) => {
  if (e.target && e.target.id === 'noteReader') closeNote()
})

// ============================ input (PC + touch) ============================
const pcControls = new PCControls({
  canvas, controller, isTouch,
  getState: () => game.state,
  onUse: () => useItem(),
  onInteract: () => doInteract(),
  onCloseNote: () => closeNote(),
  onSelectDigit: (n) => hotbar.select(n - 1),
  onCycle: (dir) => hotbar.cycle(dir),
  sens: () => getSettings().sensitivity
})
const mobileControls = new MobileControls(controller, {
  onUse: () => useItem(),
  onInteract: () => doInteract(),
  getState: () => game.state,
  sens: () => getSettings().sensitivity
})
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas
  if (locked) { $('pauseOverlay').classList.add('hidden'); return }
  if (game.state === 'playing' && !isTouch) $('pauseOverlay').classList.remove('hidden')
})

// ============================ game flow ============================
// The level picker owns the START panel: search, survival-class filter, the
// scrolling level list and the dossier of whatever is selected. It renders
// itself from src/ui/levelCatalog.js; picking a level swaps the live world
// behind the menu exactly like the old LEVEL 0…154 buttons did.
let pickedLevel = DEFAULT_LEVEL_ID
initLevelSelect({
  initial: pickedLevel,
  // 'pick' = the player tapped a row → swap the world behind the menu now;
  // 'sync' = the search/class filter moved the selection → just remember it,
  // the world is rebuilt on ENTER (no churn while typing).
  onSelect: (name, reason) => {
    pickedLevel = name
    if (reason === 'pick' && game.state === 'title') activateLevel(name)
  },
  // Enter anywhere in the picker opens the level (see startFromTitle)
  onEnter: () => startFromTitle()
})

// One way in, whoever asked: the ENTER button, the Enter key, or ENTER typed
// into the level picker. The whole hand-over runs guarded — a throw in here
// used to leave the title screen up (the game "did not start") with nothing
// said about it — and a failure still drops into the level rather than
// stranding the player on a dead title screen.
function startFromTitle() {
  if (game.state !== 'title') return
  if (document.querySelector('.modal:not(.hidden)')) return // SETTINGS / CONTROLS take Enter first
  try {
    enterLevel()
  } catch (err) {
    noteError('enter', err)
    $('titleScreen').classList.add('hidden')
    $('hud').classList.remove('hidden')
    game.state = 'playing'
  }
}
$('enterBtn').addEventListener('click', startFromTitle)
// The key itself: after a row is clicked the focus sits on that row (or in the
// search box), so relying on the button meant a player who pressed Enter after
// choosing a level got nothing at all. The picker's own Enter handling calls
// startFromTitle too; this listener covers the case where nothing is focused.
addEventListener('keydown', (e) => {
  if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return
  if (e.repeat || e.defaultPrevented) return
  const t = e.target
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
  if (game.state !== 'title') return
  e.preventDefault()
  startFromTitle()
})
function enterLevel() {
  audio.init()
  fadeOutMenuSong() // the menu song gives way to the level's own ambience
  $('titleScreen').classList.add('hidden')
  $('hud').classList.remove('hidden')
  if (isTouch) mobileControls.show()
  game.state = 'playing'
  if (levelName !== pickedLevel) activateLevel(pickedLevel)
  // Level 6: the preview lamp chases five or six times over exactly one
  // second, then removes itself — the level is pitch black from then on.
  if (levelName === 'level6') world.menuLight?.enter?.()
  setObjective(LEVEL_COPY[levelName].objective)
  toast(LEVEL_COPY[levelName].toast, 4200)
  refreshVM()
  if (!isTouch) pcControls.lockPointer()
}
$('resumeBtn').addEventListener('click', () => pcControls.lockPointer())
$('newSeedBtn').addEventListener('click', () => { location.search = `?seed=${randSeed()}` })
$('restartBtn').addEventListener('click', () => { location.search = `?seed=${randSeed()}` })
$('restartBtnPause').addEventListener('click', () => { location.search = `?seed=${randSeed()}` })
$('menuBtn').addEventListener('click', () => { location.search = `?seed=${seed}` })

// ============================ main menu (Liminal / VHS) ============================
const titleScreen = $('titleScreen')
const mainNav = $('mainNav')
const startPanel = $('startPanel')
const settingsModal = $('settingsModal')
const aboutModal = $('aboutModal')
const changelogModal = $('changelogModal')
const menuModals = { settings: settingsModal, about: aboutModal, changelog: changelogModal }
const keybindSettings = initKeybindSettings({ settingsModal, isTouch })

function openStartPanel() {
  startPanel.classList.remove('hidden')
  startPanel.setAttribute('aria-hidden', 'false')
  mainNav.classList.add('dim')
  titleScreen.classList.add('panel-open') // fades the brand out from under it
}
function closeStartPanel() {
  startPanel.classList.add('hidden')
  startPanel.setAttribute('aria-hidden', 'true')
  mainNav.classList.remove('dim')
  titleScreen.classList.remove('panel-open')
}
$('navStart').addEventListener('click', () => {
  if (startPanel.classList.contains('hidden')) openStartPanel(); else closeStartPanel()
})
$('startClose').addEventListener('click', closeStartPanel)

// modals fade/scale in via the .open class (see style.css)
function openModal(el) { el.classList.remove('hidden'); requestAnimationFrame(() => el.classList.add('open')) }
function closeModal(el) {
  if (el === settingsModal) keybindSettings.cancel()
  el.classList.remove('open')
  setTimeout(() => el.classList.add('hidden'), 300)
}
$('navSettings').addEventListener('click', () => { closeStartPanel(); openModal(settingsModal) })
$('navChangelog').addEventListener('click', () => { closeStartPanel(); openModal(changelogModal) })
$('navAbout').addEventListener('click', () => { closeStartPanel(); openModal(aboutModal) })
for (const btn of document.querySelectorAll('.modalClose')) {
  btn.addEventListener('click', () => {
    const modal = menuModals[btn.getAttribute('data-close')]
    if (modal) closeModal(modal)
  })
}
// clicking the dim backdrop (not the card) closes the modal
for (const m of Object.values(menuModals)) {
  m.addEventListener('pointerdown', (e) => { if (e.target === m) closeModal(m) })
}
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape') return
  // Escape inside a text field belongs to the field (the level search clears
  // itself first and only then lets the panel close)
  const t = e.target
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
  const openModalEl = Object.values(menuModals).find((modal) => modal.classList.contains('open'))
  if (openModalEl) closeModal(openModalEl)
  else if (!startPanel.classList.contains('hidden')) closeStartPanel()
})

// ---- settings controls ----
const qualitySeg = $('qualitySeg')
const volSlider = $('volSlider'), volVal = $('volVal')
const resSlider = $('resSlider'), resVal = $('resVal')
const sensSlider = $('sensSlider'), sensVal = $('sensVal')
const waveToggle = $('waveToggle'), waveHint = $('waveHint')

function syncSettingsUI() {
  const s = getSettings()
  if (waveToggle) waveToggle.checked = s.soundWaves
  if (waveHint) waveHint.textContent = s.volume <= 0 ? 'AUTO-ON AT 0% VOLUME' : 'VISUAL SOUND CUES'
  for (const b of qualitySeg.querySelectorAll('button')) b.classList.toggle('active', b.dataset.q === s.quality)
  volSlider.value = Math.round(s.volume * 100); volVal.textContent = `${Math.round(s.volume * 100)}%`
  resSlider.value = Math.round(s.resolutionScale * 100); resVal.textContent = `${Math.round(s.resolutionScale * 100)}%`
  sensSlider.value = Math.round(s.sensitivity * 100); sensVal.textContent = `${s.sensitivity.toFixed(1)}×`
  const interactKeys = s.keybinds.interact.map(formatKey).join(' / ') || 'E'
  $('noteClose').textContent = `✕  [${interactKeys}]`
}
qualitySeg.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-q]'); if (b) setSetting('quality', b.dataset.q)
})
volSlider.addEventListener('input', () => setSetting('volume', Number(volSlider.value) / 100))
resSlider.addEventListener('input', () => setSetting('resolutionScale', Number(resSlider.value) / 100))
sensSlider.addEventListener('input', () => setSetting('sensitivity', Number(sensSlider.value) / 100))
if (waveToggle) waveToggle.addEventListener('change', () => {
  setSetting('soundWaves', waveToggle.checked)
  // at volume 0 the store keeps soundWaves forced on (accessibility), so the
  // box must snap back even though the stored value did not change
  syncSettingsUI()
})
$('settingsReset').addEventListener('click', () => resetSettings())

// ---- menu song (title screen) ----
// Loops behind the menu, starting on the first user gesture (browsers block
// autoplay until then) and fading out smoothly when the game begins.
const MENU_MUSIC_VOL = 0.65 // music sits under the master volume
const menuSong = new Audio(menuSongUrl)
menuSong.loop = true
menuSong.volume = 0
let menuSongStarted = false
let menuSongGone = false
let menuSongFade = null

const menuSongTargetVol = () => getSettings().volume * MENU_MUSIC_VOL

function fadeMenuSong(to, dur) {
  if (menuSongFade) cancelAnimationFrame(menuSongFade)
  const from = menuSong.volume, start = performance.now()
  const step = (now) => {
    const k = Math.min(1, (now - start) / (dur * 1000))
    menuSong.volume = Math.max(0, Math.min(1, from + (to - from) * k))
    if (k < 1) menuSongFade = requestAnimationFrame(step)
    else menuSongFade = null
  }
  menuSongFade = requestAnimationFrame(step)
}

function startMenuSong() {
  if (menuSongStarted || menuSongGone) return
  const p = menuSong.play()
  if (p && p.then) {
    p.then(() => { menuSongStarted = true; fadeMenuSong(menuSongTargetVol(), 2.2) })
     .catch(() => { /* autoplay blocked — retry on the next gesture */ })
  } else {
    menuSongStarted = true
    fadeMenuSong(menuSongTargetVol(), 2.2)
  }
}

function fadeOutMenuSong() {
  menuSongGone = true
  if (menuSongFade) cancelAnimationFrame(menuSongFade)
  const from = menuSong.volume, start = performance.now(), dur = 1.6
  const step = (now) => {
    const k = Math.min(1, (now - start) / (dur * 1000))
    menuSong.volume = Math.max(0, from * (1 - k))
    if (k < 1) menuSongFade = requestAnimationFrame(step)
    else { menuSongFade = null; menuSong.pause() }
  }
  menuSongFade = requestAnimationFrame(step)
}

// start on the first interaction anywhere (satisfies the autoplay policy)
const firstGesture = () => { if (game.state === 'title') startMenuSong() }
addEventListener('pointerdown', firstGesture)
addEventListener('keydown', firstGesture)

// ----- Level 5 jazz: smooth jazz from the vintage turntables/speakers -----
// Not the menu song — this plays *inside* Level 5 (the lore's "smooth jazz
// plays quietly throughout the halls"), looping during gameplay and swelling
// as you near a turntable. A separate HTMLAudioElement so it never touches the
// menu track. Fades in on entering Level 5, out on leaving.
const LEVEL_MUSIC_VOL = 0.5
const level5Song = new Audio(level5SongUrl)
level5Song.loop = true
level5Song.volume = 0
let jazzOn = false        // is the loop meant to be playing right now?
let jazzGain = 0          // fade envelope 0..1 (animated)
let jazzFade = null
const jazzTargetVol = () => getSettings().volume * LEVEL_MUSIC_VOL

function fadeJazz(to, dur) {
  if (jazzFade) cancelAnimationFrame(jazzFade)
  const from = jazzGain, start = performance.now()
  const step = (now) => {
    const k = Math.min(1, (now - start) / (dur * 1000))
    jazzGain = Math.max(0, Math.min(1, from + (to - from) * k))
    if (k < 1) jazzFade = requestAnimationFrame(step)
    else jazzFade = null
  }
  jazzFade = requestAnimationFrame(step)
}

// called every frame: start/stop the loop by state, and swell it near speakers
function syncLevelMusic() {
  const want = game.state === 'playing' && levelName === 'level5'
  if (want && !jazzOn) {
    jazzOn = true
    if (level5Song.paused) { const p = level5Song.play(); if (p && p.catch) p.catch(() => {}) }
    fadeJazz(1, 2.0)
  } else if (!want && jazzOn) {
    jazzOn = false
    fadeJazz(0, 1.4)
    setTimeout(() => { if (!jazzOn) level5Song.pause() }, 1500)
  }
  if (jazzOn) {
    // pervasive jazz, louder beside a turntable (world.jazzProx 0..1)
    const prox = world && world.jazzProx !== undefined ? world.jazzProx : 0
    level5Song.volume = Math.max(0, Math.min(1, jazzGain * jazzTargetVol() * (0.55 + 0.45 * prox)))
  }
}

onSettingsChange((s, keys) => {
  if (keys.includes('volume')) {
    audio.setMasterVolume(s.volume)
    // sound waves are the accessibility fallback for a muted run: turning the
    // volume to zero switches them on (and locks them on while it is 0)
    if (s.volume <= 0 && !s.soundWaves) setSetting('soundWaves', true)
    if (menuSongStarted && !menuSongGone && game.state === 'title') fadeMenuSong(menuSongTargetVol(), 0.25)
  }
  if (keys.includes('quality') || keys.includes('resolutionScale')) applyRenderSettings()
  syncSettingsUI() // sensitivity is read live by the controls; keep the sliders in sync
})
syncSettingsUI()

// controller callbacks
controller.onFootstep = (intensity) => {
  audio.footstep(intensity, controller.crouchAmount > 0.4, levelName !== 'level0')
}
controller.onJump = () => {
  stats.spendStamina(7, 1.2)
  audio.footstep(0.5, false)
}
// Level 7: going into the water. The controller owns the physics, this is the
// sound of it (and a glitch tick on a heavy landing from the doorway).
controller.onSplash = (impact) => {
  audio.splash(0.55 + impact * 0.6, 0)
  game.glitchSpike = Math.max(game.glitchSpike, 0.12 + impact * 0.18)
}

// ============================ level exits ============================
// Levels 0 and 1 end in a noclip; Level 2's doors are only doors.
function startNoclip(target = NEXT_LEVEL[levelName], push = world.exitPush) {
  if (game.state === 'ending' || game.state === 'soon') return
  game.state = 'ending'
  game.endingT = 0
  game.endTarget = target
  game.endPush = push
  if (levelName === 'level2' || levelName === 'level3' || levelName === 'level4') audio.doorOpen(true)
  else audio.noclipFall()
  if (document.pointerLockElement) document.exitPointerLock()
  $('interactPrompt').classList.add('hidden')
}
// end of the built levels: what is past the exit of the level you just
// finished, for the COMING SOON overlay (one entry per level that can end)
const SOON_COPY = {
  level7: {
    kicker: 'THE CRACK IN THE MOUNTAIN NARROWS TO A ROOM-SHAPED DARK, AND THE LIGHT IN IT IS NOT YOURS.',
    sub: 'Level 8 — Cave Systems. The 9th Road is the only safe way through the dark.'
  },
  level69: {
    kicker: 'THE TUNNEL SWALLOWS THE HEADLIGHTS. SEVENTEEN HOURS OF IT. THE ROOF LIGHTS COME ON ONE AT A TIME.',
    sub: 'Level 11 — at the end of the service tunnel, where the fog finally gives out — is under construction'
  },
  level9: {
    kicker: 'THE GANTRY SAYS LEVEL 11 AND THE ROAD KEEPS GOING. THE LAMPS GO OUT ONE BY ONE BEHIND YOU.',
    sub: 'Level 11 — north under a LEVEL 11 gantry, on any street in the suburb — is under construction'
  },
  level10: {
    kicker: 'THE TRACK RUNS UNDER THE BOARD AND THE CROP CLOSES OVER IT. THE MIST PAST THE GATE IS NOT WEATHER.',
    sub: 'Level 11 — north up the dirt track, past the LEVEL 11 board, out of the pasture — is under construction'
  },
  level11: {
    kicker: 'THE BARRICADE OPENS ON AN UNMAPPED STREET. THE SPRAY PAINT STOPS AT THE KERB.',
    sub: 'Beyond Level 11 — past the barricaded avenue — is under construction'
  }
}
function showComingSoon() {
  game.state = 'soon'
  const sc = SOON_COPY[levelName]
  if (sc) { $('soonKicker').textContent = sc.kicker; $('soonSub').textContent = sc.sub }
  const mm = String(Math.floor(game.levelRunTime / 60)).padStart(2, '0')
  const ss = String(Math.floor(game.levelRunTime % 60)).padStart(2, '0')
  $('runStats').innerHTML = [
    [`${mm}:${ss}`, `TIME IN LEVEL ${levelName.replace('level', '')}`],
    [`${Math.round(game.distance)}m`, 'DISTANCE WALKED'],
    [`${Math.round(stats.sanity)}%`, 'SANITY REMAINING'],
    [`${game.cratesOpened}`, 'CRATES OPENED'],
    [`${game.notesRead.size}`, 'NOTES READ'],
    [`${game.collapses}`, 'SANITY COLLAPSES']
  ].map(([v, l]) => `<div class="rs"><b>${v}</b><span>${l}</span></div>`).join('')
  $('comingSoon').classList.remove('hidden')
  $('hud').classList.add('hidden')
  mobileControls.hide()
}

function arriveLevel(name) {
  activateLevel(name)
  game.state = 'playing'
  game.arriveFade = 1.15
  setObjective(LEVEL_COPY[name].objective)
  toast(LEVEL_COPY[name].toast, 5200)
  refreshVM()
  if (!isTouch) pcControls.lockPointer()
}

// ============================ Level 2 rules ============================
// The level reports what happened (world.events, world.playerEffect); what it
// costs you, says and sounds like is decided here.
const once = (key, text, ms = 4200) => { if (!game.told.has(key)) { game.told.add(key); toast(text, ms); return true } return false }
// Safe-class levels never let sanity tick down: no darkness, stillness,
// gaze or weather drain, and their scripted scares only spike the glitch /
// shove / sound — never the sanity bar. Level 1 is the one exception: while
// a Flickering has the halls dark it drains slowly (L1_FLICKER_DRAIN), even
// in the emergency-lit corridors.
const SAFE_SANITY_LEVELS = new Set(['level1', 'level4', 'level10', 'level11'])
const L1_FLICKER_DRAIN = 0.35
const hurtSanity = (n) => {
  if (SAFE_SANITY_LEVELS.has(levelName)) return
  stats.sanity = Math.max(0, stats.sanity - n)
}
function panTo(x, z) { // -1 left … 1 right of where the player is looking
  const dx = x - controller.pos.x, dz = z - controller.pos.z, d = Math.hypot(dx, dz) || 1
  return (dx * Math.cos(controller.yaw) - dz * Math.sin(controller.yaw)) / d
}
const LEVEL2_EVENTS = {
  locked(ev) { audio.doorRattle(); toast(ev.text, 2600); if (ev.strange) hurtSanity(3) },
  doorOpen(ev) {
    audio.doorOpen(false)
    if (ev.void) toast('The door opens on nothing. Not dark — nothing.', 3600)
  },
  back() { startNoclip('level1', { x: -level.back.nx, z: -level.back.nz }) },
  exitDead(ev) {
    audio.doorRattle()
    toast(`No power. ${ev.missing.length > 1 ? 'Breakers' : 'Breaker'} ${ev.missing.join(', ')} still down.`, 3600)
    game.told.add('exitSeen')
  },
  breaker(ev) {
    audio.breaker()
    game.glitchSpike = Math.max(game.glitchSpike, 0.35)
    game.holdToast = elapsed + 5 // what it wakes shouldn't talk over this
    toast(ev.left ? `Breaker ${ev.tag} is up. ${ev.left} to go. Everything heard that — LEAVE.` : 'All three circuits hold. Somewhere, something very heavy starts to lift.', 4600)
  },
  exitOpen(ev) { if (ev.dist < 40) audio.doorOpen(true) },
  sag() { audio.powerDown(); once('sag', 'The mains sag. Breathe. They come back. They usually come back.') },
  sagEnd() { audio.powerUp() },
  steam(ev) { audio.steam(Math.max(0, 1 - ev.dist / 16) ** 1.6, panTo(ev.x, ev.z), ev.dur) },
  skitter(ev) { audio.skitter(Math.max(0, 1 - ev.dist / 22) ** 1.4, panTo(ev.x, ev.z)) },
  clumpWake(ev) {
    if (ev.dist > 26) return
    audio.clumpWake()
    if (elapsed < game.holdToast) return
    if (!once('clump', 'Hands. Too many hands. RUN — then get quiet.')) toast('It heard you.', 1800)
  },
  clumpWindup(ev) { audio.skitter(1, panTo(ev.x, ev.z)) },
  clumpHit() {
    hurtSanity(28)
    stats.stamina = Math.max(stats.stamina, 45) // adrenaline: enough to break away
    game.glitchSpike = 1.3
    audio.sting()
    toast('It has you by the arm. By both arms. You tear loose.', 3200)
  },
  clumpLost(ev) { toast(ev.safe ? 'It stops at the door of EL3A. It always stops there.' : 'The hands go quiet. It lost you.', 2800) },
  windowGrab() {
    hurtSanity(45)
    game.glitchSpike = 1.5
    audio.sting()
    toast('It was never a window.', 3600)
  },
  void(ev) {
    controller.pos.set(ev.to.x, 0, ev.to.z)
    controller.yaw = ev.to.yaw; controller.pitch = 0
    game.blink = 1.4
    hurtSanity(8)
    audio.whisper(); audio.doorOpen(false)
    toast('No walls. No floor. You walk until there is a door. It is not the same door.', 4600)
  },
  smilerBurn() { toast('The tubes strike. The grin goes out like a match.', 3000) },
  smilerCaught() {
    hurtSanity(30)
    game.glitchSpike = 1.2
    audio.sting()
    toast('It smiled the whole time.', 3200)
  }
}
function updateLevel2(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL2_EVENTS[ev.type]) LEVEL2_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  if (fx.steam) { once('steam', 'Live steam. It breathes in and out — wait for the gap.'); game.glitchSpike = Math.max(game.glitchSpike, 0.22) }
  if (fx.window > 0.12) once('window', 'Someone is waving, behind warm glass. There is no outside down here.')
  if (fx.heat > 0.45) { // "up to 43 °C": no getting your breath back in here
    stats.staminaDelay = Math.max(stats.staminaDelay, 0.4)
    once('heat', 'The heat sits on your chest. You won\'t catch your breath in here.')
  }
  if (world.silenced) hurtSanity(1.4 * dt)
  if (world.here && !world.here.powered) once('dark', 'Violet lamps: this block has no mains. Stay under them. Torch off.', 4600)
  const sm = world.smiler
  if (sm.active && sm.dist < 10) {
    hurtSanity((10 - sm.dist) * 0.32 * dt)
    if (once('smiler', 'Something is smiling in the dark block. It likes your torch.')) audio.whisper()
  }
  game.clangTimer -= dt
  if (game.clangTimer <= 0) { game.clangTimer = 9 + Math.random() * 17; audio.clang() }

  const up = world.exitState.powered
  const board = world.circuits.map((c) => `${c.tag} ${c.powered ? '✓' : '✗'}`).join(' · ')
  if (prox > 0.35) setObjective('Cold air, and a hum you can feel in your teeth. Level 3. Go.')
  else if (up === 3) setObjective('The door scratched “3” has power. Follow the painted arrows.')
  else if (up > 0 || game.told.has('exitSeen')) setObjective(`Breakers  ${board}  — look for violet light.`)
  else if (game.corridorFound) setObjective('Read the wall map. Three dead blocks, three breakers: A, B, C. Violet lamps mark them.')
  else setObjective(LEVEL_COPY.level2.objective)
}

// ============================ Level 3 rules ============================
// Same split: the level reports, main decides what it costs and says.
const LEVEL3_EVENTS = {
  back() { startNoclip('level2', { x: -level.backDoor.nx, z: -level.backDoor.nz }) },
  valveOpen() {
    audio.valveTurn()
    game.holdToast = elapsed + 5
    toast('The wheel turns against a scream of rust. Behind the brick, pipes groan and begin to fill. Pressure builds while you walk — the Generator Hall breaker is fed from here.', 5400)
  },
  pressureFull() {
    audio.powerUp()
    toast('A gauge settles somewhere behind the walls. The lines hold their breath — the main breaker will take it now.', 4600)
  },
  breakerDead() {
    audio.spark(0.9, 0)
    game.glitchSpike = Math.max(game.glitchSpike, 0.3)
    toast('Dead. The panel is a black mouth — no pressure behind it. The Boiler Room valve feeds this hall. Open the valve.', 4800)
  },
  breakerWeak(ev) {
    audio.spark(0.8, 0)
    toast(`It clunks, holds for half a second, and lets go. Pressure ${Math.round(ev.pressure * 100)}%. Give the lines time to fill.`, 4400)
  },
  breakerOn() {
    audio.breaker()
    audio.powerUp()
    game.glitchSpike = Math.max(game.glitchSpike, 0.5)
    game.holdToast = elapsed + 5
    toast('MAIN POWER. Every lamp in the south halls strikes at once — and everything that was listening just heard it. The elevator is awake. MOVE.', 5400)
  },
  toLevel69() {
    // the unmarked door: get in the car, and exactly seven seconds later the
    // car and everyone in it are gone from Level 3 without a trace
    toast('You pull the door to and the vinyl gives off a smell of hot dust. The dizziness arrives in one slow wave —', 2400)
    startNoclip('level69', { x: 0, z: 0 })
  },
  carDoor() {
    audio.doorRattle()
    toast('An unmarked steel door, painted the same grey as everything else, in a dead end you have already walked past twice. Behind it: an octagonal room, and a car that could not have fitted through this door.', 5400)
  },
  elevatorPower(ev) { if (ev.dist < 45) audio.elevatorDing() },
  elevatorCall(ev) { if (ev.dist < 30) audio.elevatorDing() },
  elevatorDead() {
    audio.clang()
    toast('The call button is a doorstop. No power reaches it — Boiler Room valve first, then the Generator Hall breaker.', 4400)
    game.told.add('exitSeen')
  },
  roomEnter(ev) {
    const lines = {
      boiler: 'BOILER ROOM. The hottest room you have ever stood in, and the pipes are full of something black.',
      generator: 'GENERATOR HALL. The machines down here run themselves. The main breaker is set into the far wall.',
      assembly: 'ASSEMBLY LINE. The belt never stops. Neither does it ever empty.',
      sanctum: 'SANCTUM. Someone painted the angel, then ended the face. Do not stay for the sermon.',
      elevator: 'The elevator lobby. Past the checkpoint, past the good light — the doors are waiting on power.'
    }
    if (lines[ev.room]) once(`room-${ev.room}`, lines[ev.room], 4600)
  },
  steam(ev) { audio.steam(Math.max(0, 1 - ev.dist / 16) ** 1.6, panTo(ev.x, ev.z), ev.dur) },
  sludge() { once('sludge', 'Black sludge. It eats boot leather like it is paid by the minute. Go around.', 4400) },
  sparkArc(ev) { if (ev.dist < 28) audio.spark(Math.min(0.9, Math.max(0.08, ev.level * (1 - ev.dist / 28))), panTo(ev.x, ev.z)) },
  shock() {
    hurtSanity(14)
    game.glitchSpike = Math.max(game.glitchSpike, 1.15)
    audio.sting()
    if (!game.lastShockT || elapsed - game.lastShockT > 10) {
      game.lastShockT = elapsed
      toast('The snapped wire finds the pool — and you, standing in it. The arcs discharge in bursts: cross between them, or go around.', 4000)
    }
  },
  hotspot(ev) {
    const d = Math.hypot(ev.x - controller.pos.x, ev.z - controller.pos.z)
    audio.hotspotScream(Math.max(0.25, 1 - d / 14), panTo(ev.x, ev.z))
    hurtSanity(4)
    once('hotspot', 'Your name, in a voice behind the wall. Keep walking. Do not answer it.', 4600)
  },
  hotspotAmbient(ev) {
    audio.whisper()
    if (Math.random() < 0.5) audio.hotspotScream(0.3, panTo(ev.x, ev.z))
  },
  houndWake(ev) {
    if (ev.dist > 26) return
    audio.houndBark(Math.max(0.2, 1 - ev.dist / 26), panTo(ev.x, ev.z))
    if (elapsed < game.holdToast) return
    once('hound', 'Breathing that keeps time with yours. It hunts by ear — crouch, stillness, dark. Break its line of hearing and it loses the thread.', 4800)
  },
  houndBark(ev) { if (ev.dist < 32) audio.houndBark(Math.max(0.15, 1 - ev.dist / 32), panTo(ev.x, ev.z)) },
  houndLost(ev) {
    if (ev.dist > 25) return
    toast(ev.safe ? 'It stops at the checkpoint. Gamma’s doors stay shut to it — this once.' : 'The breathing stops. It lost your line. Stay quiet a while longer.', 3000)
  },
  houndHit() {
    hurtSanity(26)
    stats.stamina = Math.max(stats.stamina, 45) // adrenaline: enough to break away
    game.glitchSpike = 1.25
    audio.sting()
    toast('Teeth, then a wrench — it works on limbs now, and gives you back to the walls. RUN. Then be silent.', 3400)
  }
}
function updateLevel3(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL3_EVENTS[ev.type]) LEVEL3_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  if (fx.steam) { once('steam3', 'Live steam, breathing in and out. Time the gaps — it scalds through anything but distance.'); game.glitchSpike = Math.max(game.glitchSpike, 0.22) }
  if (fx.heat > 0.45) {
    stats.staminaDelay = Math.max(stats.staminaDelay, 0.4)
    once('heat3', 'The heat sits on your chest. You won’t catch your breath in here.')
  }
  const sm = world.smiler // nearest Hound
  if (sm.active && sm.dist < 9) {
    hurtSanity((9 - sm.dist) * 0.35 * dt)
    if (once('houndNear', 'That breathing is keeping time with yours. Crouch. Still. Dark. Let it pass.')) audio.whisper()
  }
  game.clangTimer -= dt
  if (game.clangTimer <= 0) { game.clangTimer = 9 + Math.random() * 17; audio.clang() }

  const st = world.state
  if (prox > 0.35 && st.powered) setObjective('The elevator doors are open. In. Down. Now.')
  else if (st.powered) setObjective('Main power holds. The south lobby elevator is awake — and so is everything else.')
  else if (st.valveOpen && st.pressure >= 1) setObjective('Pressure holds. The Generator Hall breaker will take it now — south wall.')
  else if (st.valveOpen) setObjective(`Pressure building… ${Math.round(st.pressure * 100)}%. The Boiler Room feeds the Generator Hall. Give it time.`)
  else if (game.told.has('room-boiler')) setObjective('Open the sludge valve in the Boiler Room — mind the steam and the black pool under it.')
  else if (game.told.has('exitSeen')) setObjective('No power, no elevator. The Boiler Room valve first.')
  else setObjective(LEVEL_COPY.level3.objective)
}

const LEVEL4_EVENTS = {
  back() { startNoclip('level3', { x: -1, z: 0 }) },
  keycardTaken() {
    hotbar.add('keycard', 1)
    audio.keycardBeep(true)
    toast('A heavy yellow staff keycard, warm from the desk lamp. The STAIRWELL door in the south wall — dead centre — wants exactly this.', 5200)
    game.told.add('keycardTaken')
  },
  keycardDenied() {
    audio.keycardBeep(false)
    toast('The reader blinks red and holds. STAFF KEYCARD REQUIRED. Security Office — far north-east corner, a yellow card on the desk.', 4600)
    game.told.add('exitSeen')
  },
  stairOpen() {
    audio.keycardBeep(true)
    audio.doorOpen(true)
    toast('Green light. The stairwell exhales cold air up the steps — Level 5 weather. Down.', 4800)
    game.told.add('stairOpen')
  },
  phoneRing(ev) { if (ev.dist < 17) audio.phoneRing(Math.max(0.2, 1 - ev.dist / 17), panTo(ev.x, ev.z)) },
  phoneAnswer() {
    hurtSanity(5)
    toast('A dial tone. Then breathing that matches yours, cut off mid-word. Then nothing. It will ring again — some evening, on some desk.', 5200)
  },
  trapSpring() {
    hurtSanity(20)
    game.glitchSpike = Math.max(game.glitchSpike, 1.1)
    audio.sting()
    toast('The warm room steps out of the glass and closes around you — then thinks better of you and lets the light go out. Do not look through lit windows.', 5400)
  },
  dullerSeen() {
    if (once('duller4', 'A tall grey figure is standing between the cubicles, turned to the wall. It has not moved. Do not stare at it. Keep walking.')) audio.whisper()
  },
  roomEnter(ev) {
    const lines = {
      baseomega: 'BASE OMEGA — bunks, lanterns, a noticeboard with the whole floor mapped on it. The only guarded room in the building.',
      security: 'SECURITY OFFICE. Four screens, one clock stopped at 4:47, and a desk waiting for its keycard.',
      executive: 'EXECUTIVE SUITE. The best desk in the building. Its occupant apparently never took the windows memo personally — mostly.',
      meetinga: 'MEETING ROOM A. The agenda is still on the whiteboard. Item 3 is circled twice, in red.',
      meetingb: 'MEETING ROOM B. One chair faces the wall. Nobody remembers pushing it in.',
      breakroom: 'BREAK ROOM. The vending machines hum, the cooler gurgles, and — against every rule of the Backrooms — the Almond Water is free.',
      serverroom: 'SERVER WING. The lights gave up hours ago. The racks did not.'
    }
    if (lines[ev.room]) toast(lines[ev.room], 4400)
    if (ev.room === 'security') game.told.add('room-security')
    if (ev.room === 'baseomega') game.told.add('room-omega')
  }
}
function updateLevel4(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL4_EVENTS[ev.type]) LEVEL4_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  if (fx) hurtSanity(fx.sanity * dt)
  const st = world.state
  if (prox > 0.35 && world.exitState.opening) setObjective('The stairwell door is swinging open. In. Down. Now.')
  else if (st.hasKeycard) setObjective('Swipe the staff keycard at the STAIRWELL door — south wall, dead centre.')
  else if (game.told.has('room-security')) setObjective('The yellow staff keycard lives on the Security Office desk — far north-east.')
  else if (game.told.has('exitSeen')) setObjective('The stairwell wants a staff keycard. Security Office, far north-east.')
  else setObjective(LEVEL_COPY.level4.objective)
}

// ============================ Level 5 rules (Terror Hotel) ============================
const LEVEL5_EVENTS = {
  back() { startNoclip('level4', { x: -1, z: 0 }) }, // the stairway up, back to the office
  // the dark oak door nobody hung: cold air under it, a suburb behind it
  oakDoor() {
    toast('Cold air. Grass. A streetlamp humming two houses down. The door was not on any of the hotel\'s plans — but it opens, and it is not the hotel on the other side.', 4800)
    audio.doorOpen(true)
    setTimeout(() => startNoclip('level9', { x: 0, z: 1 }), 620)
  },
  steam(ev) { audio.steam(Math.max(0, 1 - ev.dist / 16) ** 1.6, panTo(ev.x, ev.z), ev.dur) },
  roomEnter(ev) {
    if (ev.room === 'beverly') {
      game.told.add('room-beverly')
      toast('THE BEVERLY ROOM — “The Eternal Ballroom.” A chandelier, a cold glass, and an unfinished game of Mahjong. The jazz is warmest here. Nothing follows you in.', 5200)
      audio.elevatorDing()
    } else if (ev.room === 'boiler') {
      game.told.add('room-boiler')
      toast('THE BOILER ROOM. Heat, steam, and Almond Water weeping from the pipes. The deep door at the far end is the way down — cross quickly, and do not stand in the steam.', 5600)
    }
  },
  moth() { if (once('moth5', 'Deathmoths. Pale, dust-winged, and they have been watching you since the last corridor. Keep your light on them and they scatter.')) audio.whisper() },
  guestRoom(ev) {
    const k = 'guest-' + ev.num
    if (!game.told.has(k)) {
      game.told.add(k)
      toast(ev.furnished
        ? `ROOM ${ev.num}. The bed is made. The water in the glass is still cold. Somebody keeps this room ready.`
        : `ROOM ${ev.num}. Empty — and the dust has been wiped away. It is always about to be occupied.`, 5000)
    }
  },
  bell() {
    audio.deskBell()
    toast('You ring the desk bell. It rings once, sweetly. Nobody comes. The jazz carries on as if you hadn’t.', 4600)
  },
}
function updateLevel5(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL5_EVENTS[ev.type]) LEVEL5_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  if (fx.steam) { once('steam5', 'Live steam, hissing from the joints. It scalds through anything but distance — time the gaps.'); game.glitchSpike = Math.max(game.glitchSpike, 0.2) }
  if (fx.heat > 0.45) { stats.staminaDelay = Math.max(stats.staminaDelay, 0.4); once('heat5', 'The heat sits on your chest. The furnaces do not care that you are here.') }
  if (world.mothNear && once('moths5', 'The moths are thick here. They fray the edges of your mind. Keep your light on them.')) audio.whisper()
  game.clangTimer -= dt
  if (game.clangTimer <= 0) { game.clangTimer = 11 + Math.random() * 19; audio.clang() }
  if (prox > 0.35) setObjective('The deep door breathes heat up from below. This is the way down — Level 6. Keep walking.')
  else if (game.told.has('room-boiler')) setObjective('Cross the Boiler Room to the deep door on the far (east) wall. Mind the heat and the steam.')
  else if (game.told.has('room-beverly')) setObjective('The Beverly Room was a detour. The way down is the Boiler Room — follow the heat.')
  else setObjective(LEVEL_COPY.level5.objective)
}

// ============================ Level 6 rules (Lights Out) ============================
// No entities are documented on this level — the hazard is the isolation and
// the auditory hallucinations. The world reports what happened (world.events,
// world.playerEffect); main.js decides what it costs and how it sounds. Every
// audio cue here is cosmetic: the floor rings run on the world's own clock.
const LEVEL6_EVENTS = {
  drip(ev) {
    const d = Math.hypot(ev.x - controller.pos.x, ev.z - controller.pos.z)
    const v = Math.max(0, 1 - d / 24) ** 1.3
    if (v > 0.02) audio.drip(v * (ev.mid ? 0.55 : 1), panTo(ev.x, ev.z), !!ev.mid)
  },
  breath(ev) {
    const d = Math.hypot(ev.x - controller.pos.x, ev.z - controller.pos.z)
    const v = Math.max(0, 1 - d / 18) ** 1.4
    if (v > 0.03) audio.breath(v * (ev.mid ? 0.5 : 0.85), panTo(ev.x, ev.z))
  },
  whisper(ev) {
    audio.whisper()
    once('whisper6-' + ev.i, 'Breathing, very close, from a dead end with no room in it. Step out of the red ring.', 3600)
  },
  quietRoom() {
    once('quiet6', 'THE WORLD’S QUIETEST ROOM. A figure, a light switch, Almond Water on a steel table — and a note pinned above the switch: DO NOT FLIP IT.', 5400)
  },
  switch() {
    audio.lightSwitch(0)
    hurtSanity(7)
    game.glitchSpike = Math.max(game.glitchSpike || 0, 0.35)
    once('switch6', 'The switch snaps down. No light — of course no light. Far off, something stops holding its breath.', 4800)
    toast('The lights do not come on. They never will.', 2600)
  }
}
function updateLevel6(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL6_EVENTS[ev.type]) LEVEL6_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  if (fx.whisper) {
    game.glitchSpike = Math.max(game.glitchSpike || 0, 0.16)
    once('redring6', 'A dark red serrated ring and breathing inside it. Do not stay in the red — back out the way you came.', 3800)
  }
  if (game.levelRunTime > 12) {
    once('l6how', 'No light works here: the floor shows the sound instead. Pale-blue double rings walk the corridors from the dripping stairwell (the exit). Faint white rings are your own boots. Dark-red serrated rings are whisper dead-ends. An arc at the screen edge points to the exit (blue) or a whisper (red) when it is off-screen.', 9000)
  }
  const qp = world.quietProx(controller.pos.x, controller.pos.z)
  if (prox > 0.35) setObjective('The stairwell is here, water dripping past the steel frame. This is the way down to Level 7 — keep walking.')
  else if (qp > 0.4) setObjective('The World’s Quietest Room. Leave the light switch alone, take the water if you need it, and follow the blue rings to the stairwell.')
  else setObjective(LEVEL_COPY.level6.objective)
}

// ============================ Level 7 rules (Thalassophobia) ============================
// The ocean reports; main pays. Two things only ever cost you on this level:
// the BREATH bar emptying (a sanity drain that grows with depth) and the two
// entities. The level is otherwise a safe floor — the wiki's air above the
// surface is what makes the long dives possible, and the entrance room always
// gives the sanity back.
// bg === fog on every row: the sea has to end in its own haze, not in a
// different colour, or the 640 m water plane draws a ring at its edge.
const L7_ENV = {
  above: { bg: 0x24352f, fog: 0x24352f, density: 0.014, hemi: 0.5, amb: 0.12 },
  daylight: { bg: 0x1c4742, fog: 0x1c4742, density: 0.04, hemi: 0.44, amb: 0.14 },
  twilight: { bg: 0x0d2b2a, fog: 0x0d2b2a, density: 0.072, hemi: 0.16, amb: 0.05 },
  midnight: { bg: 0x021110, fog: 0x021110, density: 0.105, hemi: 0.035, amb: 0.014 },
  abyss: { bg: 0x010708, fog: 0x010708, density: 0.13, hemi: 0.012, amb: 0.006 }
}
const l7Tint = new THREE.Color()
const LEVEL7_EVENTS = {
  drip(ev) { if (Math.random() < 0.5) audio.drip(0.42, panTo(ev.x, ev.z), true) },
  air() {
    audio.bubbles(1, 0)
    stats.refillBreath(100)
    toast('Air, trapped under the rock since the last time anyone came down here. You pull in as much of it as your lungs will take. Whatever is in this level\'s air, it lets you hold your breath far longer than you have any right to.', 5600)
  },
  bell(ev) {
    audio.clang()
    audio.burst({ rate: 0.8, type: 'lowpass', f0: 900, f1: 220, q: 0.8, v: 0.2, dur: 1.6, attack: 0.01 })
    game.glitchSpike = Math.max(game.glitchSpike, 0.22)
    toast('You swing the clapper into the side of the bell. The note goes out flat and enormous across the water, and out in the Daylight zone something stops moving and turns toward it.', 6000)
  },
  climb() {
    game.blink = 0.42
    controller.pos.set(1.55, level.ROOM.floorY, -1.35)
    controller.velY = 0; controller.grounded = true
    controller.yaw = Math.PI * 0.78; controller.pitch = 0
    audio.burst({ rate: 1.1, type: 'bandpass', f0: 900, f1: 380, q: 0.9, v: 0.1, dur: 0.5, attack: 0.02 })
    toast('Hand over hand up the rope ladder, back through the doorway and onto the carpet. The fluorescent buzzes. You are dripping on it.', 3800)
  },
  back() {
    toast('The stairwell back up to Level 6. The sound of water follows you to the first step and stops there.', 4600)
    setTimeout(() => startNoclip('level6', { x: 0, z: 1 }), 620)
  },
  exit9() {
    audio.doorOpen(true)
    game.glitchSpike = Math.max(game.glitchSpike, 0.4)
    toast('The wooden door lifts out of the stone on a hinge that was never there, and the platform under it goes on down. Under the door: a street, wet, with the lamps on and nobody under them. Level 9.', 6400)
    setTimeout(() => startNoclip('level9', { x: 0, z: 1 }), 820)
  },
  exit8() {
    game.glitchSpike = Math.max(game.glitchSpike, 0.55)
    toast('The crack in the mountain narrows into a room-shaped dark, and the light in it is not coming from you. Level 8 is through there.', 5800)
    setTimeout(() => startNoclip(null, { x: 0, z: -1 }), 820)
  },
  tinyNear(ev) {
    audio.leviathan(1, panTo(ev.x, ev.z))
    game.glitchSpike = Math.max(game.glitchSpike, 0.5)
    once('l7tiny', 'Something long and pale is moving out there and it has heard the water you are making. It hears everything. Swim still, swing the bell, or get out of the sea.', 6600)
  },
  tinyCaught() {
    audio.sting(); audio.splash(1, 0); audio.leviathan(1, 0)
    game.glitchSpike = Math.max(game.glitchSpike, 1.2)
    stats.refillBreath(30)
    hurtSanity(14)
    controller.pos.set(0.95, -2.6, -1.5)
    controller.velY = 0
    controller.yaw = Math.PI * 0.08
    toast('Something the size of a boat passes under you, turns, and comes back up with you in it. The next thing you know you are floating under the doorway with your heart trying to leave your chest. It is gone. You do not know why.', 7400)
  },
  thingStir() {
    audio.leviathan(0.9, 0)
    game.glitchSpike = Math.max(game.glitchSpike, 0.6)
    once('l7thing', 'The dark below you is not empty, and it is coming up. Those eyes have not seen light in a very long time. Turn the flashlight on it.', 6800)
  },
  thingFlee() {
    once('l7flee', 'It recoils from the beam — a huge pale shutter closing — and sinks away from the light. Keep it on.', 5200)
  },
  thingCaught() {
    audio.sting(); audio.whisper()
    game.glitchSpike = 1.3
    hurtSanity(18)
    stats.refillBreath(100)
    stats.stamina = Math.max(stats.stamina, 40)
    controller.pos.copy(spawnPos)
    controller.velY = 0; controller.grounded = true
    controller.yaw = level.spawnWorld.yaw; controller.pitch = 0
    game.blink = 0.95
    toast('The pressure changes all at once, and then you are face-down on wet carpet in the entrance room, four and a half metres above where you were. You do not remember the water letting go. The lamp is still on.', 7600)
  }
}
function updateLevel7(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL7_EVENTS[ev.type]) LEVEL7_EVENTS[ev.type](ev)
  const st = world.near
  const fx = world.playerEffect
  if (fx && fx.sanity) hurtSanity(fx.sanity * dt)

  // ---- depth is the lighting, blended rather than switched ----
  const target = !st.submerged
    ? L7_ENV.above
    : (L7_ENV[st.zoneId] || L7_ENV.midnight)
  const k = Math.min(1, dt * 1.7)
  scene.background.lerp(l7Tint.setHex(target.bg), k)
  scene.fog.color.lerp(l7Tint.setHex(target.fog), k)
  scene.fog.density += (target.density - scene.fog.density) * k
  hemi.intensity += (target.hemi - hemi.intensity) * k
  amb.intensity += (target.amb - amb.intensity) * k

  // ---- the tint over the frame + the muffling of everything ----
  const under = THREE.MathUtils.clamp((st.eyeDepth - 0.15) / 2.6, 0, 1)
  const tint = $('waterTint')
  tint.style.opacity = under.toFixed(3)
  tint.classList.toggle('deep', st.eyeDepth > 14)
  audio.setUnderwater(st.submerged ? Math.min(1, 0.4 + st.eyeDepth / 60) : 0)
  document.body.classList.toggle('in-water', levelName === 'level7' && st.inWater)
  if (st.inWater && !st.inRoom) {
    once('l7water', 'The water is cold enough to hurt. <b>DIVE</b> is the sprint key (mobile: the DIVE toggle), <b>RISE</b> is the jump key (mobile: hold JUMP) — and the <b>BREATH</b> bar above is how long you have.', 7200)
  }
  // the DIVE toggle only means anything while you are in the sea: clear it (and
  // its lit state) on the way out, so climbing onto the room's floor does not
  // leave a held key you cannot see
  if (!st.inWater && (controller.touchDive || controller.touchUp)) {
    controller.touchDive = false
    controller.touchUp = false
    const bd = $('btnDive'); if (bd) bd.classList.remove('on')
    const bj = $('btnJump'); if (bj) bj.classList.remove('on')
  }

  // ---- breath: the level's only standing cost ----
  const empty = stats.updateBreath(dt, {
    submerged: st.submerged,
    depth: st.eyeDepth,
    resting: !st.submerged
  })
  if (st.submerged && stats.breath < 32 && !empty) {
    if (once('l7breath', 'The BREATH bar is running out. RISE (the jump key / JUMP held) or find an air pocket — the cable\'s spires have them, and they are marked by rising bubbles.', 6200)) audio.thump(0.4)
  }
  if (empty) {
    // out of air: sanity goes, faster the deeper you are
    hurtSanity((2.8 + Math.min(3.4, st.eyeDepth * 0.05)) * dt)
    game.glitchSpike = Math.max(game.glitchSpike, 0.32 + Math.min(0.5, st.eyeDepth * 0.006))
    game.drownT = (game.drownT || 0) - dt
    if (game.drownT <= 0) { game.drownT = 1.15; audio.thump(0.55) }
    once('l7drown', 'Your lungs are empty. The edges of the screen going dark are SANITY, not the depth. Get your head above the water.', 7200)
  }

  // ---- water sound ----
  if (st.inWater && controller.moving) {
    game.strokeT = (game.strokeT || 0) - dt
    if (game.strokeT <= 0) { game.strokeT = st.submerged ? 1.15 : 0.85; audio.stroke(0.75, 0) }
  }
  game.waveT = (game.waveT || 0) - dt
  if (game.waveT <= 0) {
    game.waveT = 4.2 + Math.random() * 4.5
    audio.waves(0.9, (Math.random() - 0.5) * 0.8)
  }

  // ---- what to do ----
  if (st.tinyMode === 'chase' && st.tinyDist < 30) {
    setObjective('IT HEARD YOU. Get to the surface, swing the <b>bell</b>, or stop swimming — it hunts by sound alone.')
  } else if (st.thingThreat > 0.45) {
    setObjective('Something is rising out of the dark and the pressure has changed. Your <b>flashlight</b> is the only thing here it cannot stand.')
  } else if (stats.breath <= 0) {
    setObjective('NO AIR. <b>RISE</b> — the jump key (mobile: hold JUMP) — or reach an <b>air pocket</b>. Your sanity is draining.')
  } else if (st.atCave && prox > 0.4) {
    setObjective('North, out from the doorway: the tall mountain. A crack runs from its crown straight down past the Midnight line — that is the cave. Follow it below 40 m: <b>Level 8</b>.')
  } else if (st.atPipes) {
    setObjective('Pipes and stone pillars in a ring, and a wooden door in the floor of the platform 78 m down. <b>Level 9</b> — and the wiki says the bones here are Tiny\'s.')
  } else if (st.submerged) {
    setObjective(`<b>${st.zone}</b> · ${Math.round(st.caveDepth)} m down · BREATH ${Math.round(stats.breath)}%. Follow the guide cable: it ends at the cave in the mountain, 46 m down.`)
  } else if (st.inWater) {
    setObjective(`On the surface. The guide cable hangs from the doorway down to the cave in the mountain (46 m). DIVE with the sprint key, RISE with the jump key. Nearest air pocket ${Math.round(st.airDist)} m.`)
  } else if (st.inRoom) {
    setObjective('The entrance room — the only dry floor here. The <b>doorway</b> in the floor opens 4.5 m above the sea. The rope ladder and the guide cable hang through it.')
  } else {
    setObjective(LEVEL_COPY.level7.objective)
  }
}

// ============================ Level 69 rules ============================
// The road is safe where a car is. Between the cars the fog eats at you, the
// Whispers go to work, and past a certain exposure the Beings From Above come
// down and carry you back to a seat. The level reports all of that; the cost,
// the words and the sound are decided here.
const L69_WHISPERS = [
  '“you left the door open” — it is your own voice, from the back seat',
  '“nobody is coming back for this car”',
  '“you are already on the road. you just have not noticed which one.”',
  '“it has counted you. it is very patient and it is above you.”',
  '“keep moving. keep moving. keep moving.”',
  '“the rules say the car is safe. the rules did not say for how long.”',
  '“there are legs in the fog. they are not walking.”'
]
const LEVEL69_EVENTS = {
  exposed() { audio.whisper(); setObjective('Get back to a car. Any car. The things up there come down where the fog is.') },
  backInCar(ev) {
    if (once('l69back' + ev.i, 'Back at a car. The fog keeps its distance — as long as you are this close to it.', 3400)) audio.click()
  },
  checkpoint(ev) {
    if (once('l69cp' + ev.i, `CAR ${ev.i} OF ${ev.total}. Its hazard lights blink for nobody in particular. You can breathe here.`, 3800)) audio.click()
  },
  aboveStir() {
    audio.scratch()
    game.glitchSpike = Math.max(game.glitchSpike, 0.45)
    once('l69stir', 'Cold, slick joints unfolding somewhere above the road. Do not look up. MOVE.')
  },
  whisper() { audio.whisper(); toast(L69_WHISPERS[(Math.random() * L69_WHISPERS.length) | 0], 4200) },
  grabbed(ev) {
    // the point of the level: it puts you back in a seat rather than killing you
    controller.pos.x = ev.x
    controller.pos.z = ev.z
    controller.yaw = ev.yaw
    controller.pitch = 0
    stats.sanity = Math.max(0, stats.sanity - 16)
    game.glitchSpike = Math.max(game.glitchSpike, 1.1)
    audio.sting()
    toast('Something closes around your middle and lifts — and then you are behind a wheel again, heart slamming, the fog exactly where you left it.', 5800)
  },
  fragment() {
    audio.pickup()
    game.notesRead.add('l69-fragment')
    toast('A glassy triangle, cold as a window in winter, slotted into a hidden compartment under the seat. Take it out and the fog would come for the car. You leave it exactly where it is.', 6200)
  },
  fragmentTaken() { toast('You leave the Fragment Of Destivinatia in its slot. The car keeps its bubble.', 3400) },
  exit() { }
}
function updateLevel69(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL69_EVENTS[ev.type]) LEVEL69_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  if (fx.slow < 1) stats.staminaDelay = Math.max(stats.staminaDelay, 0.35)
  game.clangTimer -= dt
  if (game.clangTimer <= 0) { game.clangTimer = 17 + Math.random() * 24; audio.clang() }
  const st = world.near
  if (prox > 0.3) setObjective('The service tunnel. Its roof lights are coming on one at a time, for you. This is the way off the road — Level 11. Keep walking.')
  else if (st && st.exposed) setObjective('Get back to a car. Any car. The Beings From Above come down where the fog is.')
  else setObjective(`Follow the hazard lights. Car ${Math.max(1, (st ? st.cpCar : 0) + 1)} of ${world.cars.length} — the service tunnel is in the east wall at the far end.`)
}

// ============================ Level 8 rules (Cave Systems) ============================
// The caves: the 9th Road is the only sane ground; everything off it costs.
// `world.playerEffect.sanity` is the level's whole drain model (light, cold
// water, the gas in New Movile, the Hive, the gravity pockets, the thing in
// Handyland) and main passes sanityDrain 0 so the ordinary darkness rule does
// not double up on it. Safe ground (the outpost fire, the temple hill) is
// `world.inSafe`, so sanity comes back there.
// Entropy: on Level 8 the effects of time run fast — batteries go quickly.
const L8_ENTROPY = 1.8
const L8_SIGNS = {
  welcome: 'WELCOME TO THE 9TH ROAD. « M.E.G. OUTPOST — 8.7 MILES | 14 KM ». Help is ahead. Stay strong. — the paint glitters, faintly, in the dark.',
  outpost: 'M.E.G. OUTPOST "HOLLOW NEST" — Harmouth Speleological Society camp. 9th Road: Level 9 is EAST. Water, batteries, a fire. Rest here.',
  lane: 'HYPERSPACE LANE — follow the light guides. The stream is clean water. Drink.',
  rottnest: 'ROTTNEST JUNGLE — holy ground of the Amor Incrementum. Do not harm the fungi. The temple hill is safe.',
  movile: 'NEW MOVILE CAVE — do not linger. Hydrogen sulfide. Rotten eggs. Move through.',
  handyland: 'HANDYLANDS — keep moving. Do not touch the stone hands. Something large walks here.',
  breakdown: 'UNSTABLE ROOF — floating rock. Do not touch. Walk the middle of the road.',
  hive: 'DO NOT ENTER — Veiled markings inside. Nest cavern. Report it at Hollow Nest.',
  exit: 'LEVEL 9 — THE SUBURBS. You are nearly out. Keep walking.'
}
const LEVEL8_EVENTS = {
  note() { audio.paper() },
  sign(ev) {
    audio.paper()
    toast(L8_SIGNS[ev.signId] || 'The paint has flaked off the plate.', 5000)
  },
  tarNear() { audio.click(); toast('A pool of boiling tar. Hands reach out of it. Step back.', 3200); hurtSanity(1.5) },
  rockFall() { audio.thump(0.9); toast('The boulder you brushed comes down like a dropped church. Do not touch the floating rock.', 4200); game.glitchSpike = 0.8; hurtSanity(3) },
  gasWarn() { audio.breath(0.9); toast('The air burns. Rotten eggs and metal. New Movile is toxic — keep moving.', 4600) },
  hive() { audio.skitter(1, 0); toast('THE HIVE. The floor is moving. Do not touch the nests — get back to the road.', 4600) },
  gravity() { audio.whisper(); toast('The floor pulls sideways. This is not the road — gravity does not behave off it.', 4200) },
  safe() { audio.drip(0.3, 0) },
  stalker() { audio.sting(); game.glitchSpike = 0.9; toast('It was at the edge of your light. Now it is not — and you are sure it saw you.', 4200); hurtSanity(2.5) },
  stalkerClose() { audio.scratch(); game.glitchSpike = 1.2; toast('Something large and human-shaped was a few paces away. It is not there now.', 4600); hurtSanity(5) }
}
function updateLevel8(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL8_EVENTS[ev.type]) LEVEL8_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  // the caves drip, always, somewhere ahead or behind
  game.l8Drip = (game.l8Drip === undefined ? 2 : game.l8Drip) - dt
  if (game.l8Drip <= 0) { game.l8Drip = 2.4 + Math.random() * 8; audio.drip(0.35 + Math.random() * 0.3, Math.random() * 1.8 - 0.9) }
  const st = world.near
  if (prox > 0.4) setObjective('The rock turns to sand, the sand to gravel, the gravel to asphalt. Walk into the light — <b>Level 9</b>.')
  else if (st.zone === 'hive') setObjective('THE HIVE — an arachnid colony around a Veiled glyph. Do not touch the nests. Get back to the 9th Road.')
  else if (st.inSafe && st.zone === 'outpost') setObjective('Outpost <b>Hollow Nest</b> — the fire is safe. Water, a battery and the board are here. The road goes east.')
  else if (st.inSafe) setObjective('The <b>Amor Incrementum</b> temple. Holy ground — nothing here will touch you. Do not harm the fungi.')
  else if (st.zone === 'movile' && st.gas > 12) setObjective(`NEW MOVILE — the air is turning. <b>Keep moving.</b> ${Math.max(0, Math.ceil(30 - st.gas))} s of air you should trust.`)
  else if (st.gravity > 0.06) setObjective('Gravity is not well on this side of the road. Get back to the markers.')
  else if (st.wet) setObjective('You are in almond water up to the knee, and it is cold. Wade out to the 9th Road sign — this is where the Road starts.')
  else setObjective(`Follow the <b>9th Road</b> markers east — nearest: <b>Marker #${st.markerNum}</b>. Level 9 is at the end of the road.`)
}

// ============================ Level 9 rules (The Suburbs) ============================
const L9_WHISPERS = [
  'Somewhere three streets over, a screen door bangs shut.',
  'A television is playing to an empty room. There is no power on this street.',
  'Lawn sprinklers, all of them, all at once. Nobody waters anything here.',
  'A dog barks twice and then thinks better of it.',
  'Every porch light on this block is the same porch light.'
]
const LEVEL9_EVENTS = {
  sign(ev) {
    audio.click()
    const label = ev.label || 'LEVEL 11'
    game.told.add('l9sign')
    toast(`An arrow on a plank, bolted above the kerb: <b>${label}</b>. It points north, at a street that is not there, and it is not the first board to say so.`, 5200)
    setObjective(`Follow the arrows north. <b>${label}</b> — and then the next board, and the next.`)
  },
  lockedDoor() {
    audio.doorRattle()
    hurtSanity(2.5)
    toast('Locked — and the lock is on the inside. Somebody is home. They are just not answering.', 3800)
  },
  exit() { audio.click() },
  house(ev) {
    if (ev.i === 1) {
      game.told.add('l9house')
      toast('The door was never locked. Carpet, a sofa, a television that has never had power, a clock stopped at 12:00. It smells like the last people left in a hurry. Nothing in the mist can cross a threshold.', 6000)
    } else if (once('l9house' + ev.i, 'Another house, furnished by the same hand as the last one, and the one before that.', 3600)) {
      audio.doorOpen(false)
    }
  },
  anomaly() {
    audio.whisper()
    hurtSanity(2)
    toast('Two houses share a wall here. The siding runs through the siding, the windows through the windows, and the porch light on both of them is the same porch light. It is not possible. It is standing there anyway.', 7200)
  },
  fieldGate() {
    // the walkway out: a stile, and wheat standing on the far side of it
    audio.doorOpen(true)
    audio.wind?.(1)
    game.glitchSpike = Math.max(game.glitchSpike, 0.3)
    toast('You put a hand on the top rail and step over the stile. On this side of it: a lot in a suburb, a streetlamp two houses down, midnight. On the other side: wheat, standing crop to the horizon, under a grey lid of sky that has no moon in it at all. The air smells of cut straw after rain.', 7200)
    setTimeout(() => startNoclip('level10', { x: 0, z: 1 }), 700)
  },
  powerline() {
    audio.click()
    toast('The wires run north with the road, sagging between the poles, humming at a frequency the lamps do not. Follow them far enough and the wiki says you reach Level 113. They are not offering.', 6000)
  },
  mangled() {
    // the point of the mist: it does not kill you, it puts you back on your porch
    audio.sting(); audio.whisper()
    game.glitchSpike = Math.max(game.glitchSpike, 1.15)
    hurtSanity(11)
    controller.pos.copy(spawnPos)
    controller.yaw = level.spawnWorld.yaw; controller.pitch = 0
    toast('It comes apart out of the mist — too many joints, all of them bending the same way — and then you are standing at your own gate with the porch light on behind you, heart slamming, the street exactly as you left it.', 6400)
    setObjective('Stay out of the mist. Follow the arrow signs north — any street, any of them.')
  }
}
function updateLevel9(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL9_EVENTS[ev.type]) LEVEL9_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  hurtSanity(fx.sanity * dt)
  if (fx.slow < 1) stats.staminaDelay = Math.max(stats.staminaDelay, 0.3)
  if (world.mothNear && once('l9moth', 'Deathmoths — a slow grey snow around a lamp that still has power. They come for the light. Do not let them mistake you for it.')) audio.whisper()
  const st = world.near
  if (prox > 0.45) setObjective('A LEVEL 11 gantry, over the road, in the mist. Walk north under it and keep walking.')
  else if (st.inFog > 0.5) setObjective('The mist is in your lungs. GET OUT — a porch, a lawn, any lit door.')
  else if (st.inFog > 0.15) setObjective('Mist. It gathers where the lamps are out. Do not stand in it.')
  else setObjective('Follow the arrow signs north. Every street leads out; the houses are open; the street is not safe.')
  if (Math.random() < dt * 0.05) toast(L9_WHISPERS[(Math.random() * L9_WHISPERS.length) | 0], 3600)
}

// ============================ Level 10 rules (Bumper Crop) ============================
const L10_WHISPERS = [
  'The wind goes over the crop in one long wave, and then the field is still again.',
  'Somewhere off past the hedgerow, a screen door. There is no house to put it on.',
  'The rain starts without the sky changing, and it will stop the same way.',
  'A line of trees, a plot of barley, a line of trees. The same plot, or another one.',
  'Under the soil something turns over, and the ground is level again.',
  'The track behind you is the same width as the track ahead of it. So is the sky.'
]
// The soil gives up what somebody buried in it. There is no pickup mesh to
// walk over — the level hands the item straight to you.
function l10Give(type, noteId) {
  if (type === 'note') {
    hotbar.add('note', 1)
    openNote(noteId || 'l10-field')
    return 'a page'
  }
  if (!hotbar.add(type, 1)) { toast('Both hands full — the soil keeps it.'); return null }
  const names = { almond: 'Almond Water', energy: 'Energy Bar', battery: 'Battery' }
  toast(`Out of the soil: ${names[type] || type}. Whoever buried it meant to come back for it.`, 4000)
  return names[type]
}
const LEVEL10_EVENTS = {
  sign(ev) {
    audio.click()
    const m = Math.max(0, Math.round(ev.metres || 0))
    game.told.add('l10sign')
    toast(`A plank sign on two posts, painted and repainted: <b>LEVEL 11</b>, an arrow pointing north, and "KEEP TO THE TRACK". ${m} m, if the board is being honest. The wiki says following a road here eventually hands you on — this is the first proof of it.`, 6200)
    setObjective(`${m} m up this track to a LEVEL 11 gate. Keep to the track — the boards only ever point north.`)
  },
  shedDoor() {
    audio.doorRattle()
    toast('The shed is padlocked from the outside, and the padlock is older than the shed. Through the gaps: nails in a coffee tin, a coil of wire, nothing you can reach.', 4800)
  },
  drink() {
    audio.drink()
    audio.burst({ rate: 0.8, type: 'lowpass', f0: 700, f1: 200, q: 0.7, v: 0.1, dur: 0.5, attack: 0.05 })
    stats.sanity = Math.min(100, stats.sanity + 9)
    toast('The water is clear to the bottom, cold enough to hurt your teeth, and tastes of wet soil. The wiki tested it: safe to drink, no algae, nothing living in it but microbes. You feel steadier for it.', 5600)
  },
  found(ev) { l10Give(ev.loot.type, ev.loot.noteId) },
  nothing() {
    audio.burst({ rate: 0.7, type: 'lowpass', f0: 900, f1: 260, q: 0.7, v: 0.1, dur: 0.35, attack: 0.02 })
    toast('A hand\'s depth of cold soil, a stone, and the tail end of something pale going down. Nothing worth carrying.', 3600)
  },
  worms(ev) {
    audio.skitter(1, panTo(ev.x, ev.z))
    audio.sting()
    game.glitchSpike = Math.max(game.glitchSpike, 1.0)
    hurtSanity(14)
    // thrown back off the hole by the sheer volume of them
    const dx = controller.pos.x - ev.x, dz = controller.pos.z - ev.z
    const d = Math.hypot(dx, dz) || 1
    controller.pos.x += (dx / d) * 1.4
    controller.pos.z += (dz / d) * 1.4
    toast('The soil opens. Past a metre there is no more soil — only worms, a mass of them, and they come up all at once, over your boots and your hands, looking for skin. You are on your back in the wheat before you decide to move. The wiki warns about this. The wiki can go on warning.', 7200)
    setObjective('Do not dig past a metre. Get up, get back on the track, keep walking north.')
  },
  spent() {
    toast('That hole has given up everything it had. The rest went down into the dark with the rest of them.', 3400)
  },
  barn(ev) {
    game.told.add('l10barn')
    if (ev.first) toast('A barn: board walls, a stone sill, a hay loft with a stair up to it, bales stacked under the roof. Empty the way an empty building is — swept, not abandoned — with a lantern on a beam that has never had oil in it.', 6400)
    else toast('Another barn, laid out exactly like the last one. Same stair, same loft, same cold lantern.', 4200)
    audio.doorOpen(true)
  },
  weeds() {
    audio.wind(0.7)
    toast('The grass here is over your head, and when the wind gets under it the whole patch moves as one body. Nothing in it. Nothing under it but soil the plough never turned — and seed heads catching in your sleeves as you push through.', 5600)
  },
  canolaNear() {
    audio.click()
    setObjective('A patch of yellow in all this gold. The wiki says walking into canola leads to Level 184 — this build does not go there, but the patch is real.')
    toast('Yellow flowers, waist high, in a field of wheat and barley. A patch of canola, exactly where the wiki says one turns up. The way it is described, you are supposed to walk into it.', 6200)
  },
  canola() {
    audio.whisper()
    game.glitchSpike = Math.max(game.glitchSpike, 0.4)
    hurtSanity(3)
    toast('You push in up to your shoulders. The flowers close over your head and the light goes yellow, and then it goes ordinary again: you are standing in the patch with the field exactly where you left it. Level 184 is not built yet. Nothing came for you.', 6200)
  },
  gateNear(ev) {
    audio.click()
    game.glitchSpike = Math.max(game.glitchSpike, 0.25)
    toast(`The track straightens and the hedgerows fall away: a pair of posts, a board across them, and mist standing under it like a curtain with nothing behind it. ${Math.round(ev.metres)} m. This is what the boards have been counting.`, 6000)
    setObjective('Walk under the LEVEL 11 board. That is the way on.')
  },
  exit() { audio.click() },
  back() {
    toast('You climb back over the stile. The wheat gives way to a lot, a sidewalk, a street with no lights on it, and midnight. You do not remember the walk, but the suburb is exactly where you left it.', 5600)
    setTimeout(() => startNoclip('level9', { x: 0, z: -1 }), 600)
  },
  rainStart() {
    audio.rain(1, 3.0)
    if (once('l10rain', 'Rain: light, brief, and it does not change the colour of the sky at all. The wiki says it does this every so often. It will do it for ever.', 5600)) audio.wind(0.8)
  },
  rainEnd() { audio.wind(0.6) },
  gust() {
    audio.wind(1)
    if (Math.random() < 0.4) toast('A gust goes through the crop, lays it all one way, and lets it back up.', 3200)
  },
  arrive() { game.glitchSpike = Math.max(game.glitchSpike, 0.2) }
}
function updateLevel10(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL10_EVENTS[ev.type]) LEVEL10_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  if (fx) {
    if (fx.sanity) hurtSanity(fx.sanity * dt)
    if (fx.slow < 1) stats.staminaDelay = Math.max(stats.staminaDelay, 0.25)
  }
  const st = world.near
  // the weather owns the fog: it thickens in the rain and lets go again
  scene.fog.density = 0.03 + st.rain * 0.014
  scene.fog.color.setHex(st.rain > 0.45 ? 0xa4aa9e : 0xb3b8ab)
  // the hiss of it on the crop, re-armed while it lasts
  game.rainSfxT = (game.rainSfxT || 0) - dt
  if (st.rain > 0.25 && game.rainSfxT <= 0) { game.rainSfxT = 2.4; audio.rain(1, 3.2) }
  const toGo = Math.max(0, Math.round(world.exit.z - controller.pos.z))
  if (prox > 0.55) setObjective('The LEVEL 11 board is over the track, the mist is under it. Walk on.')
  else if (st.inWater) setObjective('You are standing in a lake. It is clean, cold and safe to drink — and the wiki says swimming into one of them leads to somewhere else entirely.')
  else if (st.progress > 0.01) setObjective(`The track runs north under the crop. ${toGo} m to the LEVEL 11 board — keep walking.`)
  else if (st.rain > 0.4) setObjective('Rain: light, brief, cold. Any dirt track north leaves this level — follow one and keep to it.')
  else setObjective(LEVEL_COPY.level10.objective)
  if (Math.random() < dt * 0.035) toast(L10_WHISPERS[(Math.random() * L10_WHISPERS.length) | 0], 3600)
}

// ============================ Level 11 rules (The City That Never Sleeps) ============================
const LEVEL11_EVENTS = {
  exit() {
    audio.click()
    startNoclip(NEXT_LEVEL.level11, world.exitPush)
  },
  window() {
    // the wiki: "several reports say a Window Entity within Level 11 can be
    // used as a guideline to safely no-clip in" — this is that window
    audio.click()
    game.glitchSpike = Math.max(game.glitchSpike || 0, 0.3)
    toast('A window that was not there a breath ago. Behind the glass: a white room, a table, a chair — lit like an operating room. The glass is cold.', 4600)
    startNoclip('level12', { x: 0, z: 1 })
  }
}
function updateLevel11(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL11_EVENTS[ev.type]) LEVEL11_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  if (fx && fx.sanity) hurtSanity(fx.sanity * dt)
  const toGo = Math.max(0, Math.round(world.exit.z - controller.pos.z))
  if (prox > 0.55) setObjective('The exit barricade is ahead across the avenue. Walk through or press [E].')
  else if (world.near.progress > 0.15) setObjective(`Avenue runs north. ${toGo} m to the next exit barricade.`)
  else setObjective(LEVEL_COPY.level11.objective)
}

// ============================ Level 12 rules (Matrix) ============================
// "A small, brightly lit, white-painted room containing nothing more than a
// table and a chair" — plus an adjacent locked door, a black hole under the
// table, and an infinite white abyss of bland, beaten-up furniture. The wiki's
// escape works like this (Cmdr. Harris, Provisional Team Matrix): sit on the
// chair for ~15 minutes, get up, try the door (it is locked), take a nook
// into the white, find one of the copycat doors, come back through it, then
// wait exactly one hour and try the door again. 1 real second = 1 game minute.
const LEVEL12_EVENTS = {
  sit() {
    once('l12sit', 'You settle into the chair. It is comfortable. That should worry you.', 3600)
  },
  stood() {},
  sitDone() {
    once('l12sitdone', 'Fifteen minutes in the chair. Somewhere, something noticed.', 3800)
    game.glitchSpike = Math.max(game.glitchSpike || 0, 0.3)
  },
  doorLocked() {
    audio.doorRattle()
    once('l12locked', 'The door does not move. Of course it does not move.', 3200)
  },
  doorOpening() { audio.doorOpen(false) },
  copied() {
    // the copycat door "brings you back there if you walk through 'em" — land in
    // the room's south-east corner, clear of the table and chair colliders, facing the table
    controller.pos.set(1.9, 0, -1.55)
    controller.velY = 0
    controller.yaw = 2.256
    controller.pitch = -0.06
    game.arriveFade = 1.15
    game.glitchSpike = Math.max(game.glitchSpike || 0, 0.35)
    toast('The door shuts behind you. Warm room, white light, one table — you are back.', 4200)
  },
  missed() {
    hurtSanity(2)
    game.glitchSpike = Math.max(game.glitchSpike || 0, 0.25)
    toast('An hour passes. Nothing happens. Whatever this place was waiting for, it lost interest.', 4600)
  },
  fog() {
    hurtSanity(0.6)
    once('l12fog', 'The memories feel… foggy. They were never that clear.', 3400)
  },
  doorOpen() {
    audio.doorOpen(true)
    // the wiki: the door "should lead to one of the early Levels" — only
    // Levels 1, 4 and 10 are built, so the opening is one of those
    const pool = ['level1', 'level4', 'level10']
    const pick = pool[(Math.random() * pool.length) | 0]
    toast('The door opens.', 2000)
    startNoclip(pick, { x: 0, z: 1 })
  }
}
function updateLevel12(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL12_EVENTS[ev.type]) LEVEL12_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  if (fx) hurtSanity(fx.sanity * dt)
  const n = world.near
  if (n.phase === 'open') setObjective('The door is open. Walk through it.')
  else if (n.phase === 'wait') {
    setObjective(`Back in the room. Wait for exactly one hour, then try the door. An hour from now — ${Math.floor(n.waitMin)} game-minutes have passed.`)
  } else if (n.phase === 'outside') setObjective('The door is locked. Take one of the nooks into the white, and find one of the doors out there.')
  else if (n.phase === 'door') setObjective('The chair has had its fifteen minutes. Get up and try the door.')
  else setObjective(`Sit on the chair. ${Math.max(0, Math.ceil(15 - n.sitMin))} of 15 minutes to go…`)
}

// ============================ Level 154 rules (The Laser Game) ============================
const LEVEL154_EVENTS = {
  enterRoom(ev) {
    audio.click()
    game.glitchSpike = Math.max(game.glitchSpike, 0.25)
    setObjective(`${ev.name} — cross the lasers to the pedestal and take the pendant. [E]`)
    toast(`${ev.name}. The door locks behind you.`, 3600)
  },
  win(ev) {
    audio.keycardBeep(true)
    game.glitchSpike = 0.6
    toast(`${ev.name} — won. The pendant is warm. The light lets you go.`, 4200)
    startNoclip('level1', { x: 0, z: 0 }) // the prize carries you back to Level 1
  },
  lose(ev) {
    audio.powerDown()
    toast(`${ev.name} — lost. The beams die. The door unlocks. Find another.`, 4200)
    setObjective(LEVEL_COPY.level154.objective)
  },
  burn(ev) {
    game.glitchSpike = Math.max(game.glitchSpike, 0.5)
    audio.sting()
    if (Math.random() < 0.5) toast('The beam bites. Skin remembers heat.', 1600)
  },
  casing(ev) { audio.powerUp(); toast('The casing lifts. Take the pendant.', 2600) },
  prism(ev) { audio.click() }
}
function updateLevel154(dt, prox) {
  for (const ev of world.events.splice(0)) if (LEVEL154_EVENTS[ev.type]) LEVEL154_EVENTS[ev.type](ev)
  const fx = world.playerEffect
  if (fx) hurtSanity(fx.sanity * dt)
}

// ============================ helpers ============================
function pointBlocked(x, z, pad = 0.4) {
  for (const c of world.colliders) {
    if (x < c.minX - pad || x > c.maxX + pad || z < c.minZ - pad || z > c.maxZ + pad) continue
    if (!c.seg) return true
    const { ax, az, bx, bz, r } = c.seg // capsule wall: min/max are only its bounds
    const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez
    const u = l2 ? THREE.MathUtils.clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1) : 0
    if (Math.hypot(x - ax - ex * u, z - az - ez * u) < r + pad) return true
  }
  return false
}
function rayWallDist(origin, dir, maxDist = 40) {
  let best = maxDist
  for (const c of world.colliders) {
    if (c.crouchGate) continue
    if (c.seg) { // ray against the capsule's spine is close enough for focus
      const { ax, az, bx, bz } = c.seg, ex = bx - ax, ez = bz - az
      const den = dir.x * ez - dir.z * ex
      if (Math.abs(den) < 1e-8) continue
      const d = ((ax - origin.x) * ez - (az - origin.z) * ex) / den
      const u = ((ax - origin.x) * dir.z - (az - origin.z) * dir.x) / den
      if (d > 0.01 && d < best && u >= 0 && u <= 1) best = d
      continue
    }
    let tmin = 0, tmax = maxDist
    if (Math.abs(dir.x) < 1e-8) { if (origin.x < c.minX || origin.x > c.maxX) continue }
    else {
      let t1 = (c.minX - origin.x) / dir.x, t2 = (c.maxX - origin.x) / dir.x
      if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2)
      if (tmin > tmax) continue
    }
    if (Math.abs(dir.z) < 1e-8) { if (origin.z < c.minZ || origin.z > c.maxZ) continue }
    else {
      let t1 = (c.minZ - origin.z) / dir.z, t2 = (c.maxZ - origin.z) / dir.z
      if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2)
      if (tmin > tmax) continue
    }
    if (tmin < best && tmin > 0.01) best = tmin
  }
  return best
}
const fmtVHS = (t) => {
  const h = Math.floor(t / 3600), m = String(Math.floor(t / 60) % 60).padStart(2, '0'), s = String(Math.floor(t) % 60).padStart(2, '0')
  return `SP ${h}:${m}:${s}`
}

// ============================ hallucinatory figure (Level 0) ============================
function updateFigure(dt) {
  const fig = world.figure
  if (!fig) return
  const fwd = controller.forward()
  if (!game.figure.active) {
    game.figureTimer -= dt
    if (game.figureTimer <= 0 && stats.sanity < 78 && !world.inManila(controller.pos.x, controller.pos.z)) {
      game.figureTimer = 30 + Math.random() * 45
      // try to place it down a corridor ahead of the player
      for (let tries = 0; tries < 8; tries++) {
        const ang = Math.atan2(fwd.z, fwd.x) + (Math.random() - 0.5) * 0.7
        const d = 13 + Math.random() * 7
        const x = controller.pos.x + Math.cos(ang) * d
        const z = controller.pos.z + Math.sin(ang) * d
        if (x < 1 || z < 1 || x > level.W * level.CELL - 1 || z > level.H * level.CELL - 1) continue
        if (pointBlocked(x, z, 0.5)) continue
        fig.position.set(x, 0, z)
        fig.rotation.y = Math.atan2(controller.pos.x - x, controller.pos.z - z)
        fig.visible = true
        game.figure.active = true
        game.figure.life = 0; game.figure.gazeTime = 0
        audio.whisper()
        break
      }
    }
    return
  }
  game.figure.life += dt
  const toFig = new THREE.Vector3().subVectors(fig.position, camera.position)
  const dist = toFig.length()
  toFig.normalize()
  const looking = toFig.dot(fwd) > 0.92
  if (looking) game.figure.gazeTime += dt; else game.figure.gazeTime = 0
  // it is never there when you get close, and never there when stared at
  if (dist < 7 || game.figure.gazeTime > 0.7 || game.figure.life > 9) {
    fig.visible = false
    game.figure.active = false
    if (dist < 7) { audio.whisper(); hurtSanity(3) }
  }
}

// ============================ resize ============================
function onResize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  composer.setSize(innerWidth, innerHeight)
  const s = renderer.getDrawingBufferSize(new THREE.Vector2())
  filmU.uRes.value.set(s.x, s.y)
}
addEventListener('resize', onResize)

// ============================ main loop ============================
const clock = new THREE.Clock()
const camDir = new THREE.Vector3()
let elapsed = 0
let focusSmooth = 9
let batteryUiTimer = 0

// The frame body lives in step(); animate() is only the guard around it. A
// throw anywhere inside the frame used to leave the last good frame on screen
// forever — the game looked *frozen* with a silent console. Now the frame is
// reported and the loop keeps going, so a bug costs one frame instead of the
// whole session.
function animate() {
  requestAnimationFrame(animate)
  try {
    step()
  } catch (err) {
    noteError('frame', err)
  }
}

function step() {
  // ?debugpos stats: accumulate the whole frame (scene + shadow + post passes)
  // in renderer.info instead of only the composer's last pass
  renderer.info.autoReset = false
  renderer.info.reset()
  const dt = Math.min(clock.getDelta(), 0.05)
  elapsed += dt
  const t = elapsed
  const st = game.state

  // ----- camera / player by state -----
  if (st === 'title') {
    // slow ambient drift through Level 0: a gentle breathing sway + a wide,
    // unhurried pan that keeps the maze moving behind the thin UI. The drift
    // stays well inside the spawn cell so the camera never clips a wall.
    const sp = level.spawnWorld
    const baseY = sp.y || 0
    const driftX = Math.sin(t * 0.05) * 0.32
    const driftZ = Math.cos(t * 0.041) * 0.32
    camera.position.set(sp.x + driftX, baseY + 1.62 + Math.sin(t * 0.7) * 0.02, sp.z + driftZ)
    const yaw = sp.yaw + Math.sin(t * 0.05) * 0.7 + Math.sin(t * 0.11) * 0.04
    camera.rotation.set(
      -0.05 + Math.sin(t * 0.09) * 0.04 + Math.sin(t * 0.9) * 0.004,
      yaw,
      Math.sin(t * 0.037) * 0.008
    )
    controller.yaw = sp.yaw; controller.pitch = 0
    controller.pos.set(sp.x, baseY, sp.z)
  } else if (st === 'playing') {
    game.runTime += dt
    game.levelRunTime += dt
    // Level 7 hands the controller the water it is standing in (or under):
    // the wave height under the player is the waterline, so treading water
    // bobs with the swell and the breath bar knows how deep the eyes are.
    const water = levelName === 'level7'
      ? world.waterAt(controller.pos.x, controller.pos.z, controller.pos.y, t)
      : null
    controller.update(dt, world.colliders, {
      staminaOk: stats.stamina > 1,
      slowFactor: world.playerEffect ? world.playerEffect.slow : 1,
      // levels with raised floors (Level 10's barn lofts) hand in a height probe
      groundAt: world.groundAt || null,
      water
    })
    // Level 8's gravity pockets tilt the camera (the floor pulls at a slant)
    controller.tilt = levelName === 'level8' && world.playerEffect ? (world.playerEffect.tilt || 0) : 0
    if (controller.moving) game.distance += controller.speedNow * dt
    camera.getWorldDirection(camDir)
    // ---- stamina & sanity (PlayerStats) ----
    const nearInfo = game.nearestInfo
    // Level 12 is a brightly lit white room with no fixtures to probe: it is never dark.
    const dark = levelName === 'level12' ? false : (!nearInfo || nearInfo.dist > 11 || nearInfo.fixture.value < 0.3)
    const safeNow = (world.inSafe || world.inManila)(controller.pos.x, controller.pos.z)
    if (levelName === 'level0') {
      if (safeNow && !game.manilaFound) {
        game.manilaFound = true
        setObjective('THE MANILA ROOM — the hum softens here. You can breathe. You can be seen.')
        audio.whisper() // this one is almost kind
      }
    } else if (safeNow && !game.corridorFound) {
      game.corridorFound = true // Level 1's corridors, or Level 2's EL3A
      if (levelName === 'level2') toast('EL3A — OFFICE SPACE. Warm light, a kettle, a map. Nothing follows you in here.', 4600)
      else if (levelName === 'level3') toast('BASE GAMMA. Warm light, a kettle, a working television — showing static. Nothing follows you in here. Mind the finger prick on your way out.', 5200)
      else if (levelName === 'level4') toast('BASE OMEGA — M.E.G. headquarters. Bunks, lanterns, guards at the elevator. Stock up here: the Almond Water only gets rarer from here down.', 5400)
      else if (levelName === 'level69') toast('A CAR. The fog pulls back a few metres and stays there, sulking. Inside this bubble nothing comes down out of the dark. Do not wander far.', 5600)
      else if (levelName === 'level9') toast('A HOUSE. Four walls, a sofa, a dead television, and no lamp you have to thank for it. Nothing in the mist can reach you past a threshold.', 5200)
      else if (levelName === 'level10') toast('A BARN. Boards, beams, a hay loft, and daylight coming through the gaps in it. Nothing out here hunts you, but a barn is the only place on this level with a roof over your head — stand in it and the rain cannot get at you.', 5400)
      else if (levelName === 'level11') toast('A LIT LOBBY. Quiet, dry, and safe enough to catch your breath.', 4200)
      else if (levelName === 'level7') toast('THE ENTRANCE ROOM. The only dry floor on Level 7: a bookcase, a coffee table, one chair, a working fluorescent and a puddle no deeper than a puddle. Breathe here. The doorway in the floor is the sea.', 6000)
      else if (levelName === 'level8') {
        if (world.near && world.near.zone === 'outpost') toast('OUTPOST HOLLOW NEST — a fire, a roof of canvas, and M.E.G. people who got this far. Nothing follows you in here.', 5600)
        else toast('THE TEMPLE — Amor Incrementum holy ground. Nothing here touches you. Do not harm the fungi.', 5200)
      }
      else {
        setObjective('THE CORRIDORS — honest geometry. Safe, dark, and boring. Recover here.')
        audio.whisper()
      }
    }
    // Safe levels hold sanity still; Level 1 only drains while a Flickering
    // has the lights out, and then slowly. Safe havens still restore sanity.
    const flickerBlackout = levelName === 'level1' && !!(world.flicker && world.flicker.active)
    const sanityDrain = flickerBlackout ? L1_FLICKER_DRAIN
      : SAFE_SANITY_LEVELS.has(levelName) ? 0
        : levelName === 'level7' ? 0 // the ocean is only a threat once your breath is gone
          : levelName === 'level8' ? 0 // Level 8 runs its own model: light, cold water, gas, the Hive, gravity
            : levelName === 'level12' ? 0.08 // Matrix: a white room, no darkness — just a slow leak (the fog events hurt more)
              : null
    stats.update(dt, {
      sprinting: controller.sprinting, moving: controller.moving,
      crouching: controller.crouchAmount > 0.4, inManila: safeNow,
      dark, sanityDrain,
      figureActive: game.figure.active || (levelName !== 'level0' && world.smiler.active && world.smiler.dist < 8)
    })
    // ---- collapse at zero sanity (soft fail — you wake at spawn) ----
    if (stats.sanity <= 0 && game.collapseT < 0) {
      game.collapseT = 0
      audio.whisper(); setTimeout(() => audio.scratch(), 500)
    }
    // ---- objectives / hints ----
    const prox = world.exitProximity(controller.pos.x, controller.pos.z)
    if (levelName === 'level1') {
      // consume Level 1 world events (Flickering, Smiler, crates)
      for (const ev of world.events.splice(0)) {
        if (ev === 'flickerStart') {
          audio.powerDown()
          if (!game.flickerSeen) {
            game.flickerSeen = true
            toast('THE FLICKERING. Kill your light. Green EXIT — get to the corridors.', 5200)
            setObjective('Do NOT be the only light in the halls. Feel your way to the green EXIT.')
          } else toast('The Flickering. You know the drill.', 2400)
        } else if (ev === 'flickerEnd') {
          audio.powerUp()
          toast('The lights stagger back. Count your fingers.', 2600)
        } else if (ev === 'smilerCaught') {
          // Level 1 is a safe floor: getting caught is all sting, no sanity loss
          game.glitchSpike = 1.2
          audio.sting()
          toast('It found your light.', 3200)
        } else if (ev === 'toLevel154') {
          startNoclip('level154', { x: 0, z: 0 })
        }
      }
      // the Smiler still hunts your light (and still spikes the glitch if it
      // reaches you), but safe-floor Level 1 never drains sanity for it
      if (world.smiler.active && world.smiler.dist < 10) {
        if (!game.smilerSeen && world.smiler.dist < 15) {
          game.smilerSeen = true
          audio.whisper()
          toast('Something is smiling in the dark. Turn your light OFF.', 4200)
        }
      }
      // distant pipe clangs
      game.clangTimer -= dt
      if (game.clangTimer <= 0) {
        game.clangTimer = 7 + Math.random() * 15
        audio.clang()
      }
      if (prox > 0.4 && !game.exitHinted) {
        game.exitHinted = true
        setObjective('Pipes. Dials. Cold mineral air. This way is Level 2 — keep walking.')
      } else if (!game.flickerSeen && game.levelRunTime > 55) {
        setObjective('The lights have been steady too long. They will not stay that way.')
      } else if (!game.corridorFound && game.levelRunTime > 20) {
        setObjective('Look for a green EXIT light — corridor doors keep the dark honest.')
      }
    } else if (levelName === 'level2') updateLevel2(dt, prox)
    else if (levelName === 'level3') updateLevel3(dt, prox)
    else if (levelName === 'level4') updateLevel4(dt, prox)
    else if (levelName === 'level5') updateLevel5(dt, prox)
    else if (levelName === 'level6') updateLevel6(dt, prox)
    else if (levelName === 'level7') updateLevel7(dt, prox)
    else if (levelName === 'level8') updateLevel8(dt, prox)
    else if (levelName === 'level9') updateLevel9(dt, prox)
    else if (levelName === 'level10') updateLevel10(dt, prox)
    else if (levelName === 'level11') updateLevel11(dt, prox)
    else if (levelName === 'level12') updateLevel12(dt, prox)
    else if (levelName === 'level69') updateLevel69(dt, prox)
    else if (levelName === 'level154') updateLevel154(dt, prox)
    else {
      if (prox > 0.5 && !game.exitHinted) {
        game.exitHinted = true
        setObjective('That wall is flickering WRONG. Walk at it. Throw yourself through. [E]')
      } else if (game.runTime > 150 && !game.exitHinted && !game.hinted2min) {
        game.hinted2min = true
        setObjective('Listen for a wall that buzzes a half-step off the mains hum…')
      } else if (stats.sanity < 25 && !game.manilaFound) {
        setObjective('Your hands won\'t stop shaking. Almond Water. The Manila Room. Anything.')
      }
    }
    // ---- noclip / threshold crossing ----
    // A level may name where the crossing goes (Level 7: the cave is Level 8,
    // the wooden door is Level 9). Any other value is the level's own exit.
    if (game.state === 'playing') {
      const crossed = world.crossedExit(controller.pos.x, controller.pos.z, controller.pos.y)
      if (crossed) startNoclip(crossed === 'level9' ? 'level9' : undefined, world.exitPush)
    }
  } else if (st === 'reading') {
    controller.time += dt
    controller.applyCamera(dt)
  } else if (st === 'ending') {
    game.endingT += dt
    const et = game.endingT
    // push through the threshold, camera rolls and pitches as reality lets go
    const push = game.endPush
    if (push) {
      controller.pos.x += push.x * dt * 2.2
      controller.pos.z += push.z * dt * 2.2
    }
    controller.time += dt
    controller.applyCamera(dt)
    if (levelName !== 'level2') {
      camera.rotation.z += et * dt * 0.9
      camera.rotation.x -= et * dt * 0.35
    }
    if (et > 1.55) {
      if (game.endTarget) arriveLevel(game.endTarget)
      else { showComingSoon(); filmU.uFadeWhite.value = 0 }
    }
  }

  // collapse fade handling
  if (game.collapseT >= 0) {
    game.collapseT += dt
    const ct = game.collapseT
    filmU.uFadeBlack.value = ct < 1 ? ct : Math.max(0, 1 - (ct - 1) * 0.7)
    if (ct >= 1.05 && stats.sanity <= 0) {
      controller.pos.copy(spawnPos)
      if (levelName === 'level2' && game.corridorFound) controller.pos.set(level.el3a.x, 0, level.el3a.z) // someone dragged you home
      else if (levelName === 'level3' && game.corridorFound) controller.pos.set(level.baseGammaCenter.x, 0, level.baseGammaCenter.z) // Gamma collects its strays
      controller.yaw = level.spawnWorld.yaw; controller.pitch = 0
      controller.velY = 0
      stats.refillBreath(100)
      stats.sanity = 30; game.collapses++
      toast(LEVEL_COPY[levelName].collapse, 4200)
      setObjective(defaultObjective())
    }
    if (ct > 2.6) { game.collapseT = -1; filmU.uFadeBlack.value = 0 }
  } else if (game.blink > 0) { // through a void room
    game.blink = Math.max(0, game.blink - dt * 1.3)
    filmU.uFadeBlack.value = Math.min(1, game.blink)
  }

  // ----- world animation -----
  const playerX = controller.pos.x, playerZ = controller.pos.z
  const holdingFlashNow = hotbar.currentId() === 'flashlight'
  const lightOnNow = game.flashlightOn && holdingFlashNow && levelName !== 'level6'
  world.update(dt, t, playerX, playerZ, camera.position, levelName !== 'level0' ? {
    flashlightOn: lightOnNow,
    sprinting: controller.sprinting,
    camYaw: controller.yaw,
    camDir,
    fwd: { x: -Math.sin(controller.yaw), z: -Math.cos(controller.yaw) },
    playing: st === 'playing' && game.collapseT < 0 && $('pauseOverlay').classList.contains('hidden'),
    moving: controller.moving, crouching: controller.crouchAmount > 0.4,
    playerY: controller.pos.y, playerTop: controller.pos.y + controller.eyeHeight,
    viewH: innerHeight * renderer.getPixelRatio(),
    camera
  } : undefined)
  syncLevelMusic() // Level 5 jazz: loop during gameplay, swell near the turntables

  // periodic info: nearest fixture (hum/sanity), flicker distance
  game.infoTimer -= dt
  if (game.infoTimer <= 0) {
    game.infoTimer = 0.15
    game.nearestInfo = world.nearestOnFixture(playerX, playerZ)
    let best = 999
    for (const f of world.fixtures) {
      if (f.state !== 'flicker' || (f.circuit && !f.circuit.powered)) continue
      const dx = f.x - playerX, dz = f.z - playerZ
      const d2 = dx * dx + dz * dz
      if (d2 < best * best) best = Math.sqrt(d2)
    }
    game.nearestFlickerDist = best
  }

  // ----- overhead shadow light follows (snapped to reduce shimmer) -----
  // It only earns its light when a live fixture is actually overhead —
  // dead stretches stay truly dark (flashlight territory).
  const lit = world.litNear ? world.litNear(playerX, playerZ) : 1
  overheadShadow.intensity += (9 * lit * lit - overheadShadow.intensity) * Math.min(1, dt * 9) // quadratic: lit 0.07 (dead stretch) -> 0.04, effectively off; full light unchanged
  const snapX = Math.round(playerX * 2) / 2, snapZ = Math.round(playerZ * 2) / 2
  const ceilingY = Number.isFinite(level.WALL_H) ? level.WALL_H : 8
  overheadShadow.position.set(snapX, ceilingY - 0.04, snapZ)
  overheadShadow.target.position.set(snapX + Math.sin(controller.yaw) * -0.4, 0, snapZ + Math.cos(controller.yaw) * -0.4)
  overheadShadow.target.updateMatrixWorld()

  // ----- flashlight / battery -----
  const holdingFlash = holdingFlashNow
  const lightOn = lightOnNow
  if (game.flashlightOn && holdingFlash) {
    // Level 8 entropy: batteries run down faster than they should down here
    if (stats.drainBattery(dt * (levelName === 'level8' ? L8_ENTROPY : 1))) {
      game.flashlightOn = false
      toast('The flashlight dies. Somewhere behind a wall, something scratches.')
      audio.click()
      refreshVM(); hotbar.refresh()
    }
    batteryUiTimer -= dt
    if (batteryUiTimer <= 0) { batteryUiTimer = 0.6; hotbar.refresh() }
  }
  if (lightOn) {
    let flick = 1
    if (stats.battery < 0.18) {
      const h = Math.abs(Math.sin(Math.floor(t * 9) * 12.9) * 43758) % 1
      flick = h > 0.45 ? 1 : 0.25
    }
    flashlight.intensity = 115 * flick
    beamMat.uniforms.uIntensity.value = 0.16 * flick
    beam.visible = true
  } else {
    flashlight.intensity = 0
    beam.visible = false
  }
  const flashVM = vmModels.flashlight
  if (flashVM) flashVM.userData.lensMat.emissiveIntensity = lightOn ? 2.2 : 0
  const camVM = vmModels.camcorder
  if (camVM) {
    camVM.userData.tallyMat.color.setHex(game.camcorderOn ? 0xff2222 : 0x330000)
    camVM.userData.screenMat.emissiveIntensity = game.camcorderOn ? 1.2 : 0.35
  }

  // ----- camcorder VHS amount + FOV -----
  const wantVhs = (game.camcorderOn && hotbar.currentId() === 'camcorder' && (st === 'playing' || st === 'reading')) ? 1 : 0
  game.vhsAmt += (wantVhs - game.vhsAmt) * Math.min(1, dt * 5)
  $('vhsOverlay').classList.toggle('hidden', game.vhsAmt < 0.4)
  if (game.vhsAmt >= 0.4) $('vhsTime').textContent = fmtVHS(game.runTime)
  let targetFov = 74
  if (controller.sprinting && controller.moving) targetFov += 6
  if (wantVhs) targetFov *= 0.82
  if (Math.abs(camera.fov - targetFov) > 0.1) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7)
    camera.updateProjectionMatrix()
  }

  // ----- viewmodel visibility / bob / drink anim -----
  if (st === 'playing') refreshVM()
  if (st === 'title' || st === 'ending' || st === 'soon') {
    for (const k of Object.keys(vmModels)) vmModels[k].visible = false
  }
  {
    const bobY = Math.sin(controller.bobPhase * 2) * 0.012 * controller.bobAmount
    const bobX = Math.cos(controller.bobPhase) * 0.008 * controller.bobAmount
    vmGroup.position.set(bobX, bobY + Math.sin(t * 1.35) * 0.002, 0)
    if (game.drinkT >= 0) {
      game.drinkT += dt
      const k = Math.min(1, game.drinkT / 0.9)
      vmGroup.position.y += Math.sin(k * Math.PI) * 0.13
      vmGroup.rotation.x = -Math.sin(k * Math.PI) * 0.45
      if (k >= 1) { game.drinkT = -1; vmGroup.rotation.x = 0 }
    }
  }

  // ----- audio -----
  if (st === 'playing') {
    audio.update(dt, {
      flickerDist: game.nearestFlickerDist,
      inManila: (world.inSafe || world.inManila)(playerX, playerZ),
      sanity: stats.sanity, time: t,
      flickerActive: levelName !== 'level0' && world.flicker.active,
      machinery: world.machinery || 0
    })
    // hallucination schedule
    game.whisperTimer -= dt
    if (game.whisperTimer <= 0) {
      game.whisperTimer = (stats.sanity < 60 ? 12 : 24) + Math.random() * 26
      audio.whisper()
    }
    game.scratchTimer -= dt
    if (game.scratchTimer <= 0) {
      game.scratchTimer = 20 + Math.random() * 40
      audio.scratch()
    }
    updateFigure(dt)
    interaction.update(true)
  } else {
    interaction.update(false)
  }

  // ----- HUD -----
  if (st === 'playing' || st === 'reading') {
    $('staminaBar').style.width = `${stats.stamina}%`
    $('sanityBar').style.width = `${stats.sanity}%`
    $('staminaBar').classList.toggle('low', stats.stamina < 20)
    $('sanityBar').classList.toggle('low', stats.sanity < 25)
    $('batteryBar').style.width = `${stats.battery * 100}%`
    $('batteryBar').classList.toggle('low', stats.battery < 0.18)
    // BREATH is a Level 7 bar: hidden everywhere else
    $('breathBar').style.width = `${stats.breath}%`
    $('breathBar').classList.toggle('low', stats.breath < 30)
    $('breathRow').classList.toggle('hidden', levelName !== 'level7')
  }

  // ----- afterimage gaze + persistence -----
  camera.getWorldDirection(camDir)
  const gaze = (st === 'playing' || st === 'title') ? world.gazeIntensity(camera.position, camDir) : 0
  if (gaze > game.afterimage) game.afterimage = Math.min(1, game.afterimage + dt * 5 * gaze + dt * 0.6)
  else game.afterimage = Math.max(0, game.afterimage - dt * 0.32) // lingers: persistence of vision
  if (gaze > 0.9) game.afterimage = Math.min(1.15, game.afterimage + dt * 2)

  // ----- film uniforms -----
  const sanity01 = stats.sanity / 100
  game.glitchTimer -= dt
  if (game.glitchTimer <= 0) {
    game.glitchTimer = 5 + Math.random() * 11
    if (stats.sanity < 55) game.glitchSpike = Math.min(0.8, game.glitchSpike + 0.35 + (55 - stats.sanity) * 0.008)
  }
  game.glitchSpike = Math.max(0, game.glitchSpike - dt * 0.5)
  const exitProx = world.exitProximity(playerX, playerZ)
  filmU.uTime.value = t
  filmU.uGrain.value = 0.045 + (1 - sanity01) * 0.11 + (world.figure && world.figure.visible ? 0.04 : 0)
  filmU.uChroma.value = 0.0016 + (1 - sanity01) * 0.005
  filmU.uVignette.value = 0.55 + controller.crouchAmount * 0.08
  filmU.uVigPulse.value = stats.sanity < 38 ? (38 - stats.sanity) / 38 : 0
  filmU.uVhs.value = game.vhsAmt
  filmU.uSat.value = 1 - (1 - sanity01) * 0.28 - game.vhsAmt * 0.18
  filmU.uAfter.value = Math.min(1, game.afterimage)
  let glitch = exitProx * 0.8 + game.glitchSpike + (world.figure && world.figure.visible ? 0.22 : 0) + game.vhsAmt * 0.08
  if (st === 'ending') {
    glitch = Math.min(1.6, game.endingT * 1.15)
    filmU.uFadeWhite.value = THREE.MathUtils.smoothstep(game.endingT, 0.85, 1.5)
    filmU.uDistort.value = 0.055 + game.endingT * 0.3
  } else if (st !== 'soon') {
    filmU.uDistort.value = 0.055 + game.vhsAmt * 0.04
  }
  filmU.uGlitch.value = glitch
  // arrival white-fade after an exit
  if (game.arriveFade > 0) {
    game.arriveFade = Math.max(0, game.arriveFade - dt * 0.7)
    filmU.uFadeWhite.value = Math.min(1, game.arriveFade)
  }
  bloom.strength = (levelName === 'level2' ? 0.42 : 0.36) + game.afterimage * 0.45 + exitProx * 0.15

  // ----- DOF focus on the wall ahead -----
  if (bokeh && bokeh.uniforms && bokeh.uniforms.focus) {
    const hit = rayWallDist(camera.position, camDir, 42)
    const targetFocus = THREE.MathUtils.clamp(hit * 0.92, 2.2, 34)
    focusSmooth += (targetFocus - focusSmooth) * Math.min(1, dt * 3)
    bokeh.uniforms.focus.value = focusSmooth
  }

  // ----- adaptive quality -----
  game.fpsAcc += dt; game.fpsFrames++
  game.fpsTimer += dt
  if (game.fpsTimer > 2.5) {
    const fps = game.fpsFrames / Math.max(game.fpsAcc, 0.001)
    game.fpsTimer = 0; game.fpsAcc = 0; game.fpsFrames = 0
    if (fps < 40 && game.qualityStep < 3 && st === 'playing') {
      game.qualityStep++
      const scale = getSettings().resolutionScale // never fight the user's resolution slider
      if (game.qualityStep === 1 && bokeh) bokeh.enabled = false
      else if (game.qualityStep === 2) { renderer.setPixelRatio(1.2 * scale); onResize() }
      else if (game.qualityStep === 3) {
        renderer.setPixelRatio(1.0 * scale); onResize()
        world.group.traverse((o) => { if (o.isMesh && o.renderOrder === 6) o.visible = false })
      }
    }
  }

  composer.render()

  if (DIAG_MODE) {
    beat('frame', {
      fps: Math.round(1 / Math.max(dt, 0.0001)),
      calls: renderer.info.render.calls,
      tris: renderer.info.render.triangles,
      programs: renderer.info.programs ? renderer.info.programs.length : -1,
      breath: Math.round(stats.breath),
      near: world && world.near ? { submerged: world.near.submerged, eye: +world.near.eyeDepth.toFixed(1), zone: world.near.zoneId } : null
    })
  }
}
animate()

