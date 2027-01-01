import * as THREE from 'three'
import { getSettings } from '../ui/Settings.js'

// Unified FPS controller: Pointer-Lock mouse look (PC) + touch look/joystick
// fed in from main. Circle-vs-AABB collision on the maze colliders (plus
// circle-vs-capsule for walls that aren't axis-aligned), crouch gates (low
// slabs you can only pass while crouching), jump/gravity, sprint + crouch +
// walk head-bob, idle breathing sway.

const RADIUS = 0.34

export class PlayerController {
  constructor(camera, spawnPos, spawnYaw) {
    this.camera = camera
    this.pos = spawnPos.clone() // feet position (y=0 ground plane)
    this.yaw = spawnYaw
    this.pitch = 0
    this.velY = 0
    this.grounded = true
    this.keys = new Set()
    this.touchMove = { x: 0, z: 0 } // strafe, forward (-1..1)
    this.touchSprint = false
    this.touchCrouch = false
    this.touchDive = false        // mobile DIVE button (toggle: down / up)
    this.touchUp = false          // mobile JUMP held = swim up
    // water (Level 7): set from opts.water each frame, read by main for breath,
    // fog, audio and the HUD
    this.swimming = false
    this.submerged = false
    this.surfaceY = 0
    this.wave = 0
    this.swimStroke = 0
    this.onSplash = null          // (impact 0..1) on entering the water
    this.crouchAmount = 0 // 0 stand .. 1 crouch
    this.eyeHeight = 1.62
    this.bobPhase = 0
    this.bobAmount = 0
    this.moving = false
    this.sprinting = false
    this.speedNow = 0
    this.jumpQueued = false
    this.onFootstep = null      // (intensity 0..1)
    this.onJump = null
    this.lastBobSign = 0
    this.roll = 0
    this.tilt = 0              // Level 8 gravity pockets: a slant the camera leans into
    this.time = 0
    this.swaySeed = Math.random() * 100
  }

  queueJump() { this.jumpQueued = true }

