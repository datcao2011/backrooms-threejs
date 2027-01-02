import * as THREE from 'three'
import {
  BinBuilder, setTransform, box, plane, cylinder, cone, blob, frameInto
} from '../geom/BinBuilder.js'
import { makeCityTextures } from '../textures.js'
import { thermosMesh, energyBarMesh, batteryMesh, flashlightPropMesh } from '../props/propBuilders.js'
import {
  CELL, ROAD, SIDEWALK, BLOCK, NEAR_R, FAR_R, EXIT_FIRST, EXIT_EVERY,
  buildCell, isExitRow, mulberry32, hash2
} from './level11.js'

const GROUND_CELLS = 7
const LOBBY_H = 3.2   // ground-floor lobby ceiling
const LOBBY_WT = 0.3  // lobby wall thickness
const DOOR_W = 2.6    // doorway width
const DOOR_H = 2.7    // doorway height
const FLOOR_H = 3.2   // tower storey pitch (slab top to slab top)
const SLAB_T = 0.3    // tower slab thickness
const STAIR_W = 1.3   // stair run width
const N_RISERS = 9    // risers per storey (0.356 m each — walkable)
const _m = new THREE.Matrix4()
const _m2 = new THREE.Matrix4()
const _c = new THREE.Color()

function rgb(hex) {
  _c.setHex(hex)
  return [_c.r, _c.g, _c.b]
}

function addBox(bin, x, y, z, w, h, d, hex, ry = 0, uvPer = 4) {
  frameInto(_m, x, y, z, ry)
  setTransform(bin, _m)
  const [r, g, b] = rgb(hex)
  box(bin, w, h, d, r, g, b, uvPer)
}

// Single textured quad facing local +z (shop signs, billboard art) with an
// atlas sub-rect in UVs
function addPlane(bin, x, y, z, w, h, hex, ry, u0, v0, u1, v1) {
  frameInto(_m, x, y, z, ry)
  setTransform(bin, _m)
  const [r, g, b] = rgb(hex)
  plane(bin, w, h, r, g, b, u0, v0, u1, v1)
}

function addCyl(bin, x, y, z, r0, r1, len, seg, hex, ry = 0) {
  frameInto(_m, x, y, z, ry)
  setTransform(bin, _m)
  const [r, g, b] = rgb(hex)
  cylinder(bin, r0, r1, len, seg, r, g, b, true)
}

// Cylinder lying on its side: axis 'x' or 'z' (car wheels, rollers)
function addCylAxis(bin, x, y, z, r0, r1, len, seg, hex, axis) {
  _m2.identity()
  if (axis === 'x') _m2.makeRotationZ(Math.PI / 2)
  else _m2.makeRotationX(Math.PI / 2)
  _m2.setPosition(x, y, z)
  setTransform(bin, _m2)
  const [r, g, b] = rgb(hex)
  cylinder(bin, r0, r1, len, seg, r, g, b, true)
}

function addBlob(bin, x, y, z, radius, hex) {
  frameInto(_m, x, y, z, 0)
  setTransform(bin, _m)
  const [r, g, b] = rgb(hex)
  blob(bin, radius, r, g, b)
}

// Cool overcast env for the city's glass and paint — six gradient canvas
// faces (pale sky above, hazy horizon at the sides, asphalt bounce below).
// A plain CubeTexture: no renderer/PMREM needed inside a level builder.
function cityEnvCube() {
  const face = (top, bottom) => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')
    const g = ctx.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, top); g.addColorStop(1, bottom)
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64)
    return c
  }
  const side = () => face('#a9bac6', '#d6d6cc')
  const cube = new THREE.CubeTexture([
    side(), side(),
    face('#9fb2c2', '#aebecb'),
    face('#5a5e5c', '#53565a'),
    side(), side()
  ])
  cube.colorSpace = THREE.SRGBColorSpace
  cube.needsUpdate = true
  return cube
}

function makeMaterials() {
  const std = (opts = {}) => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
    ...opts
  })
  const city = makeCityTextures()
  const env = cityEnvCube()
  // Facade = one 3.2 m (one storey) tile per repeat; uvPer 3.2 on every box
  // keeps window rows and slab lines on storey lines
  const facadeMat = (f, extra = {}) => new THREE.MeshStandardMaterial({
    map: f.map, bumpMap: f.bump, bumpScale: 0.35,
    emissiveMap: f.emit, emissive: new THREE.Color(0xffc689), emissiveIntensity: 0.55,
    vertexColors: true, roughness: 0.86, metalness: 0.06,
    ...extra
  })
  return {
    city, env,
    disposables: [],
    wall: std({ roughness: 0.82, metalness: 0.08 }),
    facade: {
      glass: facadeMat(city.facade.glass, { roughness: 0.5, metalness: 0.42, envMap: env, envMapIntensity: 0.9 }),
      brick: facadeMat(city.facade.brick, { roughness: 0.92, metalness: 0.0 }),
      concrete: facadeMat(city.facade.concrete, { roughness: 0.9, metalness: 0.04 }),
      stucco: facadeMat(city.facade.stucco, { roughness: 0.88, metalness: 0.02 })
    },
    trim: std({ roughness: 0.72, metalness: 0.15 }),
    glass: std({ roughness: 0.18, metalness: 0.75, envMap: env, envMapIntensity: 0.7 }),
    metal: std({ roughness: 0.45, metalness: 0.65, envMap: env, envMapIntensity: 0.5 }),
    bark: std({ roughness: 0.92, metalness: 0.0 }),
    canopy: std({ roughness: 0.88, metalness: 0.0 }),
    car: std({ roughness: 0.35, metalness: 0.55, envMap: env, envMapIntensity: 0.75 }),
    emit: new THREE.MeshBasicMaterial({ vertexColors: true }),
    barricade: std({ roughness: 0.65, metalness: 0.2 }),
    sign: new THREE.MeshBasicMaterial({ vertexColors: true }),
    shopSign: new THREE.MeshBasicMaterial({ map: city.shopSigns }),
    billAd: new THREE.MeshBasicMaterial({ map: city.billAds }),
    road: new THREE.MeshStandardMaterial({ map: city.asphalt, roughness: 0.93, metalness: 0.04 }),
    sidewalk: new THREE.MeshStandardMaterial({ map: city.pavement, roughness: 0.92, metalness: 0.02 }),
    kerb: new THREE.MeshStandardMaterial({ map: city.pavement, color: 0xd8d8d2, roughness: 0.9, metalness: 0.02 }),
    manhole: new THREE.MeshStandardMaterial({ map: city.manhole, roughness: 0.7, metalness: 0.5 }),
    park: new THREE.MeshStandardMaterial({ color: 0x4b6343, roughness: 0.95, metalness: 0.0 }),
    stripe: new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.85, metalness: 0.0 }),
    stripeYellow: new THREE.MeshStandardMaterial({ color: 0xb9a45c, roughness: 0.85, metalness: 0.0 })
  }
}

function makeTileBins() {
  const names = ['wall', 'trim', 'glass', 'metal', 'bark', 'canopy', 'car', 'emit', 'barricade', 'sign', 'shopSign', 'billAd']
  const bins = {}
  for (const n of names) bins[n] = new BinBuilder(`l11:${n}`)
  bins.facade = {
    glass: new BinBuilder('l11:facade:glass'),
    brick: new BinBuilder('l11:facade:brick'),
    concrete: new BinBuilder('l11:facade:concrete'),
    stucco: new BinBuilder('l11:facade:stucco')
  }
  return bins
}

