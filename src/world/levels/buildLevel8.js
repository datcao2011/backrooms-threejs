// Builds Level 8 "Cave Systems" — the redesigned, lore-faithful cave.
//
// Everything structural is organic: every chamber is a wobbled ellipse dome
// and every tunnel a swept pointed arch, meshed from the same boundary
// function the capsule colliders are built from, so what you can see is what
// you can hit. On top of that geometry sit the level's identity pieces from
// the wiki:
//
//   * the arrival pool you surface in, the M.E.G. "WELCOME TO THE 9TH ROAD"
//     sign and the dead wanderer whose pack is the first loot in the level
//   * the 9th Road — M.E.G. marker plates every 50 m — through the islands
//     of stability, and the road itself worn pale down the middle of the floor
//   * Hyperspace Lane: glowing bacteria, a clear stream, xenon marbles and
//     light guides that lead you along the passage
//   * Rottnest Jungle: giant bioluminescent fungi, ceiling vent pipes with
//     death rats, and the Amor Incrementum temple on its hill (safe ground)
//   * New Movile Cave: hot, reeking, the air turns toxic if you linger, and
//     deathmoths guard their nests
//   * Handyland: a forest of stone hands under red moss, its own weather,
//     a faint aurora, and the large human-shaped thing at the edge of sight
//   * The Hive: an arachnid colony around a Veiled glyph (off the road)
//   * M.E.G. Outpost "Hollow Nest" and the Harmouth camp — the one fire
//   * The Breakdown: boulders that never reached the floor. Do not touch.
//   * the mouth: rock, sand, gravel, asphalt — and Level 9.

import * as THREE from 'three'
import { BinBuilder, setTransform, box, slab, cylinder, cone } from '../geom/BinBuilder.js'
import { chamberBoundary, chamberNorm, tunnelLine } from './level8.js'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler()
const _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1)

function at(bin, x, y, z, ry, rx, rz, sx, sy, sz, fn) {
  _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e)
  _p.set(x, y, z); _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz)
  _m.compose(_p, _q, _s); setTransform(bin, _m); fn(); setTransform(bin, null)
}

const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b] }

