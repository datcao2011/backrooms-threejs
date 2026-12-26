import { defineConfig } from 'vite'
import { appendFileSync } from 'node:fs'

// Dev-only diagnostic sink: the game can POST one status heartbeat per second
// to /__diag (see src/ui/Diagnostics.js). It is written to .diag.log and the
// dev-server console, which lets a freeze on a machine that is NOT the one
// running the server be traced to the last thing that happened before it.
// Never part of a build: the middleware is only added under `server`.
function diagSink() {
  return {
    name: 'diag-sink',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__diag', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
        let body = ''
        req.on('data', (chunk) => { body += chunk; if (body.length > 8000) req.destroy() })
        req.on('end', () => {
          const line = `${new Date().toISOString()} ${body.replace(/\s+/g, ' ')}`
          console.log(`[diag] ${line}`)
          try { appendFileSync('.diag.log', line + '\n') } catch (e) { /* read-only fs is fine */ }
          res.setHeader('access-control-allow-origin', '*')
          res.statusCode = 204
          res.end()
        })
      })
    }
  }
}

export default defineConfig({
  plugins: [diagSink()],
  // Relative base so the built site works from any subpath
  // (e.g. GitHub Pages project sites at /backrooms-theejs/), not just /.
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true
  }
})