function buildGroundPatch(mats) {
  const group = new THREE.Group()
  group.name = 'l11:ground'
  const count = GROUND_CELLS * GROUND_CELLS

  // Texture phase: the road tile repeats every 6 m, the pavement slab (0.8 m
  // joints on a 1.6 m canvas) every 1.6 m; the kerb gets its own squashed
  // clone so one texture serves three scales
  mats.city.asphalt.repeat.set(CELL / 6, CELL / 6)
  mats.city.pavement.repeat.set(BLOCK / 1.6, BLOCK / 1.6)
  const kerbTex = mats.city.pavement.clone()
  kerbTex.needsUpdate = true
  kerbTex.repeat.set((BLOCK + 0.8) / 1.6, 0.28)
  mats.kerb.map = kerbTex
  mats.kerb.needsUpdate = true
  mats.disposables.push(kerbTex)

  // Road base slab (covers whole cell at y = 0)
  const roadGeo = new THREE.BoxGeometry(CELL, 0.2, CELL)
  const roadInst = new THREE.InstancedMesh(roadGeo, mats.road, count)
  roadInst.receiveShadow = true

  // Block raised sidewalk slab
  const swGeo = new THREE.BoxGeometry(BLOCK, 0.16, BLOCK)
  const swInst = new THREE.InstancedMesh(swGeo, mats.sidewalk, count)
  swInst.receiveShadow = true

  // Kerb stones along all four block rims (visual only — the 3 cm lip above
  // the sidewalk is under the walk step and no collider)
  const kerbGeo = new THREE.BoxGeometry(BLOCK + 0.8, 0.2, 0.42)
  const kerbInst = new THREE.InstancedMesh(kerbGeo, mats.kerb, count * 4)
  kerbInst.receiveShadow = true

  // Two manhole covers per cell, on this cell's own west and south road bands
  const mhGeo = new THREE.CircleGeometry(0.52, 14)
  mhGeo.rotateX(-Math.PI / 2)
  const mhInst = new THREE.InstancedMesh(mhGeo, mats.manhole, count * 2)

  // Center lane dash markings along west road (x = ROAD * 0.5) — pale yellow
  const dashGeo = new THREE.BoxGeometry(0.18, 0.02, 3.2)
  const dashInst = new THREE.InstancedMesh(dashGeo, mats.stripeYellow, count * 3)

  // Center lane dash markings along south road (z = ROAD * 0.5)
  const dashZGeo = new THREE.BoxGeometry(3.2, 0.02, 0.18)
  const dashZInst = new THREE.InstancedMesh(dashZGeo, mats.stripeYellow, count * 3)

  // Zebra crosswalks on the two approaches this cell owns (west road, just
  // north of the intersection; south road, just east of it) — the four
  // neighbouring cells fill in the other arms
  const zebraZGeo = new THREE.BoxGeometry(0.55, 0.02, 2.7)
  const zebraZInst = new THREE.InstancedMesh(zebraZGeo, mats.stripe, count * 11)
  const zebraXGeo = new THREE.BoxGeometry(2.7, 0.02, 0.55)
  const zebraXInst = new THREE.InstancedMesh(zebraXGeo, mats.stripe, count * 11)

  const mat = new THREE.Matrix4()
  const half = (GROUND_CELLS - 1) * 0.5
  let i = 0, di = 0, zi = 0, ki = 0, mi = 0
  for (let gz = -half; gz <= half; gz++) {
    for (let gx = -half; gx <= half; gx++) {
      const ox = gx * CELL
      const oz = gz * CELL
      mat.makeTranslation(ox + CELL * 0.5, -0.1, oz + CELL * 0.5)
      roadInst.setMatrixAt(i, mat)
      mat.makeTranslation(ox + ROAD + BLOCK * 0.5, 0.08, oz + ROAD + BLOCK * 0.5)
      swInst.setMatrixAt(i, mat)
      // block rims: west/south kerbs face this cell's roads, east/north the
      // neighbouring cells' bands — all four rims belong to THIS block
      const cxm = ox + ROAD + BLOCK * 0.5, czm = oz + ROAD + BLOCK * 0.5
      mat.makeTranslation(ox + ROAD - 0.21, 0.09, czm); kerbInst.setMatrixAt(ki++, mat)
      mat.makeTranslation(ox + CELL + 0.21, 0.09, czm); kerbInst.setMatrixAt(ki++, mat)
      mat.makeRotationY(Math.PI / 2); mat.setPosition(cxm, 0.09, oz + ROAD - 0.21); kerbInst.setMatrixAt(ki++, mat)
      mat.makeRotationY(Math.PI / 2); mat.setPosition(cxm, 0.09, oz + CELL + 0.21); kerbInst.setMatrixAt(ki++, mat)
      mat.makeTranslation(ox + 4.5, 0.014, oz + ROAD + 9); mhInst.setMatrixAt(mi++, mat)
      mat.makeTranslation(ox + ROAD + 9, 0.014, oz + 4.5); mhInst.setMatrixAt(mi++, mat)
      for (let d = 0; d < 3; d++) {
        mat.makeTranslation(ox + ROAD * 0.5, 0.01, oz + ROAD + 6 + d * 11)
        dashInst.setMatrixAt(di, mat)
        mat.makeTranslation(ox + ROAD + 6 + d * 11, 0.01, oz + ROAD * 0.5)
        dashZInst.setMatrixAt(di, mat)
        di++
      }
      for (let k = 0; k < 11; k++) {
        mat.makeTranslation(ox + 0.8 + k * 1.15, 0.012, oz + ROAD + 1.6)
        zebraZInst.setMatrixAt(zi, mat)
        mat.makeTranslation(ox + ROAD + 1.6, 0.012, oz + 0.8 + k * 1.15)
        zebraXInst.setMatrixAt(zi, mat)
        zi++
      }
      i++
    }
  }
  roadInst.instanceMatrix.needsUpdate = true
  swInst.instanceMatrix.needsUpdate = true
  kerbInst.instanceMatrix.needsUpdate = true
  mhInst.instanceMatrix.needsUpdate = true
  dashInst.instanceMatrix.needsUpdate = true
  dashZInst.instanceMatrix.needsUpdate = true
  zebraZInst.instanceMatrix.needsUpdate = true
  zebraXInst.instanceMatrix.needsUpdate = true
  group.add(roadInst, swInst, kerbInst, mhInst, dashInst, dashZInst, zebraZInst, zebraXInst)
  return group
}