// Vertex-colour accumulator for the cave shell (one geometry per material).
class Surf {
  constructor() { this.p = []; this.uv = []; this.c = []; this.i = [] }
  v(x, y, z, u, w, r, g, b) {
    this.p.push(x, y, z); this.uv.push(u, w); this.c.push(r, g, b)
    return this.p.length / 3 - 1
  }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d) }
  tri(a, b, c) { this.i.push(a, b, c) }
  geo() {
    if (!this.p.length) return null
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

export function buildLevel8(level, tex) {
  const group = new THREE.Group(); group.name = 'level8'

  const colliders = [], events = [], fixtures = [], pickups = [], uses = []
  const playerEffect = { sanity: 0.12, slow: 1, tilt: 0 }

  const rng = level.rng
  const chambers = level.chambers
  const byId = level.byId
  const road = level.road
  const T = level.tunnels

  // ---- distance to the 9th Road (the trodden, pale strip on the floor) ----
  function roadDist(x, z) {
    let best = Infinity
    for (let i = 1; i < road.length; i++) {
      const ax = road[i - 1][0], az = road[i - 1][1]
      const ex = road[i][0] - ax, ez = road[i][1] - az
      const l2 = ex * ex + ez * ez || 1
      const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2))
      const d = Math.hypot(x - ax - ex * u, z - az - ez * u)
      if (d < best) best = d
    }
    return best
  }

  // ---- collider helpers ----------------------------------------------------
  // Segment = capsule wall: its inner surface sits exactly on the cave wall.
  function addSeg(ax, az, bx, bz, r) {
    colliders.push({
      seg: { ax, az, bx, bz, r },
      minX: Math.min(ax, bx) - r, maxX: Math.max(ax, bx) + r,
      minZ: Math.min(az, bz) - r, maxZ: Math.max(az, bz) + r
    })
  }
  function addBox(x, z, hx, hz) {
    colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz })
  }
  function addPost(x, z, r) { addBox(x, z, r, r) }

  // ---- materials -----------------------------------------------------------
  const rockM = new THREE.MeshStandardMaterial({
    map: tex.l8Rock.map, bumpMap: tex.l8Rock.bump, bumpScale: 1.5,
    roughness: 0.94, metalness: 0.03, vertexColors: true, side: THREE.DoubleSide
  })
  const floorM = new THREE.MeshStandardMaterial({
    map: tex.l8Silt.map, bumpMap: tex.l8Silt.bump, bumpScale: 1.0,
    roughness: 0.84, metalness: 0.05, vertexColors: true
  })
  const vcStd = (opts) => new THREE.MeshStandardMaterial({ vertexColors: true, ...opts })
  const MAT = {
    rock: vcStd({ map: tex.l8Rock.map, bumpMap: tex.l8Rock.bump, roughness: 0.92, metalness: 0.03 }),
    wood: vcStd({ map: tex.wood, roughness: 0.9 }),
    metal: vcStd({ map: tex.rust, roughness: 0.7, metalness: 0.45 }),
    cloth: vcStd({ map: tex.cloth, roughness: 0.95, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  }
  const BINS = { rock: new BinBuilder('l8:rock'), wood: new BinBuilder('l8:wood'), metal: new BinBuilder('l8:metal'), cloth: new BinBuilder('l8:cloth'), glow: new BinBuilder('l8:glow') }

  const C = {
    rock: col(0x6e736a), rockDark: col(0x3a3f38), rockWet: col(0x4a5248),
    bone: col(0xcfc7a8), hand: col(0x7b7566), handRed: col(0x8a5a52),
    moss: col(0xff2a3a), glowGreen: col(0x7dffb4), glowCyan: col(0x7fe8ff),
    glowWarm: col(0xffb060), glowRed: col(0xff5540), glowWhite: col(0xd8e4ee),
    wood: col(0x6b4a2a), woodDark: col(0x4a3320), canvas: col(0x8a8264), canvasRed: col(0x9a4a36),
    steel: col(0x8a8f92), rust: col(0x6a4a36), suit: col(0xd46a1e),
    glyph: col(0xb055ff), tar: col(0x111014), silk: col(0xb8b8b0)
  }

  // ==========================================================================
  // 1. THE CAVE SHELL
  // ==========================================================================
  const wall = new Surf(), flr = new Surf()

  const openings = {} // chamber id → [{ th, half }]  (gaps in the wall colliders)
  for (const c of chambers) openings[c.id] = []

  // ---- tunnels: swept arches, trimmed inside their chambers ---------------
  const tunnelLines = []
  for (const t of T) {
    const line = tunnelLine(t, byId)
    tunnelLines.push({ t, line })
    const ph = rng() * 6.28, ph2 = rng() * 6.28
    const S = line.length

    // per-station width/height wobble — the same numbers drive the collider
    const wAt = (i) => (t.w / 2) * (1 + 0.09 * Math.sin(i * 0.83 + ph) + 0.04 * Math.sin(i * 2.1 + ph2))
    const hAt = (i) => t.h * (1 + 0.12 * Math.sin(i * 0.61 + ph2) + 0.06 * Math.sin(i * 1.7 + ph))

    const K = 8
    const rings = []
    let arc = 0
    for (let i = 0; i < S; i++) {
      const p = line[i]
      const pn = line[Math.min(S - 1, i + 1)], pp = line[Math.max(0, i - 1)]
      let tx = pn[0] - pp[0], tz = pn[1] - pp[1]
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl
      const lx = tz, lz = -tx // left of travel
      if (i > 0) arc += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
      const w = wAt(i), h = hAt(i)
      const ring = []
      for (let k = 0; k <= K; k++) {
        const a = Math.PI * (1 - k / K)
        const ox = Math.cos(a) * w, oy = Math.pow(Math.max(0, Math.sin(a)), 0.9) * h
        const shade = 0.42 + 0.42 * Math.sin(Math.min(1, k / K) * Math.PI) + 0.05 * Math.sin(i * 0.4 + k)
        ring.push(wall.v(
          p[0] + lx * ox, oy, p[1] + lz * ox,
          arc / 3.2, (k / K) * 9 / 3.2,
          0.60 * shade + 0.02, 0.65 * shade + 0.03, 0.61 * shade
        ))
      }
      rings.push(ring)
    }
    for (let i = 0; i < S - 1; i++) {
      for (let k = 0; k < K; k++) {
        wall.quad(rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k])
      }
    }
    // floor strip
    const fs = []
    for (let i = 0; i < S; i++) {
      const p = line[i]
      const pn = line[Math.min(S - 1, i + 1)], pp = line[Math.max(0, i - 1)]
      let tx = pn[0] - pp[0], tz = pn[1] - pp[1]
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl
      const lx = tz, lz = -tx
      const w = wAt(i) + 0.05
      const rl = roadDist(p[0] + lx * w, p[1] + lz * w), rr = roadDist(p[0] - lx * w, p[1] - lz * w)
      const cL = 0.5 + 0.34 * Math.max(0, 1 - rl / 1.8), cR = 0.5 + 0.34 * Math.max(0, 1 - rr / 1.8)
      fs.push([
        flr.v(p[0] + lx * w, 0.015, p[1] + lz * w, (p[0] + lx * w) / 3.6, (p[1] + lz * w) / 3.6, cL * 0.92, cL * 0.94, cL * 0.84),
        flr.v(p[0] - lx * w, 0.015, p[1] - lz * w, (p[0] - lx * w) / 3.6, (p[1] - lz * w) / 3.6, cR * 0.92, cR * 0.94, cR * 0.84)
      ])
    }
    for (let i = 0; i < S - 1; i++) {
      flr.quad(fs[i][0], fs[i][1], fs[i + 1][1], fs[i + 1][0])
    }

    // wall colliders — placed so the capsule's inner surface is the wall
    const CR = 0.3
    const inA = (p) => chamberNorm(byId[t.a], p[0], p[1]) < 0.93
    const inB = (p) => t.b && chamberNorm(byId[t.b], p[0], p[1]) < 0.93
    for (let i = 0; i < S - 1; i++) {
      const a = line[i], b = line[i + 1]
      if (inA(a) || inB(a)) continue
      const an = line[Math.min(S - 1, i + 1)], ap = line[Math.max(0, i - 1)]
      let tx = an[0] - ap[0], tz = an[1] - ap[1]
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl
      const lx = tz, lz = -tx
      const wa = wAt(i) + CR, wb = wAt(i + 1) + CR
      addSeg(a[0] + lx * wa, a[1] + lz * wa, b[0] + lx * wb, b[1] + lz * wb, CR)
      addSeg(a[0] - lx * wa, a[1] - lz * wa, b[0] - lx * wb, b[1] - lz * wb, CR)
    }

    // register the mouth of the tunnel as a gap in each chamber's ring
    const mouth = (cid, p) => {
      const c = byId[cid]
      const th = Math.atan2(p[1] - c.cz, p[0] - c.cx)
      const R = chamberBoundary(c, th)
      openings[cid].push({ th, half: Math.asin(Math.min(0.9, (t.w / 2 + 0.5) / R)) + 0.05 })
    }
    mouth(t.a, line[0])
    if (t.b) mouth(t.b, line[line.length - 1])
  }

  // ---- chambers: wobbled ellipse dome + silt floor + capsule ring ---------
  for (const c of chambers) {
    const NT = 60, NU = 6, UMAX = 0.93
    const rings = []
    for (let j = 0; j <= NU; j++) {
      const u = (j / NU) * UMAX
      const f = Math.pow(Math.cos(u * Math.PI / 2), 0.70)
      const hy = Math.pow(Math.sin(u * Math.PI / 2), 0.92)
      const ring = []
      for (let i = 0; i <= NT; i++) {
        const th = (i / NT) * Math.PI * 2
        const R = chamberBoundary(c, th)
        const bump = 1 + 0.055 * Math.sin(th * 7 + u * 6 + c.ph2) + 0.04 * Math.sin(th * 11 - u * 5 + c.ph3)
        const y = c.ceil * hy * (1 + 0.06 * Math.sin(th * 4 + u * 5 + c.ph1))
        const rr = R * f * bump
        const shade = 0.40 + 0.46 * Math.sin(u * Math.PI * 0.94) + 0.05 * Math.sin(th * 3 + u * 4)
        ring.push(wall.v(
          c.cx + Math.cos(th) * rr, y, c.cz + Math.sin(th) * rr,
          th * 8 / 3.4, y / 3.4,
          0.60 * shade + 0.02, 0.65 * shade + 0.02, 0.61 * shade
        ))
      }
      rings.push(ring)
    }
    for (let j = 0; j < NU; j++) {
      for (let i = 0; i < NT; i++) {
        wall.quad(rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i])
      }
    }
    // apex
    const apex = wall.v(c.cx, c.ceil * 1.01, c.cz, 0, c.ceil / 3.4, 0.26, 0.28, 0.27)
    for (let i = 0; i < NT; i++) wall.tri(rings[NU][i], rings[NU][i + 1], apex)

    // floor: a disc, pale where the road has worn it
    const center = flr.v(c.cx, 0.02, c.cz, c.cx / 3.6, c.cz / 3.6, 0.52, 0.54, 0.47)
    const frings = []
    for (const fr of [0.36, 0.7, 1.0]) {
      const ring = []
      for (let i = 0; i <= NT; i++) {
        const th = (i / NT) * Math.PI * 2
        const R = chamberBoundary(c, th) * fr
        const x = c.cx + Math.cos(th) * R, z = c.cz + Math.sin(th) * R
        const rd = roadDist(x, z)
        const tr = 0.34 * Math.max(0, 1 - rd / 2.0)
        const g = 0.5 + tr - (fr === 1.0 ? 0.14 : 0)
        ring.push(flr.v(x, 0.02, z, x / 3.6, z / 3.6, g * 0.94, g * 0.96, g * 0.84))
      }
      frings.push(ring)
    }
    for (let i = 0; i < NT; i++) flr.tri(center, frings[0][i], frings[0][i + 1])
    for (let k = 0; k < frings.length - 1; k++) {
      for (let i = 0; i < NT; i++) flr.quad(frings[k][i], frings[k][i + 1], frings[k + 1][i + 1], frings[k + 1][i])
    }

    // ring colliders, skipping the tunnel mouths
    const NR = 64, CR = 0.3
    const pts = []
    for (let i = 0; i < NR; i++) {
      const th = (i / NR) * Math.PI * 2
      const R = chamberBoundary(c, th) + CR
      pts.push({ th, x: c.cx + Math.cos(th) * R, z: c.cz + Math.sin(th) * R })
    }
    for (let i = 0; i < NR; i++) {
      const a = pts[i], b = pts[(i + 1) % NR]
      let thm = (i + 0.5) / NR * Math.PI * 2
      let blocked = false
      for (const o of openings[c.id]) {
        let d = Math.abs(((thm - o.th + Math.PI) % (Math.PI * 2)) - Math.PI)
        if (d < o.half) { blocked = true; break }
      }
      if (!blocked) addSeg(a.x, a.z, b.x, b.z, CR)
    }
  }

  const wallMesh = new THREE.Mesh(wall.geo(), rockM); wallMesh.name = 'cave'; group.add(wallMesh)
  const floorMesh = new THREE.Mesh(flr.geo(), floorM); floorMesh.name = 'cave-floor'; group.add(floorMesh)

  // ==========================================================================
  // 2. SHARED PROP HELPERS
  // ==========================================================================

  // A readable sign — real text on a canvas, glowing slightly so the paint
  // reads in the dark (the wiki's "concoction that glitters dimly").
  function canvasPlane(w, h, cw, ch, draw, opts = {}) {
    const c = document.createElement('canvas')
    c.width = cw; c.height = ch
    draw(c.getContext('2d'), cw, ch)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: !!opts.transparent, side: THREE.DoubleSide })
    if (opts.opacity !== undefined) m.opacity = opts.opacity
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
  }

  function eagle(ctx, x, y, s, fill) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = fill
    ctx.beginPath()
    ctx.moveTo(0, -0.55); ctx.lineTo(0.18, -0.2); ctx.lineTo(0.95, -0.5); ctx.lineTo(0.5, 0.05)
    ctx.lineTo(0.72, 0.5); ctx.lineTo(0.18, 0.28); ctx.lineTo(0, 0.72); ctx.lineTo(-0.18, 0.28)
    ctx.lineTo(-0.72, 0.5); ctx.lineTo(-0.5, 0.05); ctx.lineTo(-0.95, -0.5); ctx.lineTo(-0.18, -0.2)
    ctx.closePath(); ctx.fill(); ctx.restore()
  }

  function megSign({ title, lines, footer = 'M.E.G. — Bettering Humanity', w = 2.6, h = 1.7, cw = 640, ch = 420, ink = '#bfe8d2', plate = '#0b1410' }) {
    return canvasPlane(w, h, cw, ch, (ctx, W, H) => {
      ctx.fillStyle = plate; ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.strokeRect(8, 8, W - 16, H - 16)
      eagle(ctx, W - 84, 78, 44, ink)
      ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.font = 'bold 44px Georgia, serif'
      ctx.fillText(title, 34, 92)
      ctx.font = 'bold 30px Georgia, serif'
      let y = 168
      for (const l of lines) { ctx.fillText(l, 34, y); y += 44 }
      ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = '#8fb8a2'
      ctx.fillText(footer, 34, H - 36)
    })
  }

  // A sign is turned to face the nearest point of the 9th Road: the reader is
  // always on the road, so the text never shows its back.
  function roadYaw(x, z) {
    let bx = road[0][0], bz = road[0][1], bd = Infinity
    for (const p of road) {
      const d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z)
      if (d < bd) { bd = d; bx = p[0]; bz = p[1] }
    }
    return Math.atan2(bx - x, bz - z)
  }
  function mountSign(mesh, x, y, z, yaw, id, prompt) {
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw === null || yaw === undefined ? roadYaw(x, z) : yaw
    mesh.userData.use = { kind: 'sign', signId: id, prompt, range: 3.2 }
    group.add(mesh); uses.push(mesh)
    return mesh
  }

  function post(bin, x, z, h, r = 0.06, c = C.wood) {
    at(bin, x, h / 2, z, 0, 0, 0, 1, 1, 1, () => cylinder(bin, r, r * 0.9, h, 6, c[0], c[1], c[2]))
  }

  // The M.E.G. road marker plates, every 50 m along the 9th Road.
  for (const mk of level.markers) {
    post(BINS.wood, mk.x, mk.z, 1.5, 0.05, C.woodDark)
    const plate = canvasPlane(0.86, 0.54, 256, 160, (ctx, W, H) => {
      ctx.fillStyle = '#0a1512'; ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = '#9fe0be'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, W - 10, H - 10)
      eagle(ctx, 42, 46, 26, '#9fe0be')
      ctx.fillStyle = '#d6f2e2'; ctx.font = 'bold 26px Georgia, serif'
      ctx.fillText('9TH ROAD', 82, 54)
      ctx.fillStyle = '#9fe0be'; ctx.font = 'bold 34px Georgia, serif'
      ctx.fillText(`MARKER #${mk.num}`, 22, 106)
      ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#7fb49a'
      ctx.fillText('M.E.G. — stay on the road', 22, 138)
    })
    // face back down the road, towards the wanderer coming along it
    const yaw = Math.atan2(-mk.tx, -mk.tz)
    plate.position.set(mk.x, 1.52, mk.z); plate.rotation.y = yaw
    group.add(plate)
  }

  // ==========================================================================
  // 3. THE ARRIVAL POOL
  // ==========================================================================
  {
    const c = byId.arrival
    const lake = level.lake
    const g = new THREE.CircleGeometry(1, 40)
    g.rotateX(-Math.PI / 2)
    const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      color: 0x14232b, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.86
    }))
    water.scale.set(lake.rx, 1, lake.rz)
    water.position.set(lake.cx, lake.y, lake.cz)
    group.add(water)

    // the welcome sign, planted where the lake meets dry ground
    const welcome = megSign({
      title: 'WELCOME TO THE 9TH ROAD', w: 3.1, h: 2.0, cw: 760, ch: 490,
      lines: ['« M.E.G. OUTPOST  (8.7 MILES | 14 KM) »', 'Help is ahead! Stay strong.']
    })
    mountSign(welcome, -36.6, 2.05, -3.2, null, 'welcome', 'Read the <b>M.E.G. sign</b>')
    post(BINS.wood, -36.7, -4.5, 1.6, 0.07, C.woodDark)
    post(BINS.wood, -36.7, -1.9, 1.6, 0.07, C.woodDark)

    // the dead wanderer, propped against the rock in his orange caving suit
    const dm = level.deadMan
    const bx = BINS.cloth, bm = BINS.metal
    at(bx, dm.x, 0.34, dm.z, dm.yaw, 0, 0, 1, 1, 1, () => box(bx, 0.5, 0.62, 0.34, C.suit[0], C.suit[1], C.suit[2], 0.8))
    at(bx, dm.x + 0.06, 0.78, dm.z - 0.06, dm.yaw, 0.2, 0, 1, 1, 1, () => box(bx, 0.46, 0.34, 0.3, C.suit[0] * 0.9, C.suit[1] * 0.9, C.suit[2] * 0.9, 0.8))
    at(bx, dm.x + 0.1, 1.06, dm.z - 0.1, dm.yaw, 0.25, 0, 1, 1, 1, () => cylinder(bx, 0.11, 0.1, 0.2, 8, C.hand[0], C.hand[1], C.hand[2]))
    at(bm, dm.x - 0.36, 0.32, dm.z + 0.1, dm.yaw, 0, 0, 1, 1, 1, () => box(bm, 0.3, 0.42, 0.22, C.rust[0], C.rust[1], C.rust[2], 0.7))
    addPost(dm.x, dm.z, 0.3)
  }

  // ==========================================================================
  // 4. HYPERSPACE LANE — glow, stream, light guides, xenon marbles
  // ==========================================================================
  const laneT = tunnelLines.find((x) => x.t.id === 'lane')
  const laneGuides = []
  {
    // glowing bacteria: a points cloud hugging the lane's walls
    const N = 420
    const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3)
    const line = laneT ? laneT.line : []
    for (let i = 0; i < N && line.length > 1; i++) {
      const s = Math.floor(rng() * (line.length - 1))
      const p = line[s], q = line[s + 1]
      let tx = q[0] - p[0], tz = q[1] - p[1]
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl
      const side = rng() < 0.5 ? 1 : -1
      const off = (laneT.t.w / 2) * (0.72 + rng() * 0.24) * side
      const y = 0.5 + rng() * (laneT.t.h * 0.75)
      pos[i * 3] = p[0] + tz * off; pos[i * 3 + 1] = y; pos[i * 3 + 2] = p[1] - tx * off
      const g = 0.55 + rng() * 0.45
      colr[i * 3] = 0.25 * g; colr[i * 3 + 1] = 0.95 * g; colr[i * 3 + 2] = 0.62 * g
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colr, 3))
    const glowPts = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.26, map: tex.l7Mote, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true
    }))
    glowPts.name = 'lane-glow'; group.add(glowPts)

    // the clear stream along the lane's floor
    if (line.length > 2) {
      const w = 1.15
      const sPos = [], sIdx = []
      for (let i = 0; i < line.length; i++) {
        const p = line[i], pn = line[Math.min(line.length - 1, i + 1)], pp = line[Math.max(0, i - 1)]
        let tx = pn[0] - pp[0], tz = pn[1] - pp[1]
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl
        const lx = tz, lz = -tx
        sPos.push(p[0] + lx * w, 0.06, p[1] + lz * w, p[0] - lx * w, 0.06, p[1] - lz * w)
        if (i < line.length - 1) {
          const a = i * 2
          sIdx.push(a, a + 1, a + 3, a, a + 3, a + 2)
        }
      }
      const sg = new THREE.BufferGeometry()
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3))
      sg.setIndex(sIdx); sg.computeVertexNormals()
      const stream = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({
        color: 0x152228, roughness: 0.06, metalness: 0.5, transparent: true, opacity: 0.8, side: THREE.DoubleSide
      }))
      stream.name = 'lane-stream'; group.add(stream)

      // xenon marbles at the bottom of the stream (nesting grounds of the guides)
      for (let i = 0; i < 5; i++) {
        const p = line[Math.floor((i + 0.5) / 5 * (line.length - 1))]
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false }))
        m.position.set(p[0] + (rng() - 0.5) * 0.7, 0.11, p[1] + (rng() - 0.5) * 0.7)
        group.add(m)
      }
    }

    // light guides — they drift along the lane and lead the way when seen
    for (let i = 0; i < 12; i++) {
      const s = Math.floor((i + 0.5) / 12 * (laneT ? laneT.line.length - 1 : 1))
      const p = laneT ? laneT.line[Math.max(0, s)] : [-2, 0]
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc8fff0, toneMapped: false }))
      const rec = { mesh: orb, hx: p[0], hz: p[1], hy: 1.3 + rng() * 1.6, ph: rng() * 6.28 }
      orb.position.set(rec.hx, rec.hy, rec.hz)
      group.add(orb); laneGuides.push(rec)
    }
  }
  // green light in the lane
  const laneLight = new THREE.PointLight(0x8affc0, 1.4, 26, 2)
  laneLight.position.set(-2, 3.2, 0); group.add(laneLight)

  // ==========================================================================
  // 5. ROTTNEST JUNGLE — fungi, vents, rats, temple hill
  // ==========================================================================
  const temple = level.temple
  const hillH = (x, z) => {
    const d = Math.hypot(x - temple.x, z - temple.z)
    if (d >= temple.r) return 0
    const t = 1 - d / temple.r
    const s = t * t * (3 - 2 * t)
    return temple.height * Math.min(1, s * 1.25)
  }
  {
    const c = byId.rottnest
    // keep the road, the hill and the chamber rim clear
    const clearOf = (x, z) => roadDist(x, z) > 2.4 && Math.hypot(x - temple.x, z - temple.z) > temple.r + 1.2

    // bioluminescent fungi — giant ones, the size of small trees
    let placed = 0
    for (let i = 0; i < 400 && placed < 34; i++) {
      const ang = rng() * Math.PI * 2, r = Math.sqrt(rng()) * Math.min(c.rx, c.rz) * 0.86
      const x = c.cx + Math.cos(ang) * r, z = c.cz + Math.sin(ang) * r
      if (!clearOf(x, z)) continue
      const h = 1.4 + rng() * 3.6, cap = 0.7 + rng() * 1.5
      const tint = 0.7 + rng() * 0.5
      at(BINS.rock, x, 0, z, rng() * 6.28, (rng() - 0.5) * 0.18, (rng() - 0.5) * 0.18, 1, 1, 1,
        () => cylinder(BINS.rock, 0.11 * cap, 0.19 * cap, h, 7, C.rockDark[0], C.rockDark[1], C.rockDark[2]))
      // cap: a flattened glowing dome
      at(BINS.glow, x, h + 0.1, z, 0, 0, 0, 1, 0.45, 1, () =>
        sphereInto(BINS.glow, cap * 0.72, 0.35 * tint, 0.95 * tint, 0.72 * tint, 10, 7))
      addPost(x, z, Math.max(0.16, 0.2 * cap))
      placed++
    }

    // the ceiling vents — pipes to Level 2, with death rats in them
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + rng() * 0.4
      const r = Math.min(c.rx, c.rz) * (0.25 + rng() * 0.5)
      const x = c.cx + Math.cos(ang) * r, z = c.cz + Math.sin(ang) * r
      const y = c.ceil - 0.6
      at(BINS.metal, x, y - 1.1, z, rng() * 3, 0, 0, 1, 1, 1, () => cylinder(BINS.metal, 0.34, 0.4, 2.2, 9, C.steel[0], C.steel[1], C.steel[2], false))
      at(BINS.metal, x, y - 0.15, z, 0, 0, 0, 1, 1, 1, () => cylinder(BINS.metal, 0.5, 0.5, 0.12, 10, C.rust[0], C.rust[1], C.rust[2]))
    }

    // the temple mound
    const mound = new Surf()
    const NR = 8, NA = 40
    const rings = []
    for (let k = 0; k <= NR; k++) {
      const rr = (temple.r) * (1 - k / NR)
      const ring = []
      for (let i = 0; i <= NA; i++) {
        const th = (i / NA) * Math.PI * 2
        const x = temple.x + Math.cos(th) * rr, z = temple.z + Math.sin(th) * rr
        const y = hillH(x, z) + 0.02
        const sh = 0.5 + 0.28 * (k / NR)
        ring.push(mound.v(x, y, z, x / 3.2, z / 3.2, sh * 0.9, sh * 0.94, sh * 0.84))
      }
      rings.push(ring)
    }
    for (let k = 0; k < NR; k++) for (let i = 0; i < NA; i++) mound.quad(rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i])
    const moundMesh = new THREE.Mesh(mound.geo(), floorM); moundMesh.name = 'temple-hill'; group.add(moundMesh)

    // the Amor Incrementum temple: a low ring of carved uprights on the hill
    const ty = temple.height
    const rx0 = temple.x, rz0 = temple.z
    at(BINS.rock, rx0, ty + 0.18, rz0, 0, 0, 0, 1, 1, 1, () => cylinder(BINS.rock, 3.0, 3.2, 0.36, 20, 0.62, 0.60, 0.54))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const px = rx0 + Math.cos(a) * 2.5, pz = rz0 + Math.sin(a) * 2.5
      at(BINS.rock, px, ty + 1.15, pz, 0, 0, 0, 1, 1, 1, () => cylinder(BINS.rock, 0.17, 0.2, 2.2, 7, 0.66, 0.63, 0.58))
      addPost(px, pz, 0.22)
    }
    // the altar flame: the temple's light
    at(BINS.rock, rx0, ty + 0.62, rz0, 0, 0, 0, 1, 1, 1, () => cylinder(BINS.rock, 0.7, 0.85, 0.5, 12, 0.7, 0.66, 0.6))
    at(BINS.glow, rx0, ty + 1.15, rz0, 0, 0, 0, 1, 1.4, 1, () => sphereInto(BINS.glow, 0.26, 1.0, 0.42, 0.34, 9, 7))
  }
  const templeLight = new THREE.PointLight(0xff7a52, 1.5, 22, 2)
  templeLight.position.set(temple.x, temple.height + 1.4, temple.z); group.add(templeLight)

  // ==========================================================================
  // 6. NEW MOVILE — still pools, microbial mats, deathmoths
  // ==========================================================================
  const mothNests = [{ x: 78, z: 9, n: 12 }, { x: 72, z: 0, n: 10 }]
  {
    const c = byId.movile
    // still, hot water
    for (const p of [{ x: 79.5, z: 1.5, r: 2.6 }, { x: 72.5, z: 8.5, r: 2.0 }]) {
      const g = new THREE.CircleGeometry(p.r, 24); g.rotateX(-Math.PI / 2)
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2a2a1a, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.86 }))
      m.position.set(p.x, 0.05, p.z); group.add(m)
    }
    // microbial mats: pale slime on the rock (points)
    const N = 260
    const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const a = rng() * 6.28, rr = Math.min(c.rx, c.rz) * (0.6 + rng() * 0.35)
      const x = c.cx + Math.cos(a) * rr, z = c.cz + Math.sin(a) * rr * (c.rz / c.rx)
      const y = 0.3 + rng() * 5
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
      const t = 0.4 + rng() * 0.6
      colr[i * 3] = 0.78 * t; colr[i * 3 + 1] = 0.82 * t; colr[i * 3 + 2] = 0.5 * t
    }
    const gg = new THREE.BufferGeometry()
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    gg.setAttribute('color', new THREE.BufferAttribute(colr, 3))
    group.add(new THREE.Points(gg, new THREE.PointsMaterial({
      size: 0.34, map: tex.l7Mote, vertexColors: true, transparent: true, opacity: 0.7,
      depthWrite: false, blending: THREE.AdditiveBlending
    })))
  }

  // ==========================================================================
  // 7. HANDYLANDS — the forest of stone hands, moss, rain, aurora
  // ==========================================================================
  const handPts = [] // for the red moss scatter and lighting
  {
    const c = byId.handyland
    let placed = 0
    for (let i = 0; i < 500 && placed < 84; i++) {
      const ang = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * Math.min(c.rx, c.rz) * 0.87
      const x = c.cx + Math.cos(ang) * r, z = c.cz + Math.sin(ang) * r
      if (roadDist(x, z) < 3.4) continue
      placed++
      const S = 0.55 + Math.pow(rng(), 2) * 4.6   // some are as tall as oak trees
      const yaw = rng() * Math.PI * 2
      const lean = (rng() - 0.5) * 0.3
      // arm
      at(BINS.rock, x, S * 0.95, z, yaw, lean, lean * 0.6, 1, 1, 1,
        () => cylinder(BINS.rock, 0.2 * S, 0.3 * S, 1.9 * S, 7, C.hand[0], C.hand[1], C.hand[2]))
      // palm
      at(BINS.rock, x, S * 1.98, z, yaw, lean, lean * 0.6, 1, 1, 1,
        () => box(BINS.rock, 0.62 * S, 0.34 * S, 0.34 * S, C.hand[0] * 0.95, C.hand[1] * 0.95, C.hand[2] * 0.95, 0.7))
      // five fingers, spread
      for (let k = 0; k < 5; k++) {
        const off = (k - 2) * 0.155 * S
        const spread = (k - 2) * 0.16
        const len = (0.5 + (k === 1 || k === 3 ? 0.22 : k === 2 ? 0.3 : 0.05)) * S
        at(BINS.rock, x + Math.cos(yaw + Math.PI / 2) * off, S * 2.2 + len * 0.5, z - Math.sin(yaw + Math.PI / 2) * off,
          yaw, 0, spread, 1, 1, 1,
          () => cylinder(BINS.rock, 0.06 * S, 0.085 * S, len, 6, C.hand[0], C.hand[1], C.hand[2]))
      }
      if (S > 1.1) addPost(x, z, 0.26 * S)
      handPts.push({ x, z, s: S })
    }
  }

  // red glowing moss around the bases of the hands (points)
  const mossPts = (() => {
    const N = 520
    const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3)
    for (let i = 0; i < N && handPts.length; i++) {
      const h = handPts[Math.floor(rng() * handPts.length)]
      const a = rng() * 6.28, rr = (0.4 + rng() * 1.6) * Math.max(0.6, h.s)
      pos[i * 3] = h.x + Math.cos(a) * rr
      pos[i * 3 + 1] = 0.15 + rng() * Math.min(4.5, 1.8 * h.s)
      pos[i * 3 + 2] = h.z + Math.sin(a) * rr
      const t = 0.45 + rng() * 0.55
      colr[i * 3] = 1.0 * t; colr[i * 3 + 1] = 0.16 * t; colr[i * 3 + 2] = 0.18 * t
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3))
    const p = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.3, map: tex.l7Mote, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }))
    p.name = 'handyland-moss'; group.add(p)
    return p
  })()
  const redLight = new THREE.PointLight(0xff2a2e, 1.3, 34, 2)
  redLight.position.set(120, 6, -4); group.add(redLight)

  // the aurora: a slowly turning curtain of light under the Handyland roof
  const aurora = (() => {
    const g = new THREE.CylinderGeometry(21, 21, 26, 40, 1, true)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256
    const ctx = cv.getContext('2d')
    const grd = ctx.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, 'rgba(60,120,180,0)'); grd.addColorStop(0.45, 'rgba(90,180,220,0.5)')
    grd.addColorStop(0.7, 'rgba(120,90,220,0.35)'); grd.addColorStop(1, 'rgba(60,40,140,0)')
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * 512
      const g2 = ctx.createLinearGradient(x, 0, x + 30, 0)
      g2.addColorStop(0, 'rgba(120,220,255,0)'); g2.addColorStop(0.5, 'rgba(120,220,255,0.30)'); g2.addColorStop(1, 'rgba(120,220,255,0)')
      ctx.fillStyle = g2; ctx.fillRect(x, 0, 40, 256)
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(120, 17, -4)
    mesh.name = 'aurora'
    group.add(mesh)
    return mesh
  })()

  // rain in Handyland — its own weather
  const rain = (() => {
    const N = 520
    const pos = new Float32Array(N * 3)
    const vel = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = 120 + (Math.random() - 0.5) * 44
      pos[i * 3 + 1] = Math.random() * 30
      pos[i * 3 + 2] = -4 + (Math.random() - 0.5) * 44
      vel[i] = 11 + Math.random() * 7
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const p = new THREE.Points(g, new THREE.PointsMaterial({
      color: 0x9fd8de, size: 0.09, map: tex.l7Mote, transparent: true, opacity: 0.6, depthWrite: false
    }))
    p.name = 'handyland-rain'; p.visible = false
    group.add(p)
    p.userData.vel = vel
    return p
  })()

  // ==========================================================================
  // 8. THE HIVE — an arachnid colony around a Veiled glyph
  // ==========================================================================
  {
    const c = byId.hive
    // egg sacs and spider clusters
    let placed = 0
    for (let i = 0; i < 200 && placed < 46; i++) {
      const a = rng() * 6.28, r = Math.sqrt(rng()) * Math.min(c.rx, c.rz) * 0.8
      const x = c.cx + Math.cos(a) * r, z = c.cz + Math.sin(a) * r
      if (roadDist(x, z) < 2.0) continue
      placed++
      const s = 0.12 + rng() * 0.3
      at(BINS.cloth, x, 0.2 + rng() * 0.5, z, rng() * 6.28, 0, 0, 1, 1, 1, () => sphereInto(BINS.cloth, s, C.silk[0], C.silk[1], C.silk[2], 8, 6))
    }
    // the Veiled glyph — painted on the wall, glowing faintly
    const glyph = canvasPlane(2.2, 2.2, 256, 256, (ctx, W, H) => {
      ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect(0, 0, W, H)
      ctx.strokeStyle = '#b055ff'; ctx.lineWidth = 5
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 88, 0, 7); ctx.stroke()
      ctx.beginPath()
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 - 1.57
        const x = W / 2 + Math.cos(a) * 70, y = H / 2 + Math.sin(a) * 70
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
      }
      ctx.closePath(); ctx.stroke()
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 22, 0, 7); ctx.stroke()
      ctx.font = 'bold 22px Georgia, serif'; ctx.fillStyle = '#b055ff'; ctx.textAlign = 'center'
      ctx.fillText('THE VEILED', W / 2, H - 22)
    }, { transparent: true })
    glyph.position.set(c.cx, 2.2, c.cz - c.rz * 0.72)
    glyph.material.opacity = 0.85
    group.add(glyph)

    // warning sign just off the road before the Hive tunnel
    const warn = megSign({
      title: 'DO NOT ENTER', w: 2.0, h: 1.35, cw: 512, ch: 340, ink: '#ff8a6a',
      lines: ['VEILED MARKINGS INSIDE', 'Nest cavern — report to M.E.G.'],
      footer: 'Hollow Nest — 9th Road safety notice'
    })
    mountSign(warn, 120.5, 1.8, 15.4, null, 'hive', 'Read the <b>warning</b>')
  }

  // ==========================================================================
  // 9. M.E.G. OUTPOST "HOLLOW NEST" + the Harmouth camp
  // ==========================================================================
  const outpost = { x: 160, z: -1.5 }
  let fireLight = null
  {
    const ox = outpost.x, oz = outpost.z
    // tents
    for (const t of [{ x: ox - 4.4, z: oz - 3.2, yaw: 0.5 }, { x: ox + 4.2, z: oz - 2.4, yaw: -0.7 }, { x: ox - 3.6, z: oz + 1.9, yaw: 2.2 }]) {
      at(BINS.cloth, t.x, 1.25, t.z, t.yaw, 0, 0, 1, 1, 1, () => cone(BINS.cloth, 1.9, 2.5, 4, C.canvas[0], C.canvas[1], C.canvas[2]))
      addBox(t.x, t.z, 1.3, 1.3)
    }
    // the fire ring
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      at(BINS.rock, ox + Math.cos(a) * 0.85, 0.16, oz + Math.sin(a) * 0.85, 0, 0, 0, 1, 1, 1,
        () => sphereInto(BINS.rock, 0.22, C.rock[0], C.rock[1], C.rock[2], 7, 5))
    }
    at(BINS.wood, ox, 0.3, oz, 0.6, 0.2, 0, 1, 1, 1, () => cylinder(BINS.wood, 0.09, 0.09, 1.0, 6, C.woodDark[0], C.woodDark[1], C.woodDark[2]))
    at(BINS.wood, ox, 0.3, oz, -0.7, 0.1, 0.4, 1, 1, 1, () => cylinder(BINS.wood, 0.08, 0.08, 0.9, 6, C.woodDark[0], C.woodDark[1], C.woodDark[2]))
    at(BINS.glow, ox, 0.62, oz, 0, 0, 0, 1, 1.5, 1, () => sphereInto(BINS.glow, 0.2, 1.0, 0.62, 0.2, 9, 7))
    addBox(ox, oz, 0.6, 0.6)
    fireLight = new THREE.PointLight(0xffa040, 2.6, 30, 2)
    fireLight.position.set(ox, 1.1, oz); group.add(fireLight)

    // supply crates
    const crates = [[ox + 2.4, oz - 3.3, 0.35], [ox + 1.4, oz - 3.9, -0.4], [ox - 1.6, oz - 3.1, 0.8]]
    for (const [x, z, yaw] of crates) {
      at(BINS.wood, x, 0.32, z, yaw, 0, 0, 1, 1, 1, () => box(BINS.wood, 0.8, 0.64, 0.7, C.wood[0], C.wood[1], C.wood[2], 1.0))
      addBox(x, z, 0.42, 0.42)
    }
    // lantern posts around the fire
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6
      const px = ox + Math.cos(a) * 4.6, pz = oz + Math.sin(a) * 4.6
      post(BINS.wood, px, pz, 2.2, 0.06, C.woodDark)
      at(BINS.glow, px, 2.35, pz, 0, 0, 0, 1, 1.2, 1, () => sphereInto(BINS.glow, 0.12, 1.0, 0.8, 0.42, 8, 6))
      addPost(px, pz, 0.1)
    }
    // the outpost board
    const board = megSign({
      title: 'M.E.G. OUTPOST — HOLLOW NEST', w: 3.4, h: 2.1, cw: 900, ch: 520,
      lines: ['Harmouth Speleological Society camp', '9th Road: Level 9 is EAST. Stay on the markers.', 'Water, batteries, a fire — rest here.'],
      footer: 'M.E.G. — Bettering Humanity'
    })
    mountSign(board, ox, 2.6, oz - 5.1, null, 'outpost', 'Read the <b>outpost board</b>')
    post(BINS.wood, ox - 1.5, oz - 5.1, 3.2, 0.08, C.woodDark)
    post(BINS.wood, ox + 1.5, oz - 5.1, 3.2, 0.08, C.woodDark)

    // an orange Harmouth caving suit, hanging on a rack (warm on the inside,
    // waterproof on the outside, lots of handy pockets)
    at(BINS.wood, ox - 2.9, 0, oz - 1.4, 0.3, 0, 0, 1, 1, 1, () => box(BINS.wood, 1.4, 0.1, 0.12, C.woodDark[0], C.woodDark[1], C.woodDark[2], 1))
    at(BINS.cloth, ox - 2.9, 1.2, oz - 1.4, 0.3, 0, 0, 1, 1, 1, () => box(BINS.cloth, 0.5, 1.3, 0.22, C.suit[0], C.suit[1], C.suit[2], 0.9))
    at(BINS.cloth, ox - 2.9, 2.0, oz - 1.4, 0.3, 0, 0, 1, 1, 1, () => box(BINS.cloth, 0.3, 0.22, 0.2, C.suit[0] * 0.8, C.suit[1] * 0.8, C.suit[2] * 0.8, 0.9))
    addBox(ox - 2.9, oz - 1.4, 0.5, 0.4)
  }

  // ==========================================================================
  // 10. THE BREAKDOWN — boulders that never reached the floor
  // ==========================================================================
  const floatRocks = []
  {
    const c = byId.breakdown
    // rubble on the floor
    for (let i = 0; i < 26; i++) {
      const a = rng() * 6.28, r = Math.sqrt(rng()) * Math.min(c.rx, c.rz) * 0.8
      const x = c.cx + Math.cos(a) * r, z = c.cz + Math.sin(a) * r
      if (roadDist(x, z) < 2.2) continue
      const s = 0.35 + rng() * 0.9
      at(BINS.rock, x, s * 0.55, z, rng() * 6.28, rng(), rng() * 3, 1, 1, 1,
        () => sphereInto(BINS.rock, s, C.rockDark[0] * 1.05, C.rockDark[1] * 1.05, C.rockDark[2] * 1.05, 8, 6))
      if (s > 0.7) addPost(x, z, s * 0.8)
    }
    // the floaters
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4
      const r = 4.5 + rng() * 4.5
      const x = c.cx + Math.cos(a) * r, z = c.cz + Math.sin(a) * r
      if (roadDist(x, z) < 2.6) continue
      const s = 0.7 + rng() * 0.8
      const g = new THREE.SphereGeometry(s, 9, 7)
      // rough it up so it is a rock and not a ball
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const n = 1 + 0.22 * Math.sin(p.getX(k) * 5 + i) * Math.sin(p.getY(k) * 4 + i * 2)
        p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.8, p.getZ(k) * n)
      }
      g.computeVertexNormals()
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a4e46, roughness: 0.95, flatShading: true }))
      const y0 = 2.6 + rng() * 5.2
      m.position.set(x, y0, z)
      group.add(m)
      floatRocks.push({ mesh: m, x, z, y0, s, dropped: false, vy: 0, spin: (rng() - 0.5) * 0.6, ph: rng() * 6.28 })
    }
  }

  // ==========================================================================
  // 11. THE MOUTH — sand, gravel, asphalt, and the light of Level 9
  // ==========================================================================
  {
    const mouth = tunnelLines.find((x) => x.t.id === 'mouth')
    if (mouth) {
      const line = mouth.line
      // asphalt strip over the last third of the mouth
      const g = new THREE.PlaneGeometry(4.4, 16, 1, 1); g.rotateX(-Math.PI / 2)
      const road3 = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.9 }))
      road3.position.set(233.5, 0.04, 2); group.add(road3)
      // the glow at the end
      const end = line[line.length - 1]
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 5.5), new THREE.MeshBasicMaterial({ color: 0xd8d0b8, transparent: true, opacity: 0.55, side: THREE.DoubleSide }))
      glow.position.set(end[0] + 0.2, 2.6, end[1]); glow.rotation.y = -Math.PI / 2
      group.add(glow)
      const exitLight = new THREE.PointLight(0xfff0d0, 1.6, 24, 2)
      exitLight.position.set(end[0] - 3, 2.4, end[1]); group.add(exitLight)
      // a last marker
      const sign = megSign({
        title: 'LEVEL 9 — THE SUBURBS', w: 2.6, h: 1.5, cw: 620, ch: 380, ink: '#f0e6c8',
        lines: ['You are nearly out. Keep walking.', 'The nightmare is over. Probably.'],
        footer: '9TH ROAD — end of the road'
      })
      mountSign(sign, 224.2, 2.0, 4.3, null, 'exit', 'Read the <b>last sign</b>')
      post(BINS.wood, 224.2, 4.9, 1.6, 0.07, C.woodDark)
      // the tunnel's own end wall, so you cannot walk off the map
      addSeg(end[0] + 1.2, end[1] - 3, end[0] + 1.2, end[1] + 3, 0.4)
    }
  }

  // ==========================================================================
  // 12. ROAD SIGNS — the 9th Road's warning posts
  // ==========================================================================
  {
    const movileSign = megSign({
      title: 'NEW MOVILE CAVE', w: 2.3, h: 1.5, cw: 600, ch: 400, ink: '#e8d87a',
      lines: ['Do not linger — the air is toxic.', 'Hydrogen sulfide. Rotten eggs. Move through.'],
      footer: 'M.E.G. — 9th Road safety notice'
    })
    mountSign(movileSign, 66.4, 1.85, 6.4, null, 'movile', 'Read the <b>warning sign</b>')
    post(BINS.wood, 66.4, 7.0, 1.5, 0.07, C.woodDark)

    const handySign = megSign({
      title: 'HANDYLANDS', w: 2.3, h: 1.5, cw: 600, ch: 400, ink: '#f08a7a',
      lines: ['Keep moving. Do not touch the stone hands.', 'Something large walks here.'],
      footer: 'M.E.G. — 9th Road safety notice'
    })
    mountSign(handySign, 97.6, 1.85, 8.6, null, 'handyland', 'Read the <b>warning sign</b>')
    post(BINS.wood, 97.6, 9.2, 1.5, 0.07, C.woodDark)

    const breakSign = megSign({
      title: 'UNSTABLE ROOF', w: 2.3, h: 1.5, cw: 600, ch: 400, ink: '#ffd27a',
      lines: ['Floating rock — DO NOT TOUCH.', 'Walk the middle of the road.'],
      footer: 'M.E.G. — 9th Road safety notice'
    })
    mountSign(breakSign, 177.6, 1.85, 3.4, null, 'breakdown', 'Read the <b>warning sign</b>')
    post(BINS.wood, 177.6, 4.0, 1.5, 0.07, C.woodDark)

    const laneSign = megSign({
      title: 'HYPERSPACE LANE', w: 2.3, h: 1.5, cw: 600, ch: 400, ink: '#9fe8ff',
      lines: ['Follow the light guides. They know the way.', 'The stream is clean water. Drink.'],
      footer: 'M.E.G. — 9th Road safety notice'
    })
    mountSign(laneSign, -8.6, 1.85, 2.6, null, 'lane', 'Read the <b>sign</b>')
    post(BINS.wood, -8.6, 3.2, 1.5, 0.07, C.woodDark)

    const rotSign = megSign({
      title: 'ROTTNEST JUNGLE', w: 2.3, h: 1.5, cw: 600, ch: 400, ink: '#9fe8b4',
      lines: ['Holy ground of the Amor Incrementum.', 'Do not harm the fungi. The temple is safe.'],
      footer: 'M.E.G. — 9th Road safety notice'
    })
    mountSign(rotSign, 25.4, 1.85, 7.6, null, 'rottnest', 'Read the <b>sign</b>')
    post(BINS.wood, 25.4, 8.2, 1.5, 0.07, C.woodDark)
  }

  // ==========================================================================
  // 13. FINALIZE THE BINS
  // ==========================================================================
  for (const k of Object.keys(BINS)) {
    const g = BINS[k].toGeometry()
    if (!g) continue
    const mesh = new THREE.Mesh(g, MAT[k])
    mesh.name = 'l8-' + k
    group.add(mesh)
  }

  // ==========================================================================
  // 14. ENTITIES & ANIMATED PIECES
  // ==========================================================================

  // --- deathmoths (New Movile): both sexes, the females territorial ---
  const mothGeo = new THREE.PlaneGeometry(0.34, 0.2)
  const mothMat = new THREE.MeshBasicMaterial({ color: 0xd8c8a8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  const moths = new THREE.InstancedMesh(mothGeo, mothMat, 24)
  moths.frustumCulled = false
  group.add(moths)
  const mothState = []
  for (let i = 0; i < 24; i++) {
    const nest = mothNests[i % mothNests.length]
    mothState.push({ nest, a: rng() * 6.28, r: 1 + rng() * 2.2, y: 0.8 + rng() * 2.4, sp: 0.5 + rng() * 1.1, ph: rng() * 6.28 })
  }

  // --- death rats on the Rottnest ceiling ---
  const ratMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.9 }), 18)
  ratMesh.frustumCulled = false
  group.add(ratMesh)
  const ratState = []
  for (let i = 0; i < 18; i++) {
    const a = rng() * 6.28, r = Math.min(byId.rottnest.rx, byId.rottnest.rz) * (0.15 + rng() * 0.6)
    ratState.push({ x: byId.rottnest.cx + Math.cos(a) * r, z: byId.rottnest.cz + Math.sin(a) * r, y: byId.rottnest.ceil - 0.75, a: a, r: r, sp: (rng() - 0.5) * 0.5, ph: rng() * 6.28 })
  }

  // --- the thing in Handyland: a large, dark, human-shaped silhouette ---
  const stalker = new THREE.Group()
  {
    const dark = new THREE.MeshBasicMaterial({ color: 0x07080a })
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.30, 2.0, 7), dark); torso.position.y = 1.5; stalker.add(torso)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 7), dark); head.position.y = 2.72; stalker.add(head)
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 1.9, 6), dark)
      arm.position.set(s * 0.5, 1.5, 0); arm.rotation.z = s * 0.12; stalker.add(arm)
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 1.4, 6), dark)
      leg.position.set(s * 0.18, 0.5, 0); stalker.add(leg)
    }
    stalker.visible = false
    group.add(stalker)
  }
  const STALK_ANCHORS = [[104, -14], [136, -12], [134, 6], [112, 12], [106, 2], [132, -2]]
  const stalk = { mode: 'far', anchor: 0, x: 0, z: 0, lookT: 0, near: 999, active: false }

  const dummy = new THREE.Object3D()

  // ==========================================================================
  // 15. PICKUPS
  // ==========================================================================
  const ringGeo = new THREE.RingGeometry(0.2, 0.28, 24).rotateX(-Math.PI / 2)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xa9d0e2, transparent: true, opacity: 0.22, depthWrite: false })
  let pickupIdx = 0
  function addPickup(type, x, y, z, noteId = null) {
    let mesh
    if (type === 'note') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.16), new THREE.MeshStandardMaterial({ map: tex.paper, roughness: 0.92 }))
    } else if (type === 'almond') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xd8c88a, transparent: true, opacity: 0.86, roughness: 0.3 }))
    } else if (type === 'battery') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.4, roughness: 0.5 }))
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0x9a7a44, roughness: 0.85 }))
    }
    mesh.position.set(x, y, z)
    const rec = { type, mesh, x, y, z, baseY: y, phase: pickupIdx * 1.7, taken: false, noteId, ring: null }
    const ring = new THREE.Mesh(ringGeo.clone(), ringMat.clone())
    ring.position.set(x, y + 0.035, z); ring.renderOrder = 5
    rec.ring = ring
    mesh.userData.pickup = rec
    group.add(mesh, ring)
    pickups.push(rec)
    pickupIdx++
    return rec
  }
  for (const p of level.pickups) addPickup(p.type, p.x, p.y, p.z, p.id || null)

  // ==========================================================================
  // 16. HAZARDS: tar pools (Hands of Tar)
  // ==========================================================================
  const tarPools = [
    { x: 110, z: 8, r: 2.4 },
    { x: 130, z: -14, r: 2.0 },
    { x: 118, z: 14, r: 1.7 },
    { x: 184, z: 6, r: 2.1 }
  ]
  {
    const tarMat = new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.25, metalness: 0.35 })
    const handMat = new THREE.MeshStandardMaterial({ color: 0x2a231e, roughness: 0.9 })
    for (const tp of tarPools) {
      const g = new THREE.CircleGeometry(tp.r, 22); g.rotateX(-Math.PI / 2)
      const m = new THREE.Mesh(g, tarMat); m.position.set(tp.x, 0.035, tp.z); group.add(m)
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + rng() * 0.5
        const r = tp.r * (0.25 + rng() * 0.5)
        const hx = tp.x + Math.cos(ang) * r, hz = tp.z + Math.sin(ang) * r
        const hand = new THREE.Group()
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.1, 6), handMat); arm.position.y = 0.55; hand.add(arm)
        for (let f = 0; f < 4; f++) {
          const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.55, 5), handMat)
          fin.position.set((f - 1.5) * 0.1, 1.15 + (f % 2) * 0.08, 0); fin.rotation.z = (f - 1.5) * 0.22; hand.add(fin)
        }
        hand.position.set(hx, 0, hz); hand.rotation.y = rng() * 6.28
        hand.rotation.z = Math.sin(i * 1.7) * 0.25
        group.add(hand)
      }
    }
  }

  // ==========================================================================
  // 17. WORLD API
  // ==========================================================================
  const near = {
    zone: 'arrival', wet: false, inSafe: false, gas: 0, gasTotal: 0,
    gravity: 0, markerNum: level.markers[0] ? level.markers[0].num : 68,
    flags: {}
  }
  const controllerEye = { x: level.spawn.x, z: level.spawn.z }

  function blockedTo(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az)
    const steps = Math.max(1, Math.ceil(d / 0.3))
    for (let i = 1; i < steps; i++) {
      const x = ax + (bx - ax) * i / steps, z = az + (bz - az) * i / steps
      for (const c of colliders) {
        if (c.seg) {
          const s = c.seg
          const ex = s.bx - s.ax, ez = s.bz - s.az
          const l2 = ex * ex + ez * ez || 1
          const u = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / l2))
          if (Math.hypot(x - s.ax - ex * u, z - s.az - ez * u) < s.r * 0.8) return true
        } else if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true
      }
    }
    return false
  }
  function canReach(rec) {
    if (!rec || !rec.mesh) return true
    return !blockedTo(controllerEye.x, controllerEye.z, rec.mesh.position.x, rec.mesh.position.z)
  }

  const gasTotal = { t: 0 }
  const state = { stalkerLook: 0, floodT: 0, safeBlend: 0 }

  function inLake(x, z) {
    const l = level.lake
    return chamberNorm({ cx: l.cx, cz: l.cz, rx: l.rx, rz: l.rz }, x, z) < 1
  }
  function safeAt(x, z) {
    for (const s of level.safe) if (Math.hypot(x - s.x, z - s.z) < s.r) return true
    return false
  }
  function gravityAt(x, z) {
    for (const g of level.gravity) {
      const d = Math.hypot(x - g.x, z - g.z)
      if (d < g.r) return g.tilt * (1 - d / g.r)
    }
    return 0
  }

  function interact(rec) {
    if (!rec) return
    if (rec.kind === 'sign') events.push({ type: 'sign', signId: rec.signId })
  }

  function update(dt, t, px, pz, camPos, optsIn) {
    const opts = optsIn || {}
    controllerEye.x = px; controllerEye.z = pz

    // ---- zone ----
    const zone = level.zoneAt(px, pz)
    near.zone = zone

    // ---- the lake & wading ----
    const wet = inLake(px, pz)
    near.wet = wet
    playerEffect.slow = wet ? 0.64 : 1

    // ---- safe ground ----
    const safe = safeAt(px, pz)
    near.inSafe = safe

    // ---- gravity pockets ----
    const tilt = gravityAt(px, pz)
    near.gravity = Math.abs(tilt)
    playerEffect.tilt = tilt

    // ---- gas in New Movile ----
    if (zone === 'movile') { gasTotal.t += dt } else { gasTotal.t = Math.max(0, gasTotal.t - dt * 1.5) }
    near.gas = gasTotal.t

    // ---- light guides drift & bob; the lead one shows the way ----
    for (let i = 0; i < laneGuides.length; i++) {
      const gd = laneGuides[i]
      gd.mesh.position.set(
        gd.hx + Math.sin(t * 0.5 + gd.ph) * 1.4,
        gd.hy + Math.sin(t * 0.9 + gd.ph) * 0.35,
        gd.hz + Math.cos(t * 0.4 + gd.ph) * 1.4
      )
    }
    laneLight.intensity = 1.15 + Math.sin(t * 1.7) * 0.25

    // ---- fungi & moss & aurora ----
    templeLight.intensity = 1.3 + Math.sin(t * 1.1) * 0.2
    redLight.intensity = 1.1 + Math.sin(t * 0.8) * 0.25
    aurora.rotation.y = t * 0.02
    aurora.material.opacity = 0.28 + Math.sin(t * 0.3) * 0.06

    // ---- campfire flicker ----
    if (fireLight) fireLight.intensity = 2.3 + Math.sin(t * 11) * 0.25 + Math.sin(t * 23.7) * 0.16

    // ---- rain in Handyland ----
    rain.visible = zone === 'handyland'
    if (rain.visible) {
      const p = rain.geometry.attributes.position
      const vel = rain.userData.vel
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - vel[i] * dt
        if (y < 0) { y = 27 + Math.random() * 3; p.setX(i, 120 + (Math.random() - 0.5) * 44); p.setZ(i, -4 + (Math.random() - 0.5) * 44) }
        p.setY(i, y)
      }
      p.needsUpdate = true
    }

    // ---- deathmoths ----
    for (let i = 0; i < mothState.length; i++) {
      const m = mothState[i]
      m.a += dt * m.sp
      dummy.position.set(m.nest.x + Math.cos(m.a) * m.r, m.y + Math.sin(t * 3.1 + m.ph) * 0.3, m.nest.z + Math.sin(m.a * 0.7) * m.r)
      dummy.rotation.set(Math.sin(t * 9 + m.ph) * 0.4, m.a, Math.sin(t * 12 + m.ph) * 0.5)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix(); moths.setMatrixAt(i, dummy.matrix)
    }
    moths.instanceMatrix.needsUpdate = true

    // ---- death rats ----
    for (let i = 0; i < ratState.length; i++) {
      const r = ratState[i]
      r.a += dt * r.sp
      dummy.position.set(r.x + Math.cos(r.a) * r.r * 0.3, r.y + Math.sin(t * 5 + r.ph) * 0.05, r.z + Math.sin(r.a) * r.r * 0.3)
      dummy.rotation.set(0, r.a, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix(); ratMesh.setMatrixAt(i, dummy.matrix)
    }
    ratMesh.instanceMatrix.needsUpdate = true

    // ---- the thing in Handyland ----
    if (zone === 'handyland') {
      if (!stalk.active) {
        stalk.active = true
        stalk.anchor = 0
        const a = STALK_ANCHORS[0]
        stalk.x = a[0]; stalk.z = a[1]
        stalker.visible = true
      }
      stalker.position.set(stalk.x, 0, stalk.z)
      const dx = stalk.x - px, dz = stalk.z - pz
      const dist = Math.hypot(dx, dz)
      stalk.near = dist
      // is the player looking at it?
      const fwd = opts.fwd || { x: -Math.sin(opts.camYaw || 0), z: -Math.cos(opts.camYaw || 0) }
      const dot = dist > 0.01 ? (dx * fwd.x + dz * fwd.z) / dist : 0
      if (dot > 0.86 && dist < 46) {
        stalk.lookT += dt
        if (stalk.lookT > 0.55) {
          stalk.lookT = 0
          // it is gone when you look straight at it — and it is somewhere else
          let best = stalk.anchor, bestScore = -1
          for (let i = 0; i < STALK_ANCHORS.length; i++) {
            if (i === stalk.anchor) continue
            const a = STALK_ANCHORS[i]
            const dd = Math.hypot(a[0] - px, a[1] - pz)
            if (dd < 12 || dd > 34) continue
            const sc = dd * (0.5 + rng())
            if (sc > bestScore) { bestScore = sc; best = i }
          }
          stalk.anchor = best
          stalk.x = STALK_ANCHORS[best][0]; stalk.z = STALK_ANCHORS[best][1]
          events.push({ type: 'stalker' })
          stalker.position.set(stalk.x, 0, stalk.z)
        }
      } else {
        stalk.lookT = Math.max(0, stalk.lookT - dt)
      }
      if (dist < 6.5) {
        // too close: it is simply not there any more
        const a = STALK_ANCHORS[(stalk.anchor + 2) % STALK_ANCHORS.length]
        stalk.anchor = (stalk.anchor + 2) % STALK_ANCHORS.length
        stalk.x = a[0]; stalk.z = a[1]
        stalker.position.set(stalk.x, 0, stalk.z)
        events.push({ type: 'stalkerClose' })
      }
      // it faces you
      stalker.rotation.y = Math.atan2(px - stalk.x, pz - stalk.z)
    } else if (stalk.active) {
      stalk.active = false
      stalker.visible = false
      stalk.near = 999
    }
    near.stalker = stalk.near

    // ---- floating rocks: touch one and it falls ----
    for (const fr of floatRocks) {
      if (fr.dropped) {
        fr.vy -= 16 * dt
        fr.mesh.position.y += fr.vy * dt
        fr.mesh.rotation.x += fr.spin * dt
        if (fr.mesh.position.y <= fr.s * 0.6) {
          fr.mesh.position.y = fr.s * 0.6
          fr.vy = 0; fr.spin = 0
        }
        continue
      }
      const d = Math.hypot(px - fr.x, pz - fr.z)
      if (d < 3.0) {
        fr.dropped = true
        fr.vy = -2.0
        events.push({ type: 'rockFall' })
        addPost(fr.x, fr.z, fr.s * 0.8)
      } else {
        fr.mesh.position.y = fr.y0 + Math.sin(t * 0.5 + fr.ph) * 0.12
      }
    }

    // ---- tar pools: warn, then drag ----
    for (const tp of tarPools) {
      const d = Math.hypot(px - tp.x, pz - tp.z)
      if (d < tp.r + 0.8 && !tp._fired) { tp._fired = true; events.push({ type: 'tarNear' }) }
      if (d > tp.r + 2.4) tp._fired = false
    }

    // ---- pickups bob ----
    for (const rec of pickups) {
      if (rec.taken) continue
      rec.mesh.position.y = rec.baseY + Math.sin(t * 1.7 + rec.phase) * 0.012
    }

    // ---- markers: the nearest number, for the HUD ----
    let bn = near.markerNum, bd = 1e9
    for (const mk of level.markers) {
      const d = Math.hypot(px - mk.x, pz - mk.z)
      if (d < bd) { bd = d; bn = mk.num }
    }
    near.markerNum = bn

    // ---- sanity model (main passes sanityDrain 0 for level 8) ----
    let drain = 0.10
    if (!opts.flashlightOn) drain += 0.5
    if (wet) drain += 0.55
    if (zone === 'hive') drain += 0.8
    if (gasTotal.t > 16) drain += 0.5 + Math.min(1.2, (gasTotal.t - 16) * 0.09)
    if (near.gravity > 0.04) drain += 0.5 * (near.gravity / 0.34)
    if (zone === 'handyland' && stalk.near < 22) drain += 0.4
    if (safe) drain = 0
    playerEffect.sanity = drain

    // ---- one-shot warnings ----
    if (zone === 'movile' && gasTotal.t > 16 && !state.gasWarn) { state.gasWarn = true; events.push({ type: 'gasWarn' }) }
    if (gasTotal.t < 6) state.gasWarn = false
    if (zone === 'hive' && !state.hiveWarn) { state.hiveWarn = true; events.push({ type: 'hive' }) }
    if (zone !== 'hive') state.hiveWarn = false
    if (near.gravity > 0.06 && !state.gravWarn) { state.gravWarn = true; events.push({ type: 'gravity' }) }
    if (near.gravity < 0.02) state.gravWarn = false
    if (safe && !state.safeWarn) { state.safeWarn = true; events.push({ type: 'safe' }) }
    if (!safe) state.safeWarn = false
  }

  function crossedExit(x, z) {
    const ec = level.exitCross
    const rx = x - ec.cx, rz = z - ec.cz
    const fwd = rx * ec.dirX + rz * ec.dirZ
    const side = Math.abs(rx * ec.perpX + rz * ec.perpZ)
    return fwd > 0 && fwd < ec.depth + 0.5 && side < ec.half
  }
  function exitProximity(x, z) {
    const ec = level.exitCross
    const rx = x - ec.cx, rz = z - ec.cz
    const fwd = rx * ec.dirX + rz * ec.dirZ
    const side = Math.abs(rx * ec.perpX + rz * ec.perpZ)
    if (side > ec.half + 1.0) return 0
    return Math.max(0, 1 - Math.abs(fwd - ec.crossAt) / 4.0)
  }

  function groundAt(x, z) {
    const h = hillH(x, z)
    return h > 0.02 ? h : 0
  }
  function inWater(x, z) { return inLake(x, z) }

  function dispose() {
    group.traverse(o => {
      if (o.geometry) o.geometry.dispose()
      const mats = [].concat(o.material || [])
      for (const m of mats) {
        for (const k of ['map', 'bumpMap', 'emissiveMap']) { if (m[k] && m[k].dispose) m[k].dispose() }
        m.dispose()
      }
    })
  }

  const world = {
    group, colliders, fixtures, pickups, uses, interact, canReach,
    figure: null, smiler: { active: false, dist: 999 }, flicker: { active: false },
    events, playerEffect, machinery: 0,
    update, nearestOnFixture: () => null,
    gazeIntensity: () => 0, litNear: () => 0.35,
    inSafe: safeAt, inManila: () => false,
    crossedExit, exitProximity, exitPush: level.exitPush, exitPlane: null,
    spawn: level.spawnWorld,
    groundAt, inWater, near,
    markers: level.markers, zoneAt: level.zoneAt,
    dispose
  }
  return world
}

