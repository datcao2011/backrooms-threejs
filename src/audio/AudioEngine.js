// Fully procedural Web Audio: 60 Hz fluorescent hum (+harmonics) that
// swells near flickering fixtures and in random buzz spikes, damp-carpet
// footsteps, a low ambient drone, and hallucinated whispers/scratching
// behind the walls (Level 0's "unconfirmed" auditory anomalies). Level 1
// adds machinery and pipe clangs; Level 2 steam, doors, breakers and things
// with too many hands.

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.enabled = false
    this.master = null
    this.humGain = null
    this.humOsc = []
    this.noiseBuf = null
    this.spike = 0
    this.spikeTimer = 4 + Math.random() * 8
    this.heartTimer = 0
    this.ambience = 'level0'
    this.humBase = 0.028
    this.rumbleGain = null
    this.droneOsc = null
    this.whirrGain = null
    this.whirrBase = 0
    this.hushT = 0 // seconds of Liquid Silence left
    this.userVolume = 0.9 // master volume set from the SETTINGS modal
  }

  // Master volume (0..1) — wired to the SETTINGS slider. The graph already
  // funnels everything through `this.master`, so this one gain rules it all.
  setMasterVolume(v) {
    this.userVolume = Math.max(0, Math.min(1, Number(v) || 0))
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.userVolume, this.ctx.currentTime, 0.05)
    }
  }

  // Level moods: Level 0 is all fluorescent buzz; Level 1 trades it for
  // distant machinery, deeper drones and the occasional pipe clang; Level 2
  // is inside the machine: "quiet, distant, and sometimes faulty whirring".
  setAmbience(name) {
    this.ambience = name
    if (!this.enabled) return
    const t = this.ctx.currentTime
    const mood = {
      level1: { hum: 0.014, drone: 44, rumble: 0.05, whirr: 0 },
      level2: { hum: 0.011, drone: 38, rumble: 0.085, whirr: 0.02 },
      level3: { hum: 0.009, drone: 36, rumble: 0.065, whirr: 0.034 },
      level4: { hum: 0.016, drone: 50, rumble: 0.02, whirr: 0.012 },
      // the hotel: buzzing electric lamps, a low warm room-tone, and the
      // boiler-room machinery breathing somewhere below the jazz
      level5: { hum: 0.02, drone: 48, rumble: 0.03, whirr: 0.016 },
      // the highway: no mains hum worth the name, mostly wind and a low
      // engine-frequency drone under everything
      level69: { hum: 0.004, drone: 29, rumble: 0.115, whirr: 0.005 },
      // the suburb: no mains gave this street power. Night air, a distant road,
      // and a drone low enough that you feel it more than hear it
      level9: { hum: 0.002, drone: 26, rumble: 0.075, whirr: 0.003 },
      // the pasture: no mains at all. Wind in the crop, a low bed under it, and
      // nothing else — the quietest level in the game by design
      level10: { hum: 0.001, drone: 33, rumble: 0.06, whirr: 0.002 },
      // Lights Out: a soundproof room. No mains, no hum, barely a room tone —
      // only water, breath and your own boots are left
      level6: { hum: 0.0004, drone: 22, rumble: 0.006, whirr: 0 },
      // the ocean: no mains at all, a deep water rumble, and the swell in and
      // out underneath everything (main.js feeds the wash with waves())
      level7: { hum: 0.0005, drone: 31, rumble: 0.15, whirr: 0.001 },
      // the caves: no mains, a low stone drone, and a cold rumble underfoot
      level8: { hum: 0.001, drone: 24, rumble: 0.1, whirr: 0.002 },
      // the white room: a dead-bright room tone — present, but surgical
      level12: { hum: 0.012, drone: 52, rumble: 0.004, whirr: 0 }
    }[name] || { hum: 0.028, drone: 54, rumble: 0.008, whirr: 0 }
    this.humBase = mood.hum
    this.whirrBase = mood.whirr
    if (this.droneOsc) this.droneOsc.frequency.setTargetAtTime(mood.drone, t, 0.6)
    if (this.rumbleGain) this.rumbleGain.gain.setTargetAtTime(mood.rumble, t, 0.8)
    if (this.whirrGain) this.whirrGain.gain.setTargetAtTime(mood.whirr, t, 0.8)
    if (this.roomToneGain) this.roomToneGain.gain.setTargetAtTime(name === 'level6' ? 0.0012 : 0.012, t, 0.5)
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = this.ctx = new AC()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18; comp.ratio.value = 6
    comp.connect(ctx.destination)
    this.master = ctx.createGain(); this.master.gain.value = this.userVolume
    // everything passes one lowpass so Liquid Silence can close over it
    this.hushFilter = ctx.createBiquadFilter(); this.hushFilter.type = 'lowpass'
    this.hushFilter.frequency.value = 20000; this.hushFilter.Q.value = 0.3
    this.hushGain = ctx.createGain()
    // …and one more lowpass after the hush, opened only when the camera is
    // under water on Level 7 (setUnderwater), so the ocean muffles the world
    this.waterFilter = ctx.createBiquadFilter()
    this.waterFilter.type = 'lowpass'
    this.waterFilter.frequency.value = 20000
    this.waterFilter.Q.value = 0.6
    this.master.connect(this.hushFilter); this.hushFilter.connect(this.hushGain)
    this.hushGain.connect(this.waterFilter); this.waterFilter.connect(comp)

    // shared noise buffer (2s white)
    const len = ctx.sampleRate * 2
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noiseBuf.getChannelData(0)
    let brown = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      brown = (brown + 0.02 * w) / 1.02
      d[i] = (w * 0.6 + brown * 3.2) * 0.5
    }

    // ---- fluorescent hum: 60Hz saw + 120 + 240 partials ----
    const humFilter = ctx.createBiquadFilter()
    humFilter.type = 'lowpass'; humFilter.frequency.value = 520; humFilter.Q.value = 0.6
    this.humFilter = humFilter
    this.humGain = ctx.createGain(); this.humGain.gain.value = 0.0
    humFilter.connect(this.humGain); this.humGain.connect(this.master)
    const mk = (type, freq, g) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq
      const og = ctx.createGain(); og.gain.value = g
      o.connect(og); og.connect(humFilter); o.start()
      return o
    }
    this.humOsc.push(mk('sawtooth', 60, 0.55))
    this.humOsc.push(mk('sine', 120, 0.5))
    this.humOsc.push(mk('square', 240, 0.12))
    this.humOsc.push(mk('sine', 60.7, 0.25)) // beating against mains = alive

    // ---- ambient drone + room tone ----
    const drone = ctx.createGain(); drone.gain.value = 0.016
    const dOsc = ctx.createOscillator(); dOsc.type = 'sine'; dOsc.frequency.value = 54
    dOsc.connect(drone); drone.connect(this.master); dOsc.start()
    this.droneOsc = dOsc
    this.roomToneGain = ctx.createGain(); this.roomToneGain.gain.value = 0.012
    const rt = ctx.createBufferSource(); rt.buffer = this.noiseBuf; rt.loop = true
    const rtF = ctx.createBiquadFilter(); rtF.type = 'lowpass'; rtF.frequency.value = 320
    rt.connect(rtF); rtF.connect(this.roomToneGain); this.roomToneGain.connect(this.master); rt.start()

    // ---- machinery rumble (Level 1: distant machines breathing) ----
    this.rumbleGain = ctx.createGain(); this.rumbleGain.gain.value = 0.008
    const rm = ctx.createBufferSource(); rm.buffer = this.noiseBuf; rm.loop = true
    const rmF = ctx.createBiquadFilter(); rmF.type = 'lowpass'; rmF.frequency.value = 85
    const rmLfo = ctx.createOscillator(); rmLfo.frequency.value = 0.13
    const rmLfoG = ctx.createGain(); rmLfoG.gain.value = 22
    rmLfo.connect(rmLfoG); rmLfoG.connect(rmF.frequency); rmLfo.start()
    rm.connect(rmF); rmF.connect(this.rumbleGain); this.rumbleGain.connect(this.master); rm.start()

    // ---- machine whirr (Level 2): an uneven motor somewhere down the hall ----
    this.whirrGain = ctx.createGain(); this.whirrGain.gain.value = 0
    const whF = ctx.createBiquadFilter(); whF.type = 'bandpass'; whF.frequency.value = 310; whF.Q.value = 1.1
    for (const [type, freq, g] of [['sawtooth', 97, 0.4], ['triangle', 146.5, 0.5], ['sine', 293, 0.25]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq
      const wob = ctx.createOscillator(); wob.frequency.value = 0.21 + freq * 0.0011
      const wobG = ctx.createGain(); wobG.gain.value = freq * 0.018
      wob.connect(wobG); wobG.connect(o.frequency); wob.start()
      const og = ctx.createGain(); og.gain.value = g
      o.connect(og); og.connect(whF); o.start()
    }
    const trem = ctx.createOscillator(); trem.frequency.value = 6.3
    const tremG = ctx.createGain(); tremG.gain.value = 0.25
    const whAm = ctx.createGain(); whAm.gain.value = 0.75
    trem.connect(tremG); tremG.connect(whAm.gain); trem.start()
    whF.connect(whAm); whAm.connect(this.whirrGain); this.whirrGain.connect(this.master)

    this.enabled = true
    this.setAmbience(this.ambience)
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }

  noiseSrc(rate = 1) {
    const s = this.ctx.createBufferSource()
    s.buffer = this.noiseBuf
    s.playbackRate.value = rate
    s.start(0, Math.random() * 1.5)
    return s
  }

  // main per-frame spatial update: nearest flickering fixture distance,
  // manila-room calm, random buzz spikes (wikidot: volume fluctuates
  // severely and randomly; spikes can damage hearing — keep moving).
  // On Level 1, `flickerActive` chokes the hum to almost nothing.
  // `machinery` (0..1) is how close running machines are (Level 2).
  update(dt, { flickerDist = 999, inManila = false, sanity = 100, time = 0, flickerActive = false, machinery = 0 } = {}) {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    if (this.hushT > 0) {
      this.hushT -= dt
      if (this.hushT <= 0) {
        this.hushFilter.frequency.setTargetAtTime(20000, t, 0.5)
        this.hushGain.gain.setTargetAtTime(1, t, 0.5)
      }
    }
    if (this.whirrBase) this.whirrGain.gain.setTargetAtTime(this.whirrBase * (0.5 + machinery * 2.6) * (flickerActive ? 0.3 : 1), t, 0.3)
    this.spikeTimer -= dt
    if (this.spikeTimer <= 0) {
      this.spike = 0.5 + Math.random() * 1.3
      this.spikeTimer = 14 + Math.random() * 35
    }
    this.spike = Math.max(0, this.spike - dt * 0.25)
    const prox = Math.exp(-flickerDist / 7)
    let hum = this.humBase + prox * 0.10 + this.spike * 0.13
    hum *= (0.9 + 0.1 * Math.sin(time * 23))
    if (inManila) hum *= 0.32
    if (flickerActive) hum *= 0.12
    this.humGain.gain.setTargetAtTime(hum, t, 0.08)
    // pitch sag during spikes — mains strain
    const sag = 1 - this.spike * 0.03
    this.humOsc.forEach((o, i) => {
      const base = [60, 120, 240, 60.7][i]
      o.frequency.setTargetAtTime(base * sag, t, 0.2)
    })
    this.roomToneGain.gain.setTargetAtTime(inManila ? 0.007 : 0.012, t, 0.4)
    // heartbeat at low sanity
    if (sanity < 28) {
      this.heartTimer -= dt
      if (this.heartTimer <= 0) {
        this.heartTimer = 0.85 + (28 - sanity) * 0.004
        this.thump(0.5); setTimeout(() => this.thump(0.3), 180)
      }
    }
  }
  thump(v = 0.4) {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.type = 'sine'
    o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.16)
    const g = ctx.createGain()
    g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.22)
  }

  footstep(intensity, crouching, concrete = false) {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const src = this.noiseSrc(0.5 + Math.random() * 0.3)
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'
    f.frequency.value = concrete
      ? (crouching ? 420 : 900 + Math.random() * 260)
      : (crouching ? 300 : 480 + Math.random() * 120)
    const g = ctx.createGain()
    const v = (crouching ? 0.10 : 0.16 + intensity * 0.14) * (concrete ? 0.9 : 1)
    g.gain.setValueAtTime(v, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + (concrete ? 0.09 : 0.13))
    src.connect(f); f.connect(g); g.connect(this.master)
    src.stop(t + 0.16)
    if (concrete) {
      // hard heel scuff
      const s2 = this.noiseSrc(1.4)
      const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 2000 + Math.random() * 700; f2.Q.value = 2.5
      const g2 = ctx.createGain()
      g2.gain.setValueAtTime(0.05 * (crouching ? 0.4 : 1), t + 0.005)
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.05)
      s2.connect(f2); f2.connect(g2); g2.connect(this.master); s2.stop(t + 0.07)
      return
    }
    // wet squelch tail
    if (!crouching && Math.random() < 0.4) {
      const s2 = this.noiseSrc(0.9)
      const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 900 + Math.random() * 600; f2.Q.value = 4
      const g2 = ctx.createGain()
      g2.gain.setValueAtTime(0.03, t + 0.02); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
      s2.connect(f2); f2.connect(g2); g2.connect(this.master); s2.stop(t + 0.14)
    }
  }

  // Level 1: a random impact somewhere in the ceiling pipes
  clang() {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (pan) { pan.pan.value = Math.random() * 1.8 - 0.9; pan.connect(this.master) }
    const out = pan || this.master
    const f0 = 180 + Math.random() * 320
    ;[[1, 0.10], [2.76, 0.05], [4.83, 0.03], [7.2, 0.015]].forEach(([mul, v]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * mul
      const g = ctx.createGain()
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9 + mul * 0.1)
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.2)
    })
    const s = this.noiseSrc(1.8)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300 + Math.random() * 900; f.Q.value = 5
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
    s.connect(f); f.connect(g); g.connect(out); s.stop(t + 0.13)
  }

  powerDown() { // the Flickering begins
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const s = this.noiseSrc(0.6)
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'
    f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(70, t + 1.1)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.20, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2)
    s.connect(f); f.connect(g); g.connect(this.master); s.stop(t + 1.25)
    this.humGain.gain.setTargetAtTime(0.0, t, 0.25)
  }

  powerUp() { // lights stagger back
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const s = this.noiseSrc(0.9)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.5
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.25)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9)
    s.connect(f); f.connect(g); g.connect(this.master); s.stop(t + 0.95)
    this.click(); setTimeout(() => this.click(), 90)
  }

  crateOpen() { // prying the lid off a supply crate
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    for (let i = 0; i < 2; i++) {
      const s = this.noiseSrc(0.7)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7
      const at = t + i * 0.22
      f.frequency.setValueAtTime(220 + Math.random() * 120, at)
      f.frequency.exponentialRampToValueAtTime(95, at + 0.3)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.15, at + 0.06)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.3)
      s.connect(f); f.connect(g); g.connect(this.master); s.stop(at + 0.34)
    }
    this.thump(0.35)
  }

  sting() { // something found you
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600
    f.connect(this.master)
    ;[620, 655, 310].forEach((fr, i) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.055 - i * 0.012, t + 0.12 + i * 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1)
      o.connect(g); g.connect(f); o.start(t); o.stop(t + 1.15)
    })
    this.thump(0.6)
  }

  click() { // flashlight switch
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 1900
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045)
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.05)
    const s = this.noiseSrc(1.6)
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2600
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.1, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.05)
    s.connect(f); f.connect(g2); g2.connect(this.master); s.stop(t + 0.06)
  }

  pickup() {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    ;[520, 780].forEach((fr, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t + i * 0.07)
      g.gain.exponentialRampToValueAtTime(0.09, t + i * 0.07 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.22)
      o.connect(g); g.connect(this.master); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.25)
    })
  }

  drink() { // glass clink + swallows
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const clink = ctx.createOscillator(); clink.type = 'sine'; clink.frequency.value = 2600 + Math.random() * 400
    const cg = ctx.createGain()
    cg.gain.setValueAtTime(0.14, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
    clink.connect(cg); cg.connect(this.master); clink.start(t); clink.stop(t + 0.32)
    for (let i = 0; i < 3; i++) {
      const s = this.noiseSrc(0.7)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6
      f.frequency.setValueAtTime(500 + i * 120, t + 0.15 + i * 0.22)
      f.frequency.exponentialRampToValueAtTime(300, t + 0.15 + i * 0.22 + 0.14)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t + 0.1 + i * 0.22)
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.18 + i * 0.22)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3 + i * 0.22)
      s.connect(f); f.connect(g); g.connect(this.master); s.stop(t + 0.35 + i * 0.22)
    }
  }

  eatBar() {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const s = this.noiseSrc(1.1)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
    s.connect(f); f.connect(g); g.connect(this.master); s.stop(t + 0.45)
    this.drink()
  }

  paper() {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const s = this.noiseSrc(1.3)
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.13, t + 0.08)
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.28)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
    s.connect(f); f.connect(g); g.connect(this.master); s.stop(t + 0.55)
  }

  whisper() { // formant-swept noise — a familiar voice, from nowhere
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.master) }
    const out = pan || this.master
    const syllables = 3 + (Math.random() * 4 | 0)
    let at = t
    for (let i = 0; i < syllables; i++) {
      const s = this.noiseSrc(1)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9
      const f0 = 700 + Math.random() * 900
      f.frequency.setValueAtTime(f0, at)
      f.frequency.exponentialRampToValueAtTime(f0 * (0.7 + Math.random() * 0.7), at + 0.16)
      const g = ctx.createGain()
      const dur = 0.12 + Math.random() * 0.14
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.045 + Math.random() * 0.04, at + 0.05)
      g.gain.exponentialRampToValueAtTime(0.001, at + dur)
      s.connect(f); f.connect(g); g.connect(out); s.stop(at + dur + 0.05)
      at += dur + 0.05 + Math.random() * 0.09
    }
  }

  scratch() { // something sharpening its nails behind the wall
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    for (let i = 0; i < 3; i++) {
      const s = this.noiseSrc(1.2)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400 + Math.random() * 800; f.Q.value = 3
      const g = ctx.createGain()
      const at = t + i * (0.16 + Math.random() * 0.08)
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.07, at + 0.04)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.15)
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
      if (pan) { pan.pan.value = Math.random() * 2 - 1; pan.connect(this.master); s.connect(f); f.connect(g); g.connect(pan) }
      else { s.connect(f); f.connect(g); g.connect(this.master) }
      s.stop(at + 0.2)
    }
  }

  // ===================== Level 2 one-shots =====================
  // Shared helper: shaped noise through one filter, optionally panned/distant.
  burst({ rate = 1, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, v = 0.1, at = 0, dur = 0.2, attack = 0.01, pan = 0 }) {
    const ctx = this.ctx, t = ctx.currentTime + at
    const s = this.noiseSrc(rate)
    s.loop = true
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur)
    s.connect(f); f.connect(g)
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan))
      g.connect(p); p.connect(this.master)
    } else g.connect(this.master)
    s.stop(t + dur + 0.05)
  }

  // ===================== Level 10 weather =====================
  wind(v = 1, pan = 0) { // a gust going over standing crop
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 0.5, type: 'lowpass', f0: 760, f1: 230, q: 0.6, v: 0.16 * v, attack: 0.7, dur: 2.8, pan })
    this.burst({ rate: 1.2, type: 'bandpass', f0: 900, f1: 1600, q: 0.7, v: 0.045 * v, attack: 0.5, dur: 2.1, pan: pan * -0.6 })
  }
  rain(v = 1, dur = 3) { // light rain on wheat, no thunder, no drama
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 1.5, type: 'highpass', f0: 2800, f1: 2200, q: 0.5, v: 0.05 * v, attack: 0.6, dur })
    this.burst({ rate: 0.9, type: 'bandpass', f0: 1500, f1: 1150, q: 0.8, v: 0.04 * v, attack: 0.7, dur: dur * 0.9 })
  }

  steam(v = 1, pan = 0, dur = 2.2) { // a joint letting go
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 1.5, type: 'highpass', f0: 1400, f1: 2600, q: 0.7, v: 0.12 * v, attack: 0.09, dur, pan })
    this.burst({ rate: 0.8, f0: 520, f1: 380, q: 1.4, v: 0.07 * v, attack: 0.05, dur: dur * 0.8, pan })
  }

  doorRattle() { // locked: handle, handle, nothing
    if (!this.enabled) return
    for (const at of [0, 0.11, 0.29]) this.burst({ rate: 1.3, f0: 760, f1: 420, q: 5, v: 0.12, at, dur: 0.08, attack: 0.004 })
    this.thump(0.22)
  }

  doorOpen(heavy = false) { // steel hinge groan
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    this.burst({ rate: 1.4, f0: 1500, f1: 900, q: 4, v: 0.12, dur: 0.06, attack: 0.003 })
    const o = ctx.createOscillator(); o.type = 'sawtooth'
    const dur = heavy ? 2.6 : 0.9
    o.frequency.setValueAtTime(heavy ? 54 : 210, t + 0.08)
    o.frequency.linearRampToValueAtTime(heavy ? 71 : 330, t + dur * 0.6)
    o.frequency.linearRampToValueAtTime(heavy ? 48 : 180, t + dur)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = heavy ? 260 : 900; f.Q.value = 6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t + 0.05); g.gain.exponentialRampToValueAtTime(heavy ? 0.16 : 0.045, t + 0.25)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t + 0.05); o.stop(t + dur + 0.05)
    if (heavy) this.burst({ rate: 0.6, type: 'lowpass', f0: 400, f1: 120, q: 0.7, v: 0.2, dur: 2.5, attack: 0.3 })
  }

  breaker() { // a lever the size of your arm, then every tube striking
    if (!this.enabled) return
    this.clang()
    this.thump(1)
    this.burst({ rate: 0.7, type: 'lowpass', f0: 2600, f1: 90, q: 0.7, v: 0.4, dur: 0.5, attack: 0.004 })
    for (let i = 0; i < 9; i++) this.burst({ rate: 1.7, f0: 3200, f1: 2100, q: 7, v: 0.06, at: 0.25 + i * 0.16 + Math.random() * 0.08, dur: 0.05, attack: 0.003, pan: Math.random() * 1.6 - 0.8 })
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.type = 'sawtooth'
    o.frequency.setValueAtTime(18, t); o.frequency.exponentialRampToValueAtTime(100, t + 1.8)
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + 2.6)
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 2.7)
  }

  clumpWake() { // knuckles unfolding, then a mouth that isn't one
    if (!this.enabled) return
    for (let i = 0; i < 9; i++) this.burst({ rate: 1.1, f0: 1900 + Math.random() * 1400, f1: 700, q: 6, v: 0.10, at: i * 0.045 + Math.random() * 0.03, dur: 0.035, attack: 0.002, pan: Math.random() - 0.5 })
    const ctx = this.ctx, t = ctx.currentTime
    for (const [f0, d] of [[310, 0], [337, 0.03], [196, 0.01]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'
      o.frequency.setValueAtTime(f0, t + 0.25 + d)
      o.frequency.exponentialRampToValueAtTime(f0 * 2.1, t + 0.5 + d)
      o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + 1.25 + d)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 2.2
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t + 0.25); g.gain.exponentialRampToValueAtTime(0.10, t + 0.45); g.gain.exponentialRampToValueAtTime(0.001, t + 1.35)
      o.connect(f); f.connect(g); g.connect(this.master); o.start(t + 0.25); o.stop(t + 1.4)
    }
  }

  skitter(v = 1, pan = 0) { // bare palms on concrete, too many of them
    if (!this.enabled || v < 0.02) return
    const n = 4 + (Math.random() * 3 | 0)
    for (let i = 0; i < n; i++) this.burst({ rate: 0.8, type: 'lowpass', f0: 1100 + Math.random() * 500, f1: 300, q: 1.2, v: 0.16 * v, at: i * 0.055 + Math.random() * 0.02, dur: 0.06, attack: 0.003, pan: pan + Math.random() * 0.3 - 0.15 })
  }

  hush(seconds) { // Liquid Silence: the world goes under
    if (!this.enabled) return
    this.burst({ rate: 0.5, type: 'lowpass', f0: 700, f1: 90, q: 2, v: 0.22, dur: 0.5, attack: 0.05 })
    const t = this.ctx.currentTime
    this.hushT = seconds
    this.hushFilter.frequency.setTargetAtTime(130, t + 0.2, 0.25)
    this.hushGain.gain.setTargetAtTime(0.4, t + 0.2, 0.25)
  }

  // ===================== Level 3 one-shots =====================
  houndBark(v = 1, pan = 0) { // a Hound talking to the pack: throat, teeth, distance
    if (!this.enabled || v < 0.02) return
    const ctx = this.ctx, t = ctx.currentTime
    const out = pan && ctx.createStereoPanner ? (() => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master); return p })() : this.master
    const base = 240 + Math.random() * 90
    for (const [at, dur] of [[0, 0.16], [0.21, 0.13]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'
      o.frequency.setValueAtTime(base, t + at)
      o.frequency.exponentialRampToValueAtTime(base * 0.42, t + at + dur)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4
      f.frequency.setValueAtTime(900, t + at); f.frequency.exponentialRampToValueAtTime(420, t + at + dur)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t + at)
      g.gain.exponentialRampToValueAtTime(0.16 * v, t + at + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0005, t + at + dur)
      o.connect(f); f.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + dur + 0.03)
    }
    this.burst({ rate: 1.2, f0: 1600, f1: 700, q: 1.1, v: 0.06 * v, dur: 0.28, attack: 0.03, pan })
  }

  hotspotScream(v = 1, pan = 0) { // the sound nobody describes twice
    if (!this.enabled || v < 0.02) return
    const ctx = this.ctx, t = ctx.currentTime
    const out = pan && ctx.createStereoPanner ? (() => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master); return p })() : this.master
    // two detuned voices sliding down into a minor second, over formant noise
    for (const mul of [1, 1.06]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'
      const f0 = (520 + Math.random() * 140) * mul
      o.frequency.setValueAtTime(f0, t)
      o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 1.5)
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6
      f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(520, t + 1.5)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.055 * v, t + 0.22)
      g.gain.setValueAtTime(0.055 * v, t + 0.9)
      g.gain.exponentialRampToValueAtTime(0.0005, t + 1.7)
      o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 1.8)
    }
    this.burst({ rate: 0.9, f0: 1500, f1: 400, q: 5, v: 0.09 * v, dur: 1.4, attack: 0.25, pan })
    this.burst({ rate: 0.5, type: 'lowpass', f0: 300, f1: 80, q: 1, v: 0.10 * v, dur: 1.6, attack: 0.3, pan })
  }

  valveTurn() { // a wheel the size of a cart, turning against sludge
    if (!this.enabled) return
    for (let i = 0; i < 7; i++) this.burst({ rate: 0.8, f0: 300 + Math.random() * 260, f1: 140, q: 6, v: 0.12, at: i * 0.17, dur: 0.07, attack: 0.008, pan: (Math.random() - 0.5) * 0.4 })
    this.burst({ rate: 0.45, type: 'lowpass', f0: 420, f1: 90, q: 1.2, v: 0.16, at: 0.1, dur: 1.5, attack: 0.2 })
  }

  elevatorDing() { // one clear bell note in a dead station
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    for (const [fr, v] of [[880, 0.12], [1318, 0.05], [1760, 0.03]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr
      const g = ctx.createGain()
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.8)
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.9)
    }
    this.doorOpen(true)
  }

  deskBell() { // a brass call bell on the reception desk: one bright strike
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    for (const [fr, v, d] of [[1980, 0.10, 1.4], [3050, 0.045, 0.8], [1420, 0.03, 0.5]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr
      const g = ctx.createGain()
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d)
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.05)
    }
  }

  firesalt() { // cold orange fire, briefly
    if (!this.enabled) return
    for (let i = 0; i < 10; i++) this.burst({ rate: 1.9, type: 'highpass', f0: 2400, f1: 3600, q: 1, v: 0.05 + Math.random() * 0.05, at: Math.random() * 0.7, dur: 0.05, attack: 0.004 })
    this.burst({ rate: 0.7, type: 'lowpass', f0: 900, f1: 160, q: 0.8, v: 0.20, dur: 0.6, attack: 0.06 })
    this.thump(0.3)
  }

  phoneRing(v = 1, pan = 0) { // a desk phone, two rooms away, in an empty office
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const panNode = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (panNode) { panNode.pan.value = pan; panNode.connect(this.master) }
    const out = panNode || this.master
    const env = ctx.createGain(); env.gain.value = 0
    env.connect(out)
    const car = ctx.createGain(); car.gain.value = 0.5; car.connect(env)
    const osc = ctx.createOscillator(); osc.type = 'square'; osc.frequency.value = 1046
    osc.connect(car)
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 20
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.5
    lfo.connect(lfoG); lfoG.connect(car.gain)
    const ring = (at, dur) => {
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(0.11 * v, at + 0.04)
      env.gain.setValueAtTime(0.11 * v, at + dur - 0.06)
      env.gain.linearRampToValueAtTime(0, at + dur)
    }
    ring(t, 0.9); ring(t + 1.25, 0.9)
    osc.start(t); lfo.start(t)
    osc.stop(t + 2.4); lfo.stop(t + 2.4)
  }

  keycardBeep(ok = true) { // reader chirp — or the buzz that means no
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const blip = (freq, at, dur, type = 'sine', vol = 0.15) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq
      const g = ctx.createGain()
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur)
      o.connect(g); g.connect(this.master); o.start(at); o.stop(at + dur + 0.03)
    }
    if (ok) { blip(880, t, 0.12); blip(1318, t + 0.11, 0.22) }
    else blip(165, t, 0.34, 'sawtooth', 0.13)
  }

  spark(v = 1, pan = 0) { // machinery failing, politely
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 2.2, type: 'highpass', f0: 3200, f1: 5200, q: 2, v: 0.09 * v, dur: 0.09, attack: 0.003, pan })
    this.burst({ rate: 1.7, f0: 2100, f1: 3000, q: 8, v: 0.07 * v, at: 0.07, dur: 0.05, attack: 0.003, pan })
  }

  // ---------- Level 6 "Lights Out" one-shots ----------
  // A single water drop: the exit stairwell's drip. Its wavefront on the floor
  // is driven by SoundWaves' own clock, not by these nodes.
  drip(v = 1, pan = 0, low = false) {
    if (!this.enabled || v < 0.015) return
    const ctx = this.ctx, t = ctx.currentTime
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master) }
    const out = p || this.master
    const k = low ? 0.62 : 1
    const o = ctx.createOscillator(); o.type = 'sine'
    o.frequency.setValueAtTime(1180 * k, t)
    o.frequency.exponentialRampToValueAtTime(420 * k, t + 0.1)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.085 * v * k, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24)
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.27)
    // a tiny wet splash tail
    const s = this.noiseSrc(1.2)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400 * k; f.Q.value = 2.2
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.0001, t + 0.012)
    g2.gain.exponentialRampToValueAtTime(0.018 * v * k, t + 0.035)
    g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.2)
    s.connect(f); f.connect(g2); g2.connect(out); s.stop(t + 0.22)
  }

  // Quiet, band-limited breath: one slow inhale/exhale swell from a dead end.
  breath(v = 1, pan = 0) {
    if (!this.enabled || v < 0.02) return
    const ctx = this.ctx, t = ctx.currentTime
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master) }
    const out = p || this.master
    const s = this.noiseSrc(0.62)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1
    f.frequency.setValueAtTime(240, t)
    f.frequency.linearRampToValueAtTime(520, t + 0.45)
    f.frequency.linearRampToValueAtTime(210, t + 1.25)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.052 * v, t + 0.42)
    g.gain.exponentialRampToValueAtTime(0.0006, t + 1.35)
    s.connect(f); f.connect(g); g.connect(out); s.stop(t + 1.4)
  }

  // ===================== Level 7: the ocean =====================
  // Going under (impact 0..1): a slap of water, then the wash of it closing.
  splash(v = 1, pan = 0) {
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 1.4, type: 'bandpass', f0: 1600, f1: 420, q: 0.7, v: 0.24 * v, attack: 0.006, dur: 0.55, pan })
    this.burst({ rate: 0.7, type: 'lowpass', f0: 900, f1: 180, q: 0.6, v: 0.18 * v, attack: 0.02, dur: 0.9, pan })
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.type = 'sine'
    o.frequency.setValueAtTime(120, t)
    o.frequency.exponentialRampToValueAtTime(52, t + 0.5)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.16 * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.6)
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.65)
  }
  // A long swell arriving and letting go: the level's whole soundtrack.
  waves(v = 1, pan = 0) {
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 0.45, type: 'lowpass', f0: 520, f1: 190, q: 0.7, v: 0.075 * v, attack: 1.1, dur: 3.6, pan })
    this.burst({ rate: 1.15, type: 'bandpass', f0: 780, f1: 1500, q: 0.8, v: 0.026 * v, attack: 0.9, dur: 2.9, pan: pan * -0.5 })
  }
  // One stroke through water (swimming), soft and short.
  stroke(v = 1, pan = 0) {
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 1.6, type: 'bandpass', f0: 520, f1: 300, q: 1.2, v: 0.05 * v, attack: 0.05, dur: 0.28, pan })
  }
  // Bubbles coming off the rocks — a small handful, not a boil.
  bubbles(v = 1, pan = 0) {
    if (!this.enabled || v < 0.02) return
    for (let i = 0; i < 5; i++) {
      const ctx = this.ctx, t = ctx.currentTime + i * (0.06 + Math.random() * 0.09)
      const o = ctx.createOscillator(); o.type = 'sine'
      const f0 = 480 + Math.random() * 700
      o.frequency.setValueAtTime(f0, t)
      o.frequency.exponentialRampToValueAtTime(f0 * 1.9, t + 0.09)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.035 * v, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.11)
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan))
        o.connect(g); g.connect(p); p.connect(this.master)
      } else { o.connect(g); g.connect(this.master) }
      o.start(t); o.stop(t + 0.13)
    }
  }
  // Something very large breathing out, a long way down.
  leviathan(v = 1, pan = 0) {
    if (!this.enabled || v < 0.02) return
    this.burst({ rate: 0.18, type: 'lowpass', f0: 150, f1: 62, q: 1.6, v: 0.2 * v, attack: 2.1, dur: 5.2, pan })
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.type = 'sine'
    o.frequency.setValueAtTime(38, t)
    o.frequency.linearRampToValueAtTime(31, t + 4.4)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.05 * v, t + 2.2)
    g.gain.exponentialRampToValueAtTime(0.0006, t + 5.0)
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 5.2)
  }
  // Under water: muffle everything above the lowpass. 0 = surface, 1 = deep.
  setUnderwater(k) {
    if (!this.enabled || !this.waterFilter) return
    const kk = Math.max(0, Math.min(1, k))
    const f = 20000 - kk * 19300
    this.waterFilter.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.18)
  }

  // The light switch in the World's Quietest Room. A dry mechanical clack —
  // and deliberately no hum, no click of a bulb, nothing.
  lightSwitch(pan = 0) {
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master) }
    const out = p || this.master
    const s = this.noiseSrc(1.6)
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 1.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.13, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.06)
    s.connect(f); f.connect(g); g.connect(out); s.stop(t + 0.08)
    const o = ctx.createOscillator(); o.type = 'triangle'
    o.frequency.setValueAtTime(150, t)
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.09, t); g2.gain.exponentialRampToValueAtTime(0.0006, t + 0.06)
    o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.07)
  }

  noclipFall() { // reality letting go
    if (!this.enabled) return
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.type = 'sawtooth'
    o.frequency.setValueAtTime(420, t)
    o.frequency.exponentialRampToValueAtTime(38, t + 1.5)
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6)
    o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.65)
    const s = this.noiseSrc(0.8)
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 2
    f2.frequency.setValueAtTime(3200, t); f2.frequency.exponentialRampToValueAtTime(180, t + 1.4)
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.22, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 1.5)
    s.connect(f2); f2.connect(g2); g2.connect(this.master); s.stop(t + 1.55)
    // hum dies as you fall
    this.humGain.gain.setTargetAtTime(0.0, t, 0.3)
  }
}