// Ground-floor lobby: the wall box is raised to LOBBY_H, the ground floor is
// built from four wall segments with a real doorway on the street face, and
// the interior gets columns, a desk, a bench and warm ceiling panels. Only the
// door face differs between 'S' (door on -z, the south road) and 'W' (door on
// -x, the west road) — colliders are split around the doorway so you can
// actually walk in.
function buildLobby(b, bins, colliders, tower) {
  const B = 0.16
  const cx = b.cx, cz = b.cz
  const w = b.w, d = b.d
  const x0 = cx - w * 0.5, x1 = cx + w * 0.5
  const z0 = cz - d * 0.5, z1 = cz + d * 0.5
  const face = b.lobby.face
  const wallHex = 0x6e7276, trimHex = b.trim
  const segW = (face === 'S' ? w : d) - DOOR_W
  const fb = bins.facade[b.style] // everything above the ground floor

  // Upper mass from LOBBY_H up (the mass's underside is the lobby ceiling) —
  // towers build storey rings instead, so they skip the monolithic shell
  if (!tower) {
    addBox(fb, cx, B + LOBBY_H + (b.h - LOBBY_H) * 0.5, cz, w, b.h - LOBBY_H, d, b.wall, 0, 3.2)
  }

  // Ground walls. Door wall split around the gap, the rest solid.
  const wy = B + LOBBY_H * 0.5
  if (face === 'S') {
    addBox(bins.wall, x0 + segW * 0.25, wy, z0 + LOBBY_WT * 0.5, segW * 0.5, LOBBY_H, LOBBY_WT, wallHex, 0, 5)
    addBox(bins.wall, x1 - segW * 0.25, wy, z0 + LOBBY_WT * 0.5, segW * 0.5, LOBBY_H, LOBBY_WT, wallHex, 0, 5)
    addBox(bins.wall, cx, wy, z1 - LOBBY_WT * 0.5, w, LOBBY_H, LOBBY_WT, wallHex, 0, 5)
    addBox(bins.wall, x0 + LOBBY_WT * 0.5, wy, cz, LOBBY_WT, LOBBY_H, d - LOBBY_WT * 2, wallHex, 0, 5)
    addBox(bins.wall, x1 - LOBBY_WT * 0.5, wy, cz, LOBBY_WT, LOBBY_H, d - LOBBY_WT * 2, wallHex, 0, 5)
    colliders.push(
      { minX: x0, maxX: x0 + segW * 0.5, minZ: z0, maxZ: z0 + LOBBY_WT },
      { minX: x1 - segW * 0.5, maxX: x1, minZ: z0, maxZ: z0 + LOBBY_WT },
      { minX: x0, maxX: x1, minZ: z1 - LOBBY_WT, maxZ: z1 },
      { minX: x0, maxX: x0 + LOBBY_WT, minZ: z0, maxZ: z1 },
      { minX: x1 - LOBBY_WT, maxX: x1, minZ: z0, maxZ: z1 }
    )
  } else {
    addBox(bins.wall, x0 + LOBBY_WT * 0.5, wy, z0 + segW * 0.25, LOBBY_WT, LOBBY_H, segW * 0.5, wallHex, 0, 5)
    addBox(bins.wall, x0 + LOBBY_WT * 0.5, wy, z1 - segW * 0.25, LOBBY_WT, LOBBY_H, segW * 0.5, wallHex, 0, 5)
    addBox(bins.wall, x1 - LOBBY_WT * 0.5, wy, cz, LOBBY_WT, LOBBY_H, d, wallHex, 0, 5)
    addBox(bins.wall, cx, wy, z0 + LOBBY_WT * 0.5, w - LOBBY_WT * 2, LOBBY_H, LOBBY_WT, wallHex, 0, 5)
    addBox(bins.wall, cx, wy, z1 - LOBBY_WT * 0.5, w - LOBBY_WT * 2, LOBBY_H, LOBBY_WT, wallHex, 0, 5)
    colliders.push(
      { minX: x0, maxX: x0 + LOBBY_WT, minZ: z0, maxZ: z0 + segW * 0.5 },
      { minX: x0, maxX: x0 + LOBBY_WT, minZ: z1 - segW * 0.5, maxZ: z1 },
      { minX: x1 - LOBBY_WT, maxX: x1, minZ: z0, maxZ: z1 },
      { minX: x0, maxX: x1, minZ: z0, maxZ: z0 + LOBBY_WT },
      { minX: x0, maxX: x1, minZ: z1 - LOBBY_WT, maxZ: z1 }
    )
  }

  // Door dressing: lintel over the gap, dark jambs, lit sign strip outside
  const lintelH = LOBBY_H - DOOR_H
  if (face === 'S') {
    addBox(bins.trim, cx, B + DOOR_H + lintelH * 0.5, z0 + LOBBY_WT * 0.5, DOOR_W, lintelH, LOBBY_WT, trimHex, 0, 4)
    addBox(bins.trim, cx - DOOR_W * 0.5 + 0.06, B + DOOR_H * 0.5, z0 + LOBBY_WT * 0.5, 0.12, DOOR_H, LOBBY_WT + 0.08, 0x17191c, 0, 2)
    addBox(bins.trim, cx + DOOR_W * 0.5 - 0.06, B + DOOR_H * 0.5, z0 + LOBBY_WT * 0.5, 0.12, DOOR_H, LOBBY_WT + 0.08, 0x17191c, 0, 2)
    addBox(bins.emit, cx, B + LOBBY_H - 0.32, z0 - 0.07, Math.min(DOOR_W + 1.6, w * 0.6), 0.3, 0.08, 0xffe2b0, 0, 2)
  } else {
    addBox(bins.trim, x0 + LOBBY_WT * 0.5, B + DOOR_H + lintelH * 0.5, cz, LOBBY_WT, lintelH, DOOR_W, trimHex, 0, 4)
    addBox(bins.trim, x0 + LOBBY_WT * 0.5, B + DOOR_H * 0.5, cz - DOOR_W * 0.5 + 0.06, LOBBY_WT + 0.08, DOOR_H, 0.12, 0x17191c, 0, 2)
    addBox(bins.trim, x0 + LOBBY_WT * 0.5, B + DOOR_H * 0.5, cz + DOOR_W * 0.5 - 0.06, LOBBY_WT + 0.08, DOOR_H, 0.12, 0x17191c, 0, 2)
    addBox(bins.emit, x0 - 0.07, B + LOBBY_H - 0.32, cz, 0.08, 0.3, Math.min(DOOR_W + 1.6, d * 0.6), 0xffe2b0, 0, 2)
  }

  // Interior dressing: darker floor, two columns, reception desk, bench,
  // warm ceiling panels — plus their colliders
  addBox(bins.trim, cx, B + 0.02, cz, w - LOBBY_WT * 2, 0.05, d - LOBBY_WT * 2, 0x3c4045, 0, 4)
  const colXs = face === 'S' ? [cx - w * 0.2, cx + w * 0.2] : [cx, cx]
  const colZs = face === 'S' ? [cz, cz] : [cz - d * 0.2, cz + d * 0.2]
  for (let i = 0; i < 2; i++) {
    addBox(bins.wall, colXs[i], B + LOBBY_H * 0.5, colZs[i], 0.42, LOBBY_H, 0.42, wallHex, 0, 3)
    colliders.push({ minX: colXs[i] - 0.24, maxX: colXs[i] + 0.24, minZ: colZs[i] - 0.24, maxZ: colZs[i] + 0.24 })
  }
  let deskX, deskZ, deskW, deskD
  if (face === 'S') {
    deskX = cx; deskZ = z1 - LOBBY_WT - 0.5; deskW = 2.1; deskD = 0.72
  } else {
    deskX = x1 - LOBBY_WT - 0.5; deskZ = cz; deskW = 0.72; deskD = 2.1
  }
  addBox(bins.trim, deskX, B + 0.5, deskZ, deskW, 1.0, deskD, 0x4a4038, 0, 3)
  colliders.push({ minX: deskX - deskW * 0.5, maxX: deskX + deskW * 0.5, minZ: deskZ - deskD * 0.5, maxZ: deskZ + deskD * 0.5 })
  const bnx = face === 'S' ? x0 + LOBBY_WT + 0.95 : cx
  const bnz = face === 'S' ? cz + 1.4 : z0 + LOBBY_WT + 0.95
  const alongZ = face === 'W'
  addBox(bins.trim, bnx, B + 0.44, bnz, alongZ ? 0.55 : 1.8, 0.1, alongZ ? 1.8 : 0.55, 0x5c4a38, 0, 2)
  addBox(bins.trim, bnx, B + 0.72, bnz, alongZ ? 0.12 : 1.8, 0.36, alongZ ? 1.8 : 0.12, 0x5c4a38, 0, 2)
  colliders.push({
    minX: bnx - (alongZ ? 0.32 : 0.95), maxX: bnx + (alongZ ? 0.32 : 0.95),
    minZ: bnz - (alongZ ? 0.95 : 0.32), maxZ: bnz + (alongZ ? 0.95 : 0.32)
  })
  for (let i = 0; i < 2; i++) {
    addBox(bins.emit, colXs[i], B + LOBBY_H - 0.14, colZs[i], 1.3, 0.06, 1.0, 0xffe9c8, 0, 2)
  }
}

// Climbable tower: the lobby ground floor (from buildLobby, minus the solid
// upper mass) plus per-storey wall rings, slab floors that are real platforms,
// a 9-riser stair core up the east side and office furniture on every storey.
// Only the GROUND walls get colliders — the level's colliders are 2D and block
// at every height, so upper rings are dressing and the stair core stays clear.
// The roof slab is walkable; anything of the building above it is a sealed
// shell box (visual, from the generic band loop).
function buildTower(b, bins, colliders, platforms, level, cell) {
  buildLobby(b, bins, colliders, true)
  const fb = bins.facade[b.style]
  const B = 0.16
  const n = b.tower
  const x0 = b.cx - b.w * 0.5, x1 = b.cx + b.w * 0.5
  const z0 = b.cz - b.d * 0.5, z1 = b.cz + b.d * 0.5
  const sx0 = x1 - STAIR_W - 0.3, sx1 = x1 - 0.3          // shaft strip (east)
  const hz0 = z0 + 0.6, hz1 = hz0 + (N_RISERS - 1) * 0.3  // slab hole (stair run)
  const rise = FLOOR_H / N_RISERS
  const trng = mulberry32(hash2(level.seed ^ 0x9e37, cell.kx * 3 + 1, cell.kz * 5 + 2))

  // slab plate minus the shaft hole → three platform rects + their meshes
  const slab = (Y) => {
    const segs = [
      [x0, sx0, z0, z1],
      [sx0, x1, z0, hz0],
      [sx0, x1, hz1, z1]
    ]
    for (const [a, c, e, g] of segs) {
      if (c - a < 0.2 || g - e < 0.2) continue
      addBox(bins.trim, (a + c) * 0.5, Y - SLAB_T * 0.5, (e + g) * 0.5, c - a, SLAB_T, g - e, 0x4b5056, 0, 4)
      platforms.push({ x0: a, x1: c, z0: e, z1: g, y: Y })
    }
  }

  for (let i = 1; i <= n; i++) {
    const Y = B + FLOOR_H * i          // this storey's floor surface
    const yPrev = Y - FLOOR_H
    const wallH = FLOOR_H - SLAB_T

    // storey wall ring (visual only — 2D colliders here would seal the lobby);
    // facade texture, one storey per tile so the windows line up per ring
    addBox(fb, b.cx, Y + wallH * 0.5, z0 + 0.125, b.w, wallH, 0.25, b.wall, 0, 3.2)
    addBox(fb, b.cx, Y + wallH * 0.5, z1 - 0.125, b.w, wallH, 0.25, b.wall, 0, 3.2)
    addBox(fb, x0 + 0.125, Y + wallH * 0.5, b.cz, 0.25, wallH, b.d - 0.5, b.wall, 0, 3.2)
    addBox(fb, x1 - 0.125, Y + wallH * 0.5, b.cz, 0.25, wallH, b.d - 0.5, b.wall, 0, 3.2)

    // slab floor with the stair hole
    slab(Y)

    // the stair: N_RISERS steps up the shaft, top riser lands at slab level
    for (let k = 0; k < N_RISERS; k++) {
      const top = yPrev + rise * (k + 1)
      const zc = hz0 + 0.3 * (k + 0.5)
      addBox(bins.trim, (sx0 + sx1) * 0.5, (yPrev + top) * 0.5, zc, STAIR_W, top - yPrev, 0.32, 0x565b60, 0, 3)
      platforms.push({ x0: sx0, x1: sx1, z0: hz0 + 0.3 * k, z1: hz0 + 0.3 * (k + 1), y: top })
    }

    // landing rail along the hole's west edge (dressing, not a wall)
    addBox(bins.metal, sx0, Y + 0.55, (hz0 + hz1) * 0.5, 0.07, 1.1, hz1 - hz0, 0x3a3f45, 0, 2)

    // furniture: two desks against the west wall, chairs, a filing cabinet,
    // cold ceiling panels — x kept clear of the stair shaft
    const fy = Y + 0.4
    for (let d2 = 0; d2 < 2; d2++) {
      const dz = z0 + 1.6 + d2 * (b.d - 3.6) * 0.7 + trng() * 0.8
      const dx = x0 + 1.0 + trng() * 1.2
      if (dz < hz1 + 1.2 && dz > hz0 - 1.2) continue // never under the stair
      addBox(bins.trim, dx, fy, dz, 0.8, 0.72, 1.5, 0x585048, 0, 2)
      addBox(bins.trim, dx + 0.75, fy, dz + (trng() - 0.5), 0.5, 0.5, 0.5, 0x3c4045, 0, 1)
      colliders.push({ minX: dx - 0.4, maxX: dx + 1.0, minZ: dz - 0.75, maxZ: dz + 0.75 })
    }
    const cabZ = z0 + 1.2 + trng() * Math.max(0.5, b.d - 2.4)
    if (cabZ > hz1 + 1.0 || cabZ < hz0 - 1.0) {
      addBox(bins.trim, x0 + 0.45, Y + 0.9, cabZ, 0.5, 1.8, 0.6, 0x494f55, 0, 2)
    }
    addBox(bins.emit, b.cx - b.w * 0.2, Y + wallH - 0.12, b.cz, 1.6, 0.05, 1.2, 0xdfe8f0, 0, 2)
  }

  // roof slab (walkable, no hole) + parapet dressing
  const Yroof = B + FLOOR_H * (n + 1)
  addBox(bins.trim, b.cx, Yroof - SLAB_T * 0.5, b.cz, b.w, SLAB_T, b.d, 0x4b5056, 0, 4)
  platforms.push({ x0, x1, z0, z1, y: Yroof })

  // sealed shell for any height above the roof (the tower still reads as its
  // full b.h; the facade texture wraps it)
  if (b.h > Yroof - B + 1) {
    const shellH = B + b.h - Yroof
    addBox(fb, b.cx, Yroof + shellH * 0.5, b.cz, b.w, shellH, b.d, b.wall, 0, 3.2)
  }
}

