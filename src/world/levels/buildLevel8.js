// Builds Level 8 "Cave Systems": an organic karst cave — twisting tunnels,
// huge chambers, streams, pools, stalactites/stalagmites, floating rocks,
// bioluminescent accents, tar pools (Hands of Tar), spider nests, stone
// hands, giant mushrooms, the 9th Road and its markers.

import * as THREE from 'three'
import { BinBuilder, setTransform, box, plane, slab, cylinder, cone, blob } from '../geom/BinBuilder.js'
import { generateLevel8 } from './level8.js'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler()
const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _bm = new THREE.Matrix4()
const UP = new THREE.Vector3(0, 1, 0)
function xf(bin, x, y, z, ry, rx, rz, fn) {
  _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(1, 1, 1)
  _m.compose(_p, _q, _s); setTransform(bin, _m); fn(); setTransform(bin, null)
}
function bx(bin, w, h, d, x, y, z, ry, rx, rz, uvPer, c) {
  xf(bin, x, y, z, ry, rx, rz, () => box(bin, w, h, d, c[0], c[1], c[2], uvPer))
}
function sl(bin, w, dd, x, y, z, ry, c) {
  xf(bin, x, y, z, ry, 0, 0, () => slab(bin, w, dd, c[0], c[1], c[2]))
}
function cyl(bin, r0, r1, len, x, y, z, seg, c, caps) {
  xf(bin, x, y, z, 0, 0, 0, () => cylinder(bin, r0, r1, len, seg, c[0], c[1], c[2], caps !== false))
}
function cn(bin, radius, height, x, y, z, seg, c) {
  xf(bin, x, y, z, 0, 0, 0, () => cone(bin, radius, height, seg, c[0], c[1], c[2]))
}
function bl(bin, r, x, y, z, c, sy) {
  _e.set(0, 0, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(1, sy || 1, 1)
  _bm.compose(_p, _q, _s); setTransform(bin, _bm)
  blob(bin, r, c[0], c[1], c[2]); setTransform(bin, null)
}

const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b] }