// A sphere written into a BinBuilder bin (BinBuilder has no sphere primitive:
// a 2-ring lathe is enough for a rock, a cap or an egg sac).
function sphereInto(bin, r, cr, cg, cb, seg = 10, rings = 7) {
  // BinBuilder's primitives go through its current matrix; a hand-written
  // vertex has to do the same or the sphere lands at the origin.
  const m = bin._m
  const put = (x, y, z, nx, ny, nz, u, v) => {
    if (!m) return bin.vert(x, y, z, nx, ny, nz, u, v, cr, cg, cb)
    const e = m.elements
    const X = e[0] * x + e[4] * y + e[8] * z + e[12]
    const Y = e[1] * x + e[5] * y + e[9] * z + e[13]
    const Z = e[2] * x + e[6] * y + e[10] * z + e[14]
    let NX = e[0] * nx + e[4] * ny + e[8] * nz
    let NY = e[1] * nx + e[5] * ny + e[9] * nz
    let NZ = e[2] * nx + e[6] * ny + e[10] * nz
    const l = Math.hypot(NX, NY, NZ) || 1
    return bin.vert(X, Y, Z, NX / l, NY / l, NZ / l, u, v, cr, cg, cb)
  }
  const top = put(0, r, 0, 0, 1, 0, 0, 0)
  const bot = put(0, -r, 0, 0, -1, 0, 0, 1)
  const ring = []
  for (let j = 1; j < rings; j++) {
    const phi = (j / rings) * Math.PI
    const y = Math.cos(phi) * r, rr = Math.sin(phi) * r
    const row = []
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2
      const nx = Math.cos(a) * Math.sin(phi), nz = Math.sin(a) * Math.sin(phi)
      row.push(put(Math.cos(a) * rr, y, Math.sin(a) * rr, nx, Math.cos(phi), nz, i / seg, j / rings))
    }
    ring.push(row)
  }
  for (let i = 0; i < seg; i++) {
    const i2 = (i + 1) % seg
    bin.tri(top, ring[0][i2], ring[0][i])
    bin.tri(bot, ring[ring.length - 1][i], ring[ring.length - 1][i2])
    for (let j = 0; j < ring.length - 1; j++) {
      bin.quad(ring[j][i], ring[j][i2], ring[j + 1][i2], ring[j + 1][i])
    }
  }
}