function buildNearTile(cell, mats, level, shared) {
  const bins = makeTileBins()
  const group = new THREE.Group()
  group.name = `l11:tile:${cell.kx}:${cell.kz}`
  const colliders = []
  const uses = []
  const pickups = []
  const lamps = []
  const parkMeshes = []
  const platforms = []

  // Park turf patch
  if (cell.isPark) {
    const pg = new THREE.PlaneGeometry(BLOCK - SIDEWALK * 1.4, BLOCK - SIDEWALK * 1.4)
    pg.rotateX(-Math.PI / 2)
    const pm = new THREE.Mesh(pg, mats.park)
    pm.position.set(cell.ox + ROAD + BLOCK * 0.5, 0.175, cell.oz + ROAD + BLOCK * 0.5)
    pm.receiveShadow = true
    group.add(pm)
    parkMeshes.push(pm)
  }

  // Buildings — solid monoliths stay sealed boxes; the rest open into a lobby.
  // Everything above the ground floor is drawn with the facade-bin material of
  // the building's style: one 3.2 m tile per storey of procedural windows
  const bx0 = cell.ox + ROAD, bz0 = cell.oz + ROAD
  for (const b of cell.buildings) {
    const base = 0.16
    if (b.tower) {
      buildTower(b, bins, colliders, platforms, level, cell)
    } else if (b.lobby) {
      buildLobby(b, bins, colliders)
    } else {
      addBox(bins.facade[b.style], b.cx, base + b.h * 0.5, b.cz, b.w, b.h, b.d, b.wall, 0, 3.2)
      // Ground-floor dark plinth band
      addBox(bins.trim, b.cx, base + 1.8, b.cz, b.w + 0.18, 3.6, b.d + 0.18, b.trim, 0, 4)
      colliders.push({
        minX: b.cx - b.w * 0.5,
        maxX: b.cx + b.w * 0.5,
        minZ: b.cz - b.d * 0.5,
        maxZ: b.cz + b.d * 0.5
      })
    }
    // Parapet / cornice trim
    addBox(bins.trim, b.cx, base + b.h + 0.25, b.cz, b.w + 0.45, 0.5, b.d + 0.45, b.trim, 0, 4)

    // Rooftop water tower on tall roofs (the classic city silhouette). Chosen
    // by hash — never the cell rng — so the seeded layout is untouched. Only
    // on buildings whose roof you cannot walk on.
    if (!b.tower && b.h >= 24 && hash2(level.seed ^ 0x77aa, (b.cx * 3) | 0, (b.cz * 3) | 0) % 100 < 34) {
      const tx = b.cx + (hash2(level.seed ^ 0x77ab, (b.cx * 5) | 0, (b.cz * 7) | 0) % 100 / 100 - 0.5) * b.w * 0.3
      const tz = b.cz + (hash2(level.seed ^ 0x77ac, (b.cx * 7) | 0, (b.cz * 5) | 0) % 100 / 100 - 0.5) * b.d * 0.3
      const ry = base + b.h + 0.5
      for (const sx of [-0.55, 0.55]) {
        for (const sz of [-0.55, 0.55]) {
          addCyl(bins.metal, tx + sx, ry, tz + sz, 0.06, 0.05, 1.5, 5, 0x33383d)
        }
      }
      addCyl(bins.trim, tx, ry + 1.5, tz, 0.95, 0.9, 1.9, 10, 0x6b5646)
      addCyl(bins.metal, tx, ry + 3.4, tz, 0.08, 0.08, 0.35, 5, 0x33383d)
      _m2.identity(); _m2.setPosition(tx, ry + 3.55, tz)
      setTransform(bins.trim, _m2)
      const [cr, cg, cb] = rgb(0x4a4038)
      cone(bins.trim, 1.0, 0.55, 10, cr, cg, cb)
    }

    // Rooftop penthouse / mechanical box
    if (b.penthouse) {
      const pw = b.w * 0.42
      const pd = b.d * 0.42
      const ph = 2.6 + (b.h > 36 ? 2.2 : 0)
      addBox(bins.trim, b.cx, base + b.h + ph * 0.5, b.cz, pw, ph, pd, b.trim, 0, 4)
    }

    // Awning on lower buildings
    if (b.awning) {
      addBox(bins.barricade, b.cx, base + 3.2, b.cz - b.d * 0.5 - 0.9, Math.min(b.w * 0.55, 6), 0.22, 1.8, 0x3f4c59, 0, 2)
    }

    // Ground-floor shopfront on sealed low buildings — glass band, a real
    // canvas sign from the shop atlas (UV slice picked by hash, no rng) and a
    // glazed door with a push bar
    if (b.shop) {
      const face = (b.cx - bx0) <= (b.cz - bz0) ? 'W' : 'S'
      addBox(bins.glass, b.cx, base + 1.5, b.cz, b.w + 0.14, 3.0, b.d + 0.14, 0x2a3642, 0, 4)
      const si = hash2(level.seed ^ 0x51a7, (b.cx * 3) | 0, (b.cz * 3) | 0) % 8
      const su0 = (si % 2) * 0.5, sv0 = 1 - (((si / 2) | 0) + 1) * 0.25
      const di = hash2(level.seed ^ 0x51a9, (b.cx * 5) | 0, (b.cz * 7) | 0) % 2 ? -1 : 1
      if (face === 'S') {
        const sw = Math.min(b.w * 0.7, 6.5)
        addBox(bins.trim, b.cx, base + 3.9, b.cz - b.d * 0.5 - 0.06, sw + 0.4, 0.92, 0.1, 0x2f3338, 0, 2)
        addPlane(bins.shopSign, b.cx, base + 3.9, b.cz - b.d * 0.5 - 0.13, sw, 0.68, 0xffffff, Math.PI, su0, sv0, su0 + 0.5, sv0 + 0.25)
        const dx = b.cx + di * (sw * 0.5 - 0.55)
        addBox(bins.trim, dx, base + 1.3, b.cz - b.d * 0.5 - 0.1, 1.1, 2.3, 0.08, 0x3c4c5a, 0, 2)
        addBox(bins.metal, dx + di * 0.38, base + 1.05, b.cz - b.d * 0.5 - 0.16, 0.34, 0.06, 0.05, 0xb8bcc2, 0, 1)
      } else {
        const sd = Math.min(b.d * 0.7, 6.5)
        addBox(bins.trim, b.cx - b.w * 0.5 - 0.06, base + 3.9, b.cz, 0.1, 0.92, sd + 0.4, 0x2f3338, 0, 2)
        addPlane(bins.shopSign, b.cx - b.w * 0.5 - 0.13, base + 3.9, b.cz, sd, 0.68, 0xffffff, -Math.PI / 2, su0, sv0, su0 + 0.5, sv0 + 0.25)
        const dz = b.cz + di * (sd * 0.5 - 0.55)
        addBox(bins.trim, b.cx - b.w * 0.5 - 0.1, base + 1.3, dz, 0.08, 2.3, 1.1, 0x3c4c5a, 0, 2)
        addBox(bins.metal, b.cx - b.w * 0.5 - 0.16, base + 1.05, dz + di * 0.38, 0.05, 0.06, 0.34, 0xb8bcc2, 0, 1)
      }
    }

    // Vertical orange wall panel — the avenue's landmark advertising (white
    // letter bars on an emissive orange board, flush on the street face)
    if (b.meg) {
      const ph = Math.min(6.4, b.h - 4.5)
      const yC = base + 3.3 + ph * 0.5
      if (b.meg.face === 'W') {
        const px = b.cx - b.w * 0.5 - 0.14
        addBox(bins.trim, px + 0.06, yC, b.cz, 0.08, ph + 0.3, 1.9, 0x2f3338, 0, 2)
        addBox(bins.emit, px, yC, b.cz, 0.12, ph, 1.7, 0xd8622c, 0, 2)
        for (let k = 0; k < 3; k++) {
          addBox(bins.emit, px - 0.09, base + 3.9 + k * 1.7, b.cz, 0.05, 0.62, 1.25, 0xf2ede2, 0, 1)
        }
      } else {
        const pz = b.cz - b.d * 0.5 - 0.14
        addBox(bins.trim, b.cx, yC, pz + 0.06, 1.9, ph + 0.3, 0.08, 0x2f3338, 0, 2)
        addBox(bins.emit, b.cx, yC, pz, 1.7, ph, 0.12, 0xd8622c, 0, 2)
        for (let k = 0; k < 3; k++) {
          addBox(bins.emit, b.cx, base + 3.9 + k * 1.7, pz - 0.09, 1.25, 0.62, 0.05, 0xf2ede2, 0, 1)
        }
      }
    }
  }

  // Billboards — panel on masts down to the sidewalk carrying real ad art
  // from the billboard atlas (UV slice by hash — no rng draws). cylinder() is
  // BASE-anchored, so the mast y is the ground and its length reaches the
  // panel's bottom edge (passing the panel's centre y made every mast float)
  for (const bb of cell.billboards) {
    const mastLen = Math.max(0.5, bb.y - (bb.h + 0.3) * 0.5 - 0.16)
    for (const s of [-1, 1]) {
      addCyl(bins.metal, bb.x + s * bb.w * 0.35, 0.16, bb.z - 0.5, 0.09, 0.07, mastLen, 6, 0x2f3338)
    }
    addBox(bins.trim, bb.x, bb.y, bb.z, bb.w + 0.3, bb.h + 0.3, 0.25, 0x2f3338, 0, 2)
    const ai = hash2(level.seed ^ 0x3dfb, (bb.x * 3) | 0, (bb.z * 3) | 0) % 4
    const au0 = (ai % 2) * 0.5, av0 = 1 - (((ai / 2) | 0) + 1) * 0.5
    addPlane(bins.billAd, bb.x, bb.y, bb.z + bb.facingZ * 0.14, bb.w, bb.h, 0xffffff, Math.PI, au0, av0, au0 + 0.5, av0 + 0.5)
  }

  // Trees — trunk base ON the sidewalk (0.16; cylinder() y is the BASE), and
  // a canopy of several offset leaf clusters in two greens instead of one
  // lollipop blob. Cluster layout is hash-seeded per tree, never the cell rng.
  for (const t of cell.trees) {
    addCyl(bins.bark, t.x, 0.16, t.z, 0.22, 0.14, t.h * 0.64, 6, 0x4d3f32)
    const cr = mulberry32(hash2(level.seed ^ 0x1c7, (t.x * 10) | 0, (t.z * 10) | 0))
    addBlob(bins.canopy, t.x, 0.16 + t.h * 0.74, t.z, t.r * 0.85, 0x3b5938)
    const nClusters = 3 + (cr() < 0.5 ? 1 : 0)
    for (let k = 0; k < nClusters; k++) {
      const a = cr() * Math.PI * 2
      const rr = t.r * (0.45 + cr() * 0.35)
      addBlob(bins.canopy,
        t.x + Math.cos(a) * rr,
        0.16 + t.h * (0.6 + cr() * 0.28),
        t.z + Math.sin(a) * rr,
        t.r * (0.45 + cr() * 0.3),
        k % 2 ? 0x44683f : 0x375334)
    }
    colliders.push({
      minX: t.x - 0.32, maxX: t.x + 0.32,
      minZ: t.z - 0.32, maxZ: t.z + 0.32
    })
  }

  // Traffic signals — pole from the sidewalk up, mast arm reaching over the
  // roadway, a red head hanging over the intersection (amber/green dark) and
  // an optional blue street-name plate on the pole
  for (const s of cell.signals) {
    addCyl(bins.metal, s.x, 0.16, s.z, 0.09, 0.07, 4.8, 6, 0x2c3136)
    addBox(bins.metal, s.x - 1.6, 4.85, s.z, 3.2, 0.1, 0.12, 0x2c3136, 0, 2)
    addBox(bins.metal, s.x - 3.1, 4.42, s.z, 0.34, 0.92, 0.26, 0x22262b, 0, 2)
    addBox(bins.emit, s.x - 3.1, 4.68, s.z - 0.15, 0.2, 0.2, 0.05, 0xe83b2f, 0, 1)
    addBox(bins.emit, s.x - 3.1, 4.42, s.z - 0.15, 0.2, 0.2, 0.05, 0x241d16, 0, 1)
    addBox(bins.emit, s.x - 3.1, 4.16, s.z - 0.15, 0.2, 0.2, 0.05, 0x14201a, 0, 1)
    if (s.sign) {
      addBox(bins.sign, s.x - 0.12, 3.3, s.z, 0.06, 0.3, 1.15, 0x1d5c86, 0, 2)
      addBox(bins.emit, s.x - 0.17, 3.3, s.z, 0.02, 0.12, 0.95, 0xe8ecf0, 0, 2)
    }
    colliders.push({
      minX: s.x - 0.16, maxX: s.x + 0.16,
      minZ: s.z - 0.16, maxZ: s.z + 0.16
    })
  }

  // Streetlamps — pole base on the sidewalk, arm over the road (the record's
  // ax/az says which way), and a green trash bin beside every second lamp
  // (hash-picked — the cell rng never learns about it)
  for (const l of cell.lamps) {
    addCyl(bins.metal, l.x, 0.16, l.z, 0.1, 0.07, 6.0, 6, 0x32373d)
    addBox(bins.metal, l.x + l.ax * 0.45, 6.0, l.z + l.az * 0.45,
      l.ax ? 1.1 : 0.16, 0.12, l.az ? 1.1 : 0.16, 0x32373d, 0, 2)
    addBox(bins.emit, l.x + l.ax * 0.85, 5.9, l.z + l.az * 0.85, 0.55, 0.1, 0.28, l.on ? l.color : 0x2a2e33, 0, 2)
    colliders.push({
      minX: l.x - 0.18, maxX: l.x + 0.18,
      minZ: l.z - 0.18, maxZ: l.z + 0.18
    })
    if (l.on) lamps.push({ x: l.x + l.ax * 0.85, y: 5.7, z: l.z + l.az * 0.85, color: l.color })
    if (hash2(level.seed ^ 0xb17a, (l.x * 3) | 0, (l.z * 3) | 0) % 100 < 45) {
      const bx2 = l.x - l.az * 0.9 + l.ax * 0.2
      const bz2 = l.z - l.ax * 0.9 + l.az * 0.2
      addCyl(bins.metal, bx2, 0.16, bz2, 0.3, 0.26, 0.92, 8, 0x2f4636)
      addCyl(bins.metal, bx2, 1.08, bz2, 0.33, 0.3, 0.09, 8, 0x26362c)
    }
  }

  // Benches (collider follows the bench's rotation)
  for (const bn of cell.benches) {
    addBox(bins.trim, bn.x, 0.62, bn.z, 1.9, 0.12, 0.55, 0x5c4a38, bn.rot, 2)
    addBox(bins.trim, bn.x, 0.92, bn.z, 1.9, 0.42, 0.1, 0x5c4a38, bn.rot, 2)
    const wide = Math.abs(Math.sin(bn.rot)) < 0.5
    colliders.push({
      minX: bn.x - (wide ? 0.95 : 0.35), maxX: bn.x + (wide ? 0.95 : 0.35),
      minZ: bn.z - (wide ? 0.35 : 0.95), maxZ: bn.z + (wide ? 0.35 : 0.95)
    })
  }

  // Parked cars (no fuel) — hood/cabin/trunk silhouette, glazed cabin, round
  // wheels, bumpers, headlights and taillights. Sizes are built in the car's
  // own frame (length first) and swapped per axis, so both orientations dress
  // identically.
  for (const c of cell.cars) {
    const alongZ = Math.abs(Math.cos(c.yaw)) > 0.5
    const hw = (alongZ ? c.w : c.len) * 0.5
    const hd = (alongZ ? c.len : c.w) * 0.5
    const L = c.len, W = c.w
    const szx = (l, w) => (alongZ ? [w, l] : [l, w]) // length-dim, width-dim → x,z sizes
    const off = (d) => (alongZ ? [0, d] : [d, 0])    // along-length offset → x,z
    const at = (d) => [c.x + off(d)[0], c.z + off(d)[1]]
    const put = (bin, d, y, l, w, h, hex, uvp = 2) => {
      const [x, z] = at(d); const [sx2, sz2] = szx(l, w)
      // sizes and positions are already resolved to world axes via szx/off
      // (alongZ), so the boxes must stay unrotated — passing c.yaw here
      // double-applied the orientation on ±90° cars (body across the road,
      // bumpers flung over the kerb)
      addBox(bin, x, y, z, sx2, h, sz2, hex, 0, uvp)
    }
    put(bins.car, 0, 0.42, L, W, 0.52, c.color)
    put(bins.car, 0, 0.74, L, W, 0.24, c.color)
    put(bins.car, L * 0.26, 0.95, L * 0.27, W * 0.96, 0.18, c.color)   // hood
    put(bins.car, -L * 0.28, 0.95, L * 0.2, W * 0.96, 0.18, c.color)   // trunk
    put(bins.glass, -L * 0.02, 1.16, L * 0.46, W * 0.88, 0.42, 0x16202a)
    put(bins.car, -L * 0.02, 1.42, L * 0.41, W * 0.8, 0.07, c.color)   // roof
    put(bins.trim, L * 0.5, 0.36, 0.1, W * 0.94, 0.16, 0x22262a)       // front bumper
    put(bins.trim, -L * 0.5, 0.36, 0.1, W * 0.94, 0.16, 0x22262a)      // rear bumper
    put(bins.trim, L * 0.5, 0.62, 0.04, W * 0.5, 0.2, 0x1a1d20, 1)     // grille
    const lx = W * 0.34
    for (const s of [-1, 1]) {
      const [fx, fz] = alongZ ? [c.x + s * lx, c.z + L * 0.5] : [c.x + L * 0.5, c.z + s * lx]
      addBox(bins.emit, fx, 0.66, fz, alongZ ? 0.26 : 0.06, 0.12, alongZ ? 0.06 : 0.26, 0xdde6ec, 0, 1)
      const [bx3, bz3] = alongZ ? [c.x + s * lx, c.z - L * 0.5] : [c.x - L * 0.5, c.z + s * lx]
      addBox(bins.emit, bx3, 0.66, bz3, alongZ ? 0.26 : 0.06, 0.12, alongZ ? 0.06 : 0.26, 0x8c1f1f, 0, 1)
    }
    const wx = W * 0.44, wz = L * 0.31
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const ox = alongZ ? sx * wx : sz * wz
        const oz = alongZ ? sz * wz : sx * wx
        addCylAxis(bins.metal, c.x + ox, 0.3, c.z + oz, 0.27, 0.27, 0.2, 10, 0x1a1c1f, alongZ ? 'x' : 'z')
        addCylAxis(bins.metal, c.x + ox, 0.3, c.z + oz, 0.13, 0.13, 0.21, 8, 0x82878c, alongZ ? 'x' : 'z')
      }
    }
    colliders.push({
      minX: c.x - hw, maxX: c.x + hw,
      minZ: c.z - hd, maxZ: c.z + hd
    })
  }

  // Roadworks barricades
  for (const br of cell.barricades) {
    addBox(bins.barricade, br.x, 0.68, br.z, 2.4, 0.32, 0.18, 0xe87b23, br.yaw, 2)
    addBox(bins.barricade, br.x, 0.36, br.z, 2.4, 0.24, 0.18, 0xdadada, br.yaw, 2)
    colliders.push({
      minX: br.x - 1.2, maxX: br.x + 1.2,
      minZ: br.z - 0.25, maxZ: br.z + 0.25
    })
  }

  // Exit gantry / barricaded hub passage — the barricade carries a real use
  // mesh so [E] works (the walk-through band still triggers on its own)
  if (cell.exit) {
    const ex = cell.exit.x, ez = cell.exit.z
    addCyl(bins.metal, ex - 5.8, 0.16, ez, 0.18, 0.15, 6.0, 6, 0x3b4046)
    addCyl(bins.metal, ex + 5.8, 0.16, ez, 0.18, 0.15, 6.0, 6, 0x3b4046)
    addBox(bins.metal, ex, 5.7, ez, 12.2, 0.4, 0.4, 0x3b4046, 0, 2)
    addBox(bins.sign, ex, 4.9, ez - 0.28, 5.6, 1.5, 0.16, 0x208050, 0, 2)
    addBox(bins.barricade, ex, 0.85, ez + 0.2, 3.2, 0.35, 0.2, 0xe87b23, 0, 2)
    const um = new THREE.Mesh(shared.useBox, shared.useMat)
    um.name = 'l11:use'
    um.visible = false
    um.scale.set(4.6, 2.4, 1.6)
    um.position.set(ex, 1.4, ez)
    um.userData.use = {
      kind: 'exit',
      prompt: 'Cross the <b>barricade</b> — the mapped avenue ends here',
      range: 3.4
    }
    group.add(um)
    uses.push(um)
  }

  // Loot — real pickup meshes + hover rings (they used to be invisible data)
  for (const rec of cell.loot) {
    if (level.taken.has(rec.id)) continue
    const p = makePickup(rec, level, shared)
    group.add(p.mesh, p.ring)
    pickups.push(p)
  }

  // Bake non-empty bins into meshes
  for (const [name, bin] of Object.entries(bins)) {
    if (name === 'facade') {
      for (const [st, fb] of Object.entries(bin)) {
        const fgeo = fb.toGeometry()
        if (!fgeo) continue
        const fm = new THREE.Mesh(fgeo, mats.facade[st])
        fm.name = `l11:facade:${st}`
        fm.castShadow = true
        fm.receiveShadow = true
        group.add(fm)
      }
      continue
    }
    const geo = bin.toGeometry()
    if (!geo) continue
    const mesh = new THREE.Mesh(geo, mats[name])
    mesh.name = `l11:${name}`
    mesh.castShadow = (name === 'wall' || name === 'car' || name === 'metal')
    mesh.receiveShadow = true
    group.add(mesh)
  }

  return { group, colliders, uses, pickups, lamps, parkMeshes, platforms, cell, key: `${cell.kx}:${cell.kz}` }
}

