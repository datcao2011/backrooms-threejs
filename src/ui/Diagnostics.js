// A window onto a frame that never comes back.
//
// A WebGL game can fail in ways the console hides: a throw inside the frame
// body (the screen keeps the last good frame, so the game looks *frozen*), a
// shader that never links, or the browser dropping the GL context after the
// driver gives up. All three look identical from the outside — "it froze" —
// so this module exists to make them different:
//
//   1. every uncaught error, rejected promise, shader-compile failure and
//      context loss is put on screen in a red box (`#errBox`) with its stack,
//      and nothing has to be opened to read it;
//   2. `?diag` streams one heartbeat per second to the dev server
//      (`POST /__diag`, see vite.config.js), so a freeze can be traced to the
//      last thing that happened before it, from a machine that is not the one
//      running the page;
//   3. `?safe` and `?nowater` bisect the level-7 render path (post-processing /
//      the custom sea shader) without touching any game logic.
//
// Everything here is inert unless it is needed: no DOM is touched until the
// first error, and no request is made without `?diag`.

const q = typeof location !== 'undefined' ? (location.search || '') : ''
const has = (flag) => new RegExp(`[?&]${flag}([=&]|$)`).test(q)

export const DIAG_MODE = has('diag')
export const SAFE_MODE = has('safe')
export const NOWATER_MODE = has('nowater')

const MAX_KEPT = 24
export const errors = []
let box = null
let bodyEl = null
let safeBtn = null
let ctx = { canvas: null, renderer: null, level: () => '', state: () => '' }

const shortStack = (stack) => String(stack || '')
  .split('\n')
  .slice(0, 4)
  .map((l) => l.trim())
  .join('\n')

// one line saying *what* failed — the stack is kept, but the summary goes first
function summarise(where, err) {
  if (err && err.name && err.message) return `${where}: ${err.name}: ${err.message}`
  return `${where}: ${String(err)}`
}

function ensureBox() {
  if (box || typeof document === 'undefined') return box
  box = document.createElement('div')
  box.id = 'errBox'
  const head = document.createElement('div')
  head.className = 'errHead'
  const title = document.createElement('span')
  title.textContent = 'RENDER ERROR — this text is a bug report'
  const close = document.createElement('button')
  close.id = 'errBoxClose'
  close.textContent = '×'
  close.addEventListener('click', () => { box.classList.add('hidden') })
  head.appendChild(title)
  head.appendChild(close)
  // the one useful action a player can take: reload without the post stack and
  // the shadow maps, which is the difference between a frozen tab and a game
  safeBtn = document.createElement('button')
  safeBtn.id = 'errBoxSafe'
  safeBtn.textContent = 'RELOAD IN SAFE MODE'
  safeBtn.addEventListener('click', () => {
    const url = new URL(location.href)
    url.searchParams.set('safe', '1')
    location.href = url.toString()
  })
  bodyEl = document.createElement('pre')
  bodyEl.id = 'errBody'
  box.appendChild(head)
  box.appendChild(safeBtn)
  box.appendChild(bodyEl)
  document.body.appendChild(box)
  return box
}

function paint() {
  const b = ensureBox()
  if (!b || !bodyEl) return
  b.classList.remove('hidden')
  const gpu = errors.some((e) => e.where === 'webgl' || e.where === 'shader')
  safeBtn.classList.toggle('hidden', !gpu)
  bodyEl.textContent = errors.slice(-6).map((e) => e.text).join('\n\n')
}

/** Record a failure and show it. Never throws, never recurses. */
export function noteError(where, err, extra = '') {
  const text = `${summarise(where, err)}${extra ? `\n${extra}` : ''}\n${shortStack(err && err.stack)}`.trim()
  errors.push({ where, text, at: Date.now() })
  if (errors.length > MAX_KEPT) errors.shift()
  try { paint() } catch (e) { /* an error reporter that throws is worse than none */ }
  if (DIAG_MODE) beat('error', { where, text })
  return text
}

let beatAt = 0
/** Stream one status line to the dev server (`?diag` only). Never blocks. */
export function beat(phase, data = {}) {
  if (!DIAG_MODE || typeof fetch !== 'function') return
  const now = Date.now()
  if (phase === 'frame') {
    if (now - beatAt < 1000) return
    beatAt = now
  }
  let gl = null
  try {
    const r = ctx.renderer
    if (r && r.getContext) {
      const g = r.getContext()
      const dbg = g.getExtension('WEBGL_debug_renderer_info')
      gl = {
        vendor: dbg ? g.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : g.getParameter(g.VENDOR),
        renderer: dbg ? g.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER),
        lost: g.isContextLost ? g.isContextLost() : false
      }
    }
  } catch (e) { gl = null }
  const payload = {
    phase,
    t: now,
    url: location.href,
    level: ctx.level(),
    state: ctx.state(),
    dpr: typeof devicePixelRatio === 'number' ? devicePixelRatio : 1,
    screen: [innerWidth, innerHeight],
    gl,
    errors: errors.slice(-4),
    ...data
  }
  try {
    fetch('/__diag', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {})
  } catch (e) { /* a diagnostics channel that throws is worse than none */ }
}

/** Wire the global handlers, the canvas and the renderer into the reporter. */
export function installDiagnostics(options = {}) {
  ctx = { ...ctx, ...options }

  if (typeof addEventListener === 'function') {
    addEventListener('error', (e) => {
      // resource errors (a missing texture, say) arrive without a message
      noteError('window', e.error || e.message || 'unknown error')
    })
    addEventListener('unhandledrejection', (e) => {
      noteError('promise', e.reason || 'unhandled rejection')
    })
  }

  const { canvas, renderer } = ctx
  if (canvas && canvas.addEventListener) {
    canvas.addEventListener('webglcontextlost', (e) => {
      // let the browser try to give the context back, then say so plainly:
      // this is the driver, not the JS, and it reads as a total freeze
      if (e.preventDefault) e.preventDefault()
      noteError('webgl', 'GL context lost — the GPU (or the driver) dropped the canvas')
      beat('contextlost')
    })
    canvas.addEventListener('webglcontextrestored', () => {
      noteError('webgl', 'GL context restored')
      beat('contextrestored')
    })
  }

  // three's own shader diagnostic: the compile log is otherwise only in the
  // console, which is exactly the place a player will never look
  if (renderer && renderer.debug) {
    renderer.debug.onShaderError = (gl, program, vs, fs) => {
      const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)]
        .filter(Boolean).join('\n').trim()
      noteError('shader', 'GL program did not link', log.slice(0, 1200))
    }
  }

  if (DIAG_MODE) {
    beat('boot', { ua: typeof navigator !== 'undefined' ? navigator.userAgent : '' })
  }
  return { noteError, beat }
}
