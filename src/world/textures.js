import * as THREE from 'three'

// Procedural canvas textures: mono-yellow wallpaper (vertical stripes,
// faint damask, water stains, scuffed baseboard), damp brown-beige Berber
// carpet, acoustic ceiling tile, wood, paper, stain decals, puddle ripple.
function canvasTex(size, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function speckle(ctx, s, n, colors, aMin, aMax, rMax = 1.6) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0]
    ctx.globalAlpha = aMin + Math.random() * (aMax - aMin)
    const r = 0.4 + Math.random() * rMax
    ctx.fillRect(Math.random() * s, Math.random() * s, r, r)
  }
  ctx.globalAlpha = 1
}

function dampBlotches(ctx, s, n, color, aMax) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 24 + Math.random() * 90
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalAlpha = 0.14 + Math.random() * aMax
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
  }
  ctx.globalAlpha = 1
}

function wallpaperCanvases(base, stripe, motif, stain) {
  const S = 512
  const map = canvasTex(S, (ctx) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, S, S)
    // vertical stripes
    for (let x = 0; x < S; x += 32) {
      ctx.fillStyle = stripe; ctx.globalAlpha = 0.16; ctx.fillRect(x, 0, 15, S); ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(255,246,200,0.10)'; ctx.fillRect(x + 15, 0, 2, S)
    }
    // faint damask diamond motif
    ctx.fillStyle = motif
    for (let y = 16; y < S; y += 42) {
      for (let x = 8; x < S; x += 42) {
        const ox = ((y / 42) | 0) % 2 ? 21 : 0
        ctx.save(); ctx.translate(x + ox, y); ctx.rotate(Math.PI / 4)
        ctx.globalAlpha = 0.10; ctx.fillRect(-4, -4, 8, 8)
        ctx.globalAlpha = 0.16; ctx.fillRect(-1.6, -1.6, 3.2, 3.2)
        ctx.restore()
      }
    }
    ctx.globalAlpha = 1
    speckle(ctx, S, 2600, ['#00000022', '#ffffff22', '#5a430f'], 0.03, 0.10)
    // water stains + drip streaks
    dampBlotches(ctx, S, 7, stain, 0.30)
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * S, len = 70 + Math.random() * 220
      const g = ctx.createLinearGradient(0, 0, 0, len)
      g.addColorStop(0, stain); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalAlpha = 0.20; ctx.fillStyle = g
      ctx.fillRect(x, Math.random() * 120, 2 + Math.random() * 5, len)
    }
    ctx.globalAlpha = 1
    // scuffed baseboard + ceiling shadow line (box UV: v=0 bottom)
    const bg = ctx.createLinearGradient(0, S * 0.90, 0, S)
    bg.addColorStop(0, 'rgba(40,26,4,0)'); bg.addColorStop(0.25, 'rgba(40,26,4,0.55)'); bg.addColorStop(1, 'rgba(24,15,2,0.9)')
    ctx.fillStyle = bg; ctx.fillRect(0, S * 0.90, S, S * 0.10)
    ctx.fillStyle = 'rgba(52,38,8,0.85)'; ctx.fillRect(0, S - 13, S, 13)
    const tg = ctx.createLinearGradient(0, 0, 0, S * 0.06)
    tg.addColorStop(0, 'rgba(30,20,2,0.55)'); tg.addColorStop(1, 'rgba(30,20,2,0)')
    ctx.fillStyle = tg; ctx.fillRect(0, 0, S, S * 0.06)
    // scratch marks near base
    ctx.strokeStyle = 'rgba(30,20,4,0.5)'; ctx.lineWidth = 1.4
    for (let i = 0; i < 14; i++) {
      ctx.beginPath()
      const x = Math.random() * S, y = S - 20 - Math.random() * 70
      ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() * 30 - 15), y + 8 + Math.random() * 22); ctx.stroke()
    }
  }, { repeat: true })
  const bump = canvasTex(S, (ctx) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
    for (let x = 0; x < S; x += 32) { ctx.fillStyle = '#6f6f6f'; ctx.fillRect(x, 0, 15, S) }
    speckle(ctx, S, 3200, ['#5a5a5a', '#9a9a9a'], 0.15, 0.4)
  }, { srgb: false, repeat: true })
  return { map, bump }
}

// Level 2 sign atlas tiles, in atlas order (looked up by `id`)
export const UTIL_SIGNS = [
  { id: 'HIGH VOLTAGE', text: 'HIGH\nVOLTAGE', plate: '#c9a21c', ink: '#17130a' },
  { id: 'NO ENTRY', text: 'NO ENTRY', plate: '#8e1f18', ink: '#ece3d2' },
  { id: 'FLOOD RISK', text: 'FLOOD\nRISK', plate: '#27477c', ink: '#e8e6dc' },
  { id: 'KEEP CLEAR', text: 'KEEP\nCLEAR', plate: '#d9d5c8', ink: '#1d1b17' },
  { id: 'AUTHORISED\nSTAFF', text: 'AUTHORISED\nSTAFF', plate: '#d9d5c8', ink: '#6e1914' },
  { id: 'VALVE 9-C', text: 'VALVE\n9-C', plate: '#2f5a3b', ink: '#e8e6dc' },
  { id: 'HOT SURFACE', text: 'HOT\nSURFACE', plate: '#c9a21c', ink: '#17130a' },
  { id: 'DO NOT\nOPERATE', text: 'DO NOT\nOPERATE', plate: '#8e1f18', ink: '#ece3d2' },
  { id: 'el3a', text: 'EL3A\nOFFICE SPACE', plate: '#26324a', ink: '#e9d9a0' },
  { id: 'A', text: 'CIRCUIT A', plate: '#d9d5c8', ink: '#1d1b17' },
  { id: 'B', text: 'CIRCUIT B', plate: '#d9d5c8', ink: '#1d1b17' },
  { id: 'C', text: 'CIRCUIT C', plate: '#d9d5c8', ink: '#1d1b17' },
  { id: 'scratch3', text: '3', ink: '#e4e2da', scratch: true, size: 118 },
  { id: 'scratch1', text: '1', ink: '#e4e2da', scratch: true, size: 118 },
  { id: 'jerry', text: 'JERRY KNOWS\nTHE WAY', ink: '#3f7fd0' },
  { id: 'wave', text: "DON'T WAVE\nBACK", ink: '#b8261c' },
  { id: 'crouch', text: 'CROUCH.\nIT LISTENS', ink: '#c9c4b4' },
  { id: 'eye', text: '( o )', ink: '#8a5fd0', size: 80 },
  { id: 'count', text: '|||| |||| |||| ||', ink: '#c9c4b4', scratch: true, size: 50 },
  { id: 'notdoor', text: 'NOT A ROOM', ink: '#b8261c' },
  { id: 'macchina', text: 'LA MACCHINA\n1849', plate: '#6f5a32', ink: '#1a140a', font: 'Georgia, serif' },
  { id: 'tram', text: 'B.N.T.G. TRAM\nEL3A >>>', plate: '#26324a', ink: '#e9d9a0' },
  { id: 'steam', text: 'COUNT THE\nSTEAM', ink: '#d08a2c' },
  { id: 'dark', text: 'IT SMILES\nBACK', ink: '#c9c4b4' },
  { id: 'eta', text: 'HOLD ON.\nWE ARE\nSTILL HERE', ink: '#3f9a5c' }
]
export const FLOOR_MARKS = [
  { label: 'A', color: '#e0a52a' }, { label: 'B', color: '#e0a52a' }, { label: 'C', color: '#e0a52a' },
  { label: '3', color: '#e8e6de' }, { label: '1', color: '#4f86d8' }
]