function makePickup(rec, level, shared) {
  const rng = mulberry32(hash2(level.seed ^ 0x5a31, rec.x | 0, rec.z | 0))
  let mesh
  if (rec.kind === 'note') {
    mesh = new THREE.Group()
    const p = new THREE.Mesh(shared.noteGeo, shared.noteMat)
    p.rotation.set(-Math.PI / 2, 0, rng() * 3)
    mesh.add(p)
  } else if (rec.kind === 'energy') mesh = energyBarMesh()
  else if (rec.kind === 'battery') mesh = batteryMesh()
  else if (rec.kind === 'flashlight') mesh = flashlightPropMesh()
  else mesh = thermosMesh(rng)
  mesh.position.set(rec.x, rec.y, rec.z)
  mesh.traverse((o) => {
    if (o.isMesh && o.material && o.material.envMapIntensity === 1) o.material.envMapIntensity = 0.03
  })
  const out = {
    type: rec.kind, mesh, x: rec.x, z: rec.z, baseY: rec.y, phase: rng() * 10,
    taken: false, spin: rec.kind !== 'note', noteId: rec.noteId || null, id: rec.id
  }
  const ring = out.ring = new THREE.Mesh(shared.ringGeo, shared.ringMat)
  ring.position.set(rec.x, rec.y + 0.02, rec.z)
  ring.renderOrder = 5
  mesh.userData.pickup = out
  return out
}