export function buildLevel8(level, tex) {
  const group = new THREE.Group(); group.name = 'level8'

  const colliders = [], events = [], fixtures = [], pickups = [], uses = [], interactables = []
  const playerEffect = { sanity: 0.18, slow: 1, cold: true }

  const rockCol = col(0x6a6460), wetCol = col(0x3a3632), darkCol = col(0x2a2622)
  const waterCol = col(0x1a3a4a), tarCol = col(0x0a0604), handCol = col(0x4a3a32)
  const mushCapCol = col(0x3a6a4a), mushStemCol = col(0x6a5a4a)
  const glowCol = col(0x6affaa), mossCol = col(0x4aff8a), markerCol = col(0x1a2a3a)

  const rockM = new THREE.MeshStandardMaterial({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, roughness: 0.92, metalness: 0.04, color: 0x6a6460 })
  const wetM = new THREE.MeshStandardMaterial({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, roughness: 0.55, metalness: 0.06, color: 0x3a3632 })
  const darkM = new THREE.MeshStandardMaterial({ map: tex.l7Rock.map, bumpMap: tex.l7Rock.bump, roughness: 0.95, metalness: 0.0, color: 0x2a2622 })
  const waterM = new THREE.MeshStandardMaterial({ color: 0x1a3a4a, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.3 })
  const tarM = new THREE.MeshStandardMaterial({ color: 0x0a0604, roughness: 0.3, metalness: 0.2 })
  const handM = new THREE.MeshStandardMaterial({ color: 0x4a3a32, roughness: 0.85, metalness: 0.05 })
  const mushCapM = new THREE.MeshStandardMaterial({ color: 0x3a6a4a, emissive: 0x2a5a3a, emissiveIntensity: 0.6, roughness: 0.7 })
  const mushStemM = new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.9 })
  const glowM = new THREE.MeshBasicMaterial({ color: 0x6affaa, transparent: true, opacity: 0.85 })
  const mossM = new THREE.MeshBasicMaterial({ color: 0x4aff8a, transparent: true, opacity: 0.55 })
  const markerM = new THREE.MeshStandardMaterial({ color: 0x1a2a3a, roughness: 0.7 })
  const cocoonM = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 })

  const bins = {}
  for (const k of ['rock', 'wet', 'dark', 'water', 'tar']) bins[k] = new BinBuilder('l8:' + k)
  const B = (k) => bins[k]

  const chambers = level.chambers
  const rng = level.rng

  // ---- floors & ceilings per chamber ----
  for (const c of chambers) {
    const steps = 3 + Math.floor((c.rx * c.rz) / 20)
    for (let i = 0; i < steps; i++) {
      const w = 2 + rng() * (c.rx * 0.6)
      const d = 2 + rng() * (c.rz * 0.6)
      const x = c.cx + (rng() - 0.5) * (c.rx * 1.4)
      const z = c.cz + (rng() - 0.5) * (c.rz * 1.4)
      const y = (rng() - 0.5) * 0.35
      sl(B('wet'), w, d, x, y, z, 0, wetCol)
    }
    bx(B('dark'), c.rx * 2.1, 1.2, c.rz * 2.1, c.cx, c.ceil - 0.6, c.cz, 0, 0, 0, 2.4, darkCol)
    const wallT = 2.2, wallH = c.ceil
    bx(B('rock'), c.rx * 2 + wallT * 2, wallH, wallT, c.cx, wallH / 2, c.cz - c.rz - wallT / 2, 0, 0, 0, 2.4, rockCol)
    bx(B('rock'), c.rx * 2 + wallT * 2, wallH, wallT, c.cx, wallH / 2, c.cz + c.rz + wallT / 2, 0, 0, 0, 2.4, rockCol)
    bx(B('rock'), wallT, wallH, c.rz * 2 + wallT * 2, c.cx - c.rx - wallT / 2, wallH / 2, c.cz, 0, 0, 0, 2.4, rockCol)
    bx(B('rock'), wallT, wallH, c.rz * 2 + wallT * 2, c.cx + c.rx + wallT / 2, wallH / 2, c.cz, 0, 0, 0, 2.4, rockCol)
  }

  // ---- tunnels between chambers ----
  for (let i = 0; i < chambers.length - 1; i++) {
    const a = chambers[i], b = chambers[i + 1]
    const dx = b.cx - a.cx, dz = b.cz - a.cz
    const len = Math.hypot(dx, dz)
    const ang = Math.atan2(dz, dx)
    const mx = (a.cx + b.cx) / 2, mz = (a.cz + b.cz) / 2
    const tw = 3.6
    const th = Math.min(a.ceil, b.ceil) * 0.85
    sl(B('wet'), len, tw, mx, -0.1, mz, ang, wetCol)
    const nx = -Math.sin(ang), nz = Math.cos(ang)
    const steps = Math.ceil(len / 4)
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps
      const bx_ = a.cx + dx * t
      const bz_ = a.cz + dz * t
      for (const side of [-1, 1]) {
        bx(B('rock'), 4.2, th, 2.2, bx_ + nx * side * (tw / 2 + 1.1), th / 2, bz_ + nz * side * (tw / 2 + 1.1), ang, 0, 0, 2.4, rockCol)
      }
    }
    bx(B('dark'), len, 1.2, tw + 2.2, mx, th - 0.6, mz, ang, 0, 0, 2.4, darkCol)
  }

  // ---- organic rock formations ----
  for (const c of chambers) {
    const n = Math.round((c.rx + c.rz) * 1.6)
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2
      const r = Math.max(c.rx, c.rz) * 0.92 + (rng() - 0.5) * 1.2
      const x = c.cx + Math.cos(ang) * r
      const z = c.cz + Math.sin(ang) * r
      const h = 1.2 + rng() * (c.ceil * 0.6)
      const rad = 0.7 + rng() * 1.1
      cyl(B('rock'), rad, rad * (0.7 + rng() * 0.6), h, x, 0, z, 10, rockCol, true)
    }
    const np = 2 + Math.floor(rng() * 4)
    for (let i = 0; i < np; i++) {
      const x = c.cx + (rng() - 0.5) * (c.rx * 1.2)
      const z = c.cz + (rng() - 0.5) * (c.rz * 1.2)
      const h = c.ceil * (0.6 + rng() * 0.35)
      const rad = 0.9 + rng() * 1.3
      cyl(B('rock'), rad, rad * 0.8, h, x, 0, z, 12, rockCol, true)
      if (rng() < 0.5) cn(B('rock'), rad * 0.6, 1.2 + rng() * 1.6, x, h, z, 8, rockCol)
    }
  }

  // ---- stalactites (instanced) ----
  const stalCount = level.stalCount
  const stalGeo = new THREE.ConeGeometry(0.35, 1.6, 7)
  const stalMat = new THREE.MeshStandardMaterial({ color: 0x5a5450, roughness: 0.9 })
  const stal = new THREE.InstancedMesh(stalGeo, stalMat, stalCount)
  const dummy = new THREE.Object3D()
  let si = 0
  for (const c of chambers) {
    const n = Math.round((c.rx * c.rz) / 6)
    for (let i = 0; i < n && si < stalCount; i++, si++) {
      const x = c.cx + (rng() - 0.5) * (c.rx * 1.6)
      const z = c.cz + (rng() - 0.5) * (c.rz * 1.6)
      const y = c.ceil - 0.2
      const h = 0.8 + rng() * 2.2
      dummy.position.set(x, y - h / 2, z)
      dummy.rotation.set(Math.PI + (rng() - 0.5) * 0.6, rng() * Math.PI * 2, (rng() - 0.5) * 0.6)
      dummy.scale.set(0.6 + rng() * 0.8, h / 1.6, 0.6 + rng() * 0.8)
      dummy.updateMatrix(); stal.setMatrixAt(si, dummy.matrix)
    }
  }
  stal.instanceMatrix.needsUpdate = true
  group.add(stal)

  // ---- stalagmites (instanced) ----
  const stagCount = Math.round(stalCount * 0.7)
  const stagGeo = new THREE.ConeGeometry(0.4, 1.4, 7)
  const stagMat = new THREE.MeshStandardMaterial({ color: 0x5a5450, roughness: 0.9 })
  const stag = new THREE.InstancedMesh(stagGeo, stagMat, stagCount)
  let ti = 0
  for (const c of chambers) {
    const n = Math.round((c.rx * c.rz) / 9)
    for (let i = 0; i < n && ti < stagCount; i++, ti++) {
      const x = c.cx + (rng() - 0.5) * (c.rx * 1.5)
      const z = c.cz + (rng() - 0.5) * (c.rz * 1.5)
      const h = 0.7 + rng() * 1.8
      dummy.position.set(x, h / 2, z)
      dummy.rotation.set((rng() - 0.5) * 0.4, rng() * Math.PI * 2, (rng() - 0.5) * 0.4)
      dummy.scale.set(0.5 + rng() * 0.9, h / 1.4, 0.5 + rng() * 0.9)
      dummy.updateMatrix(); stag.setMatrixAt(ti, dummy.matrix)
    }
  }
  stag.instanceMatrix.needsUpdate = true
  group.add(stag)

  // ---- floating rocks (instanced) ----
  const fr = level.floatRocks
  const frGeo = new THREE.DodecahedronGeometry(1, 0)
  const frMat = new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.9 })
  const frMesh = new THREE.InstancedMesh(frGeo, frMat, fr.length)
  for (let i = 0; i < fr.length; i++) {
    const r = fr[i]
    dummy.position.set(r.x, r.y, r.z)
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
    dummy.scale.set(r.s, r.s * (0.7 + rng() * 0.6), r.s)
    dummy.updateMatrix(); frMesh.setMatrixAt(i, dummy.matrix)
  }
  frMesh.instanceMatrix.needsUpdate = true
  group.add(frMesh)

  // ---- streams (water planes) ----
  for (const s of level.streams) {
    const len = s.x1 - s.x0
    const mx = (s.x0 + s.x1) / 2
    const geo = new THREE.PlaneGeometry(len, s.width, 12, 4)
    geo.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(geo, waterM.clone())
    m.position.set(mx, 0.05, s.z)
    group.add(m)
  }

  // ---- tar pools (Hands of Tar) ----
  for (const t of level.tarPools) {
    const geo = new THREE.CircleGeometry(t.r, 24); geo.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(geo, tarM.clone()); m.position.set(t.x, 0.02, t.z); group.add(m)
    const nHands = 4 + Math.floor(rng() * 4)
    for (let i = 0; i < nHands; i++) {
      const ang = (i / nHands) * Math.PI * 2 + rng() * 0.6
      const r = t.r * (0.3 + rng() * 0.55)
      const hx = t.x + Math.cos(ang) * r, hz = t.z + Math.sin(ang) * r
      const hand = new THREE.Group()
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 6), handM)
      arm.position.y = 0.7; hand.add(arm)
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.7, 5), handM)
        fin.position.set((f - 1.5) * 0.12, 1.4 + (f % 2) * 0.1, 0)
        fin.rotation.z = (f - 1.5) * 0.25
        hand.add(fin)
      }
      hand.position.set(hx, 0, hz); hand.rotation.y = rng() * Math.PI * 2
      group.add(hand)
    }
    const useMesh = new THREE.Mesh(new THREE.CylinderGeometry(t.r + 0.6, t.r + 0.6, 0.4, 12), new THREE.MeshBasicMaterial({ visible: false }))
    useMesh.position.set(t.x, 0.2, t.z)
    useMesh.userData.use = { kind: 'tarPool', prompt: 'A pool of boiling tar. Hands reach out of it.', range: 2.4 }
    group.add(useMesh); uses.push(useMesh); interactables.push(useMesh)
  }

  // ---- mushrooms (Rottnest Jungle) ----
  for (const m of level.mushrooms) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, m.h, 8), mushStemM.clone())
    stem.position.set(m.x, m.h / 2, m.z); group.add(stem)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(m.cap, 0.7, 12), mushCapM.clone())
    cap.position.set(m.x, m.h + 0.3, m.z); cap.rotation.x = Math.PI; group.add(cap)
    const glow = new THREE.Mesh(new THREE.SphereGeometry(m.cap * 0.6, 8, 6), glowM.clone())
    glow.position.set(m.x, m.h + 0.1, m.z); group.add(glow)
  }

  // ---- stone hands (Handyland) ----
  for (const h of level.hands) {
    const palm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 1.4), handM.clone())
    palm.position.set(h.x, 0.2, h.z); palm.rotation.y = h.rot; group.add(palm)
    for (let f = 0; f < 5; f++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 6), handM.clone())
      fin.position.set(h.x + Math.cos(h.rot + (f - 2) * 0.3) * 0.9, 0.9, h.z + Math.sin(h.rot + (f - 2) * 0.3) * 0.9)
      fin.rotation.z = (f - 2) * 0.15; group.add(fin)
    }
    const moss = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), mossM.clone())
    moss.position.set(h.x, 0.42, h.z); moss.rotation.x = -Math.PI / 2; group.add(moss)
  }

  // ---- 9th Road markers ----
  for (const mk of level.markers) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), markerM.clone())
    post.position.set(mk.x, 1.1, mk.z); group.add(post)
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }))
    board.position.set(mk.x, 2.0, mk.z); board.rotation.y = Math.PI / 2; group.add(board)
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 160
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#0a1a2a'; ctx.fillRect(0, 0, 256, 160)
    ctx.fillStyle = '#6affaa'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'
    ctx.fillText('9TH ROAD', 128, 40)
    ctx.fillStyle = '#ffffff'; ctx.font = '16px sans-serif'
    ctx.fillText(`Marker #${mk.num}`, 128, 80)
    ctx.font = '12px sans-serif'; ctx.fillStyle = '#aaaaaa'
    ctx.fillText('M.E.G. — Bettering Humanity', 128, 120)
    const texmap = new THREE.CanvasTexture(canvas)
    board.material = new THREE.MeshBasicMaterial({ map: texmap, transparent: true })
  }

  // ---- light guides (glowing orbs) ----
  for (const g of level.lightGuides) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glowM.clone())
    orb.position.set(g.x, g.y, g.z); group.add(orb)
  }
  for (let i = 0; i < 4; i++) {
    const g = level.lightGuides[i * 3]
    if (!g) continue
    const pl = new THREE.PointLight(0x6affaa, 0.6, 12)
    pl.position.set(g.x, g.y, g.z); group.add(pl)
  }

  // ---- spider nests (cocoons) ----
  for (const n of level.spiderNests) {
    for (let i = 0; i < n.n; i++) {
      const ang = rng() * Math.PI * 2
      const r = 1.5 + rng() * 2
      const cx = n.x + Math.cos(ang) * r
      const cz = n.z + Math.sin(ang) * r
      const cy = 1 + rng() * 3
      const cocoon = new THREE.Mesh(new THREE.SphereGeometry(0.3 + rng() * 0.3, 7, 5), cocoonM.clone())
      cocoon.position.set(cx, cy, cz); cocoon.scale.set(1, 0.7, 1); group.add(cocoon)
    }
  }

  // ---- bioluminescent moss patches ----
  for (let i = 0; i < 30; i++) {
    const c = chambers[Math.floor(rng() * chambers.length)]
    const ang = rng() * Math.PI * 2
    const r = Math.max(c.rx, c.rz) * 0.85
    const x = c.cx + Math.cos(ang) * r
    const z = c.cz + Math.sin(ang) * r
    const y = 1 + rng() * (c.ceil - 2)
    const moss = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + rng() * 1.2, 0.6 + rng() * 0.9), mossM.clone())
    moss.position.set(x, y, z); moss.lookAt(c.cx, y, c.cz); group.add(moss)
  }

  // ---- light shaft (doline) in Rottnest chamber ----
  const rot = chambers.find(c => c.type === 'rottnest')
  if (rot) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 4.0, 24), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide }))
    ring.position.set(rot.cx, rot.ceil - 0.1, rot.cz); ring.rotation.x = -Math.PI / 2; group.add(ring)
    const beamGeo = new THREE.CylinderGeometry(2.2, 3.0, rot.ceil, 16, 1, true)
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff5d0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
    const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.set(rot.cx, rot.ceil / 2, rot.cz); group.add(beam)
    const sun = new THREE.DirectionalLight(0xfff5d0, 0.9)
    sun.position.set(rot.cx, rot.ceil + 5, rot.cz); sun.target.position.set(rot.cx, 0, rot.cz)
    group.add(sun); group.add(sun.target)
  }

  // ---- colliders (AABB) ----
  function addCollider(x, z, hx, hz) {
    colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz })
  }
  for (const c of chambers) {
    const t = 1.2
    addCollider(c.cx, c.cz - c.rz - t, c.rx + t, t)
    addCollider(c.cx, c.cz + c.rz + t, c.rx + t, t)
    addCollider(c.cx - c.rx - t, c.cz, t, c.rz + t)
    addCollider(c.cx + c.rx + t, c.cz, t, c.rz + t)
  }
  for (let i = 0; i < chambers.length - 1; i++) {
    const a = chambers[i], b = chambers[i + 1]
    const dx = b.cx - a.cx, dz = b.cz - a.cz
    const len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx)
    const nx = -Math.sin(ang), nz = Math.cos(ang)
    const tw = 3.6
    const steps = Math.ceil(len / 4)
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps
      const bx_ = a.cx + dx * t, bz_ = a.cz + dz * t
      addCollider(bx_ + nx * (tw / 2 + 1.1), bz_ + nz * (tw / 2 + 1.1), 1.1, 1.1)
      addCollider(bx_ - nx * (tw / 2 + 1.1), bz_ - nz * (tw / 2 + 1.1), 1.1, 1.1)
    }
  }
  for (const t of level.tarPools) addCollider(t.x, t.z, t.r + 0.6, t.r + 0.6)

  // ---- pickups ----
  const ringGeo = new THREE.RingGeometry(0.2, 0.28, 24).rotateX(-Math.PI / 2)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xa9c9e2, transparent: true, opacity: 0.24, depthWrite: false })
  let pickupIdx = 0
  function addPickup(type, x, y, z, noteId = null) {
    let mesh
    if (type === 'note') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8e0c8 }))
    } else if (type === 'almond') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0xd8c88a, transparent: true, opacity: 0.85 }))
    } else if (type === 'battery') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a3a3a }))
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: 0x888888 }))
    }
    mesh.position.set(x, y, z)
    const rec = { type, mesh, x, z, baseY: y, phase: pickupIdx * 1.7, taken: false, noteId, ring: null }
    const ring = new THREE.Mesh(ringGeo.clone(), ringMat.clone())
    ring.position.set(x, y + 0.035, z); ring.renderOrder = 5
    rec.ring = ring
    mesh.userData.pickup = rec
    group.add(mesh, ring)
    pickups.push(rec)
    pickupIdx++
    return rec
  }
  addPickup('note', level.spawn.x + 1, 0.9, level.spawn.z + 0.5, 'l8-arrival')
  addPickup('note', 26, 0.9, -2, 'l8-road')
  addPickup('almond', 46, 0.9, 4)
  addPickup('battery', 90, 0.9, 2)

  // ---- exit use mesh (noclip wall) ----
  const exitUse = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.4), new THREE.MeshBasicMaterial({ visible: false }))
  exitUse.name = 'exitWall'
  exitUse.position.set(level.exitFaceX, 1.3, level.exitZ)
  group.add(exitUse)

  // ---- merge bins ----
  function finalizeBin(bin, mat, name) {
    const geo = bin.toGeometry()
    if (!geo) return null
    const m = new THREE.Mesh(geo, mat.clone())
    m.name = name; group.add(m); return m
  }
  finalizeBin(B('rock'), rockM, 'rock')
  finalizeBin(B('wet'), wetM, 'wet')
  finalizeBin(B('dark'), darkM, 'dark')
  finalizeBin(B('water'), waterM, 'water')
  finalizeBin(B('tar'), tarM, 'tar')

  // ---- world API ----
  const controllerEye = { x: level.spawnWorld.x, z: level.spawnWorld.z }

  function blockedTo(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az)
    const steps = Math.max(1, Math.ceil(d / 0.25))
    for (let i = 1; i < steps; i++) {
      const x = ax + (bx - ax) * i / steps, z = az + (bz - az) * i / steps
      for (const c of colliders) {
        if (ax > c.minX - 0.04 && ax < c.maxX + 0.04 && az > c.minZ - 0.04 && az < c.maxZ + 0.04) continue
        if (bx > c.minX - 0.04 && bx < c.maxX + 0.04 && bz > c.minZ - 0.04 && bz < c.maxZ + 0.04) continue
        if (x > c.minX - 0.04 && x < c.maxX + 0.04 && z > c.minZ - 0.04 && z < c.maxZ + 0.04) return true
      }
    }
    return false
  }
  function canReach(rec) {
    if (!rec || !rec.mesh) return true
    const m = rec.mesh
    return !blockedTo(controllerEye.x, controllerEye.z, m.position.x, m.position.z)
  }
  function interact(rec) {
    if (!rec) return
    if (rec.kind === 'tarPool') events.push({ type: 'tarNear' })
  }

  function update(dt, t, px, pz, camPos, optsIn) {
    const opts = optsIn || {}
    controllerEye.x = px; controllerEye.z = pz
    if (camPos) { /* no-op */ }
    // pickup bob
    for (const rec of pickups) {
      if (rec.taken) continue
      rec.mesh.position.y = rec.baseY + Math.sin(t * 1.7 + rec.phase) * 0.011
    }
    // zone label
    const chambers_ = chambers
    let zone = 'arrival'
    for (const c of chambers_) {
      if (Math.abs(px - c.cx) < c.rx && Math.abs(pz - c.cz) < c.rz) { zone = c.type; break }
    }
    world.near.zone = zone
    // tar pool proximity events
    for (const tp of level.tarPools) {
      const d = Math.hypot(px - tp.x, pz - tp.z)
      if (d < tp.r + 0.6 && !tp._fired) { tp._fired = true; events.push({ type: 'tarNear' }) }
      if (d > tp.r + 2.0) tp._fired = false
    }
    // spider nest proximity
    for (const n of level.spiderNests) {
      const d = Math.hypot(px - n.x, pz - n.z)
      if (d < 6 && !n._fired) { n._fired = true; events.push({ type: 'spiders' }) }
      if (d > 9) n._fired = false
    }
  }

  function crossedExit(x, z) {
    const ec = level.exitCross
    const rx = x - ec.cx, rz = z - ec.cz
    const fwd = rx * ec.dirX + rz * ec.dirZ
    const side = Math.abs(rx * ec.perpX + rz * ec.perpZ)
    if (fwd > 0 && fwd < ec.depth + 0.5 && side < ec.half) return true
    return false
  }
  function exitProximity(x, z) {
    const ec = level.exitCross
    const rx = x - ec.cx, rz = z - ec.cz
    const fwd = rx * ec.dirX + rz * ec.dirZ
    const side = Math.abs(rx * ec.perpX + rz * ec.perpZ)
    if (side > ec.half + 0.6) return 0
    return Math.max(0, 1 - Math.abs(fwd - ec.crossAt) / 2.0)
  }
  function groundAt(x, z, y) { return 0 }
  function inWater(x, z) {
    for (const s of level.streams) {
      if (x >= s.x0 && x <= s.x1 && Math.abs(z - s.z) < s.width / 2) return true
    }
    return false
  }
  const near = { zone: 'arrival' }

  function dispose() {
    group.traverse(o => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(m => m.dispose())
        else o.material.dispose()
      }
    })
  }

  const world = {
    group, colliders, fixtures, pickups, uses, interact, canReach,
    figure: null, smiler: { active: false, dist: 999 }, flicker: { active: false },
    events, playerEffect, machinery: 0,
    update, nearestOnFixture: () => null,
    gazeIntensity: () => 0, litNear: () => 0.35,
    inSafe: () => false, inManila: () => false,
    crossedExit, exitProximity, exitPush: level.exitPush, exitPlane: null,
    spawn: level.spawnWorld,
    groundAt, inWater, near,
    dispose
  }
  // keep near in sync with world.near reference
  world.near = near
  return world
}