export function makeTextures() {
  const wall = wallpaperCanvases('#c2a047', '#a5853a', '#8f6f1f', 'rgba(96,66,14,1)')
  const manila = wallpaperCanvases('#c3a06c', '#a8845a', '#93703f', 'rgba(110,80,34,1)')
  const red = wallpaperCanvases('#71281c', '#5c1d13', '#47150d', 'rgba(30,4,2,1)')

  const carpetMap = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#847050'; ctx.fillRect(0, 0, 512, 512)
    // Berber loop speckle — brownish beige, not yellow (wikidot: carpet only
    // looks yellow under the harsh light)
    speckle(ctx, 512, 26000, ['#97815a', '#77623f', '#a68e62', '#6b5636', '#8f7954'], 0.25, 0.8, 2.1)
    // damp saturation blotches
    dampBlotches(ctx, 512, 9, 'rgba(38,28,10,1)', 0.34)
    dampBlotches(ctx, 512, 4, 'rgba(150,128,82,1)', 0.18)
  }, { repeat: true })
  const carpetBump = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 512, 512)
    speckle(ctx, 512, 24000, ['#4d4d4d', '#b3b3b3', '#666'], 0.3, 0.85, 2.2)
  }, { srgb: false, repeat: true })
  const carpetRough = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(0, 0, 512, 512)
    dampBlotches(ctx, 512, 10, 'rgba(40,40,40,1)', 0.75) // damp = smoother/shinier
    speckle(ctx, 512, 5000, ['#ffffff', '#9a9a9a'], 0.2, 0.5)
  }, { srgb: false, repeat: true })

  const ceilMap = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#c9c0a4'; ctx.fillRect(0, 0, 512, 512)
    // acoustic tile pinholes (2x2 tiles per canvas)
    ctx.fillStyle = 'rgba(90,80,55,0.55)'
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      for (let y = 14; y < 246; y += 17) for (let x = 14; x < 246; x += 17) {
        ctx.beginPath(); ctx.arc(tx * 256 + x + ((y / 17) | 0) % 2 * 4, ty * 256 + y, 1.5, 0, 7); ctx.fill()
      }
    }
    speckle(ctx, 512, 3500, ['#8a7a55', '#e6dec4'], 0.08, 0.22)
    dampBlotches(ctx, 512, 5, 'rgba(122,90,30,1)', 0.30) // leak stains
    // T-grid lines
    ctx.fillStyle = '#7d7257'
    ctx.fillRect(0, 0, 512, 5); ctx.fillRect(0, 253, 512, 5); ctx.fillRect(0, 507, 512, 5)
    ctx.fillRect(0, 0, 5, 512); ctx.fillRect(253, 0, 5, 512); ctx.fillRect(507, 0, 5, 512)
  }, { repeat: true })
  const ceilBump = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#8c8c8c'; ctx.fillRect(0, 0, 512, 512)
    speckle(ctx, 512, 12000, ['#5f5f5f', '#ababab'], 0.4, 0.9, 1.6)
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(0, 0, 512, 6); ctx.fillRect(0, 253, 512, 6); ctx.fillRect(0, 0, 6, 512); ctx.fillRect(253, 0, 6, 512)
  }, { srgb: false, repeat: true })

  const wood = canvasTex(256, (ctx) => {
    ctx.fillStyle = '#7a5527'; ctx.fillRect(0, 0, 256, 256)
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = `rgba(${110 + Math.random() * 30 | 0},${74 + Math.random() * 20 | 0},28,0.55)`
      ctx.fillRect(0, p * 64, 256, 64)
      ctx.fillStyle = 'rgba(30,16,2,0.8)'; ctx.fillRect(0, p * 64, 256, 2)
    }
    for (let i = 0; i < 90; i++) { // grain streaks
      ctx.strokeStyle = `rgba(46,26,4,${0.08 + Math.random() * 0.2})`; ctx.lineWidth = 1 + Math.random()
      ctx.beginPath(); const y = Math.random() * 256
      ctx.moveTo(0, y); ctx.bezierCurveTo(80, y + Math.random() * 6 - 3, 170, y + Math.random() * 6 - 3, 256, y); ctx.stroke()
    }
  }, { repeat: true })

  const paper = canvasTex(256, (ctx) => {
    ctx.fillStyle = '#ded2a8'; ctx.fillRect(0, 0, 256, 256)
    speckle(ctx, 256, 500, ['#b09a60'], 0.05, 0.2)
    dampBlotches(ctx, 256, 3, 'rgba(140,105,40,1)', 0.25)
    ctx.strokeStyle = 'rgba(70,55,25,0.55)'; ctx.lineWidth = 1.4
    for (let l = 0; l < 9; l++) { // scribbled handwriting lines
      ctx.beginPath(); let x = 18 + Math.random() * 20; const y = 30 + l * 24
      ctx.moveTo(x, y)
      while (x < 200 + Math.random() * 30) { x += 6 + Math.random() * 10; ctx.lineTo(x, y + Math.random() * 3 - 1.5) }
      ctx.stroke()
    }
  })

  const stain = canvasTex(256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256)
    for (let i = 0; i < 7; i++) {
      const x = 60 + Math.random() * 130, y = 40 + Math.random() * 50, r = 22 + Math.random() * 70
      const g = ctx.createRadialGradient(x, y, 2, x, y, r)
      g.addColorStop(0, 'rgba(58,38,8,0.55)'); g.addColorStop(0.7, 'rgba(58,38,8,0.22)'); g.addColorStop(1, 'rgba(58,38,8,0)')
      ctx.fillStyle = g; ctx.beginPath()
      ctx.ellipse(x, y + Math.random() * 90, r, r * (1.6 + Math.random()), 0, 0, 7); ctx.fill()
    }
  })

  const ripple = canvasTex(256, (ctx) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(180,180,180,0.5)' : 'rgba(70,70,70,0.5)'
      ctx.lineWidth = 1 + Math.random() * 2
      ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 16, Math.random() * 3, Math.random() * 3 + 1); ctx.stroke()
    }
  }, { srgb: false, repeat: true })

  // ===================== Level 1 — Habitable Zone =====================
  // Painted concrete (walls + pillars): bland, discolored, scuffed,
  // damp-stained grey — "an endless chimera between an underground
  // parking lot and an abandoned warehouse" (Wikidot).
  const concreteWallCanvases = (base, dark) => {
    const S = 512
    const map = canvasTex(S, (ctx) => {
      ctx.fillStyle = base; ctx.fillRect(0, 0, S, S)
      // formwork panel seams + tie holes
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 3
      ctx.strokeRect(6, 6, S / 2 - 12, S / 2 - 12); ctx.strokeRect(S / 2 + 6, 6, S / 2 - 12, S / 2 - 12)
      ctx.strokeRect(6, S / 2 + 6, S / 2 - 12, S / 2 - 12); ctx.strokeRect(S / 2 + 6, S / 2 + 6, S / 2 - 12, S / 2 - 12)
      for (const [x, y] of [[S * 0.25, S * 0.25], [S * 0.75, S * 0.25], [S * 0.25, S * 0.75], [S * 0.75, S * 0.75]]) {
        ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill()
      }
      // discoloration + damp drips
      dampBlotches(ctx, S, 8, dark, 0.34)
      for (let i = 0; i < 6; i++) {
        const x = Math.random() * S, len = 60 + Math.random() * 200
        const g = ctx.createLinearGradient(0, 0, 0, len)
        g.addColorStop(0, dark); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.globalAlpha = 0.22; ctx.fillStyle = g
        ctx.fillRect(x, Math.random() * 80, 2 + Math.random() * 6, len)
      }
      // hairline cracks
      ctx.strokeStyle = 'rgba(20,20,22,0.5)'; ctx.lineWidth = 1.2
      for (let i = 0; i < 6; i++) {
        let x = Math.random() * S, y = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, y)
        for (let s = 0; s < 6; s++) { x += (Math.random() - 0.5) * 60; y += Math.random() * 40; ctx.lineTo(x, y) }
        ctx.stroke()
      }
      speckle(ctx, S, 2200, ['#00000018', '#ffffff14', '#3c3f41'], 0.03, 0.12)
      // scuffed base band (v=0 bottom)
      const bg = ctx.createLinearGradient(0, S * 0.86, 0, S)
      bg.addColorStop(0, 'rgba(12,14,13,0)'); bg.addColorStop(0.4, 'rgba(12,14,13,0.5)'); bg.addColorStop(1, 'rgba(8,10,9,0.85)')
      ctx.fillStyle = bg; ctx.fillRect(0, S * 0.86, S, S * 0.14)
    }, { repeat: true })
    const bump = canvasTex(S, (ctx) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 2600, ['#6a6a6a', '#989898'], 0.2, 0.5)
      ctx.strokeStyle = '#5c5c5c'; ctx.lineWidth = 3
      ctx.strokeRect(6, 6, S / 2 - 12, S / 2 - 12); ctx.strokeRect(S / 2 + 6, 6, S / 2 - 12, S / 2 - 12)
      ctx.strokeRect(6, S / 2 + 6, S / 2 - 12, S / 2 - 12); ctx.strokeRect(S / 2 + 6, S / 2 + 6, S / 2 - 12, S / 2 - 12)
    }, { srgb: false, repeat: true })
    return { map, bump }
  }
  const concrete = concreteWallCanvases('#9aa0a2', 'rgba(30,38,40,1)')
  // smooth raw concrete for floors
  const concreteFloorMap = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#7f8587'; ctx.fillRect(0, 0, 512, 512)
    speckle(ctx, 512, 9000, ['#6d7274', '#8d9395', '#5c6163', '#989e9f'], 0.1, 0.4, 2.4)
    dampBlotches(ctx, 512, 10, 'rgba(28,32,33,1)', 0.4) // damp/dark patches
    ctx.strokeStyle = 'rgba(18,20,21,0.55)'; ctx.lineWidth = 1.6
    for (let i = 0; i < 10; i++) { // cracks
      let x = Math.random() * 512, y = Math.random() * 512
      ctx.beginPath(); ctx.moveTo(x, y)
      for (let s = 0; s < 8; s++) { x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90; ctx.lineTo(x, y) }
      ctx.stroke()
    }
    // saw-cut expansion joints
    ctx.strokeStyle = 'rgba(30,33,34,0.6)'; ctx.lineWidth = 4
    ctx.strokeRect(0, 0, 512, 512)
    ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(256, 512); ctx.moveTo(0, 256); ctx.lineTo(512, 256); ctx.stroke()
  }, { repeat: true })
  const concreteFloorBump = canvasTex(512, (ctx) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 512, 512)
    speckle(ctx, 512, 7000, ['#6a6a6a', '#a0a0a0'], 0.25, 0.6, 2.2)
    ctx.fillStyle = '#4e4e4e'
    ctx.fillRect(0, 0, 512, 5); ctx.fillRect(0, 253, 512, 5); ctx.fillRect(253, 0, 5, 512); ctx.fillRect(0, 0, 5, 512)
  }, { srgb: false, repeat: true })

  // rusted metal: pipes, shelving, door frames
  const rust = canvasTex(256, (ctx) => {
    ctx.fillStyle = '#5e6166'; ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 256, y = Math.random() * 256, r = 4 + Math.random() * 34
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const c = ['rgba(122,66,26,0.55)', 'rgba(94,48,18,0.6)', 'rgba(140,88,40,0.4)'][(Math.random() * 3) | 0]
      g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
    }
    speckle(ctx, 256, 1600, ['#2c2e31', '#7a7d80', '#43301c'], 0.1, 0.35)
  }, { repeat: true })

  // wooden crate: planks + M.E.G. style stencil
  const crate = canvasTex(256, (ctx) => {
    ctx.fillStyle = '#8a6a38'; ctx.fillRect(0, 0, 256, 256)
    for (let p = 0; p < 5; p++) {
      ctx.fillStyle = `rgba(${120 + Math.random() * 36 | 0},${88 + Math.random() * 24 | 0},44,0.5)`
      ctx.fillRect(0, p * 52, 256, 50)
      ctx.fillStyle = 'rgba(28,16,2,0.9)'; ctx.fillRect(0, p * 52, 256, 3)
    }
    for (let i = 0; i < 80; i++) { // grain
      ctx.strokeStyle = `rgba(50,30,6,${0.08 + Math.random() * 0.22})`; ctx.lineWidth = 1 + Math.random()
      ctx.beginPath(); const y = Math.random() * 256
      ctx.moveTo(0, y); ctx.bezierCurveTo(80, y + Math.random() * 6 - 3, 170, y + Math.random() * 6 - 3, 256, y); ctx.stroke()
    }
    // corner brackets
    ctx.fillStyle = 'rgba(60,60,64,0.85)'
    ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256)
    // stenciled crate marks
    ctx.strokeStyle = 'rgba(40,24,4,0.75)'; ctx.lineWidth = 4
    ctx.strokeRect(30, 30, 196, 196)
    ctx.fillStyle = 'rgba(40,24,4,0.8)'; ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'
    ctx.fillText('SUPPLY', 128, 122); ctx.fillText('01', 128, 168)
  }, { repeat: false })

  // green EXIT sign (emissive)
  const exitSign = canvasTex(128, (ctx) => {
    ctx.fillStyle = '#04140a'; ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = '#39ff88'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'
    ctx.fillText('EXIT', 64, 58)
    ctx.fillStyle = 'rgba(57,255,136,0.25)'; ctx.fillRect(10, 78, 108, 6)
  })

  // gauge/dial panel for the "Pipe Dreams" exit corridor
  const dials = canvasTex(256, (ctx) => {
    ctx.fillStyle = '#3a3d40'; ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 8; i++) {
      const x = 34 + (i % 4) * 62, y = i < 4 ? 74 : 186
      ctx.fillStyle = '#232527'; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill()
      ctx.strokeStyle = '#8e9498'; ctx.lineWidth = 2; ctx.stroke()
      ctx.strokeStyle = '#d8dde0'; ctx.beginPath(); ctx.moveTo(x, y)
      const a = -2.2 + Math.random() * 4.4
      ctx.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); ctx.stroke()
    }
    speckle(ctx, 256, 500, ['#1e2022', '#54585c'], 0.1, 0.3)
  })

  // M.E.G. lime-yellow landmark cloth
  const cloth = canvasTex(128, (ctx) => {
    ctx.fillStyle = '#c8e63c'; ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = '#22271a'; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center'
    ctx.fillText('M.E.G.', 64, 62)
    ctx.font = 'bold 16px monospace'
    ctx.fillText('BASE ALPHA', 64, 92)
    // worn edge + dirt
    speckle(ctx, 128, 300, ['#8fa32a', '#6d6d4a'], 0.1, 0.3)
  })

  // ================= Level 2 — Abandoned Utility Halls =================
  // Withered tunnel concrete: "dirty", chalky, pipe-stained, with a rust
  // tide-line where the blackout's burst pipes flooded the halls (Wikidot).
  const streaks = (ctx, S, n, color, a, yMax = 0.5) => {
    // each run is a bundle of hair-thin trickles, densest down the middle
    for (let i = 0; i < n; i++) {
      const x = Math.random() * S, y0 = Math.random() * S * yMax, len = 60 + Math.random() * 260, w = 3 + Math.random() * 9
      for (let d = -w; d <= w; d++) {
        const k = 1 - Math.abs(d) / (w + 1), l = len * (0.25 + 0.75 * k) * (0.6 + Math.random() * 0.4), y = y0 + Math.random() * 10
        const g = ctx.createLinearGradient(0, y, 0, y + l)
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.12, color); g.addColorStop(1, color.replace(/,1\)$/, ',0)'))
        ctx.globalAlpha = a * k * k * (0.35 + Math.random() * 0.65); ctx.fillStyle = g
        ctx.fillRect(x + d, y, 1.2, l)
      }
    }
    ctx.globalAlpha = 1
  }
  const cracks = (ctx, S, n, step) => { // hairlines that wander, and sometimes fork
    const run = (x, y, dir, len, w) => {
      for (let k = 0; k < len; k++) {
        dir += (Math.random() - 0.5) * 0.9
        const nx = x + Math.cos(dir) * step, ny = y + Math.sin(dir) * step
        ctx.lineWidth = w * (1 - k / len) + 0.35
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke()
        x = nx; y = ny
        if (len > 12 && Math.random() < 0.08) run(x, y, dir + (Math.random() < 0.5 ? 0.9 : -0.9), len * 0.4 | 0, w * 0.6)
      }
    }
    ctx.strokeStyle = 'rgba(14,12,10,0.6)'; ctx.lineCap = 'round'
    for (let i = 0; i < n; i++) run(Math.random() * S, Math.random() * S, Math.random() * 6.28, 16 + Math.random() * 26 | 0, 1.1)
  }
  const tideLine = (ctx, S, y, color) => {
    ctx.fillStyle = color
    ctx.beginPath(); ctx.moveTo(0, S)
    // whole periods across the canvas, so the line tiles
    for (let x = 0; x <= S; x += 8) ctx.lineTo(x, y + Math.sin(x / S * Math.PI * 4) * 7 + Math.sin(x / S * Math.PI * 14) * 3)
    ctx.lineTo(S, S); ctx.closePath(); ctx.fill()
  }
  const utilWall = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#7f7c74'; ctx.fillRect(0, 0, S, S)
      dampBlotches(ctx, S, 16, 'rgba(52,46,38,1)', 0.42)
      dampBlotches(ctx, S, 7, 'rgba(196,190,174,1)', 0.22) // chalky bloom
      // shuttering boards
      ctx.strokeStyle = 'rgba(20,18,14,0.30)'; ctx.lineWidth = 2
      for (let y = 0; y < S; y += 73) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke() }
      ctx.strokeStyle = 'rgba(20,18,14,0.5)'; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.stroke()
      streaks(ctx, S, 16, 'rgba(24,20,15,1)', 0.75)
      streaks(ctx, S, 9, 'rgba(116,62,24,1)', 0.7)
      speckle(ctx, S, 5200, ['#3d3a34', '#b5b1a4', '#5b554a'], 0.05, 0.28, 2)
      cracks(ctx, S, 7, 5)
      tideLine(ctx, S, S * 0.80, 'rgba(58,38,20,0.30)')
      tideLine(ctx, S, S * 0.88, 'rgba(22,17,12,0.45)')
      tideLine(ctx, S, S * 0.965, 'rgba(8,7,5,0.6)')
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#828282'; ctx.fillRect(0, 0, S, S)
      ctx.fillStyle = '#5a5a5a'
      for (let y = 0; y < S; y += 73) ctx.fillRect(0, y - 1, S, 3)
      ctx.fillRect(S / 2 - 3, 0, 6, S)
      speckle(ctx, S, 6400, ['#5c5c5c', '#a4a4a4', '#404040'], 0.2, 0.6, 2.4)
      for (let i = 0; i < 24; i++) { // spalled pits
        ctx.fillStyle = 'rgba(40,40,40,0.6)'
        ctx.beginPath(); ctx.ellipse(Math.random() * S, Math.random() * S, 3 + Math.random() * 12, 2 + Math.random() * 7, Math.random() * 3, 0, 7); ctx.fill()
      }
    }, { srgb: false, repeat: true })
  }
  // "muddy brown and black" brick
  const brickRows = (ctx, S, mortar, paint) => {
    ctx.fillStyle = mortar; ctx.fillRect(0, 0, S, S)
    const bh = S / 24, bw = S / 8
    for (let r = 0; r < 24; r++) for (let c = -1; c < 8; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0), y = r * bh
      // the half brick on the left edge must match the one on the right
      const id = r * 8 + ((c + 8) % 8)
      paint(x + 2, y + 2, bw - 4, bh - 4, id)
    }
  }
  const brickTone = Array.from({ length: 200 }, () => Math.random())
  const utilBrick = {
    map: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#3a352e', (x, y, w, h, id) => {
        const t = brickTone[id]
        ctx.fillStyle = t < 0.16 ? '#2b2622' : `rgb(${70 + t * 24 | 0},${55 + t * 19 | 0},${45 + t * 15 | 0})`
        ctx.fillRect(x, y, w, h)
        ctx.fillStyle = 'rgba(255,220,180,0.07)'; ctx.fillRect(x, y, w, 2)
      })
      dampBlotches(ctx, S, 12, 'rgba(14,11,8,1)', 0.5)
      dampBlotches(ctx, S, 5, 'rgba(190,182,166,1)', 0.18)
      streaks(ctx, S, 12, 'rgba(10,8,6,1)', 0.8)
      speckle(ctx, S, 4200, ['#1d1916', '#9a8a76'], 0.05, 0.25, 2)
      tideLine(ctx, S, S * 0.86, 'rgba(10,8,5,0.45)')
      tideLine(ctx, S, S * 0.965, 'rgba(6,5,3,0.6)')
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#3c3c3c', (x, y, w, h, id) => {
        const v = 128 + brickTone[id] * 60 | 0
        ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, w, h)
      })
      speckle(ctx, S, 5200, ['#555', '#bbb'], 0.15, 0.45, 2)
    }, { srgb: false, repeat: true })
  }
  // Level 3 station brick: courses of inconsistent colour, soot and damp —
  // the walls were never all built from the same kiln, or the same century
  const stationTones = ['#6e4a3a', '#7d5540', '#5f4034', '#83604a', '#4e3a30', '#71503c', '#8a6a52', '#5a4636']
  const stationBrick = {
    map: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#453c33', (x, y, w, h, id) => {
        ctx.fillStyle = stationTones[id % stationTones.length]
        ctx.fillRect(x, y, w, h)
        const t = brickTone[id]
        ctx.fillStyle = t < 0.12 ? 'rgba(24,20,18,0.55)' : 'rgba(255,214,170,0.06)'
        ctx.fillRect(x, y, w, 2)
        if (t > 0.86) { ctx.fillStyle = 'rgba(30,24,20,0.7)'; ctx.fillRect(x + w * 0.3, y, 3, h) } // burnt header
      })
      const g = ctx.createLinearGradient(0, 0, 0, S) // soot settling from the top
      g.addColorStop(0, 'rgba(16,13,11,0.5)'); g.addColorStop(0.35, 'rgba(16,13,11,0)')
      g.addColorStop(0.8, 'rgba(12,10,8,0)'); g.addColorStop(1, 'rgba(10,9,7,0.45)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
      dampBlotches(ctx, S, 14, 'rgba(16,12,9,1)', 0.5)
      dampBlotches(ctx, S, 6, 'rgba(196,184,164,1)', 0.16)
      streaks(ctx, S, 18, 'rgba(12,9,7,1)', 0.85)
      streaks(ctx, S, 8, 'rgba(110,62,30,1)', 0.6) // rust weeping from old fixings
      speckle(ctx, S, 5200, ['#241d18', '#a08a70'], 0.05, 0.25, 2)
      cracks(ctx, S, 9, 6)
      tideLine(ctx, S, S * 0.88, 'rgba(12,9,6,0.5)')
      tideLine(ctx, S, S * 0.97, 'rgba(8,6,4,0.65)')
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#383838', (x, y, w, h, id) => {
        const v = 115 + brickTone[id] * 75 | 0
        ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, w, h)
      })
      speckle(ctx, S, 6400, ['#555', '#bbb'], 0.15, 0.45, 2)
      cracks(ctx, S, 9, 6)
    }, { srgb: false, repeat: true })
  }
  // purpur: brick half-noclipped into the wall, wrong in a way that glows
  const purpur = {
    map: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#241238', (x, y, w, h, id) => {
        const t = brickTone[id]
        ctx.fillStyle = `rgb(${86 + t * 44 | 0},${38 + t * 22 | 0},${128 + t * 62 | 0})`
        ctx.fillRect(x, y, w, h)
        ctx.fillStyle = 'rgba(214,170,255,0.10)'; ctx.fillRect(x, y, w, 2)
      })
      // veins of light, like the mortar is lit from inside
      ctx.strokeStyle = 'rgba(190,120,255,0.75)'; ctx.lineWidth = 2
      for (let i = 0; i < 26; i++) {
        let x = Math.random() * S, y = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, y)
        for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.4) * 70; ctx.lineTo(x, y) }
        ctx.stroke()
      }
      dampBlotches(ctx, S, 10, 'rgba(20,8,36,1)', 0.55)
      speckle(ctx, S, 2400, ['#caa0ff', '#3a1c5c'], 0.1, 0.3, 2)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#303030', (x, y, w, h, id) => {
        const v = 110 + brickTone[id] * 80 | 0
        ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, w, h)
      })
      speckle(ctx, S, 4200, ['#666', '#aaa'], 0.15, 0.4, 2)
    }, { srgb: false, repeat: true })
  }
  // Level 4 office shell: pale drywall with a chair rail, blue-grey carpet
  // tiles, grey cubicle fabric. Clean at a glance, filthy up close.
  const officeWall = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#a9aea6'; ctx.fillRect(0, 0, S, S)
      dampBlotches(ctx, S, 8, 'rgba(120,116,100,1)', 0.16)
      dampBlotches(ctx, S, 5, 'rgba(226,228,220,1)', 0.12)
      // panel seams every 128px, top aligned to tile vertically
      ctx.strokeStyle = 'rgba(70,72,68,0.35)'; ctx.lineWidth = 2
      for (let x = 0; x <= S; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke() }
      // chair-rail bumper at sitting height (canvas y 62-68% of the 3.05 m wall)
      ctx.fillStyle = '#7e847c'; ctx.fillRect(0, S * 0.62, S, S * 0.06)
      ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(0, S * 0.62, S, 3)
      ctx.fillStyle = 'rgba(40,42,40,0.4)'; ctx.fillRect(0, S * 0.675, S, 3)
      // baseboard
      ctx.fillStyle = '#4c4f4c'; ctx.fillRect(0, S * 0.94, S, S * 0.06)
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(0, S * 0.94, S, 2)
      // scuffs, mostly low
      for (let i = 0; i < 260; i++) {
        const y = S * 0.35 + Math.random() * S * 0.65
        ctx.fillStyle = Math.random() < 0.5 ? 'rgba(52,52,50,0.35)' : 'rgba(210,212,204,0.25)'
        ctx.fillRect(Math.random() * S, y, 4 + Math.random() * 22, 1.5)
      }
      speckle(ctx, S, 2600, ['#8f948c', '#c2c6bd'], 0.05, 0.18, 2)
      streaks(ctx, S, 6, 'rgba(90,92,86,1)', 0.35)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, S, S)
      ctx.fillStyle = '#5f5f5f'
      ctx.fillRect(0, S * 0.62, S, S * 0.06)
      ctx.fillRect(0, S * 0.94, S, S * 0.06)
      for (let x = 0; x <= S; x += 128) ctx.fillRect(x - 1, 0, 3, S)
      speckle(ctx, S, 3600, ['#6a6a6a', '#a8a8a8'], 0.12, 0.35, 2)
    }, { srgb: false, repeat: true })
  }
  const officeCarpet = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#4b535c'; ctx.fillRect(0, 0, S, S)
      const T = 128
      for (let ty = 0; ty < S / T; ty++) for (let tx = 0; tx < S / T; tx++) {
        if ((tx + ty) % 2) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(tx * T, ty * T, T, T) }
        else { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(tx * T, ty * T, T, T) }
      }
      speckle(ctx, S, 14000, ['#3c424a', '#5d6771', '#6a7480', '#333a41'], 0.15, 0.5, 2.2)
      ctx.strokeStyle = 'rgba(24,28,33,0.7)'; ctx.lineWidth = 3
      for (let i = 0; i <= S; i += T) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke()
      }
      dampBlotches(ctx, S, 7, 'rgba(26,30,36,1)', 0.4) // coffee, tracked-in weather, age
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#7c7c7c'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 12000, ['#5a5a5a', '#9a9a9a'], 0.15, 0.45, 2)
      ctx.strokeStyle = 'rgba(40,40,40,0.8)'; ctx.lineWidth = 3
      for (let i = 0; i <= S; i += 128) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke()
      }
    }, { srgb: false, repeat: true })
  }
  const cubicleFabric = canvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#68727a'; ctx.fillRect(0, 0, S, S)
    for (let y = 0; y < S; y += 3) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, y, S, 1) }
    for (let x = 0; x < S; x += 3) { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(x, 0, 1, S) }
    speckle(ctx, S, 1500, ['#525c63', '#7d8790'], 0.08, 0.3, 2)
    dampBlotches(ctx, S, 5, 'rgba(38,44,50,1)', 0.3)
  }, { repeat: true })
  // trodden floor: oil, chalk powder, grit
  const utilFloor = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#6b6860'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 12000, ['#55524b', '#7f7b71', '#46433d', '#918c80'], 0.12, 0.45, 2.6)
      dampBlotches(ctx, S, 14, 'rgba(18,15,11,1)', 0.5)
      dampBlotches(ctx, S, 6, 'rgba(176,170,154,1)', 0.2)
      dampBlotches(ctx, S, 4, 'rgba(96,52,22,1)', 0.25)
      cracks(ctx, S, 9, 7)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 9000, ['#5e5e5e', '#a6a6a6', '#4a4a4a'], 0.25, 0.65, 2.6)
    }, { srgb: false, repeat: true }),
    rough: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#eeeeee'; ctx.fillRect(0, 0, S, S)
      dampBlotches(ctx, S, 12, 'rgba(70,70,70,1)', 0.7)
      speckle(ctx, S, 3000, ['#ffffff', '#a0a0a0'], 0.2, 0.5)
    }, { srgb: false, repeat: true })
  }
  // neutral chipped paint: tinted per vertex on machines, doors, cabinets
  const paintMetal = canvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#d2d0ca'; ctx.fillRect(0, 0, S, S)
    dampBlotches(ctx, S, 9, 'rgba(60,54,44,1)', 0.35)
    streaks(ctx, S, 4, 'rgba(110,62,28,1)', 0.42, 0.7)
    for (let i = 0; i < 26; i++) { // chips down to rust
      ctx.fillStyle = ['#5b3a22', '#3c3833', '#74492a'][(Math.random() * 3) | 0]
      ctx.globalAlpha = 0.75
      ctx.beginPath(); ctx.ellipse(Math.random() * S, Math.random() * S, 1 + Math.random() * 5, 1 + Math.random() * 4, Math.random() * 3, 0, 7); ctx.fill()
    }
    ctx.globalAlpha = 1
    speckle(ctx, S, 1500, ['#8c887e', '#ffffff', '#57534a'], 0.06, 0.25)
  }, { repeat: true })
  const glowSpot = canvasTex(64, (ctx, S) => { // soft round glow (fake light pools)
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S)
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
  })

  // 1024² sign & graffiti atlas: 4 columns x 8 rows of 256x128 tiles.
  // Everything written on this level — order must match UTIL_SIGNS.
  const signs = canvasTex(1024, (ctx) => {
    ctx.clearRect(0, 0, 1024, 1024)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    UTIL_SIGNS.forEach((sg, i) => {
      const x0 = (i % 4) * 256, y0 = ((i / 4) | 0) * 128
      ctx.save()
      ctx.beginPath(); ctx.rect(x0, y0, 256, 128); ctx.clip()
      ctx.translate(x0 + 128, y0 + 64)
      if (sg.plate) {
        ctx.fillStyle = sg.plate; ctx.fillRect(-120, -56, 240, 112)
        ctx.strokeStyle = sg.ink; ctx.lineWidth = 5; ctx.strokeRect(-112, -48, 224, 96)
        ctx.fillStyle = sg.ink
      } else {
        ctx.fillStyle = sg.ink; ctx.strokeStyle = sg.ink
        ctx.rotate((Math.random() - 0.5) * 0.08)
      }
      const lines = sg.text.split('\n')
      let fs = sg.plate ? 44 : sg.size || 46
      ctx.font = `bold ${fs}px ${sg.font || 'Arial, sans-serif'}`
      while (fs > 14 && Math.max(...lines.map((l) => ctx.measureText(l).width)) > (sg.plate ? 206 : 238)) { fs -= 2; ctx.font = `bold ${fs}px ${sg.font || 'Arial, sans-serif'}` }
      lines.forEach((l, k) => {
        const y = (k - (lines.length - 1) / 2) * fs * 1.08
        if (sg.scratch) {
          ctx.lineWidth = 5; ctx.lineCap = 'round'
          for (let p = 0; p < 3; p++) { ctx.globalAlpha = 0.6; ctx.strokeText(l, (Math.random() - 0.5) * 5, y + (Math.random() - 0.5) * 5) }
        } else ctx.fillText(l, 0, y)
        if (!sg.plate && !sg.scratch) { // spray drips
          for (let d = 0; d < 5; d++) { ctx.globalAlpha = 0.5; ctx.fillRect((Math.random() - 0.5) * 190, y + fs * 0.25, 2, 10 + Math.random() * 26) }
        }
      })
      ctx.globalAlpha = 1
      ctx.restore()
      if (sg.plate) { // grime + rust from the screws
        ctx.save(); ctx.beginPath(); ctx.rect(x0 + 8, y0 + 8, 240, 112); ctx.clip()
        for (let k = 0; k < 160; k++) { ctx.fillStyle = ['#2a251d', '#6b3d1c', '#d8d2c0'][k % 3]; ctx.globalAlpha = 0.22; ctx.fillRect(x0 + Math.random() * 256, y0 + Math.random() * 128, 2 + Math.random() * 4, 1 + Math.random() * 3) }
        ctx.restore()
      }
    })
  })
  // sprayed floor arrows: 4x2 tiles of 128x256 in FLOOR_MARKS order
  const floorMarks = canvasTex(512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    FLOOR_MARKS.forEach((m, i) => {
      ctx.save()
      ctx.translate((i % 4) * 128 + 64, ((i / 4) | 0) * 256 + 128)
      ctx.strokeStyle = ctx.fillStyle = m.color
      ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.globalAlpha = 0.85
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -100); ctx.moveTo(-34, -66); ctx.lineTo(0, -104); ctx.lineTo(34, -66); ctx.stroke()
      ctx.font = `bold ${m.label.length > 1 ? 42 : 104}px Arial, sans-serif`
      ctx.fillText(m.label, 0, 50)
      // overspray, then boots and trolleys wearing it away
      ctx.globalAlpha = 0.3
      for (let k = 0; k < 130; k++) ctx.fillRect((Math.random() - 0.5) * 118, (Math.random() - 0.5) * 236, 2, 2)
      ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 0.75
      for (let k = 0; k < 100; k++) ctx.fillRect((Math.random() - 0.5) * 124, (Math.random() - 0.5) * 250, 1 + Math.random() * 7, 1 + Math.random() * 3)
      ctx.restore()
    })
  })

  // ================= Level 5 — Terror Hotel =================
  // Mahogany-red walls with gold-ornate damask (Wikidot: "mahogany-red and
  // gold-ornate wallpaper"), dark walnut wood, white marble, and deep red
  // and gold carpet — the 1930s hotel's three floor finishes. The guest rooms
  // re-paper the same damask in green and navy.
  function hotelWallSet(base, grimeCol, specks) {
    const map = canvasTex(512, (ctx, S) => {
      ctx.fillStyle = base; ctx.fillRect(0, 0, S, S)
      // raised vertical panels with a gold bead
      for (let x = 0; x < S; x += 64) {
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(x, 0, 4, S)
        ctx.fillStyle = 'rgba(230,190,110,0.10)'; ctx.fillRect(x + 4, 0, 2, S)
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + 60, 0, 2, S)
      }
      // gold-ornate damask: a diamond lozenge with curls, staggered
      ctx.strokeStyle = 'rgba(205,166,78,0.5)'; ctx.lineWidth = 2
      for (let y = 30; y < S; y += 64) for (let x = 32; x < S; x += 64) {
        const ox = ((y / 64) | 0) % 2 ? 32 : 0
        ctx.save(); ctx.translate(x + ox, y)
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(13, -6, 0, 15); ctx.quadraticCurveTo(-13, -6, 0, -15); ctx.stroke()
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.stroke()
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(s * 10, 12, s * 13, 4); ctx.stroke() }
        ctx.restore()
      }
      // gold cornice + dado rails
      ctx.fillStyle = 'rgba(214,176,90,0.6)'; ctx.fillRect(0, 6, S, 4); ctx.fillRect(0, S - 46, S, 5)
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 10, S, 2); ctx.fillRect(0, S - 41, S, 2)
      // a little age: grime in the corners, faint scuffs
      dampBlotches(ctx, S, 6, grimeCol, 0.3)
      speckle(ctx, S, 2200, specks, 0.04, 0.16)
    }, { repeat: true })
    const bump = canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let x = 0; x < S; x += 64) { ctx.fillStyle = '#666'; ctx.fillRect(x, 0, 4, S) }
      ctx.fillStyle = '#5a5a5a'; ctx.fillRect(0, 6, S, 4); ctx.fillRect(0, S - 46, S, 5)
      speckle(ctx, S, 3000, ['#6a6a6a', '#9a9a9a'], 0.15, 0.4)
    }, { srgb: false, repeat: true })
    return { map, bump }
  }
  const hotelWall = hotelWallSet('#571c16', 'rgba(18,5,3,1)', ['#2a0c08', '#7a3a2a', '#c8a050'])
  const hotelWallGreen = hotelWallSet('#1e3a2a', 'rgba(4,14,7,1)', ['#12241a', '#2f5a3c', '#c8a050'])
  const hotelWallBlue = hotelWallSet('#1d2740', 'rgba(4,6,16,1)', ['#121a2a', '#2f3c5c', '#c8a050'])
  // dark walnut plank floor
  const hotelWood = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#3a2416'; ctx.fillRect(0, 0, S, S)
    const pw = S / 8
    for (let p = 0; p < 8; p++) {
      ctx.fillStyle = `rgba(${40 + Math.random() * 22 | 0},${24 + Math.random() * 14 | 0},12,0.5)`
      ctx.fillRect(p * pw, 0, pw, S)
      ctx.fillStyle = 'rgba(10,5,2,0.85)'; ctx.fillRect(p * pw, 0, 2, S)
      for (let i = 0; i < 16; i++) { // grain down each plank
        ctx.strokeStyle = `rgba(18,9,4,${0.08 + Math.random() * 0.16})`; ctx.lineWidth = 1
        const x = p * pw + 4 + Math.random() * (pw - 8)
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 3, S * 0.33, x - 3, S * 0.66, x, S); ctx.stroke()
      }
    }
    speckle(ctx, S, 1600, ['#1a0e06', '#5a3a22'], 0.05, 0.2)
  }, { repeat: true })
  // white/cream marble with grey veins
  const hotelMarble = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#e8e2d4'; ctx.fillRect(0, 0, S, S)
    for (let i = 0; i < 16; i++) { // veins
      ctx.strokeStyle = `rgba(${120 + Math.random() * 40 | 0},${110 + Math.random() * 34 | 0},${92 + Math.random() * 30 | 0},${0.18 + Math.random() * 0.3})`
      ctx.lineWidth = 0.6 + Math.random() * 1.8
      ctx.beginPath(); let x = Math.random() * S, y = Math.random() * S; ctx.moveTo(x, y)
      for (let k = 0; k < 9; k++) { x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90; ctx.lineTo(x, y) }
      ctx.stroke()
    }
    // faint large tile grid
    ctx.strokeStyle = 'rgba(160,150,130,0.35)'; ctx.lineWidth = 2
    ctx.strokeRect(0, 0, S, S); ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.stroke()
    speckle(ctx, S, 2000, ['#d8d0be', '#f4eee0'], 0.05, 0.18)
  }, { repeat: true })
  // deep red and gold carpet (the "exotic red and gold carpets")
  const hotelCarpet = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#6e1418'; ctx.fillRect(0, 0, S, S)
      ctx.strokeStyle = 'rgba(200,160,70,0.55)'; ctx.lineWidth = 3
      for (let y = 32; y < S; y += 96) for (let x = 32; x < S; x += 96) {
        ctx.save(); ctx.translate(x, y)
        ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(17, 0); ctx.lineTo(0, 17); ctx.lineTo(-17, 0); ctx.closePath(); ctx.stroke()
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.stroke()
        ctx.restore()
      }
      speckle(ctx, S, 18000, ['#5a1014', '#8a2024', '#4a0c10', '#7a2a1a'], 0.2, 0.6, 2)
      dampBlotches(ctx, S, 6, 'rgba(20,4,4,1)', 0.3)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 16000, ['#5a5a5a', '#b0b0b0'], 0.25, 0.6, 2)
    }, { srgb: false, repeat: true })
  }
  // Boiler Room: soot-stained industrial brick over dark metal
  const boilerWall = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#2c2a28'; ctx.fillRect(0, 0, S, S)
      brickRows(ctx, S, '#1c1a18', (x, y, w, h, id) => {
        const t = brickTone[id]
        ctx.fillStyle = t < 0.2 ? '#241f1c' : `rgb(${58 + t * 20 | 0},${44 + t * 15 | 0},${36 + t * 12 | 0})`
        ctx.fillRect(x, y, w, h)
      })
      // soot from the top, rust weeping, heavy grime
      const g = ctx.createLinearGradient(0, 0, 0, S)
      g.addColorStop(0, 'rgba(8,7,6,0.6)'); g.addColorStop(0.4, 'rgba(8,7,6,0)'); g.addColorStop(1, 'rgba(6,5,4,0.4)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
      streaks(ctx, S, 14, 'rgba(10,8,6,1)', 0.8)
      streaks(ctx, S, 8, 'rgba(120,70,34,1)', 0.6)
      dampBlotches(ctx, S, 12, 'rgba(10,8,6,1)', 0.5)
      speckle(ctx, S, 4200, ['#1a1512', '#6a5a4a'], 0.05, 0.25, 2)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      brickRows(ctx, S, '#383838', (x, y, w, h, id) => {
        const v = 110 + brickTone[id] * 70 | 0
        ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, w, h)
      })
      speckle(ctx, S, 5000, ['#555', '#bbb'], 0.15, 0.45, 2)
    }, { srgb: false, repeat: true })
  }

  // Level 69: an interstate nobody has swept in years. Coarse aggregate with
  // tar snakes, oil shadow down the wheel paths, and the particular brown-grey
  // of concrete that has been rained on and frozen for decades.
  const highwayAsphalt = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#232326'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 46000, ['#2e2e31', '#191a1c', '#3a3a3c', '#111113', '#4a4a4c'], 0.55, 1.7, 1.8)
      // tar snakes: crooked black seams running with the road
      for (let i = 0; i < 7; i++) {
        ctx.strokeStyle = `rgba(8,8,10,${0.5 + Math.random() * 0.35})`
        ctx.lineWidth = 2 + Math.random() * 4
        let x = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, -10)
        for (let y = 0; y < S + 20; y += 26) { x += (Math.random() - 0.5) * 22; ctx.lineTo(x, y) }
        ctx.stroke()
      }
      // oil shadow and polish down the wheel paths
      for (const cx of [S * 0.26, S * 0.74]) {
        const g = ctx.createLinearGradient(cx - 74, 0, cx + 74, 0)
        g.addColorStop(0, 'rgba(4,4,6,0)'); g.addColorStop(0.5, 'rgba(4,4,6,0.42)'); g.addColorStop(1, 'rgba(4,4,6,0)')
        ctx.fillStyle = g; ctx.fillRect(cx - 74, 0, 148, S)
      }
      dampBlotches(ctx, S, 12, 'rgba(6,6,9,1)', 0.34)
      dampBlotches(ctx, S, 6, 'rgba(74,72,66,1)', 0.14)
      // grit that the wind pushed against the wall
      speckle(ctx, S, 2600, ['#55524c', '#2a2a2c'], 0.3, 1.1, 2.4)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#7c7c7c'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 40000, ['#3d3d3d', '#b6b6b6'], 0.35, 1.4, 1.9)
      for (let i = 0; i < 7; i++) {
        ctx.strokeStyle = 'rgba(40,40,40,0.9)'; ctx.lineWidth = 2 + Math.random() * 4
        let x = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, -10)
        for (let y = 0; y < S + 20; y += 26) { x += (Math.random() - 0.5) * 22; ctx.lineTo(x, y) }
        ctx.stroke()
      }
    }, { srgb: false, repeat: true })
  }
  const highwayWall = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#6d6a61'; ctx.fillRect(0, 0, S, S)
      // form-board pours: horizontal bands with a joint between them
      for (let y = 0, i = 0; y < S; y += 86, i++) {
        const t = 0.9 + Math.random() * 0.2
        ctx.fillStyle = `rgb(${106 * t | 0},${103 * t | 0},${94 * t | 0})`
        ctx.fillRect(0, y, S, 86)
        ctx.fillStyle = 'rgba(18,16,12,0.5)'; ctx.fillRect(0, y, S, 3)
        ctx.fillStyle = 'rgba(220,214,198,0.06)'; ctx.fillRect(0, y + 3, S, 2)
      }
      // tie-rod holes, one pair per pour, with rust weeping out of each
      for (let y = 40; y < S; y += 86) for (let x = 62; x < S; x += 128) {
        ctx.fillStyle = 'rgba(14,12,10,0.9)'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill()
        const g = ctx.createLinearGradient(0, y, 0, y + 70)
        g.addColorStop(0, 'rgba(112,62,26,0.55)'); g.addColorStop(1, 'rgba(112,62,26,0)')
        ctx.fillStyle = g; ctx.fillRect(x - 5, y + 3, 10, 70)
      }
      // rain: vertical water streaks from the cap, soot, splash-back at the base
      streaks(ctx, S, 26, 'rgba(24,22,17,1)', 0.62)
      streaks(ctx, S, 10, 'rgba(126,74,34,1)', 0.4)
      const g2 = ctx.createLinearGradient(0, 0, 0, S)
      g2.addColorStop(0, 'rgba(10,9,7,0.45)')
      g2.addColorStop(0.25, 'rgba(10,9,7,0)')
      g2.addColorStop(0.78, 'rgba(10,9,7,0)')
      g2.addColorStop(1, 'rgba(8,7,6,0.5)')
      ctx.fillStyle = g2; ctx.fillRect(0, 0, S, S)
      dampBlotches(ctx, S, 14, 'rgba(20,18,14,1)', 0.4)
      speckle(ctx, S, 5200, ['#4a4740', '#9a968a', '#2c2a25'], 0.06, 0.3, 2)
      // the ghost of a stencilled notice, sanded off but not forgotten
      ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = '#e8e2cc'
      ctx.font = 'bold 46px Arial, sans-serif'
      ctx.fillText('NO STOPPING', 40, 300); ctx.restore()
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let y = 0; y < S; y += 86) { ctx.fillStyle = '#4a4a4a'; ctx.fillRect(0, y, S, 3) }
      for (let y = 40; y < S; y += 86) for (let x = 62; x < S; x += 128) {
        ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill()
      }
      speckle(ctx, S, 9000, ['#6a6a6a', '#9c9c9c'], 0.1, 0.4, 2)
    }, { srgb: false, repeat: true })
  }

  // ---------- Level 9 signage & mist ----------
  // Four 256×128 tiles in a 2×2 atlas: the avenue's arrow board, two street
  // names, and the mileage plate at the very end of the road.
  const streetSigns = canvasTex(512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512)
    const tile = (i, draw) => {
      ctx.save()
      ctx.translate((i % 2) * 256, ((i / 2) | 0) * 256)
      ctx.beginPath(); ctx.rect(0, 0, 256, 256); ctx.clip()
      draw(ctx)
      ctx.restore()
    }
    const board = (ctx, dark) => {
      ctx.fillStyle = dark ? '#1d3a2a' : '#20452f'; ctx.fillRect(0, 0, 256, 256)
      ctx.strokeStyle = 'rgba(226,232,224,0.9)'; ctx.lineWidth = 8
      ctx.strokeRect(10, 10, 236, 236)
      speckle(ctx, 256, 900, ['#00000055', '#ffffff22'], 0.05, 0.2, 3)
    }
    // 0: LEVEL 11, arrow up
    tile(0, (ctx) => {
      board(ctx)
      ctx.fillStyle = '#e6ece4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = 'bold 54px Arial, Helvetica, sans-serif'
      ctx.fillText('LEVEL 11', 128, 92)
      ctx.beginPath()
      ctx.moveTo(128, 210); ctx.lineTo(86, 148); ctx.lineTo(112, 148)
      ctx.lineTo(112, 122); ctx.lineTo(144, 122); ctx.lineTo(144, 148); ctx.lineTo(170, 148)
      ctx.closePath(); ctx.fill()
    })
    // 1: OAK ST
    tile(1, (ctx) => {
      board(ctx, true)
      ctx.fillStyle = '#e6ece4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = 'bold 62px Arial, Helvetica, sans-serif'
      ctx.fillText('OAK ST', 128, 128)
    })
    // 2: MAPLE AVE
    tile(2, (ctx) => {
      board(ctx, true)
      ctx.fillStyle = '#e6ece4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = 'bold 50px Arial, Helvetica, sans-serif'
      ctx.fillText('MAPLE AVE', 128, 128)
    })
    // 3: 100 MILES
    tile(3, (ctx) => {
      board(ctx)
      ctx.fillStyle = '#e6ece4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = 'bold 44px Arial, Helvetica, sans-serif'
      ctx.fillText('100 MILES', 128, 100)
      ctx.font = 'bold 34px Arial, Helvetica, sans-serif'
      ctx.fillText('NO SERVICES', 128, 166)
    })
  })

  // Level 9's exit gantries: the arrow boards that count the miles down to
  // Level 11. Four tiles in a row (u = i/4) drawn wide, so a 3:1 plate reads,
  // and pale enough that its own emissive map lights it out of the dark.
  const arrowSigns = (() => {
    const W = 2048, H = 256
    const c = document.createElement('canvas')
    c.width = W; c.height = H
    const ctx = c.getContext('2d')
    const board = (i, label, sub, arrow) => {
      const x0 = i * 512
      ctx.save()
      ctx.beginPath(); ctx.rect(x0, 0, 512, 256); ctx.clip()
      ctx.translate(x0, 0)  // draw every board in the same 512×256 local box
      ctx.fillStyle = '#20452f'; ctx.fillRect(0, 0, 512, 256)
      ctx.strokeStyle = 'rgba(226,232,224,0.9)'; ctx.lineWidth = 8
      ctx.strokeRect(12, 12, 488, 232)
      speckle(ctx, 512, 420, ['#00000055', '#ffffff22'], 0.05, 0.2, 3)
      ctx.fillStyle = '#e6ece4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = 'bold 84px Arial, Helvetica, sans-serif'
      ctx.fillText(label, 256, arrow ? 176 : sub ? 92 : 128)
      if (sub) {
        ctx.font = 'bold 38px Arial, Helvetica, sans-serif'
        ctx.fillText(sub, 256, arrow ? 216 : 176)
      }
      if (arrow) {
        // straight-up arrow above the wordmark: this is the board you walk under
        const cx = 256
        ctx.beginPath()
        ctx.moveTo(cx, 40); ctx.lineTo(cx - 46, 96); ctx.lineTo(cx - 17, 96)
        ctx.lineTo(cx - 17, 120); ctx.lineTo(cx + 17, 120); ctx.lineTo(cx + 17, 96)
        ctx.lineTo(cx + 46, 96)
        ctx.closePath(); ctx.fill()
      }
      ctx.restore()
    }
    board(0, '180 MILES', 'TO LEVEL 11')
    board(1, '140 MILES', 'KEEP NORTH')
    board(2, '100 MILES', 'NO SERVICES')
    // the last board before the gantry: LEVEL 11, pointing up at nothing
    board(3, 'LEVEL 11', null, true)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })()

  // soft round mist puff: white with a real alpha falloff, so it can be blended
  // normally (a glow sprite, filled to its edges, would read as a grey square)
  const mistSpot = canvasTex(128, (ctx, S) => {
    ctx.clearRect(0, 0, S, S)
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
    g.addColorStop(0, 'rgba(255,255,255,0.75)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.38)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.12)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
  })

  // ---------- Level 9 "The Suburbs": clapboard, shingles, lawns, sidewalk ----------
  // Pale so the per-house vertex tint decides the colour of every wall.
  const siding = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#c9c8c2'; ctx.fillRect(0, 0, S, S)
      const rows = 8, h = S / rows
      for (let r = 0; r < rows; r++) {
        const y = r * h
        // each board catches a little more or less of the same moon
        ctx.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.05})`
        ctx.fillRect(0, y, S, h)
        // shadow under the lap, highlight on its lip
        const g = ctx.createLinearGradient(0, y, 0, y + h)
        g.addColorStop(0, 'rgba(255,255,255,0.16)')
        g.addColorStop(0.18, 'rgba(255,255,255,0.03)')
        g.addColorStop(0.86, 'rgba(24,24,26,0.10)')
        g.addColorStop(1, 'rgba(10,10,12,0.42)')
        ctx.fillStyle = g; ctx.fillRect(0, y, S, h)
        // seams between boards, offset per row like real clapboard
        ctx.fillStyle = 'rgba(18,18,20,0.35)'
        for (let x = (r % 2) * 128; x < S; x += 256) ctx.fillRect(x, y, 2, h)
      }
      speckle(ctx, S, 5200, ['#ffffff18', '#00000018', '#8b877c'], 0.04, 0.16, 1.6)
      dampBlotches(ctx, S, 7, 'rgba(48,46,40,1)', 0.2)
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#7a7a7a'; ctx.fillRect(0, 0, S, S)
      const rows = 8, h = S / rows
      for (let r = 0; r < rows; r++) {
        const y = r * h
        const g = ctx.createLinearGradient(0, y, 0, y + h)
        g.addColorStop(0, '#d8d8d8'); g.addColorStop(0.8, '#8a8a8a'); g.addColorStop(1, '#2c2c2c')
        ctx.fillStyle = g; ctx.fillRect(0, y, S, h)
      }
      speckle(ctx, S, 3800, ['#6a6a6a', '#a6a6a6'], 0.1, 0.4, 2)
    }, { srgb: false, repeat: true })
  }

  const shingle = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#4e4e52'; ctx.fillRect(0, 0, S, S)
      const rowH = S / 10, tabW = S / 6
      for (let r = 0; r < 10; r++) {
        const y = r * rowH
        for (let c = 0; c < 6; c++) {
          const x = c * tabW + (r % 2 ? tabW / 2 : 0)
          const v = 62 + Math.random() * 34
          ctx.fillStyle = `rgb(${v | 0},${(v + 1) | 0},${(v + 3) | 0})`
          ctx.fillRect(x, y, tabW - 2, rowH - 1)
          ctx.fillStyle = 'rgba(255,255,255,0.05)'
          ctx.fillRect(x, y + rowH - 5, tabW - 2, 2)
        }
        ctx.fillStyle = 'rgba(8,8,10,0.55)'
        ctx.fillRect(0, y + rowH - 2, S, 2)
      }
      // granules and a little moss between the tabs
      speckle(ctx, S, 16000, ['#55524c', '#232326', '#6d6a60'], 0.15, 0.5, 1.4)
      dampBlotches(ctx, S, 5, 'rgba(40,52,34,1)', 0.22)
    }, { repeat: true })
  }

  const lawn = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#1d2a18'; ctx.fillRect(0, 0, S, S)
      // blade speckle, mown in loose stripes so the yards still read as yards
      for (let i = 0; i < 42000; i++) {
        const x = Math.random() * S, y = Math.random() * S
        const stripe = Math.floor(x / 64) % 2
        ctx.fillStyle = stripe ? 'rgba(58,84,40,0.5)' : 'rgba(34,52,26,0.5)'
        ctx.globalAlpha = 0.25 + Math.random() * 0.6
        ctx.fillRect(x, y, 1.2, 1 + Math.random() * 2.4)
      }
      ctx.globalAlpha = 1
      dampBlotches(ctx, S, 10, 'rgba(12,18,10,1)', 0.34)
      dampBlotches(ctx, S, 5, 'rgba(70,64,44,1)', 0.16) // bald, dry patches
    }, { repeat: true })
  }

  const sidewalk = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#7c7b74'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 30000, ['#8a8981', '#6e6d67', '#9a998f', '#565550'], 0.4, 1.3, 1.6)
      // slab joints on a 2 m grid (the texture covers 2 m)
      ctx.strokeStyle = 'rgba(18,18,16,0.6)'; ctx.lineWidth = 3
      for (const v of [0, S / 2]) {
        ctx.beginPath(); ctx.moveTo(v, 0); ctx.lineTo(v, S); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, v); ctx.lineTo(S, v); ctx.stroke()
      }
      dampBlotches(ctx, S, 8, 'rgba(28,26,22,1)', 0.28)
      // wet leaves and grit pressed into the surface
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = ['rgba(58,42,20,0.5)', 'rgba(40,30,16,0.5)', 'rgba(74,58,26,0.4)'][(Math.random() * 3) | 0]
        ctx.beginPath()
        ctx.ellipse(Math.random() * S, Math.random() * S, 2 + Math.random() * 5, 1 + Math.random() * 3, Math.random() * 3, 0, 7)
        ctx.fill()
      }
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 26000, ['#7c7c7c', '#b8b8b8'], 0.3, 0.9, 1.4)
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 4
      for (const v of [0, S / 2]) {
        ctx.beginPath(); ctx.moveTo(v, 0); ctx.lineTo(v, S); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, v); ctx.lineTo(S, v); ctx.stroke()
      }
    }, { srgb: false, repeat: true })
  }

  // ===================== Level 10 — “Bumper Crop” =====================
  // A tuft of standing crop, drawn near-white so the per-cell tint decides
  // whether it is wheat gold, barley pale or canola yellow. Alpha-tested: the
  // field stays in the opaque pass, one draw call per tile.
  const cropSprig = canvasTex(256, (ctx, S) => {
    ctx.clearRect(0, 0, S, S)
    const baseX = S * 0.5, baseY = S * 0.99
    for (let i = 0; i < 13; i++) {
      const t = (i / 12) * 2 - 1
      const topX = baseX + t * S * 0.29 + (Math.random() - 0.5) * 14
      const topY = S * (0.05 + Math.random() * 0.34)
      const bend = (Math.random() - 0.5) * 26
      const stem = 200 + Math.random() * 40
      ctx.strokeStyle = `rgba(${stem | 0},${(stem * 0.97) | 0},${(stem * 0.84) | 0},0.92)`
      ctx.lineWidth = 2 + Math.random() * 1.8
      ctx.beginPath()
      ctx.moveTo(baseX + t * 7, baseY)
      ctx.quadraticCurveTo(baseX + t * S * 0.17 + bend, (baseY + topY) / 2, topX, topY)
      ctx.stroke()
      // the ear: a run of fat little grains up the last third of each stem
      const ears = 6 + ((Math.random() * 4) | 0)
      for (let k = 0; k < ears; k++) {
        const u = k / ears
        const x = topX + bend * 0.14 * u + (k % 2 ? 3.0 : -3.0)
        const y = topY + u * S * 0.17
        ctx.fillStyle = `rgba(255,252,236,${0.5 + Math.random() * 0.5})`
        ctx.beginPath()
        ctx.ellipse(x, y, 2.5, 5.4, (k % 2 ? 0.42 : -0.42), 0, 7)
        ctx.fill()
      }
    }
    // a few bent, broken stems: a real field is not a brush
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(190,186,158,0.8)'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      const x = S * (0.25 + Math.random() * 0.5)
      ctx.moveTo(x, baseY)
      ctx.quadraticCurveTo(x + 22, S * 0.62, x + 44, S * 0.8)
      ctx.stroke()
    }
  })

  // Tall wild grass: the rough margins the plough never reaches — tall blades,
  // a couple of broad leaves and nodding seed heads, so a patch of it reads as
  // waist-high grass and not as more wheat. Same sprite contract as cropSprig
  // (crossed quads, alpha-tested), drawn greener and much taller in the mesh.
  const wildGrass = canvasTex(256, (ctx, S) => {
    ctx.clearRect(0, 0, S, S)
    const baseX = S * 0.5, baseY = S * 0.995
    // blades: long, thin, leaning out of a common root
    for (let i = 0; i < 30; i++) {
      const t = (i / 29) * 2 - 1
      const topX = baseX + t * S * 0.42 + (Math.random() - 0.5) * 22
      const topY = S * (0.02 + Math.random() * 0.4)
      const bend = (Math.random() - 0.5) * 46
      const g = 150 + Math.random() * 55
      ctx.strokeStyle = `rgba(${(g * 0.72) | 0},${(g * 1.02) | 0},${(g * 0.52) | 0},0.95)`
      ctx.lineWidth = 1.8 + Math.random() * 2.2
      ctx.beginPath()
      ctx.moveTo(baseX + t * 10, baseY)
      ctx.quadraticCurveTo(baseX + t * S * 0.2 + bend, (baseY + topY) * 0.55, topX, topY)
      ctx.stroke()
    }
    // broad leaves: a few, and low down
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.42
      const g = 130 + Math.random() * 40
      ctx.fillStyle = `rgba(${(g * 0.78) | 0},${(g * 1.05) | 0},${(g * 0.56) | 0},0.9)`
      ctx.beginPath()
      ctx.moveTo(baseX + (Math.random() - 0.5) * 20, baseY)
      ctx.quadraticCurveTo(
        baseX + Math.sin(a) * 90, baseY - S * (0.16 + Math.random() * 0.2),
        baseX + Math.sin(a) * 150, baseY - S * (0.3 + Math.random() * 0.22))
      ctx.quadraticCurveTo(
        baseX + Math.sin(a) * 80, baseY - S * (0.1 + Math.random() * 0.1),
        baseX + (Math.random() - 0.5) * 16, baseY)
      ctx.fill()
    }
    // seed heads: thin stems with a nodding spray at the tip
    for (let i = 0; i < 9; i++) {
      const x0 = baseX + (Math.random() - 0.5) * S * 0.5
      const y0 = S * (0.08 + Math.random() * 0.3)
      ctx.strokeStyle = 'rgba(206,204,158,0.9)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x0, y0 + 26)
      ctx.quadraticCurveTo(x0 + 8, y0 + 12, x0 + 4, y0)
      ctx.stroke()
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = `rgba(${214 + Math.random() * 30 | 0},${206 + Math.random() * 30 | 0},${160 + Math.random() * 40 | 0},${0.6 + Math.random() * 0.4})`
        ctx.beginPath()
        ctx.ellipse(x0 + 4 + (Math.random() - 0.5) * 12, y0 + k * 4, 1.8, 3.6, (Math.random() - 0.5) * 0.9, 0, 7)
        ctx.fill()
      }
    }
    // a couple of bleached, dead stems so the patch is not a lawn
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = 'rgba(196,186,144,0.85)'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      const x = S * (0.2 + Math.random() * 0.6)
      ctx.moveTo(x, baseY)
      ctx.quadraticCurveTo(x + 26, S * 0.6, x + 52, S * 0.42)
      ctx.stroke()
    }
  })

  // Field soil: bare, stubbled earth between the drills — the crop ground the
  // whole level is tinted from.
  const fieldSoil = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#8a7a5e'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 42000, ['#9c8b6b', '#6e6048', '#a89877', '#5e5340'], 0.2, 0.75, 2.3)
      // cut straw left standing in the stubble
      for (let i = 0; i < 2200; i++) {
        const x = Math.random() * S, y = Math.random() * S
        ctx.strokeStyle = `rgba(${186 + Math.random() * 50 | 0},${166 + Math.random() * 40 | 0},${118 + Math.random() * 40 | 0},0.4)`
        ctx.lineWidth = 1.1
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 6, y - 3 - Math.random() * 6); ctx.stroke()
      }
      // the drills themselves: faint, dead straight, and the plot's only ruler
      for (let c = 0; c < 6; c++) {
        const x = c * (S / 6)
        const g = ctx.createLinearGradient(x - 6, 0, x + 6, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(40,32,20,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(x - 6, 0, 12, S)
      }
      dampBlotches(ctx, S, 9, 'rgba(22,18,12,1)', 0.3)
      dampBlotches(ctx, S, 5, 'rgba(96,112,64,1)', 0.14)   // weeds in the wet corners
    }, { repeat: true }),
    bump: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 30000, ['#5a5a5a', '#aeaeae', '#6e6e6e'], 0.3, 0.9, 2.2)
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#9a9a9a' : '#6a6a6a'
        ctx.fillRect(Math.random() * S, Math.random() * S, 2, 1)
      }
    }, { srgb: false, repeat: true })
  }

  // Lake water: long shallow waves, no foam, nothing living in it.
  const lakeWater = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#8f9d97'; ctx.fillRect(0, 0, S, S)
    for (let i = 0; i < 90; i++) {
      const y = Math.random() * S
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(214,222,216,0.30)' : 'rgba(96,110,104,0.30)'
      ctx.lineWidth = 1 + Math.random() * 3.4
      ctx.beginPath()
      ctx.moveTo(0, y)
      for (let x = 0; x <= S; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * (3 + Math.random() * 4))
      ctx.stroke()
    }
    dampBlotches(ctx, S, 6, 'rgba(40,52,48,1)', 0.22)
  }, { repeat: true })

  // Daylight grass for the hedgerows and verges (Level 9's lawn map is painted
  // for midnight and would read as black under this level's overcast).
  const fieldGrass = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#6f7f4a'; ctx.fillRect(0, 0, S, S)
    for (let i = 0; i < 46000; i++) {
      const x = Math.random() * S, y = Math.random() * S
      ctx.fillStyle = ['rgba(126,146,84,0.55)', 'rgba(88,104,58,0.55)', 'rgba(150,162,102,0.4)'][(Math.random() * 3) | 0]
      ctx.globalAlpha = 0.3 + Math.random() * 0.6
      ctx.fillRect(x, y, 1.2, 1 + Math.random() * 2.6)
    }
    ctx.globalAlpha = 1
    dampBlotches(ctx, S, 9, 'rgba(58,68,38,1)', 0.3)
    dampBlotches(ctx, S, 4, 'rgba(150,148,104,1)', 0.16)   // dry, sun-bleached patches
    speckle(ctx, S, 3000, ['#c8c48e', '#7a8a52'], 0.15, 0.4, 1.6)
  }, { repeat: true })

  // The mile boards: one painted plank sign, read at range through the rain.
  const fieldSigns = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#2f4034'; ctx.fillRect(0, 0, S, S)
    // weathered paint, grime running down from the top edge
    speckle(ctx, S, 24000, ['#37493c', '#28362c', '#4a5c4c'], 0.2, 0.7, 2.4)
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = 'rgba(20,28,22,0.18)'
      const x = Math.random() * S
      ctx.fillRect(x, 0, 2 + Math.random() * 8, 40 + Math.random() * 220)
    }
    ctx.strokeStyle = '#e8e6d6'; ctx.lineWidth = 9
    ctx.strokeRect(22, 22, S - 44, S - 44)
    ctx.fillStyle = '#efeee0'
    ctx.font = 'bold 74px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('LEVEL 11', S / 2, 168)
    // the arrow: north, and only ever north
    ctx.beginPath()
    ctx.moveTo(S / 2, 218); ctx.lineTo(S / 2, 400)
    ctx.lineWidth = 18; ctx.strokeStyle = '#efeee0'; ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(S / 2, 214); ctx.lineTo(S / 2 - 52, 292); ctx.lineTo(S / 2 + 52, 292); ctx.closePath()
    ctx.fill()
    ctx.font = 'bold 44px monospace'
    ctx.fillText('KEEP TO THE TRACK', S / 2, 452)
    // scratches and a little mud
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(${200 + Math.random() * 40 | 0},${200 + Math.random() * 40 | 0},${190 + Math.random() * 40 | 0},0.16)`
      ctx.lineWidth = 1
      const x = Math.random() * S, y = Math.random() * S
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 40 - 20, y + Math.random() * 10 - 5); ctx.stroke()
    }
    dampBlotches(ctx, S, 4, 'rgba(80,70,46,1)', 0.22)
  })

  // ===================== Level 6 — Lights Out =====================
  // Cold, smooth trowelled concrete and raw wet-saw-cut floors. Pale blue-grey
  // (the level is unlit in play — these only show under Level 6's title-screen
  // lamp, and the reflectivity matters there).
  const l6Wall = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#8d99a3'; ctx.fillRect(0, 0, S, S)
      // broad smoothing-trowel passes: soft vertical bands, very low contrast
      for (let i = 0; i < 22; i++) {
        const x = Math.random() * S, w = 18 + Math.random() * 70
        const g = ctx.createLinearGradient(x, 0, x + w, 0)
        const hi = Math.random() > 0.5
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(0.5, hi ? 'rgba(205,218,226,0.16)' : 'rgba(44,56,66,0.16)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(x, 0, w, S)
      }
      speckle(ctx, S, 9000, ['#7f8b95', '#a4b0b8', '#74808a', '#b3bdc4'], 0.08, 0.3, 2.4)
      // poured-panel joints across the tile (world repeat 2.6 m ≈ one pour)
      ctx.fillStyle = 'rgba(24,32,40,0.55)'; ctx.fillRect(0, S / 2 - 2, S, 4)
      ctx.fillStyle = 'rgba(200,214,222,0.22)'; ctx.fillRect(0, S / 2 + 2, S, 2)
      ctx.fillStyle = 'rgba(24,32,40,0.42)'; ctx.fillRect(0, 0, S, 3)
      // form-tie holes
      for (const [x, y] of [[S * 0.25, S * 0.25], [S * 0.75, S * 0.25], [S * 0.25, S * 0.75], [S * 0.75, S * 0.75]]) {
        ctx.fillStyle = 'rgba(26,34,42,0.75)'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill()
        ctx.strokeStyle = 'rgba(200,214,222,0.18)'; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 7); ctx.stroke()
      }
      // damp seeping down from the joints + faint grime clouds
      for (let i = 0; i < 8; i++) {
        const x = Math.random() * S, len = 60 + Math.random() * 190
        const g = ctx.createLinearGradient(0, S / 2, 0, S / 2 + len)
        g.addColorStop(0, 'rgba(29,40,48,0.5)'); g.addColorStop(1, 'rgba(29,40,48,0)')
        ctx.fillStyle = g; ctx.fillRect(x, S / 2, 3 + Math.random() * 9, len)
      }
      dampBlotches(ctx, S, 7, 'rgba(44,58,68,1)', 0.26)
      dampBlotches(ctx, S, 3, 'rgba(182,198,206,1)', 0.16)
      // hairline shrinkage cracks
      ctx.strokeStyle = 'rgba(22,30,36,0.5)'; ctx.lineWidth = 1
      for (let i = 0; i < 5; i++) {
        let x = Math.random() * S, y = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, y)
        for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 46; y += Math.random() * 38; ctx.lineTo(x, y) }
        ctx.stroke()
      }
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 5000, ['#6a6a6a', '#969696'], 0.2, 0.5, 2)
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(0, S / 2 - 2, S, 4); ctx.fillRect(0, 0, S, 3)
    }, { srgb: false, repeat: true })
  }
  const l6Floor = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#6c7780'; ctx.fillRect(0, 0, S, S)
      // exposed aggregate of a raw concrete slab
      speckle(ctx, S, 18000, ['#5c6770', '#7e8a93', '#505a63', '#8c98a1', '#414a52'], 0.15, 0.55, 2.3)
      // saw-cut expansion joints: cross at the tile edge and half-tile
      ctx.fillStyle = 'rgba(12,17,22,0.75)'; ctx.fillRect(0, 0, S, 4); ctx.fillRect(0, 0, 4, S)
      ctx.fillStyle = 'rgba(190,205,214,0.16)'; ctx.fillRect(0, 4, S, 2); ctx.fillRect(4, 0, 2, S)
      // wheel/foot polish lanes (subtle smooth sheen)
      for (let i = 0; i < 4; i++) {
        const g = ctx.createLinearGradient(0, S * (0.3 + i * 0.16), S, S * (0.36 + i * 0.16))
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(170,186,196,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
      }
      // wet patches — polished cold concrete keeps dark damp clouds
      dampBlotches(ctx, S, 10, 'rgba(18,26,33,1)', 0.4)
      dampBlotches(ctx, S, 5, 'rgba(150,168,178,1)', 0.12)
      // scuff marks
      ctx.strokeStyle = 'rgba(20,26,30,0.4)'; ctx.lineWidth = 1.5
      for (let i = 0; i < 10; i++) {
        const x = Math.random() * S, y = Math.random() * S, a = Math.random() * 3, l = 8 + Math.random() * 28
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke()
      }
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 8000, ['#5f5f5f', '#a2a2a2', '#484848'], 0.25, 0.6, 2.1)
      ctx.fillStyle = '#2c2c2c'; ctx.fillRect(0, 0, S, 3); ctx.fillRect(0, 0, 3, S)
    }, { srgb: false, repeat: true })
  }
  const l6Ceil = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#56616a'; ctx.fillRect(0, 0, S, S)
      // board-formed concrete: horizontal pour boards, each lightly different
      for (let y = 0, i = 0; y < S; y += 64, i++) {
        const t = 0.92 + Math.random() * 0.16
        ctx.fillStyle = `rgb(${86 * t | 0},${97 * t | 0},${106 * t | 0})`
        ctx.fillRect(0, y, S, 64)
        ctx.fillStyle = 'rgba(14,20,25,0.6)'; ctx.fillRect(0, y, S, 3)
        ctx.fillStyle = 'rgba(160,176,186,0.12)'; ctx.fillRect(0, y + 3, S, 2)
      }
      speckle(ctx, S, 7000, ['#4b555d', '#66727b'], 0.1, 0.3, 2.6)
      // tie holes in a 4×2 grid
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        ctx.fillStyle = 'rgba(14,20,25,0.8)'; ctx.beginPath(); ctx.arc(64 + c * 128, 104 + r * 192, 5, 0, 7); ctx.fill()
      }
      // old water rings/stains
      dampBlotches(ctx, S, 8, 'rgba(24,34,40,1)', 0.36)
      dampBlotches(ctx, S, 4, 'rgba(110,126,134,1)', 0.14)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let y = 0; y < S; y += 32) { ctx.fillStyle = '#454545'; ctx.fillRect(0, y, S, 2) }
      speckle(ctx, S, 4000, ['#6e6e6e', '#979797'], 0.2, 0.5, 2)
    }, { srgb: false, repeat: true })
  }
  // Cold painted steel: door frames, jambs, stairwell lintel, pipework, switch
  // plates. Brushed streaks, chipped paint at edges, rivet heads, rust blooms.
  const l6Steel = {
    map: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#6f7c86'; ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 220; i++) {
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(190,206,216,0.10)' : 'rgba(30,40,48,0.12)'
        ctx.lineWidth = Math.random() * 1.8 + 0.4
        const y = Math.random() * S, x = Math.random() * S, l = 20 + Math.random() * 120
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + (Math.random() - 0.5) * 3); ctx.stroke()
      }
      // rivet heads down both sides
      for (const x of [18, S - 18]) for (let y = 22; y < S; y += 36) {
        ctx.fillStyle = 'rgba(20,28,34,0.55)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 1.5, 4, 0, 7); ctx.fill()
        ctx.fillStyle = '#8596a2'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill()
        ctx.fillStyle = 'rgba(210,224,234,0.35)'; ctx.beginPath(); ctx.arc(x - 1, y - 1, 1.2, 0, 7); ctx.fill()
      }
      // paint chips → dark metal, a few rust blooms
      for (let i = 0; i < 28; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 1.5 + Math.random() * 5
        ctx.fillStyle = i % 4 === 0 ? 'rgba(118,62,34,0.6)' : 'rgba(28,34,40,0.7)'
        ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.5 + Math.random()), Math.random() * 3, 0, 7); ctx.fill()
      }
      dampBlotches(ctx, S, 4, 'rgba(92,52,30,1)', 0.2)
    }, { repeat: true }),
    bump: canvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#8e8e8e' : '#727272'
        ctx.fillRect(Math.random() * S, Math.random() * S, 10 + Math.random() * 30, 1)
      }
    }, { srgb: false, repeat: true })
  }

  // ---------- Level 7: the ocean under the ceiling ----------
  // Wet, algae-stained rock. Everything in Level 7's sea that is not water is
  // this: the spires, the mountain's cliff, the islets and the pipe circle.
  const l7Rock = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#4d5a56'; ctx.fillRect(0, 0, S, S)
      // bedded strata, laid down nearly flat and then tilted a little
      for (let y = 0, i = 0; y < S; y += 26 + Math.random() * 22, i++) {
        const t = 0.82 + Math.random() * 0.36
        ctx.fillStyle = `rgba(${78 * t | 0},${92 * t | 0},${86 * t | 0},0.85)`
        ctx.beginPath()
        ctx.moveTo(0, y)
        for (let x = 0; x <= S; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 6 + (Math.random() - 0.5) * 5)
        ctx.lineTo(S, y + 30 + Math.random() * 18); ctx.lineTo(0, y + 30 + Math.random() * 18)
        ctx.closePath(); ctx.fill()
        ctx.strokeStyle = 'rgba(20,28,26,0.5)'; ctx.lineWidth = 1.4
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y + 3); ctx.stroke()
      }
      // pitting and broken shell
      speckle(ctx, S, 14000, ['#3b4744', '#61706b', '#2d3735', '#74827c', '#55635f'], 0.1, 0.42, 3.0)
      for (let i = 0; i < 90; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 1.5 + Math.random() * 7
        ctx.fillStyle = 'rgba(22,30,28,0.55)'
        ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.4 + Math.random()), Math.random() * 3, 0, 7); ctx.fill()
      }
      // algae/silt clouds, and the pale mineral bloom where water runs
      dampBlotches(ctx, S, 9, 'rgba(48,72,58,1)', 0.34)
      dampBlotches(ctx, S, 5, 'rgba(150,168,156,1)', 0.14)
      ctx.strokeStyle = 'rgba(178,192,182,0.16)'; ctx.lineWidth = 2
      for (let i = 0; i < 12; i++) {
        let x = Math.random() * S, y = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, y)
        for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 30; y += Math.random() * 40; ctx.lineTo(x, y) }
        ctx.stroke()
      }
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let y = 0; y < S; y += 14 + Math.random() * 12) {
        ctx.fillStyle = Math.random() > 0.5 ? '#6d6d6d' : '#929292'
        ctx.fillRect(0, y, S, 2 + Math.random() * 5)
      }
      speckle(ctx, S, 6000, ['#5a5a5a', '#a3a3a3', '#3f3f3f'], 0.25, 0.6, 2.6)
    }, { srgb: false, repeat: true })
  }
  // The ceiling over the sea: board-formed concrete, but a hundred years of
  // condensation has drawn mineral runs and tide rings all over it.
  const l7Ceil = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#5b6660'; ctx.fillRect(0, 0, S, S)
      for (let y = 0, i = 0; y < S; y += 58, i++) {
        const t = 0.88 + Math.random() * 0.2
        ctx.fillStyle = `rgb(${88 * t | 0},${99 * t | 0},${93 * t | 0})`
        ctx.fillRect(0, y, S, 58)
        ctx.fillStyle = 'rgba(16,23,21,0.55)'; ctx.fillRect(0, y, S, 3)
        ctx.fillStyle = 'rgba(170,186,178,0.12)'; ctx.fillRect(0, y + 3, S, 2)
      }
      speckle(ctx, S, 8000, ['#4f5954', '#6b766f', '#3d4643'], 0.1, 0.32, 2.8)
      // form-tie holes
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        ctx.fillStyle = 'rgba(14,20,18,0.85)'; ctx.beginPath(); ctx.arc(64 + c * 128, 96 + r * 208, 5.5, 0, 7); ctx.fill()
        ctx.strokeStyle = 'rgba(168,184,176,0.14)'; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.arc(64 + c * 128, 96 + r * 208, 8, 0, 7); ctx.stroke()
      }
      // mineral runs: pale lines down the board joints, rings where it pools
      for (let i = 0; i < 16; i++) {
        const x = Math.random() * S, len = 60 + Math.random() * 210, y = Math.random() * S
        const g = ctx.createLinearGradient(0, y, 0, y + len)
        g.addColorStop(0, 'rgba(196,208,198,0.30)'); g.addColorStop(1, 'rgba(196,208,198,0)')
        ctx.fillStyle = g; ctx.fillRect(x, y, 2 + Math.random() * 5, len)
      }
      for (let i = 0; i < 9; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 20 + Math.random() * 60
        ctx.strokeStyle = `rgba(200,212,202,${0.10 + Math.random() * 0.14})`
        ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, Math.random() * 3, 0, 7); ctx.stroke()
      }
      dampBlotches(ctx, S, 10, 'rgba(22,32,29,1)', 0.38)
      dampBlotches(ctx, S, 4, 'rgba(96,118,108,1)', 0.18)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let y = 0; y < S; y += 29) { ctx.fillStyle = '#4a4a4a'; ctx.fillRect(0, y, S, 2) }
      speckle(ctx, S, 5000, ['#6b6b6b', '#9a9a9a'], 0.2, 0.5, 2.2)
    }, { srgb: false, repeat: true })
  }
  // The entrance room: old painted plaster in that particular institutional
  // green, gone soft and bubbled where the carpet's own damp reaches it.
  const l7Room = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#7d8f80'; ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 26; i++) {
        const x = Math.random() * S, w = 20 + Math.random() * 90
        const g = ctx.createLinearGradient(x, 0, x + w, 0)
        const hi = Math.random() > 0.5
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(0.5, hi ? 'rgba(210,224,208,0.13)' : 'rgba(34,48,40,0.15)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(x, 0, w, S)
      }
      speckle(ctx, S, 7000, ['#71836f', '#8b9c8a', '#63755f', '#98a894'], 0.06, 0.24, 2.2)
      // blistered paint and a scuffed dado line
      for (let i = 0; i < 140; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 0.8 + Math.random() * 3.4
        ctx.fillStyle = 'rgba(52,66,54,0.35)'
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
        ctx.fillStyle = 'rgba(206,220,204,0.22)'
        ctx.beginPath(); ctx.arc(x - 0.7, y - 0.7, r * 0.6, 0, 7); ctx.fill()
      }
      ctx.fillStyle = 'rgba(48,62,50,0.4)'; ctx.fillRect(0, S * 0.72, S, 5)
      ctx.fillStyle = 'rgba(214,226,210,0.16)'; ctx.fillRect(0, S * 0.72 + 5, S, 2)
      dampBlotches(ctx, S, 7, 'rgba(38,52,42,1)', 0.3)
      dampBlotches(ctx, S, 3, 'rgba(168,184,164,1)', 0.14)
    }, { repeat: true })
  }
  // Marine snow / bubbles: one soft round mote, used as a Points sprite.
  const l7Mote = canvasTex(64, (ctx, S) => {
    ctx.clearRect(0, 0, S, S)
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.35, 'rgba(226,240,236,0.42)')
    g.addColorStop(1, 'rgba(200,224,220,0)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, 7); ctx.fill()
  })

  // ---------- Level 8: Level 8 "Cave Systems" ----------
  // Karst limestone walls: dark, wet, bedded rock with calcite flowstone and
  // the pale mineral bloom where water has run down it for a long time. The
  // vertex colour of the cave mesh (darker at the floor, cooler in the
  // vault) does the rest of the grading.
  const l8Rock = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#5d6259'; ctx.fillRect(0, 0, S, S)
      // tilted bedding planes — the phreatic tubes cut across them
      for (let y = -S; y < S * 2; y += 34 + Math.random() * 26) {
        const t = 0.8 + Math.random() * 0.4
        ctx.save(); ctx.translate(0, y); ctx.rotate(-0.12)
        ctx.fillStyle = `rgba(${104 * t | 0},${109 * t | 0},${100 * t | 0},0.9)`
        ctx.beginPath(); ctx.moveTo(-40, 0)
        for (let x = -40; x <= S + 40; x += 48) ctx.lineTo(x, Math.sin(x * 0.013 + y) * 7 + (Math.random() - 0.5) * 4)
        ctx.lineTo(S + 40, 18 + Math.random() * 22); ctx.lineTo(-40, 18 + Math.random() * 22)
        ctx.closePath(); ctx.fill()
        ctx.strokeStyle = 'rgba(20,24,22,0.55)'; ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(S + 40, 4); ctx.stroke()
        ctx.restore()
      }
      // pitting, broken shell, calcite veins
      speckle(ctx, S, 15000, ['#4a504a', '#737a70', '#3a403c', '#878e84', '#565c54'], 0.1, 0.4, 3.0)
      ctx.strokeStyle = 'rgba(214,222,212,0.24)'; ctx.lineWidth = 1.6
      for (let i = 0; i < 12; i++) {
        let x = Math.random() * S, y = Math.random() * S
        ctx.beginPath(); ctx.moveTo(x, y)
        for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 26; y += (Math.random() - 0.3) * 30; ctx.lineTo(x, y) }
        ctx.stroke()
      }
      // mineral bloom / wet streaks running down the wall
      for (let i = 0; i < 18; i++) {
        const x = Math.random() * S, len = 60 + Math.random() * 190, y = Math.random() * S
        const g = ctx.createLinearGradient(0, y, 0, y + len)
        g.addColorStop(0, 'rgba(176,190,176,0.26)'); g.addColorStop(1, 'rgba(176,190,176,0)')
        ctx.fillStyle = g; ctx.fillRect(x, y, 2 + Math.random() * 6, len)
      }
      dampBlotches(ctx, S, 10, 'rgba(20,30,26,1)', 0.42)
      dampBlotches(ctx, S, 5, 'rgba(84,102,90,1)', 0.16)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let y = 0; y < S; y += 12 + Math.random() * 16) {
        ctx.fillStyle = Math.random() > 0.5 ? '#6a6a6a' : '#959595'
        ctx.fillRect(0, y, S, 3 + Math.random() * 6)
      }
      speckle(ctx, S, 7000, ['#585858', '#a6a6a6', '#3c3c3c'], 0.25, 0.6, 2.8)
    }, { srgb: false, repeat: true })
  }
  // The floor: wet silt and loose gravel, with the pale trodden strip of the
  // 9th Road worn down the middle of it (the mesh tints that in by vertex).
  const l8Silt = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#474a41'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 16000, ['#343830', '#585c50', '#3e4238', '#686c5e', '#2f332b'], 0.12, 0.5, 3.2)
      for (let i = 0; i < 420; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 1 + Math.random() * 5
        ctx.fillStyle = `rgba(${70 + Math.random() * 30 | 0},${74 + Math.random() * 28 | 0},${66 + Math.random() * 24 | 0},0.55)`
        ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.55 + Math.random() * 0.5), Math.random() * 3, 0, 7); ctx.fill()
        ctx.fillStyle = 'rgba(10,12,10,0.35)'
        ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.35, r * 0.9, r * 0.5, 0, 0, 7); ctx.fill()
      }
      dampBlotches(ctx, S, 8, 'rgba(16,22,18,1)', 0.4)
      dampBlotches(ctx, S, 4, 'rgba(96,110,96,1)', 0.14)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 9000, ['#5a5a5a', '#b0b0b0', '#404040'], 0.3, 0.7, 4.5)
    }, { srgb: false, repeat: true })
  }

  // Level 12 — near-white painted plaster, washed-out floorboards, ceiling
  // tiles and the blown-out void floor of the abyss. Two accents only: black
  // (the hole, the door crack grime) and dull brass (the lever handles).
  const l12Wall = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#f2f1ee'; ctx.fillRect(0, 0, S, S)
      // plaster mottling — very soft cool/warm passes
      for (let i = 0; i < 26; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 40 + Math.random() * 130
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        const warm = Math.random() > 0.5
        g.addColorStop(0, warm ? 'rgba(226,222,214,0.5)' : 'rgba(214,216,220,0.5)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
      }
      // roller bands from repainting
      for (let i = 0; i < 14; i++) {
        const y = Math.random() * S, h = 8 + Math.random() * 26
        ctx.fillStyle = 'rgba(232,230,226,0.35)'; ctx.fillRect(0, y, S, h)
      }
      speckle(ctx, S, 5200, ['#e6e4e0', '#faf9f7', '#dcdad6', '#efede9'], 0.1, 0.28, 2.2)
      // faint grime ghost along the skirting line (bottom of the tile)
      const g = ctx.createLinearGradient(0, S, 0, S - 46)
      g.addColorStop(0, 'rgba(60,58,54,0.32)'); g.addColorStop(1, 'rgba(60,58,54,0)')
      ctx.fillStyle = g; ctx.fillRect(0, S - 46, S, 46)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 6000, ['#6e6e6e', '#939393', '#5f5f5f'], 0.22, 0.5, 2.6)
      for (let i = 0; i < 30; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 3 + Math.random() * 9
        ctx.fillStyle = '#6a6a6a'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, 7); ctx.fill()
      }
    }, { srgb: false, repeat: true })
  }
  const l12Floor = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#e8e5de'; ctx.fillRect(0, 0, S, S)
      const plank = S / 6
      for (let p = 0; p < 6; p++) {
        const y = p * plank
        ctx.fillStyle = ['#e8e5de', '#dedbd3', '#efede7', '#d5d2ca'][p % 4]
        ctx.fillRect(0, y, S, plank)
        // plank grain
        for (let i = 0; i < 26; i++) {
          const gy = y + Math.random() * plank
          ctx.strokeStyle = `rgba(120,116,108,${0.08 + Math.random() * 0.14})`
          ctx.lineWidth = 0.8 + Math.random() * 1.4
          ctx.beginPath(); ctx.moveTo(0, gy)
          for (let x = 0; x <= S; x += 32) ctx.lineTo(x, gy + Math.sin(x * 0.02 + p * 9 + i) * 2.2)
          ctx.stroke()
        }
        // board butt joints
        const jx = Math.random() * S
        ctx.fillStyle = 'rgba(70,68,62,0.5)'; ctx.fillRect(jx, y, 2.4, plank)
        ctx.fillStyle = 'rgba(70,68,62,0.34)'; ctx.fillRect(0, y, S, 1.6)
      }
      // white paint wear
      speckle(ctx, S, 4200, ['#cfccc4', '#f4f2ee', '#bfbcb4'], 0.09, 0.3, 2.0)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      const plank = S / 6
      for (let p = 0; p < 6; p++) {
        ctx.fillStyle = p % 2 ? '#767676' : '#8a8a8a'; ctx.fillRect(0, p * plank, S, plank)
        ctx.fillStyle = '#565656'; ctx.fillRect(0, p * plank, S, 1.5)
      }
      speckle(ctx, S, 3500, ['#686868', '#a0a0a0'], 0.3, 0.6, 2.4)
    }, { srgb: false, repeat: true })
  }
  const l12Ceil = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#f6f6f4'; ctx.fillRect(0, 0, S, S)
      // acoustic ceiling tiles in a 2 × 2 grid per tile
      const half = S / 2
      for (const [tx, ty] of [[0, 0], [half, 0], [0, half], [half, half]]) {
        ctx.fillStyle = '#f6f6f4'; ctx.fillRect(tx, ty, half, half)
        for (let i = 0; i < 420; i++) {
          const x = tx + Math.random() * half, y = ty + Math.random() * half
          ctx.fillStyle = `rgba(190,190,188,${0.25 + Math.random() * 0.3})`
          ctx.fillRect(x, y, 1.6, 1.6)
        }
        ctx.strokeStyle = 'rgba(140,140,138,0.65)'; ctx.lineWidth = 2.2
        ctx.strokeRect(tx + 1, ty + 1, half - 2, half - 2)
      }
      speckle(ctx, S, 1500, ['#e2e2e0', '#ffffff'], 0.08, 0.2, 1.6)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#6f6f6f' : '#909090'
        ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2)
      }
      const half = S / 2
      ctx.strokeStyle = '#4f4f4f'; ctx.lineWidth = 3
      ctx.strokeRect(0, 0, half, half); ctx.strokeRect(half, 0, half, half)
      ctx.strokeRect(0, half, half, half); ctx.strokeRect(half, half, half, half)
    }, { srgb: false, repeat: true })
  }
  const l12Abyss = {
    map: canvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#eceae6'; ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 20; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 60 + Math.random() * 150
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, Math.random() > 0.5 ? 'rgba(226,224,219,0.45)' : 'rgba(248,247,244,0.45)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S)
      }
      speckle(ctx, S, 6000, ['#dedbd6', '#f4f2ef', '#d2cfc9'], 0.09, 0.26, 2.4)
    }, { repeat: true }),
    bump: canvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 5000, ['#707070', '#8f8f8f'], 0.2, 0.45, 2.6)
    }, { srgb: false, repeat: true })
  }

  return {
    l7Rock, l7Ceil, l7Room, l7Mote,
    l8Rock, l8Silt,
    l12Wall, l12Floor, l12Ceil, l12Abyss,
    cropSprig, wildGrass, fieldSoil, fieldGrass, lakeWater, fieldSigns,
    wall, manila, red, carpetMap, carpetBump, carpetRough, ceilMap, ceilBump, wood, paper, stain, ripple,
    concrete, concreteFloorMap, concreteFloorBump, rust, crate, exitSign, dials, cloth,
    utilWall, utilBrick, stationBrick, purpur, officeWall, officeCarpet, cubicleFabric, utilFloor, paintMetal, glowSpot, signs, floorMarks,
    hotelWall, hotelWallGreen, hotelWallBlue, hotelWood, hotelMarble, hotelCarpet, boilerWall,
    highwayAsphalt, highwayWall,
    siding, shingle, lawn, sidewalk, streetSigns, arrowSigns, mistSpot,
    l6Wall, l6Floor, l6Ceil, l6Steel
  }
}