function buildFarTile(cell, mats, level) {
  // Silhouettes read through the haze at 60–120 m: same palette (vertex
  // colour) and the same facade family as the near ring — one coarse-tiled
  // bin per tile (the hash-picked dominant style) kills the pop-in
  const styles = ['glass', 'brick', 'concrete', 'stucco']
  const dom = styles[hash2(level.seed ^ 0xfad, cell.kx, cell.kz) % 4]
  const wall = new BinBuilder('l11:far:wall')
  const canopy = new BinBuilder('l11:far:canopy')
  for (const b of cell.buildings) {
    addBox(wall, b.cx, b.h * 0.5, b.cz, b.w, b.h, b.d, b.wall, 0, 9.6)
  }
  for (const t of cell.trees) {
    addBlob(canopy, t.x, t.h * 0.72, t.z, t.r, 0x3b5938)
    addBlob(canopy, t.x + t.r * 0.4, t.h * 0.86, t.z - t.r * 0.3, t.r * 0.6, 0x44683f)
  }
  const group = new THREE.Group()
  group.name = `l11:far:${cell.kx}:${cell.kz}`
  const wg = wall.toGeometry()
  if (wg) group.add(new THREE.Mesh(wg, mats.facade[dom]))
  const cg = canopy.toGeometry()
  if (cg) group.add(new THREE.Mesh(cg, mats.canopy))
  return { group, key: `${cell.kx}:${cell.kz}` }
}

