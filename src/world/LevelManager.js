import { generateLevel0 } from './levels/level0.js'
import { buildLevel0 } from './levels/buildLevel0.js'
import { generateLevel1 } from './levels/level1.js'
import { buildLevel1 } from './levels/buildLevel1.js'
import { generateLevel2 } from './levels/level2.js'
import { buildLevel2 } from './levels/buildLevel2.js'
import { generateLevel3 } from './levels/level3.js'
import { buildLevel3 } from './levels/buildLevel3.js'
import { generateLevel4 } from './levels/level4.js'
import { buildLevel4 } from './levels/buildLevel4.js'
import { generateLevel154 } from './levels/level154.js'
import { buildLevel154 } from './levels/buildLevel154.js'
import { generateLevel5 } from './levels/level5.js'
import { buildLevel5 } from './levels/buildLevel5.js'
import { generateLevel6 } from './levels/level6.js'
import { buildLevel6 } from './levels/buildLevel6.js'
import { generateLevel7 } from './levels/level7.js'
import { buildLevel7 } from './levels/buildLevel7.js'
import { generateLevel8 } from './levels/level8.js'
import { buildLevel8 } from './levels/buildLevel8.js'
import { generateLevel69 } from './levels/level69.js'
import { buildLevel69 } from './levels/buildLevel69.js'
import { generateLevel9 } from './levels/level9.js'
import { buildLevel9 } from './levels/buildLevel9.js'
import { generateLevel10 } from './levels/level10.js'
import { buildLevel10 } from './levels/buildLevel10.js'
import { generateLevel11 } from './levels/level11.js'
import { buildLevel11 } from './levels/buildLevel11.js'
import { generateLevel12 } from './levels/level12.js'
import { buildLevel12 } from './levels/buildLevel12.js'

// Owns level data + built worlds. Levels plug in here:
//   levelN: { generate, build, offset }
// useLevel(name) disposes the old world and boots the new one; the seed is
// offset per level so walking Level 0 → Level 1 doesn't replay the same maze.
const REGISTRY = {
  level0: { generate: generateLevel0, build: buildLevel0, offset: 0 },
  level1: { generate: generateLevel1, build: buildLevel1, offset: 7919 },
  level2: { generate: generateLevel2, build: buildLevel2, offset: 15838 },
  level3: { generate: generateLevel3, build: buildLevel3, offset: 23757 },
  level4: { generate: generateLevel4, build: buildLevel4, offset: 31676 },
  level5: { generate: generateLevel5, build: buildLevel5, offset: 39595 },
  level6: { generate: generateLevel6, build: buildLevel6, offset: 47514 },
  level7: { generate: generateLevel7, build: buildLevel7, offset: 55433 },
  level8: { generate: generateLevel8, build: buildLevel8, offset: 63352 },
  level69: { generate: generateLevel69, build: buildLevel69, offset: 69069 },
  level9: { generate: generateLevel9, build: buildLevel9, offset: 9009 },
  level10: { generate: generateLevel10, build: buildLevel10, offset: 10010 },
  level11: { generate: generateLevel11, build: buildLevel11, offset: 11011 },
  level154: { generate: generateLevel154, build: buildLevel154, offset: 154154 },
  level12: { generate: generateLevel12, build: buildLevel12, offset: 12012 }
}

// world.dispose() frees what the builder tracked (cloned textures included);
// the sweep catches props and one-off meshes it didn't. Shared base textures
// belong to makeTextures() and stay alive.
function disposeWorld(world) {
  if (world.dispose) world.dispose()
  world.group.traverse((o) => {
    if (o.geometry) o.geometry.dispose()
    for (const m of [].concat(o.material || [])) m.dispose()
  })
}

export class LevelManager {
  constructor(seed = 1) {
    this.seed = seed >>> 0
    this.textures = null
    this.name = null
    this.level = null  // pure data for the active level
    this.world = null  // built meshes/colliders/fixtures
  }

  setTextures(textures) { this.textures = textures }

  useLevel(name) {
    const def = REGISTRY[name]
    if (!def) throw new Error(`LevelManager: unknown level "${name}"`)
    if (this.world) disposeWorld(this.world)
    this.name = name
    this.level = def.generate((this.seed + def.offset) >>> 0)
    this.world = def.build(this.level, this.textures)
    return this.world
  }

  get data() { return this.level }
}