  lookDelta(dx, dy, sens = 0.0023) {
    this.yaw -= dx * sens
    this.pitch -= dy * sens
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch))
  }

  // Circle vs AABB depenetration: push the player out along the
  // closest-point normal (or the nearest face if the centre ended up
  // inside the box). Iterated so corners between two walls settle.
  // Max step (sprint * clamped dt ≈ 0.29m) is well below RADIUS +
  // wall half-thickness, so tunnelling through a wall can't happen.
  resolveCollisions(colliders) {
    const p = this.pos
    const crouched = this.crouchAmount > 0.55
    for (let iter = 0; iter < 3; iter++) {
      let hit = false
      for (const c of colliders) {
        if (c.crouchGate && crouched) continue
        // optional storey limits: a collider can apply only at certain heights
        // (Level 7's entrance room walls end at its floor, so a diver in the
        // sea underneath is not boxed in by them)
        if (c.minY !== undefined && p.y < c.minY) continue
        if (c.maxY !== undefined && p.y > c.maxY) continue
        if (c.seg) {
          // capsule wall (Level 2's 45° tunnels); min/max are its broadphase
          if (p.x < c.minX - RADIUS || p.x > c.maxX + RADIUS || p.z < c.minZ - RADIUS || p.z > c.maxZ + RADIUS) continue
          const s = c.seg
          const ex = s.bx - s.ax, ez = s.bz - s.az
          const l2 = ex * ex + ez * ez
          const u = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - s.ax) * ex + (p.z - s.az) * ez) / l2)) : 0
          let qx = p.x - s.ax - ex * u, qz = p.z - s.az - ez * u
          const reach = RADIUS + s.r
          let q = Math.hypot(qx, qz)
          if (q >= reach) continue
          hit = true
          if (q < 1e-6) { // dead centre on the spine: leave sideways
            const el = Math.sqrt(l2)
            p.x += (el ? -ez / el : 1) * reach
            p.z += (el ? ex / el : 0) * reach
            continue
          }
          p.x += qx / q * (reach - q)
          p.z += qz / q * (reach - q)
          continue
        }
        const nx = Math.max(c.minX, Math.min(c.maxX, p.x))
        const nz = Math.max(c.minZ, Math.min(c.maxZ, p.z))
        const dx = p.x - nx, dz = p.z - nz
        const d2 = dx * dx + dz * dz
        if (d2 >= RADIUS * RADIUS) continue
        hit = true
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2)
          const push = (RADIUS - d) / d
          p.x += dx * push
          p.z += dz * push
        } else {
          // centre inside the box: exit via the nearest face (+RADIUS)
          const exits = [
            [p.x - c.minX + RADIUS, -1, 0],
            [c.maxX - p.x + RADIUS, 1, 0],
            [p.z - c.minZ + RADIUS, 0, -1],
            [c.maxZ - p.z + RADIUS, 0, 1]
          ]
          exits.sort((a, b) => a[0] - b[0])
          p.x += exits[0][1] * exits[0][0]
          p.z += exits[0][2] * exits[0][0]
        }
      }
      if (!hit) break
    }
  }

  // opts.water = { inWater, surfaceY, floorY, wave } — a swimmable body (Level 7)
  update(dt, colliders, opts = {}) {
    this.time += dt
    const k = this.keys
    const bindings = getSettings().keybinds
    const pressed = (action) => bindings[action].some((code) => k.has(code))
    const fwdKey = (pressed('forward') ? 1 : 0) + (pressed('back') ? -1 : 0)
    const strKey = (pressed('right') ? 1 : 0) + (pressed('left') ? -1 : 0)
    let inputF = fwdKey + this.touchMove.z
    let inputS = strKey + this.touchMove.x
    const len = Math.hypot(inputF, inputS)
    if (len > 1) { inputF /= len; inputS /= len }

    const wantCrouch = pressed('crouch') || this.touchCrouch
    const targetCrouch = wantCrouch ? 1 : 0
    this.crouchAmount += (targetCrouch - this.crouchAmount) * Math.min(1, dt * 11)

    const wantSprint = (pressed('sprint') || this.touchSprint) && this.crouchAmount < 0.4 && opts.staminaOk !== false
    this.sprinting = wantSprint && len > 0.1 && !(opts.water && opts.water.inWater)

    const walkSpeed = 3.3, sprintSpeed = 5.7, crouchSpeed = 1.55
    const inWater = !!(opts.water && opts.water.inWater)
    const swimSpeed = inWater ? (this.touchDive || pressed('sprint') ? 3.3 : 2.75) : 0
    let targetSpeed = inWater ? swimSpeed
      : this.sprinting ? sprintSpeed : (this.crouchAmount > 0.4 ? crouchSpeed : walkSpeed)
    if (opts.slowFactor) targetSpeed *= opts.slowFactor
    // smooth analog touch: joystick magnitude scales speed
    const mag = Math.min(1, Math.hypot(this.touchMove.x, this.touchMove.z) || len)
    targetSpeed *= (0.35 + 0.65 * Math.max(mag, len > 0.1 ? 1 : 0)) * (len > 0.1 ? 1 : 0) + (len > 0.1 ? 0 : 0)
    if (len <= 0.1) targetSpeed = 0
    this.speedNow += (targetSpeed - this.speedNow) * Math.min(1, dt * 9)

    // wish direction on XZ from yaw
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    // forward = (-sin, -cos), right = (cos, -sin)
    const wx = (-sin * inputF + cos * inputS)
    const wz = (-cos * inputF - sin * inputS)
    const dl = Math.hypot(wx, wz) || 1
    const vx = (wx / dl) * this.speedNow * Math.min(1, len)
    const vz = (wz / dl) * this.speedNow * Math.min(1, len)

    // move, then depenetrate against the world
    this.pos.x += vx * dt
    this.pos.z += vz * dt
    if (vx !== 0 || vz !== 0) this.resolveCollisions(colliders)

    this.moving = this.speedNow > 0.25

    // ---- water, or the ordinary floor ----
    // A level with a swimmable body (Level 7's ocean) hands in
    // `opts.water = { inWater, surfaceY, floorY, wave }`. In it the player
    // floats with their head above the waterline, dives with the sprint key
    // (or the mobile DIVE toggle), rises with the jump key (or JUMP held), and
    // is slowly lifted back up when they do neither. `surfaceY` is the wave
    // height under them this frame, so treading water bobs with the swell.
    const swim = !!(opts.water && opts.water.inWater)
    if (swim) {
      const wasSwimming = this.swimming
      this.swimming = true
      this.grounded = false
      this.jumpQueued = false
      const surfaceY = opts.water.surfaceY || 0
      const floatY = surfaceY - 0.95
      if (!wasSwimming) {
        const impact = Math.min(1, Math.abs(this.velY) / 9)
        this.velY = Math.max(-2.6, Math.min(1.4, this.velY))
        if (this.onSplash) this.onSplash(impact)
      }
      const diveHeld = pressed('sprint') || this.touchDive
      const riseHeld = pressed('jump') || this.touchUp
      if (diveHeld) this.velY += (-2.05 - this.velY) * Math.min(1, dt * 4.5)
      else if (riseHeld) this.velY += (2.35 - this.velY) * Math.min(1, dt * 4.5)
      else {
        const lift = this.pos.y < floatY - 0.05 ? 0.42 : 0
        this.velY += (lift - this.velY) * Math.min(1, dt * 2.2)
      }
      this.pos.y += this.velY * dt
      if (this.pos.y > floatY) { this.pos.y = floatY; if (this.velY > 0) this.velY = 0 }
      const bed = Number.isFinite(opts.water.floorY) ? opts.water.floorY : -1e9
      if (this.pos.y < bed) { this.pos.y = bed; if (this.velY < 0) this.velY = 0 }
      this.surfaceY = surfaceY
      this.wave = Number.isFinite(opts.water.wave) ? opts.water.wave : surfaceY
      this.submerged = (this.pos.y + this.eyeHeight) < surfaceY - 0.06
      // a slow stroke sway so swimming has weight even at a constant speed
      if (this.moving) this.swimStroke += dt * (this.speedNow * 1.5 + 1.2)
    } else {
      this.swimming = false
      this.submerged = false
      // jump & gravity
      if (this.jumpQueued) {
        this.jumpQueued = false
        if (this.grounded && this.crouchAmount < 0.6 && opts.staminaOk !== false) {
          this.velY = 4.3
          this.grounded = false
          if (this.onJump) this.onJump()
        }
      }
      // the floor is normally y=0, but a level may put platforms under you (Level
      // 10's barn lofts and their stairs). `groundAt(x, z, y)` returns the height
      // of the highest surface you are standing on or can take a step up onto,
      // so a 0.3 m stair riser is walked up and a 2.4 m loft edge is not.
      const gy = opts.groundAt ? (opts.groundAt(this.pos.x, this.pos.z, this.pos.y) || 0) : 0
      if (this.grounded && this.pos.y < gy) this.pos.y = gy          // step up
      if (!this.grounded || this.pos.y > gy) {
        this.velY -= 11.5 * dt
        this.pos.y += this.velY * dt
        if (this.pos.y <= gy) { this.pos.y = gy; this.velY = 0; this.grounded = true }
      }
    }

    // head bob + footsteps
    const bobTarget = this.moving && this.grounded && !this.swimming ? (this.sprinting ? 1 : this.crouchAmount > 0.4 ? 0.35 : 0.65) : 0
    this.bobAmount += (bobTarget - this.bobAmount) * Math.min(1, dt * 6)
    if (this.moving && this.grounded && !this.swimming) {
      this.bobPhase += dt * this.speedNow * (this.sprinting ? 2.5 : 2.05)
      const sign = Math.sign(Math.sin(this.bobPhase))
      if (sign !== 0 && sign !== this.lastBobSign) {
        this.lastBobSign = sign
        if (this.onFootstep) this.onFootstep(this.sprinting ? 1 : this.crouchAmount > 0.4 ? 0.3 : 0.6)
      }
    }

    // eye height: stand 1.62 -> crouch 0.92, smooth
    const targetEye = THREE.MathUtils.lerp(1.62, 0.92, this.crouchAmount)
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 12)

    this.applyCamera(dt)
  }

  applyCamera(dt) {
    const cam = this.camera
    const t = this.time
    const bobY = Math.sin(this.bobPhase * 2) * 0.045 * this.bobAmount
    const bobX = Math.cos(this.bobPhase) * 0.03 * this.bobAmount
    // in water: the swell already moves the feet (floatY follows surfaceY), so
    // only add the swim stroke's own sway + a slow drift when submerged
    const swimY = this.swimming
      ? (this.submerged ? Math.sin(t * 1.15) * 0.045 : Math.sin(this.swimStroke) * 0.028)
      : 0
    const swimX = this.swimming ? Math.cos(this.swimStroke * 0.5) * 0.02 : 0
    // idle breathing sway (subtle, always alive)
    const br = Math.sin(t * 1.35 + this.swaySeed) * 0.006
    const brX = Math.sin(t * 0.9 + this.swaySeed * 2) * 0.004
    cam.position.set(
      this.pos.x + bobX * Math.cos(this.yaw) + brX + swimX,
      this.pos.y + this.eyeHeight + bobY + br + swimY,
      this.pos.z - bobX * Math.sin(this.yaw)
    )
    const targetRoll = Math.sin(this.bobPhase) * 0.006 * this.bobAmount + Math.sin(t * 0.6 + this.swaySeed) * 0.0015 +
      (this.swimming ? Math.sin(this.swimStroke * 0.5) * 0.012 : 0) + (this.tilt || 0)
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 8)
    cam.rotation.order = 'YXZ'
    cam.rotation.y = this.yaw
    cam.rotation.x = this.pitch + br * 0.35
    cam.rotation.z = this.roll
  }

  eyePos() { return this.camera.position }
  forward() {
    const f = new THREE.Vector3()
    this.camera.getWorldDirection(f)
    return f
  }
}