export function buildLevel11(level) {
  const group = new THREE.Group()
  group.name = 'level11'
  const mats = makeMaterials()
  const ground = buildGroundPatch(mats)
  group.add(ground)

  // The sky: a dome that follows the player — pale grey-blue zenith sinking
  // into a warm haze band at the horizon, so the avenues fade into depth
  // instead of a flat paint colour
  const sky = (() => {
    const R = 118
    const geo = new THREE.SphereGeometry(R, 20, 12)
    const pos = geo.attributes.position
    const cols = new Float32Array(pos.count * 3)
    const zenith = new THREE.Color(0x9fb2c2)
    const horizon = new THREE.Color(0xd8dbd2)
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / R
      if (y <= 0) c.copy(horizon)
      else {
        c.copy(horizon).lerp(zenith, Math.min(1, y * 1.8))
      }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false
    }))
    m.renderOrder = -1
    m.frustumCulled = false
    m.name = 'l11:sky'
    return m
  })()
  group.add(sky)

  // Shared interaction/pickup resources (skipped by tile disposal, freed here)
  const useBox = new THREE.BoxGeometry(1, 1, 1)
  const useMat = new THREE.MeshBasicMaterial({ visible: false })
  const ringGeo = new THREE.RingGeometry(0.2, 0.28, 24)
  ringGeo.rotateX(-Math.PI / 2)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.45, depthWrite: false })
  const noteGeo = new THREE.PlaneGeometry(0.24, 0.32)
  const noteMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.95, side: THREE.DoubleSide })
  const shared = { useBox, useMat, ringGeo, ringMat, noteGeo, noteMat }
  const sharedGeos = new Set([useBox, ringGeo, noteGeo])
  const sharedMats = new Set([
    ...Object.values(mats).filter((m) => m && m.isMaterial),
    ...Object.values(mats.facade), useMat, ringMat, noteMat
  ])

  // Roaming 4-light pool for nearby working streetlamps
  const lampLights = []
  for (let i = 0; i < 4; i++) {
    const pt = new THREE.PointLight(0xffd79e, 0, 22, 1.6)
    group.add(pt)
    lampLights.push(pt)
  }

  const nearTiles = new Map()
  const farTiles = new Map()
  const world = {
    group,
    colliders: [],
    platforms: [],
    fixtures: [],
    pickups: [],
    uses: [],
    interactionRoots: [],
    events: [],
    playerEffect: { slow: 1, sanity: 0 },
    smiler: { active: false, dist: 999 },
    flicker: { active: false },
    gazeIntensity() { return 0 },
    near: { progress: 0, inSafe: false },
    exit: level.exit,
    exitPush: level.exitPush,
    // overcast daylight city: no fixture darkness anywhere outdoors
    nearestOnFixture() {
      return { fixture: { value: 0.92, state: 'day' }, dist: 2 }
    },
    exitProximity(x, z) {
      let best = 0
      const row = Math.max(EXIT_FIRST, Math.round((z - ROAD * 0.5) / CELL / EXIT_EVERY) * EXIT_EVERY + EXIT_FIRST)
      const ez = row * CELL + ROAD * 0.5 + 3.0
      const dz = Math.abs(z - ez)
      if (dz < 28) best = Math.max(best, 1 - dz / 28)
      return best
    },
    crossedExit(x, z) {
      const kz = Math.floor(z / CELL)
      if (!isExitRow(kz)) return false
      const ez = kz * CELL + ROAD * 0.5 + 3.0
      const localX = ((x % CELL) + CELL) % CELL
      // the gantry stands on this cell's west road only — the east branch used
      // to let the line trip from the block's far sidewalk
      const onRoad = localX < ROAD + SIDEWALK + 0.8
      return onRoad && z >= ez - 1.5 && z <= ez + 3.5
    },
    inSafe(x, z) {
      const kx = Math.floor(x / CELL), kz = Math.floor(z / CELL)
      const tile = nearTiles.get(`${kx}:${kz}`)
      if (!tile) return false
      for (const s of tile.cell.safeZones) {
        const dx = x - s.x, dz = z - s.z
        if (dx * dx + dz * dz <= s.r * s.r) return true
      }
      return false
    },
    inManila() { return false },
    inFog() { return false },
    litNear() { return 0.9 },
    // The floor under your feet: road 0, sidewalk block 0.16, plus whatever
    // tower slab or stair riser you are level with (Level 10's platform
    // contract — a 0.36 m riser is walked up, a 3.2 m slab edge is not)
    groundAt(x, z, y = 0) {
      const lx = x - Math.floor(x / CELL) * CELL
      const lz = z - Math.floor(z / CELL) * CELL
      let g = (lx >= ROAD && lz >= ROAD) ? 0.16 : 0
      for (const p of world.platforms) {
        if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue
        if (y < p.y - 0.42) continue
        if (p.y > g) g = p.y
      }
      return g
    },
    canReach() { return true },
    interact(u) {
      if (!u) return false
      if (u.kind === 'exit') {
        world.events.push({ type: 'exit', id: u.id })
        return true
      }
      if (u.kind === 'window') {
        world.events.push({ type: 'window' })
        return true
      }
      return false
    },
    takePickup(p) {
      if (!p || p.taken || level.taken.has(p.id)) return false
      level.taken.add(p.id)
      p.taken = true
      p.mesh.visible = false
      p.ring.visible = false
      return true
    },
    dispose() {
      for (const t of nearTiles.values()) disposeTileGroup(t.group)
      for (const t of farTiles.values()) disposeTileGroup(t.group)
      nearTiles.clear()
      farTiles.clear()
      for (const m of Object.values(mats)) if (m && m.dispose) m.dispose()
      for (const t of mats.disposables) t.dispose()
      mats.env.dispose()
      for (const g of sharedGeos) g.dispose()
      for (const m of sharedMats) m.dispose()
    }
  }

  let lastKx = null, lastKz = null
  let lampTick = 0

  // Tile eviction: free per-tile geometry and per-pickup materials, but never
  // the shared bin materials (mats.*) or the shared ring/note/use resources —
  // far-tile meshes reference mats.wall/mats.canopy and would go black.
  function disposeTileGroup(groupRef) {
    groupRef.traverse((o) => {
      if (o.geometry && !sharedGeos.has(o.geometry)) o.geometry.dispose()
      if (o.material && !sharedMats.has(o.material)) {
        ;[].concat(o.material).forEach((m) => m.dispose())
      }
    })
  }

  // Freestanding static props (the Level-12 "Window" lore entity): they live
  // outside the tile system, so rebuildLists re-appends them every rebuild.
  const staticUses = [], staticColliders = []

  function rebuildLists() {
    world.colliders.length = 0
    world.platforms.length = 0
    world.uses.length = 0
    world.pickups.length = 0
    world.interactionRoots.length = 0
    for (const c of staticColliders) world.colliders.push(c)
    for (const u of staticUses) { world.uses.push(u); world.interactionRoots.push(u) }
    for (const t of nearTiles.values()) {
      for (const c of t.colliders) world.colliders.push(c)
      for (const p of t.platforms) world.platforms.push(p)
      for (const m of t.uses) { world.uses.push(m); world.interactionRoots.push(m) }
      for (const p of t.pickups) { world.pickups.push(p); world.interactionRoots.push(p.mesh) }
    }
  }

  function plan(px, pz, instant = false) {
    const ckx = Math.floor(px / CELL)
    const ckz = Math.floor(pz / CELL)
    if (!instant && ckx === lastKx && ckz === lastKz) return
    lastKx = ckx
    lastKz = ckz

    // Recentre instanced ground patch by whole cells
    ground.position.set(ckx * CELL, 0, ckz * CELL)

    // Evict out-of-range near tiles
    const wantNear = new Set()
    const wantFar = new Set()
    for (let dz = -FAR_R; dz <= FAR_R; dz++) {
      for (let dx = -FAR_R; dx <= FAR_R; dx++) {
        const kx = ckx + dx, kz = ckz + dz
        const key = `${kx}:${kz}`
        const cheb = Math.max(Math.abs(dx), Math.abs(dz))
        if (cheb <= NEAR_R) wantNear.add(key)
        else wantFar.add(key)
      }
    }

    for (const [k, t] of nearTiles) {
      if (!wantNear.has(k)) {
        group.remove(t.group)
        disposeTileGroup(t.group, shared, false)
        nearTiles.delete(k)
      }
    }
    for (const [k, t] of farTiles) {
      if (!wantFar.has(k)) {
        group.remove(t.group)
        disposeTileGroup(t.group, shared, false)
        farTiles.delete(k)
      }
    }

    // Build missing near tiles (all if instant, else 1 per frame)
    let builtNear = 0
    let changed = false
    for (const k of wantNear) {
      if (nearTiles.has(k)) continue
      if (!instant && builtNear >= 1) {
        lastKx = null // retry next frame
        break
      }
      const [kx, kz] = k.split(':').map(Number)
      const cell = buildCell(level.seed, kx, kz)
      const tile = buildNearTile(cell, mats, level, shared)
      group.add(tile.group)
      nearTiles.set(k, tile)
      builtNear++
      changed = true
    }

    // Build missing far silhouette tiles
    for (const k of wantFar) {
      if (farTiles.has(k)) continue
      const [kx, kz] = k.split(':').map(Number)
      const cell = buildCell(level.seed, kx, kz)
      const tile = buildFarTile(cell, mats, level)
      group.add(tile.group)
      farTiles.set(k, tile)
    }

    if (changed || instant) rebuildLists()
  }

  function updateLamps(px, pz) {
    const all = []
    for (const t of nearTiles.values()) {
      for (const l of t.lamps) {
        const dx = l.x - px, dz = l.z - pz
        all.push({ l, d2: dx * dx + dz * dz })
      }
    }
    all.sort((a, b) => a.d2 - b.d2)
    for (let i = 0; i < lampLights.length; i++) {
      const pt = lampLights[i]
      if (i < all.length && all[i].d2 < 45 * 45) {
        const l = all[i].l
        pt.position.set(l.x, l.y, l.z)
        pt.color.setHex(l.color)
        pt.intensity = 18
      } else {
        pt.intensity = 0
      }
    }
  }

  // ── The "Window" lore entity (Level 12) ─────────────────────────────
  // The wiki: "several reports say a Window Entity within Level 11 can be
  // used as a guideline to safely no-clip in." An ornate white sash window
  // standing alone on the avenue — behind the glass, a white room. Staring
  // into it no-clips you to Level 12. Everything here is static: it is kept
  // out of the tile system and re-appended by rebuildLists().
  {
    const F = level.arrival
    const fwdx = -Math.sin(F.yaw), fwdz = -Math.cos(F.yaw)
    const wx = F.x + fwdx * 8 + 2.1, wz = F.z + fwdz * 8
    const g = new THREE.Group()
    g.position.set(wx, 0, wz)
    g.rotation.y = F.yaw // local +z (the glass front) points back down the avenue toward the arrival
    // canvas: the white room seen through the glass — a table and a chair
    const cnv = document.createElement('canvas')
    cnv.width = 256; cnv.height = 352
    const c2 = cnv.getContext('2d')
    const grad = c2.createRadialGradient(128, 150, 20, 128, 150, 235)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.55, '#f3f1ec')
    grad.addColorStop(1, '#e9e7e3')
    c2.fillStyle = grad; c2.fillRect(0, 0, 256, 352)
    c2.fillStyle = '#dedbd5'; c2.fillRect(0, 232, 256, 120) // floor
    // table silhouette
    c2.fillStyle = '#141518'
    c2.fillRect(68, 210, 122, 11)
    c2.fillRect(78, 221, 8, 66); c2.fillRect(170, 221, 8, 66)
    // chair silhouette
    c2.fillRect(110, 172, 36, 13)   // seat
    c2.fillRect(110, 126, 8, 52)    // back
    c2.fillRect(114, 185, 6, 42); c2.fillRect(140, 185, 6, 42) // legs
    const winTex = new THREE.CanvasTexture(cnv)
    winTex.colorSpace = THREE.SRGBColorSpace
    mats.disposables.push(winTex)
    const glassMat = new THREE.MeshBasicMaterial({ map: winTex, fog: false })
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.6, metalness: 0.02 })
    const brass = new THREE.MeshStandardMaterial({ color: 0x8f7a3c, roughness: 0.35, metalness: 0.85 })
    sharedMats.add(glassMat); sharedMats.add(frameMat); sharedMats.add(brass)
    const addBox = (w, h, d, x, y, z, mat) => {
      const geo = new THREE.BoxGeometry(w, h, d)
      sharedGeos.add(geo)
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    addBox(0.18, 2.5, 0.14, -0.78, 1.25, 0, frameMat)
    addBox(0.18, 2.5, 0.14, 0.78, 1.25, 0, frameMat)
    addBox(1.74, 0.2, 0.16, 0, 2.45, 0, frameMat)   // header
    addBox(1.3, 0.16, 0.15, 0, 2.6, 0, frameMat)    // pediment
    addBox(1.84, 0.14, 0.3, 0, 0.07, 0.02, frameMat) // sill
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d4ce, roughness: 0.85 })
    sharedMats.add(stoneMat)
    addBox(1.9, 0.2, 0.44, 0, -0.01, 0, stoneMat) // stone foot
    addBox(1.38, 0.07, 0.05, 0, 1.5, 0.05, frameMat)  // sash rail
    addBox(1.38, 0.07, 0.05, 0, 0.82, 0.05, frameMat) // sash rail
    addBox(0.07, 2.0, 0.05, 0, 1.16, 0.05, frameMat)  // center muntin
    const glassGeo = new THREE.PlaneGeometry(1.34, 2.24)
    sharedGeos.add(glassGeo)
    const glass = new THREE.Mesh(glassGeo, glassMat)
    glass.position.set(0, 1.16, 0.015)
    g.add(glass)
    const hgeo = new THREE.BoxGeometry(0.04, 0.15, 0.03)
    sharedGeos.add(hgeo)
    const handle = new THREE.Mesh(hgeo, brass)
    handle.position.set(0.52, 1.12, 0.08)
    g.add(handle)
    group.add(g)
    const um = new THREE.Mesh(shared.useBox, shared.useMat)
    um.scale.set(1.6, 2.5, 0.7)
    um.position.set(wx, 1.25, wz)
    um.userData.use = { kind: 'window', prompt: '<b>Stare</b> into the window', range: 3.4 }
    group.add(um)
    staticUses.push(um)
    staticColliders.push({ minX: wx - 1.0, maxX: wx + 1.0, minZ: wz - 0.35, maxZ: wz + 0.35 })
  }

  // Initial synchronous build around arrival
  plan(level.arrival.x, level.arrival.z, true)
  updateLamps(level.arrival.x, level.arrival.z)
  rebuildLists() // re-append the static window now the tiles are in

  world.update = function (dt, t = 0, px = level.arrival.x, pz = level.arrival.z) {
    plan(px, pz, false)
    sky.position.set(px, 0, pz) // the horizon never gets a visible edge
    lampTick += dt
    if (lampTick > 0.12) {
      lampTick = 0
      updateLamps(px, pz)
    }
    for (const p of world.pickups) {
      if (p.taken || !p.spin) continue
      p.mesh.position.y = p.baseY + Math.sin(t * 1.6 + p.phase) * 0.04
    }
    const safe = world.inSafe(px, pz)
    world.near.inSafe = safe
    const row = Math.max(EXIT_FIRST, Math.ceil((pz - ROAD * 0.5) / CELL / EXIT_EVERY) * EXIT_EVERY + EXIT_FIRST)
    const ez = row * CELL + ROAD * 0.5 + 3.0
    world.exit = { x: Math.floor(px / CELL) * CELL + ROAD * 0.5, z: ez }
    world.near.progress = Math.max(0, Math.min(1, 1 - Math.abs(ez - pz) / (EXIT_EVERY * CELL)))
  }

  return world
}