// ---------- Level 11: the city ----------
// Facade tiles are exactly ONE STOREY tall (3.2 m per tile, ~3.2 m wide), drawn
// neutral grey so the building's vertex colour does the palette work; lit
// windows live on a separate emissive canvas so the tint never dims them.

function facadeSet(draw, drawBump, drawEmit) {
  return {
    map: canvasTex(512, draw, { repeat: true }),
    bump: canvasTex(256, drawBump, { srgb: false, repeat: true }),
    emit: canvasTex(256, drawEmit, { repeat: true })
  }
}

export function makeCityTextures() {
  // --- curtain-wall glass: 3 window bays per storey, spandrel slab line ---
  const glass = facadeSet(
    (ctx, S) => {
      ctx.fillStyle = '#a9b0b6'; ctx.fillRect(0, 0, S, S) // neutral spandrel
      const y0 = S * 0.2, y1 = S * 0.84, bay = S / 3
      for (let b = 0; b < 3; b++) {
        const x0 = b * bay
        ctx.fillStyle = '#59636d'; ctx.fillRect(x0 + 5, y0, bay - 10, y1 - y0)
        const g = ctx.createLinearGradient(0, y0, 0, y1)
        g.addColorStop(0, 'rgba(214,226,235,0.36)'); g.addColorStop(0.45, 'rgba(122,136,148,0.1)')
        g.addColorStop(1, 'rgba(28,34,40,0.24)')
        ctx.fillStyle = g; ctx.fillRect(x0 + 5, y0, bay - 10, y1 - y0)
      }
      ctx.fillStyle = '#7e868d'
      for (let b = 0; b <= 3; b++) ctx.fillRect(b * bay - 3, y0 - 6, 6, y1 - y0 + 12)
      ctx.fillStyle = '#8b9298'; ctx.fillRect(0, y1, S, S - y1)
      ctx.fillStyle = 'rgba(40,46,52,0.5)'; ctx.fillRect(0, y1 - 3, S, 3)
      for (let i = 0; i < 5; i++) {
        const x = Math.random() * S
        ctx.fillStyle = 'rgba(46,52,58,0.12)'
        ctx.fillRect(x, y0, 2 + Math.random() * 4, y1 - y0)
      }
      speckle(ctx, S, 900, ['#00000018', '#ffffff18'], 0.03, 0.08)
    },
    (ctx, S) => {
      ctx.fillStyle = '#6a6a6a'; ctx.fillRect(0, 0, S, S)
      const y0 = S * 0.2, y1 = S * 0.84, bay = S / 3
      ctx.fillStyle = '#c8c8c8'
      for (let b = 0; b <= 3; b++) ctx.fillRect(b * bay - 2, y0, 4, y1 - y0)
      ctx.fillStyle = '#484848'; ctx.fillRect(0, y0, S, y1 - y0)
      ctx.fillStyle = '#d0d0d0'; ctx.fillRect(0, y1, S, S - y1)
    },
    (ctx, S) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S)
      const y0 = S * 0.2, y1 = S * 0.84, bay = S / 3
      for (let b = 0; b < 3; b++) {
        if (Math.random() > 0.16) continue
        ctx.fillStyle = Math.random() < 0.5 ? '#ffd9a4' : '#e8f0f4'
        ctx.globalAlpha = 0.9
        ctx.fillRect(b * bay + 6, y0 + 4, bay - 12, y1 - y0 - 8)
        ctx.globalAlpha = 1
      }
    }
  )

  // --- brick: ~14 courses, one sashed window per tile, sill + lintel ---
  const brick = facadeSet(
    (ctx, S) => {
      ctx.fillStyle = '#b0a494'; ctx.fillRect(0, 0, S, S)
      const rows = 14
      for (let r = 0; r < rows; r++) {
        const y = r * (S / rows)
        const bh = S / rows - 2
        for (let x = (r % 2) * 24 - 24; x < S; x += 48) {
          const v = (Math.random() * 16 - 8) | 0
          ctx.fillStyle = `rgb(${178 + v},${158 + v},${140 + v})`
          ctx.fillRect(x, y, 46, bh)
        }
      }
      const wx = 152, wy = 110, ww = 208, wh = 268
      ctx.fillStyle = '#8d8578'; ctx.fillRect(wx - 12, wy - 12, ww + 24, wh + 24)
      ctx.fillStyle = '#454e56'; ctx.fillRect(wx, wy, ww, wh)
      ctx.fillStyle = '#d8d2c4'
      ctx.fillRect(wx + ww / 2 - 5, wy, 10, wh); ctx.fillRect(wx, wy + wh / 2 - 5, ww, 10)
      ctx.fillStyle = '#cfc8ba'; ctx.fillRect(wx - 16, wy + wh, ww + 32, 18)
      ctx.fillStyle = '#c2bbae'; ctx.fillRect(wx - 12, wy - 26, ww + 24, 16)
      for (let i = 0; i < 6; i++) {
        const x = wx + Math.random() * ww
        ctx.fillStyle = 'rgba(50,44,36,0.16)'
        ctx.fillRect(x, wy + wh + 18, 3 + Math.random() * 5, 30 + Math.random() * 60)
      }
      speckle(ctx, S, 1200, ['#00000014', '#ffffff12'], 0.04, 0.1)
    },
    (ctx, S) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S)
      for (let r = 0; r < 14; r++) {
        ctx.fillStyle = '#5c5c5c'; ctx.fillRect(0, r * (S / 14), S, 2)
      }
      ctx.fillStyle = '#383838'; ctx.fillRect(140, 98, 232, 292)
      ctx.fillStyle = '#b8b8b8'; ctx.fillRect(136, 378, 240, 10)
    },
    (ctx, S) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S)
      if (Math.random() < 0.34) {
        ctx.fillStyle = Math.random() < 0.55 ? '#ffce96' : '#dfe8ee'
        ctx.globalAlpha = 0.9
        ctx.fillRect(76, 55, 104, 134)
        ctx.globalAlpha = 1
      }
    }
  )

  // --- concrete panels + ribbon window, damp stains ---
  const concrete = facadeSet(
    (ctx, S) => {
      ctx.fillStyle = '#a8abab'; ctx.fillRect(0, 0, S, S)
      const ry0 = S * 0.3, ry1 = S * 0.58
      ctx.fillStyle = '#4a525a'; ctx.fillRect(0, ry0, S, ry1 - ry0)
      const g = ctx.createLinearGradient(0, ry0, 0, ry1)
      g.addColorStop(0, 'rgba(200,214,224,0.3)'); g.addColorStop(1, 'rgba(24,30,36,0.26)')
      ctx.fillStyle = g; ctx.fillRect(0, ry0, S, ry1 - ry0)
      ctx.fillStyle = '#7a8087'
      for (let x = 0; x <= S; x += 128) ctx.fillRect(x - 2, ry0, 4, ry1 - ry0)
      ctx.fillStyle = '#93969a'; ctx.fillRect(0, S * 0.92, S, S * 0.08)
      ctx.fillStyle = 'rgba(38,42,46,0.45)'; ctx.fillRect(0, S * 0.92 - 2, S, 3)
      for (const x of [0, 256]) {
        ctx.fillStyle = 'rgba(60,64,68,0.4)'; ctx.fillRect(x - 2, 0, 4, S)
      }
      dampBlotches(ctx, S, 8, 'rgba(64,68,60,1)', 0.26)
      speckle(ctx, S, 2600, ['#00000016', '#ffffff14'], 0.03, 0.09)
    },
    (ctx, S) => {
      ctx.fillStyle = '#787878'; ctx.fillRect(0, 0, S, S)
      ctx.fillStyle = '#4c4c4c'; ctx.fillRect(0, S * 0.3, S, S * 0.28)
      for (const x of [0, 128, 256, 384, 512]) {
        ctx.fillStyle = '#b0b0b0'; ctx.fillRect(x - 2, S * 0.3, 4, S * 0.28)
      }
      ctx.fillStyle = '#505050'; ctx.fillRect(0, 0, 3, S); ctx.fillRect(255, 0, 6, S)
      ctx.fillStyle = '#c4c4c4'; ctx.fillRect(0, S * 0.92, S, S * 0.08)
    },
    (ctx, S) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S)
      const seg = 128
      for (let k = 0; k < 4; k++) {
        if (Math.random() > 0.2) continue
        ctx.fillStyle = Math.random() < 0.5 ? '#ffd9a4' : '#dfe8ee'
        ctx.globalAlpha = 0.88
        ctx.fillRect(k * seg + 4, S * 0.3 + 3, seg - 8, S * 0.28 - 6)
        ctx.globalAlpha = 1
      }
    }
  )

  // --- painted stucco: punched 4-pane window, cracks, stains ---
  const stucco = facadeSet(
    (ctx, S) => {
      ctx.fillStyle = '#b5b0a5'; ctx.fillRect(0, 0, S, S)
      dampBlotches(ctx, S, 6, 'rgba(120,116,104,1)', 0.14)
      const wx = 172, wy = 118, ww = 168, wh = 252
      ctx.fillStyle = '#e2dccb'; ctx.fillRect(wx - 14, wy - 14, ww + 28, wh + 28)
      ctx.fillStyle = '#414a52'; ctx.fillRect(wx, wy, ww, wh)
      ctx.fillStyle = '#d8d2c4'
      ctx.fillRect(wx + ww / 2 - 4, wy, 8, wh); ctx.fillRect(wx, wy + wh / 2 - 4, ww, 8)
      ctx.fillStyle = '#cfc8ba'; ctx.fillRect(wx - 20, wy + wh, ww + 40, 16)
      ctx.fillStyle = 'rgba(40,38,32,0.2)'; ctx.fillRect(wx - 20, wy + wh + 16, ww + 40, 8)
      ctx.strokeStyle = 'rgba(52,48,40,0.35)'; ctx.lineWidth = 1.2
      for (let i = 0; i < 7; i++) {
        ctx.beginPath()
        let x = Math.random() * S, y = Math.random() * S
        ctx.moveTo(x, y)
        for (let k = 0; k < 4; k++) { x += Math.random() * 60 - 30; y += Math.random() * 60 - 30; ctx.lineTo(x, y) }
        ctx.stroke()
      }
      speckle(ctx, S, 1600, ['#00000012', '#ffffff12'], 0.03, 0.08)
    },
    (ctx, S) => {
      ctx.fillStyle = '#828282'; ctx.fillRect(0, 0, S, S)
      speckle(ctx, S, 2400, ['#6e6e6e', '#909090'], 0.1, 0.25)
      ctx.fillStyle = '#404040'; ctx.fillRect(158, 104, 196, 280)
      ctx.fillStyle = '#c8c8c8'; ctx.fillRect(152, 370, 208, 10)
    },
    (ctx, S) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S)
      if (Math.random() < 0.3) {
        ctx.fillStyle = Math.random() < 0.55 ? '#ffce96' : '#dfe8ee'
        ctx.globalAlpha = 0.9
        ctx.fillRect(86, 59, 84, 126)
        ctx.globalAlpha = 1
      }
    }
  )

  // --- asphalt: cracked, patched, oil-stained ---
  const asphalt = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#3c4045'; ctx.fillRect(0, 0, S, S)
    speckle(ctx, S, 9000, ['#2c3034', '#464b50', '#34383c'], 0.14, 0.4, 2.2)
    ctx.strokeStyle = 'rgba(18,20,22,0.5)'; ctx.lineWidth = 1.6
    for (let i = 0; i < 16; i++) {
      ctx.beginPath()
      let x = Math.random() * S, y = Math.random() * S
      ctx.moveTo(x, y)
      for (let k = 0; k < 5; k++) { x += Math.random() * 90 - 45; y += Math.random() * 90 - 45; ctx.lineTo(x, y) }
      ctx.stroke()
    }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(${52 + Math.random() * 10 | 0},${56 + Math.random() * 10 | 0},${60 + Math.random() * 10 | 0},0.5)`
      ctx.fillRect(Math.random() * S, Math.random() * S, 60 + Math.random() * 120, 24 + Math.random() * 60)
    }
    dampBlotches(ctx, S, 6, 'rgba(20,22,26,1)', 0.3)
  }, { repeat: true })

  // --- pavement: 0.8 m slab grid with joints and stained slabs ---
  const pavement = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#9da0a2'; ctx.fillRect(0, 0, S, S)
    for (let y = 0; y < S; y += 128) {
      for (let x = 0; x < S; x += 128) {
        const v = (Math.random() * 14 - 7) | 0
        ctx.fillStyle = `rgb(${157 + v},${160 + v},${162 + v})`
        ctx.fillRect(x, y, 128, 128)
      }
    }
    ctx.fillStyle = '#76797c'
    for (let k = 0; k <= S; k += 128) { ctx.fillRect(k - 2, 0, 4, S); ctx.fillRect(0, k - 2, S, 4) }
    speckle(ctx, S, 3400, ['#00000016', '#ffffff18', '#6f7275'], 0.08, 0.28)
    dampBlotches(ctx, S, 7, 'rgba(96,92,84,1)', 0.2)
  }, { repeat: true })

  // --- manhole cover: dark disc with a ring and radial ribs ---
  const manhole = canvasTex(128, (ctx, S) => {
    ctx.fillStyle = '#26292d'; ctx.fillRect(0, 0, S, S)
    ctx.strokeStyle = '#3a3e43'; ctx.lineWidth = 8
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.42, 0, 7); ctx.stroke()
    ctx.strokeStyle = '#1c1f22'; ctx.lineWidth = 4
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      ctx.beginPath(); ctx.moveTo(S / 2, S / 2)
      ctx.lineTo(S / 2 + Math.cos(a) * S * 0.4, S / 2 + Math.sin(a) * S * 0.4); ctx.stroke()
    }
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.14, 0, 7); ctx.stroke()
    speckle(ctx, S, 400, ['#00000040', '#43474c'], 0.1, 0.3)
  })

  // --- shop sign atlas: 2 × 4 cells (256 × 128 each), MeshBasic-lit ---
  const SHOPS = [
    ['CAFÉ', '#e8dfc8', '#1e4232'], ['LIQUOR', '#f2c14e', '#241c10'],
    ['DELI', '#d8402c', '#efe4d0'], ['MARKET', '#f0f0ea', '#23486e'],
    ['PHARMACY', '#4ade8a', '#10241c'], ['HARDWARE', '#e8b84a', '#2a2010'],
    ['LAUNDRY 24H', '#d8e6f2', '#1c3038'], ['BODEGA', '#f2e8d8', '#4a2418']
  ]
  const shopSigns = canvasTex(512, (ctx, S) => {
    ctx.fillStyle = '#14171b'; ctx.fillRect(0, 0, S, S)
    SHOPS.forEach(([name, ink, bg], i) => {
      const cx = (i % 2) * 256, cy = ((i / 2) | 0) * 128
      ctx.fillStyle = bg; ctx.fillRect(cx + 6, cy + 6, 244, 116)
      ctx.strokeStyle = ink; ctx.lineWidth = 5
      ctx.strokeRect(cx + 16, cy + 16, 224, 96)
      ctx.fillStyle = ink
      ctx.font = 'bold 44px Arial, sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(name, cx + 128, cy + 66)
    })
  })

  // --- billboard ad atlas: 2 × 2 cells (512 × 256 each) ---
  const billAds = canvasTex(1024, (ctx, S) => {
    const cell = (i, draw) => {
      const cx = (i % 2) * 512, cy = ((i / 2) | 0) * 256
      ctx.save(); ctx.translate(cx, cy); draw(); ctx.restore()
    }
    cell(0, () => {
      ctx.fillStyle = '#ece5d2'; ctx.fillRect(0, 0, 512, 256)
      ctx.fillStyle = '#23486e'
      ctx.font = 'bold 92px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.fillText('ALMOND', 256, 112)
      ctx.fillText('WATER', 256, 208)
      ctx.fillStyle = '#8c6f2f'; ctx.fillRect(40, 118, 432, 8)
      ctx.font = '26px Georgia, serif'
      ctx.fillStyle = '#6a5a2f'
      ctx.fillText('it is still in the stores', 256, 146)
    })
    cell(1, () => {
      ctx.fillStyle = '#d8622c'; ctx.fillRect(0, 0, 512, 256)
      ctx.fillStyle = '#f4efe2'
      ctx.font = 'bold 108px Arial Black, Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('MEGAHILL', 256, 150)
      ctx.font = 'bold 34px Arial, sans-serif'
      ctx.fillText('MALL — EXIT 9', 256, 210)
    })
    cell(2, () => {
      ctx.fillStyle = '#2c4a6b'; ctx.fillRect(0, 0, 512, 256)
      ctx.fillStyle = '#dfe8f0'
      ctx.font = 'bold 64px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('CITY AQUARIUM', 256, 116)
      ctx.font = '32px Arial, sans-serif'
      ctx.fillText('two blocks from anywhere', 256, 178)
    })
    cell(3, () => {
      ctx.fillStyle = '#23262b'; ctx.fillRect(0, 0, 512, 256)
      ctx.fillStyle = '#c9c4b4'
      ctx.font = 'bold 58px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('LOST?', 256, 108)
      ctx.fillText('KEEP WALKING.', 256, 186)
    })
  })

  return { facade: { glass, brick, concrete, stucco }, asphalt, pavement, manhole, shopSigns, billAds }
}
