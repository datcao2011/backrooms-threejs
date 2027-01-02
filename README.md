# THE BACKROOMS — playable on the web

A fan-made, playable browser adaptation of the [Backrooms Wikidot](https://backrooms-wiki.wikidot.com/):
procedurally generated levels you can actually walk through — mono-yellow
halls, humming fluorescents, non-Euclidean warehouses, things that come out
when the lights die. No scripts, no assets to download: every texture is
drawn on canvas and every sound is synthesised live in Web Audio.

> *"If you're not careful and you noclip out of reality in the wrong areas,
> you'll end up in the Backrooms, where it's nothing but the stink of old
> moist carpet, the madness of mono-yellow, the endless background noise of
> fluorescent lights at maximum hum-buzz, and approximately six hundred
> million square miles of randomly segmented empty rooms to be trapped in…"*

![three.js](https://img.shields.io/badge/render-three.js%20WebGL2-c9a94e) ![vite](https://img.shields.io/badge/build-vite-lightgrey) ![levels](https://img.shields.io/badge/levels-0%E2%80%895%20%2B%206%20%2B%209%20%2B%2010%20%2B%2069%20%2B%20154-8ea6ff)

---

## The Levels

### LEVEL 0 — “Threshold” · Survival Difficulty 1

- Safe. Secure. Unconfirmed Entities.

You awaken to the grating sound of buzzing fluorescent lights and the
rancid stench of soggy carpet. A barren, sprawling maze stretches before
you, insidiously yellow, frustratingly random.

- **The hum.** Sanity drains in the monotony and darkness; it restores in
  the **Manila Room** — the one place the Isolation Effect doesn't apply —
  and from sealed **Almond Water** (Object 1).
- **Sounds with no source.** Whispers, your name in a familiar voice,
  scratching that keeps time with your footsteps. Nothing has ever been
  found making them. Probably nothing is there.
- **The way out:** a wall that flickers *wrong* — chromatic tears, dropout
  holes, a cold void glow. Walk into it (or press `E`) and throw yourself
  through into Level 1.

### LEVEL 1 — “Habitable Zone” · Survival Difficulty 1

- Safe. Secure. Presence of Anomalous Resources.

Congratulations, wanderer — you no-clipped out of the yellow halls. What
greets you is *"an endless chimera between an underground parking lot and
an abandoned warehouse"*: miles of bland concrete, pillar grids, puddles
that came from pipes you'd rather not drink from.

- **Sectors.** Grey **Aquila** (where you arrive), amber **Gild** (the most
  crates, shelf racks straight out of a retail backroom), **Gothic** with
  its arches and round pillars.
- **The Flickering.** Without warning, every light in the halls dies.
  Things come out to hunt in that dark — and they are drawn to the only
  bright thing left: **your flashlight**. Kill it. Find the faint green
  **EXIT** glow marking a corridor door, feel your way along the wall, and
  do not run. The tight corridor complexes are honest geometry and safe —
  whatever walks the halls at night does not follow you in.
  **Sanity on this safe floor never drains during normal play.** The one
  exception is a Flickering blackout: while the halls are dark, sanity
  drains **slowly (0.35/s)** everywhere, including the corridors, and stops
  the moment the lights stagger back. Corridors still restore sanity when
  the lights are on; neither the Smiler's approach nor getting caught by
  it takes sanity (it still spikes the glitch and stings).
- **Crates.** Featureless wooden boxes holding your only hope at survival:
  Almond Water, canned food, batteries, tools. They appear behind your back
  or after a Flickering, and they **vanish once not looked at**. M.E.G.
  cloth landmarks near the doors hold supplies and notes for newcomers.
- **The way out:** no wall to break this time — a *smooth threshold*. Out
  past the far halls the pipes run thicker and dial panels bolt themselves
  to the walls. Keep walking that way and you cross into Level 2.

### LEVEL 2 — “Abandoned Utility Halls” · Survival Difficulty 3

- Unsafe. Unsecure. Low Entity Count.

Miles of maintenance tunnel in withered concrete and black-brown brick,
pipes on every wall. Unlike the levels above, the geometry is honest: halls
run straight and turn exactly 45°. Machines stripped by the long-dead
**Macchina** have grown back, disconnected, still turning.

- **EL3A.** Follow the derailed B.N.T.G. tramway to the old Office Space:
  warm light, supplies, and a wall map of *this* seed's tunnels. Nothing
  follows you in.
- **The brownout.** The lamps are wired in series, and three whole blocks
  never came back after the blackout — violet emergency lamps mark them.
  Throw breakers **A**, **B** and **C** (follow the painted arrows). They
  are loud. Leave.
- **Clumps** (Entity 5) wait folded up around corners and hunt by **sound**.
  Crouch past them, or outrun them and go quiet out of sight. They rear back
  before they grab.
- **Smilers** keep to the dead blocks. They like your torch, won't cross the
  light under a violet lamp, and can't stand it when the tubes strike.
- **Doors** mostly refuse you. Some are storerooms. Some open onto nothing,
  and you come out of a different one. And if someone waves from a warm
  window at the end of a corridor, there is no outside down here.
- **The way out:** the steel door with a **3** scratched into it, once all
  three circuits are up — it drops you into Level 3. A door
  scratched **1** goes back the way you came.

### LEVEL 3 — “Electrical Station” · Survival Difficulty 5

- Extreme Danger. Unsecure. High Entity Count.

An old electrical facility that never got the memo about being abandoned:
inconsistent brick halls, pipes full of something black and scalding, and
autonomous antique machinery that fails lethally — fallen wires, sparking
outlets, exploding generators. The hyper-intelligent entities here plan,
lure, and coordinate. The supplies are endless. So is the attention.

- **The power chain.** The only way down is the elevator in the south
  lobby, and it runs on main power. Open the **sludge valve** in the Boiler
  Room (mind the steam bursts and the black pool beneath it), give the
  lines a minute to build pressure, then throw the **MAIN BREAKER** inside
  the Generator Hall. Throw it too early and it clunks back down in a
  shower of sparks. When the power holds, every lamp in the south halls
  strikes at once — and so does everything that was listening.
- **Base Gamma.** The largest human structure in the Backrooms sits in the
  south-east: warm light, free food and beds, a finger-prick checkpoint
  between you and the elevator lobby, and a copy of **Object 56 — The
  Ultimate Backrooms Cookbook** under glass. It is a safe room: nothing
  down here follows you in, and if you collapse out there, Gamma collects
  its strays.
- **Hounds** (Entity 8) hunt by **ear** and by plan. They ambush from
  junctions, bark to coordinate the pack — faster near your wrong turns —
  and maim rather than kill: a wrenching bite, then they hand you back to
  the walls. Sprinting carries 13 m; crouching, 1.5 m; standing still,
  nothing at all. **Liquid Silence** pours you out of their hearing, and a
  pinch of **Firesalt** [F] burned makes them reconsider their evening.
  The low crawl ducts are too small for them — duck under the fallen
  pipework and the pack loses your line.
- **The station itself.** Black sludge pools burn through boot leather;
  the Boiler Room's steam vents breathe on a rhythm you can time; the heat
  won't let you catch your breath. In the dark **scopophobia hotspots**
  something says your name from behind the wall.
- **Live wires.** Where the ceiling conduit snapped, a bare cable hangs
  into the standing sludge, breathing white arcs in bursts — quiet, then
  a crackling charge, then a strobing discharge. The pool under a
  sparking wire is a live terminal: step in while it discharges and the
  current goes through you (sanity gone, a glitch spike, and your legs
  forget their job for a second). The arcs always warn first — cross
  between discharges, or walk around.
- **Behind the bars.** Indestructible gates seal most of the level off.
  Behind them: a headless Greek statue (with something tall crossing
  behind it now and then), pools of sludge, and **purpur** — brick
  noclipped purple and glowing, with half a Hound still coming through
  the wall.
- **The four rooms.** Generator Halls, Boiler Rooms, Assembly Lines (the
  belt never stops) and Sanctums give this level its infamous
  **abundance**: Almond Water, batteries and Firesalt restock themselves
  by unknown means. Crates here are generous — take everything.
- **The way out:** the powered elevator, down — to Level 4. The steel door scratched **2** on the west wall goes back to
  Level 2; the way to the elevator lobby leads through Base Gamma.

### LEVEL 4 — “Abandoned Office” · Survival Difficulty 1

- Safe. Secure. Minimal Entities.

An empty office building, frozen at 4:47 PM: pale drywall halls, cubicle
fields nobody sits in, monitors still glowing with the last afternoon's
work. Most of the windows are blacked out from the inside — and the few
that aren't are traps. This is classified the safest floor in the
building, and it is also the best-stocked: wander, gather, and leave
before the standing figures notice you.

- **Base Omega.** The second M.E.G. base occupies the south-west corner:
  guarded elevator lobby, bunks, lanterns, a directory board, and more
  Almond Water than anywhere else in the Backrooms. It is a safe room —
  nothing here follows you in. Take the flashlight on the table; the
  floors below are darker.
- **The staffing problem.** The way down is the **staff stairwell** in the
  south wall, dead centre — and its electronic lock wants the yellow
  **staff keycard**. The card lives on the desk of the **Security Office**
  in the far **north-east** corner, under four camera screens. Swipe it at
  the reader beside the door; until you do, the reader just blinks red.
  The phone on that desk rings sometimes. Nobody has ever answered it in
  time.
- **Safe floor, steady nerves.** Level 4 never drains sanity: not in the
  dark wing, not near the Dullers. Base Omega still restores it.
- **Windows that should have stayed blacked.** Sixteen perimeter windows
  are boarded black. Three still glow warm — a lit room that is not a
  room, a figure raising one arm in greeting. Do not use them to look.
  Looking through one [E] steps you into it for a moment, spikes the
  glitch and throws you back — but costs no sanity.
- **Dullers.** Tall, grey, featureless figures stand motionless between
  the far cubicles. They never move, and they never need to: stare at
  one and it gets under your skin, but on this safe floor it costs no
  sanity. Acknowledge, walk on.
- **The dark wing.** The south-east server rows never slept and never
  lit: racks blinking in the black, ceiling lights dead. There is a memo,
  batteries and a bottle of Almond Water down there, if you want them
  badly enough. It is the only genuinely dark corner on the floor —
  bring a light.
- **Supplies.** Break-room vending machines marked FREE, coolers in the
  halls, a counter of bottles: Level 4 is where wanderers stock up before
  Levels 5 and 6. There is no rationing here — take everything that fits.
  Nine memos are scattered around; the Base Omega house rules are worth
  the read.
- **The way out:** keycard from Security, swipe at the **STAIRWELL** door
  (south wall, centre), and descend the cold steps — into **Level 5**. The
  elevator you arrived on still stands in Base Omega's west wall — ride it
  back up to Level 3 any time.

The title screen lets you enter any level directly; surviving an exit
carries you (and your inventory) into the next one.

### LEVEL 5 — “Terror Hotel” · Survival Difficulty 2

- Unsafe. Unsecure. Low Entity Count.

An endless hotel, built in the 1930s and furnished with 1920s antiques.
Mahogany-red halls lined with gold-ornate wallpaper, numbered guest doors
whose numbers follow no pattern, and **smooth jazz that plays by itself**
from vintage turntables nobody wound. It is almost clean — too clean — and
something is always just behind you: a whisper, a tap on the shoulder, the
watching eyes in the aged paintings. There are three areas, and the way
down is hot.

- **The Main Hall.** The corridor maze: mahogany walls over dark-wood
  wainscot with a chair rail and crown molding, **carpet runners** down the
  corridors, dark walnut and white-marble floors, and **brass elevator
  fronts** whose indicator plates read 12, then 13 struck out in red. The
  halls are actually furnished — **bookshelves, sofas, consoles, sideboards,
  grandfather clocks, armchairs, hat stands, umbrellas and potted palms**
  against the walls — and hung with **twenty gilt paintings**; look too long
  at the portraits and the eyes are already on you.
- **The guest rooms.** The dead ends of the corridors are real, enterable
  **hotel rooms**, fourteen of them, each with a numbered placard, a glazed
  transom over the door and the door itself standing open. **Nine are made
  up**: bed, nightstand and lamp, wardrobe, writing desk and chair, steamer
  trunk, a painting over the bed, sometimes a **DO NOT DISTURB** tag. The
  other five are stripped — a suitcase that was never unpacked and a
  folding chair, the dust wiped away. Rooms are re-papered in green or navy
  damask, and a few hold **Almond Water**. Stepping into a room for the
  first time tells you which kind it is.
- **The reception desk.** In the arrival lobby: a marble floor with a
  carpet medallion, a mahogany counter with **key cubbies and keys still
  hanging in them**, a bankers' lamp, a ledger — and a **brass desk bell**.
  **[E]** on the bell rings it. Nobody comes. The **guest register** on the
  desk can be read (it is worth the read: arrivals, no departures, and one
  entry dated tomorrow).
- **Light.** The hall is lit from the **ceiling**: a flush milk-glass lamp in
  every corridor cell and every guest room (a few bulbs are dead, a few buzz
  and stutter), ornate **pendants** over the corridor junctions and the
  lobby, and **wall sconces** — candle flames and frosted electric bulbs —
  for warmth. The Ballroom keeps its chandelier, the Boiler Room hangs bare
  bulbs on a flex. The halls light themselves; the flashlight is for the
  corners the house has forgotten.
- **The Beverly Room — “The Eternal Ballroom.”** A chandelier-lit hub with
  a small fanciful table in the centre: cold glasses and an **unfinished
  game of Mahjong**. Doors run around all four walls (all locked), and the
  room is dressed with a sideboard, velvet sofas, armchairs and palms. The
  jazz is warmest here, and it is the one calm room on the floor — your
  sanity recovers under the chandelier. Nothing follows you in.
- **The Boiler Room.** Hot, steamy, and choked with vintage machinery and
  intertwined pipes; **Almond Water** weeps from the joints. Two corner
  **furnaces** radiate heat that sits on your chest (your stamina will not
  recover), and **pressurised steam vents** hiss on and off — stand in one
  and it scalds. Cross the open middle to the far wall.
- **Deathmoths.** Pale, dust-winged moths nest in the dark corners and
  swarm when you get close, fraying your sanity the longer you linger.
  **Keep your flashlight on them** (look at the nest with the light on) and
  they scatter. There are nests all through the halls — and in the Boiler
  Room.
- **The elevator.** A copper-cage elevator stands by the stairway, its
  buttons running 1–382. Floors 1–12 just move you around the same level;
  **13 and up are death**. It is not a way out. Do not press 13.
- **The dark oak door.** Somewhere out in the Main Hall, set into a stretch
  of corridor wall that has no room behind it, is a door the hotel did not
  build: **dark oak, no number, no keyhole**, its casing older than the
  wallpaper around it, and **cold air coming under it**. Nothing in the
  hotel refers to it. **[E]** opens it onto **Level 9** — a street at
  midnight, two blocks of houses, and no hotel anywhere behind you.
- **The way out:** cross the hotel to the **Boiler Room** and take the
  **deep door on the far (east) wall** — the way down to **Level 6**. Mind
  the heat and the steam on the way. The **stairway** by the elevator
  climbs back up to **Level 4** any time.

Level 5 is reached from **Level 4** (descend the staff stairwell) and is
also selectable from the title screen for a direct run.

### LEVEL 6 — “Lights Out” · Survival Difficulty Unknown

- Pending. Unsecure. No Documented Entities.

A series of tight, cold, smooth concrete hallways in **total darkness**.
No light permeates this level — flashlights and lamps brought in simply do
not function. It is eerily silent, like a soundproof room, and the wiki's
survival-difficulty class for this page is still *pending* (the picker shows
`UNKNOWN`; no number is invented). There are **no documented entities** — the
danger is the isolation itself: paranoia, dread and auditory hallucinations
(scuttling, breathing, whispering) that drain sanity the longer you stay.

- **Arrival & layout.** You start in a small tight-concrete maze (9 × 9
  cells, 3.3 m corridors, every run freshly seeded), facing a stencilled
  `LEVEL 6 / LIGHTS OUT / FOLLOW THE WATER` plate. Corridors carry dead
  recessed troffers, sealed steel service doors, vents, conduits, floor
  drains, cold painted steel trim and worn sign plates — all procedural
  canvas PBR textures (`l6Wall`, `l6Floor`, `l6Ceil`, `l6Steel`), merged to
  one draw call per material (7 bins).
- **No light works.** Ambient/hemi light is zero and fog is black. The
  **Flashlight** item is dead weight here: pressing use clicks and toasts
  *"Level 6 eats light…"* without ever switching on (its battery is not
  drained). Only the title-screen preview lamp (below) is ever lit, and it
  is disposed the moment play begins.
- **The World's Quietest Room.** A protected dead-end outpost a few cells
  from the arrival: a steel plate reading `THE WORLD'S QUIETEST ROOM / DO
  NOT FLIP THE SWITCH`, a figure's wall-mounted **light switch** with a
  lever, a steel table holding **Almond Water**, and a pinned warning note
  (`l6-switch`). **Do not flip the switch** — using it does nothing to the
  dark, costs **7 sanity** and spikes the reality glitch. The wiki's lone
  occupant begs you to flip it; the note explains why you should not.
- **Whisper dead-ends.** Two other protected dead ends hold floor drains
  and wall grilles. Standing within ~2.35 m of one fires breathing and
  whispering, drains sanity rapidly, and warns you to step out of the red
  ring. Everywhere else the isolation itself drains sanity slowly
  (`playerEffect.sanity = 0.45/s`).
- **Sound waves — the accessibility visualiser.** Because the level is
  black and nearly silent, sound is rendered on the floor and ceiling
  (and at the screen edge) so muted or hard-of-hearing players can still
  navigate. Waves are timed by game logic, not audio output, so they work
  at 0 % master volume or with Web Audio suspended:
  - **Exit — pale-blue double ring.** The east-wall **stairwell** at the
    far south-east cell drips water into a wet landing; a pale-blue double
    ring expands from that drip **along the corridors** (a per-maze
    path-distance field, not through walls), repeating every ~7.2 s. When
    the stairwell is off-screen, a small **pale-blue double arc** at the
    screen edge points to it, clearer the closer you are (by *path*
    distance). The `l6-waves` note beside the landing explains the code.
  - **Danger — dark-red serrated ring.** Each whisper dead-end emits a
    dark-red **saw-toothed** ring that likewise travels the maze paths.
    Off-screen, a red **jagged arc** points toward it, clearer when close.
  - **Footsteps — faint white ring.** Your own boots (every 1.4 m walked)
    leave a very faint white ring expanding out to ~6.6 m and fading over 1.5 s.
  - All rings share **one ShaderMaterial** over two meshes (floor + ceiling
    sheets) sampling a single RGBA half-float `DataTexture` of the three
    path-distance fields; no material is created per wave, nothing is
    added to scene lighting, and all envelopes are smooth (no harsh
    flicker). Up to 4 footstep slots are pooled; exit/whisper waves are
    fixed slots.
  - **Settings toggle:** `SETTINGS → GENERAL → SOUND WAVES` switches the
    visualiser on/off (persisted). It is **forced on whenever Master
    Volume is 0 %**, so a muted player always gets the visual cues; the
    hint under the toggle reads `AUTO-ON AT 0% VOLUME`.
- **The title-screen preview lamp.** While Level 6 is being previewed in
  the title picker, one dedicated weak cold **SpotLight** near the spawn
  (with a 1024 shadow map, slight shadow bias, gentle breathing brightness
  and occasional soft dipped flicker) lights just enough of the arrival
  cell to show the concrete walls, dead troffers, conduits and spawn sign.
  Pressing **ENTER** makes it flicker five times over exactly **1 second**
  and then **dispose itself** (light, target and shadow map removed) —
  gameplay is pitch black. Choosing Level 6 again from the title screen
  creates a fresh preview lamp; the preview never persists into play.
- **The way out:** follow the blue rings and the dripping water to the far
  south-east cell and walk east through the **steel-framed stairwell**
  (`STAIRWELL · LEVEL 7 / WATER BELOW`) — the exit to **Level 7**, where the
  stairwell comes down onto a landing in the sea's entrance room. The stair
  is also the way back (the room's `back` volume climbs to Level 6). The
  wiki's other exits (the rare cold metal door to Level 129 and the tripwire
  to Level 6.1) and Level 4's Base Omega entrance are documented lore only
  for now.
- **How you get here:** the **deep door on the far (east) wall of Level
  5's Boiler Room**, or directly from the title screen picker. Level 6
  also has its own low, near-silent Web Audio ambience (almost no hum or
  room tone) plus three Level 6 one-shots: `drip` (stairwell water),
  `breath` (whisper dead-ends) and `lightSwitch` (dry clack, no hum).
- **In-game notes:** `l6-arrival` (outside the entrance), `l6-switch`
  (pinned beside the quiet-room switch) and `l6-waves` (beside the
  stairwell landing).

Level 6 is reached from **Level 5** (the deep Boiler-Room door) and is
also selectable from the title screen for a direct run.

### LEVEL 7 — “Thalassophobia” · Survival Difficulty 4

- Unsafe. Unsecure. Presence of Hostile Entities.

An **impossibly large ocean** that seems to stretch in all directions, under
a high **concrete ceiling** with a dim, sourceless daylight coming through
it. The level is two rooms: the **entrance room** at the bottom of Level 6's
stairs — bookcase, coffee table, one chair, a working fluorescent, carpet
with a puddle no deeper than a puddle — and the **sea**. As the wiki has it,
the entrance room is **carved into the concrete ceiling**: its floor is flush
with the lid's underside, nothing sits on top of the ceiling, and the doorway
is a **hole in that floor, 4.5 m above the water**. This build also hangs the wiki's rope: a taut **guide cable** from
the doorway down to the cave, knotted at three rock spires, so the descent
(and the way home) can be found in the dark.

- **Arrival.** You come down Level 6's stairwell onto the room's steel
  landing (`y = 5.34`) facing the doorway. Step into it and you fall the
  wiki's four and a half metres into the sea. Drifting past the doorway edge
  while below the floor keeps you falling into the water (the room floor is
  only handed back when you are at or above it), and the room's walls only
  exist at room height, so a diver under the ceiling is not boxed in. The
  stub of a rope ladder on the doorway lip climbs back up (`E`), and the
  **stairs** behind you go back to Level 6.
- **The water.** One `ShaderMaterial` draws the whole 640 m sea: five
  directional swells displace the surface and the *same* wave function is
  differentiated per pixel for the normal, so the shading is smooth even
  though the mesh is coarse, and three crossed fine chops break the
  highlight into **ripples that travel**. From above the surface is a dark
  body with the concrete ceiling mirrored off its crests and a sparse lace
  of foam; from below (`gl_FrontFacing`) it is a pale, moving **lid of
  light** with the swell rolling across it. `waveHeightAt()` mirrors the
  GLSL in JS so the camera, the wake rings and the physics all sit on the
  same surface. Swimming at the surface leaves a trail of **wake rings**;
  the ceiling drips onto it and leaves its own.
- **Lặn / nổi — dive and surface.** In the water the player floats with their
  eyes just above the waterline (the float height tracks the swell).
  **DIVE = the sprint key** (`Shift`, or the on-screen **DIVE** toggle),
  **RISE = the jump key** (`Space`, or **JUMP** held), and with
  neither held the water slowly lifts you back to the surface. `WASD`/the
  joystick swims at 2.75 m/s (3.3 while diving); sprint is disabled in water,
  footsteps stop and the camera picks up a swimmer's sway and roll.
- **The BREATH bar (new HUD row).** Under the water a **BREATH** bar appears
  under the stat block and burns down — faster the deeper you are
  (`2.0 + min(1.4, depth × 0.024)` per second, so a lungful is a minute at the
  surface and ~35 s at 60 m). Above it, it **refills** after a beat. Level 7
  **never drains sanity on its own**; the only drain in the level is a
  **drowned breath** — with the bar at zero, sanity falls
  (`2.8 → 6.2`/s by depth), the glitch spikes, and the screen starts biting
  in at the corners. Air comes back four ways: surface, one of the four
  **air pockets** (each spire crown, and one at the pipe circle — marked by
  rising bubbles), the Level 6 landing, or collapsing.
- **Depth zones are the lighting.** `daylight` (0–12 m), `twilight`
  (12–45 m), `midnight` (45–90 m) and the `abyss` (90 m+) each carry their own
  background, fog colour/density and ambient levels, and `updateLevel7()`
  **fades** between them (background, fog, hemi and ambient all lerp at
  1.7/s) while a CSS `#waterTint` overlay deepens with the eye depth and an
  audio lowpass muffles everything. The surface reads as the wiki's dim
  daylight; by the Midnight zone nothing in the scene is lit at all. A
  **marine snow** field of motes rides with the camera under the water.
- **What is down there.** Bones and rusted metal thicken with depth (the
  wiki's Twilight is *defined* by them), full **skeletons with wrong jaws
  and flippers** lie in the Midnight zone and pile up at the pipe circle,
  the abyss floor is a **carpet of synthetic fibre** with mountains of tar
  and rock, and bubbles rise from something below.
- **The Thing On Level 7.** It keeps the Midnight zone and the upper Abyss:
  below 30 m its threat grows with your depth, and it rises. Its life in
  perpetual darkness has left it **painfully sensitive to light** — a lit
  **flashlight** within 24 m drives it off (and the flashlight branch of `F`
  says so on this level). At full threat it catches you and leaves you
  face-down on the entrance room's carpet.
- **Tiny (Entity 720).** A long pale thing patrolling the Daylight and
  Twilight. It is **acute of hearing**: swimming is loud, so swim still,
  **pour Liquid Silence**, or get to the surface; it never hunts by sight and
  it never leaves the upper water. The **bell** in the pipe circle's platform
  makes a noise loud enough to hurt — *“the only thing that will stop it is
  noise loud enough to hurt.”*
- **The way out — two of them, as the wiki has it.** The **cave** in the tall
  mountain out from the doorway is a slot canyon that runs from the islet's
  crown down past the Midnight line; get below 40 m inside it and you cross
  into **Level 8** (COMING SOON — the main route). Ninety-five metres west
  and seventy-eight metres down, the **massive underwater pipes and stone
  pillars** stand around a circular stone platform with a **wooden door in
  its floor** — that one is `E`-usable and takes you to the built
  **Level 9**. The guide cable's third spire is the last marker before the
  dark, and the air pocket on the pipes is the only breathe on that leg.
- **Supplies.** Almond Water in the entrance room and at **Fort Surrender**
  (the tar-sealed furniture outpost on the nearest island, 4–9 hostile
  inhabitants, per the wiki — nothing steps out of it in this build), a
  battery, and three notes: **`l7-arrival`** (under the almond water, on the
  coffee table), **`l7-fort`** (nailed to a tar-sealed table leg) and
  **`l7-cable`** (wrapped round the guide cable at the second spire, 24 m
  down).
- **Sound.** The level's own ambience (distant hum, a low drone, a rumble
  that is the sea, a thin whirr) plus the one-shots it needs: **splash** on
  entry, **waves** rolling in, **stroke** while swimming, **bubbles** at the
  air pockets and a **leviathan** call for the two entities. Under the water
  everything is pushed through a lowpass, so the level gets quieter the
  deeper it gets.
- `node scripts/check-level7.mjs` (or `npm run check:l7`) is the level's own
  contract test: the doorway hole, the water probe against the swell, dive
  and surface through the real `PlayerController`, the breath bar emptying
  and refilling, both exits, every air pocket and 300+ frames of the depth
  descent.

Level 7 is reached from **Level 6** (the steel stairwell in the far
south-east cell) and is also selectable from the title screen for a direct
run.

### LEVEL 8 — “Cave Systems” · Survival Difficulty 4

- Unsafe. Unsecure. High Entity Count.

A **sprawling network of underground caves** — cold, dark, and fraught with
peril. Organic karst chambers and twisting phreatic tubes: no grid, no flat
walls, no boxes. **The 9th Road is the only ground here that behaves** — the
M.E.G. route marked every fifty metres with a plate, through the level's
**islands of stability**, where space and gravity are what they should be.
Off the road they are not: tunnels loop back on themselves, the floor pulls at
a slant, and the dark gets into your head.

- **Arrival.** You surface in the **entrance pool** — a lake of almond water,
  cold enough to hurt — and wade out past a dead wanderer in an orange caving
  suit (his pack is the first note in the level, and a battery). The M.E.G.
  sign at the water's edge is the only thing painted here that glows:
  *WELCOME TO THE 9TH ROAD — M.E.G. OUTPOST (8.7 MILES | 14 KM) — Help is
  ahead! Stay strong.*
- **The 9th Road.** A pale, trodden strip worn down the middle of the floor,
  and a plate every ~50 m counting the way (**Marker #68 … #73**). The road
  runs, west to east: the **arrival pool** → the low phreatic **tubes** →
  **Hyperspace Lane** (walls of glowing bacteria, a clear stream, xenon
  marbles at the bottom, and **light guides** that drift ahead of you) →
  **Rottnest Jungle** (giant bioluminescent fungi, ceiling vents with death
  rats in them, and the **Amor Incrementum temple** on its hill — walk up it,
  it is holy ground and nothing there will touch you) → **New Movile Cave**
  (hot, humid, reeking: the air turns **toxic** after ~16 s and the gas meter
  in the objective counts down) → **Handyland** (a forest of **stone hands**
  up to the size of oak trees, glowing blood-red with moss, under its own
  rain and a faint aurora — and a large human-shaped thing at the edge of
  your light that is only ever there when you are not looking straight at it)
  → **Outpost “Hollow Nest”** and the Harmouth camp (tents, crates, a fire —
  the **safe haven**: sanity recovers in its ring) → **the Breakdown** (the
  roof came down; some of the boulders never landed — do not touch the
  floating ones, they fall) → the **gate**, and the **mouth**, where the rock
  turns to sand, the sand to gravel, the gravel to asphalt, and the light at
  the end is **Level 9**.
- **Off the road.** The **Loop** is a phreatic tube that leaves Rottnest
  Jungle and comes back into it, and the gravity pockets (the Loop, the
  Breakdown) tilt the camera and pull your sanity. **The Hive** hangs off
  Handyland: an arachnid colony around a **Veiled glyph** — high sanity drain,
  a warning sign before it, and a note worth reading at the edge. Do not go
  in.
- **Hazards.** Cold water: wading is slow and drains you. Gas in New Movile.
  **Hands of Tar** pools (boiling black pools — a hand reaches if you come
  close). Spider nests in the Hive. **Floating rock**: brush one and it comes
  down like a dropped church. **The stalks of Handyland.** And the dark
  itself: no flashlight, no sanity.
- **Entropy.** Level 8 eats batteries: the flashlight drains **1.8× faster**
  here, the way the wiki says time runs fast down these caves. Carry two.
- **The way out.** East, along the markers, through the mouth: walking past
  the exit line noclips into **Level 9** (the suburbs).
- **Supplies.** Notes `l8-arrival`, `l8-road`, `l8-hive`, `l8-outpost`,
  `l8-road-end`; Almond Water (arrival shore, Rottnest, Handyland, outpost);
  batteries (the dead man's pack, the Hive, the outpost); an Energy Bar at
  the outpost.
- **Sound.** No mains hum worth the name — a low stone drone and a cold
  rumble underfoot; drips that come from everywhere, breath for the gas,
  skittering for the Hive, a thump for falling rock, a sting for the stalker.

Level 8 is reached from **Level 7** (the slot canyon in the mountain) and
is also selectable from the title screen for a direct run.

### LEVEL 9 — “The Suburbs” · Survival Difficulty 5

- Unsafe. Unsecure. Moderate Entity Count.

An infinite suburb at midnight — and it really is infinite: the streets are
built in 36 m tiles around you as you walk and taken down again behind you, so
there is no edge to find in any direction, only the fog. Identical streets of
small furnished houses, lawns nobody has ever mowed, chain-link and picket
fences — and **wet black asphalt that has never been painted**, going on past
the point where the fog takes it. **Every street is lined with trees**: leafy canopies closing over the
kerbs, bare winter branches, the odd pine, all of them throwing their shapes
across the road the way a street does at night. **Power lines sag from pole to
pole** overhead, humming at a frequency the lamps do not. There is no moon over
this level — the sky is one flat overcast, and the light in it comes from the
few lamps still burning and the porches of houses nobody is in.

- **The street.** Your light and the street lamps, and that is the whole
  lighting budget of this level. **Most of the lamps are dead**; a handful
  still have power and hum two houses down, some stutter and flicker, and a
  few porch lights on the block are on for nobody — all of them the same porch
  light. Wet asphalt, puddles that hold the light, **dead leaves in the
  gutters**, stone sidewalks with an edge you can follow in the dark.
- **No edge, and no end of the block.** The suburb streams: detail out to
  about 40 m, silhouettes beyond it, then the mist. Walk far enough in any
  direction and the houses behind you are taken down again — including, on
  paper, the one you came out of. Nothing you have already done is undone:
  a note you read stays read, a house you emptied stays empty.
- **The houses.** **The front doors are not locked.** About one house in every
  block stands open — carpet, a sofa, a bed, a fridge that is cold with no
  power behind it, a television that has never had a picture, a clock stopped
  at twelve. Everything is new and nobody has ever lived in it. Some doors are
  locked, and knocking only gets you the sound of somebody deciding not to
  answer. Out past the end of the block, if you walk far enough, **two houses
  are clipped inside each other** — physically impossible and exactly as
  described by the only survivor who came back with a map.
- **The mist.** It gathers **where the lamps have gone out**, in patches on
  the road, and it drifts. It is not weather: it is **how The Mangled gets
  in**. Stand in a patch and it fills your lungs — sanity draining faster the
  longer you stay — and at the point where you would have turned back, **the
  mist parts and something with too many joints is standing where you were
  looking**. You do not die. You come to on your own porch with the lamp on
  and your heart slamming, and the street is exactly as you left it.
- **Thresholds.** Nothing out there crosses a doorway. A porch, a lawn, a
  room with four walls — inside a house you are safe, and the mist cannot
  follow. Use them. **Deathmoths** drift around the lamps that still work,
  grey and slow, and they come for the light.
- **The way out: north, on any street.** Watch the **arrow boards** bolted
  above the kerb. They only ever point north, and they count the miles down as
  you walk — **180 MILES**, **140 MILES**, **100 MILES**. Every north–south
  street gets there: **every 180 m the street ends under a LEVEL 11 gantry**, a
  board across the road with a curtain of mist hanging under it. Walk north
  under one — on the road or on either sidewalk — and you are out. That is the
  whole trick of the level, and it is the same trick on every street in it:
  there are as many ways out as there are streets, and a hundred miles of them
  going north. Walking back south over the same line does nothing at all.
- **The walkway out (to Level 10).** On your own arrival block the north-east
  lot is not a yard: a gravel path runs in off the top street, a **stile**
  crosses it, and **wheat stands on the far side** — the only warm colour on
  the whole street. Climb the stile (`E`) and you step out of midnight into
  Level 10. It is the wiki's own way in: *walkways in Level 9 that lead to
  grass fields may lead one to this level.* **Coming soon:** the other
  walkway on the page (Level 9.1) is not built.

Level 9 is reached from **Level 5** (the dark oak door in the Main Hall) and is
also selectable from the title screen for a direct run.

### LEVEL 10 — “Bumper Crop” · Survival Difficulty 1

- Low Environmental Risk. Unsecure. **No Hostile Entities.**

For a moment you think you have escaped. An **endless pasture of wheat and
barley**, cut into plots by lines of trees and shrubbery that all stand at
exactly the same height, under a **flat leaden sky that never changes** — no
sun, no night, no shadow moving anywhere. Light rain comes and goes in
twenty-minute spells and changes nothing. The only clock is the wind going
over the crop in long slow waves.

- **The field is infinite.** Like the suburb it is streamed: 48 m plots are
  built around you as you walk and taken down behind you, so the crop runs to
  the fog in every direction and there is no edge to reach. Every plot is a
  pure function of its cell — the crop, the hedgerow, the barn, the lake,
  the mounds, all of it — so a plot you walk away from comes back exactly as
  you left it. **The crop sways**: the wind is a shader on the wheat, so the
  whole field goes over at once when a gust comes through.
- **The hedgerows.** Lines of trees and shrubbery divide the plots. The wiki
  is oddly insistent about them: the species vary, the heights do not — none
  of them ever outgrows another. They are walkable-through, and the trunks
  are the only thing out here that stops you.
- **The tall grass.** The plough does not reach everything. A strip of
  waist-high wild grass runs along the foot of every hedgerow, and most plots
  have a patch of it out in the crop where the ground is low — the first one
  is a few metres east of the stile you come over, and it is taller than you
  are. Walk into it and the whole patch moves as one body when the wind gets
  under it. Seed heads catch in your sleeves. Nothing lives in it.
- **Barns, stables, sheds.** Empty board buildings with stone sills standing
  around the plots with **wood and nails still in them**. The **barns and
  stables you can walk into** — the door is a **sliding leaf** hung on a rail
  over a cart-wide doorway in the south wall, pushed back and left open — and
  inside you will find what a wanderer could carry: Almond Water, Energy
  Bars, batteries, and sometimes a page left for you. A barn's interior is
  the level's safe ground. **A barn's hay loft is real:** a staircase of eight
  risers climbs the west wall to a boarded loft at 2.4 m, and you can walk up
  it, stand on it, drop off its edge, and look down at the bales stacked
  under the roof (the ladder that used to lean there went nowhere — the stair
  does). The **sheds are padlocked**; knocking gets you nothing.
- **The lakes.** Water stands in the low ground at **one consistent
  elevation** — the soil here will not take it — and the shore around each
  one is bare dirt and grass the plough never touches. The wiki had it
  tested: **safe to drink**, no algae, nothing living in it but microbes, and
  an earthy taste. `E` at the shore stone to drink: it settles your nerves.
  Wading through the middle costs you speed. *(The water goes somewhere else
  on the page — the aquatic levels — but nothing is built down there yet.)*
- **The worm mounds.** The level's one hazard, and the wiki is blunt about
  it. Heaps of turned soil sit in every plot with **something under them**.
  `E` digs: one spadeful gets you what somebody buried — a jar, a bar, a
  battery, a page — and fills the hole. **Dig the same hole a second time,
  past a metre, and the soil comes up**: a metre is all the dirt there is, and
  under it is a mass of worms with no bottom to it. They come out all at once,
  over your hands and your boots, looking for skin — it spikes the glitch
  and shoves you onto your back in the wheat, though on this safe floor it
  costs no sanity. One dig is a gamble worth taking. Two is
  how people from the survey teams stop putting their hands in water.
- **The canola.** A patch of yellow flowers in the gold, exactly where the
  wiki says one turns up. Stepping into it is offered, and it does not take
  you anywhere: Level 184 is not built. The patch is real, though, and it is
  the only yellow in the level.
- **The way out: the road.** Dirt tracks run through the pasture — **two ruts
  and a strip of grass down the middle**, the way a road looks when cars use
  it, except that no car has ever been seen here. Nothing sown on them
  germinates; they do not regrow. **Find a track and follow it north.** Every
  board beside it says **LEVEL 11** and counts the metres down; at **320 m**
  the track runs under a pair of posts and a **LEVEL 11 board**, with a wire
  fence running out either side and a curtain of mist standing under it. Walk
  under the board, on the track, and you are out. That is the wiki's exit and
  the only one built: *finding a road and following it for a prolonged period
  may eventually lead one to Level 11.* Walking 320 m anywhere else does
  nothing. **Coming soon:** Level 11, on the other side of the mist.

**Rain and fog** are the level's weather and its only real pressure: the fog
thickens while it rains and lifts again after, the crop gets a grey sheen,
and wading slows you and rain delays stamina recovery. On this safe floor
they **never drain sanity** — not in rain, fog, lakes, the canola patch or
the worm mounds — and no sanity ticks down while you simply walk the field.
There is no night to wait for, no
power to fail, and nothing that hunts you. Level 10 is the safest level in the
game — and the one you are most likely to simply walk around in for an hour.

Level 10 is reached from **Level 9** (the stile in the arrival block's
north-east lot — climb it and keep walking) and is also selectable from the
title screen for a direct run.

### LEVEL 11 — “The City That Never Sleeps” · Survival Difficulty 2

- Safe. Unsecure. Low Entity Count.

An endless Western metropolis, empty of traffic and people, aligned in quiet
grid blocks of concrete and glass under a hazy gradient sky — pale blue-grey
up top, warm grey at the horizon, the far avenues dissolving into it. You arrive on a
sidewalk facing north down an empty canyon of skyscrapers. The lights still
work. The cars have no fuel. The city moves its roadworks and billboards only
when nobody is looking.

- **The city is infinite.** It streams in 48 m tiles around you — full detail
  for the three-by-three blocks you can actually see, silhouette towers out to
  ~120 m — so it has no edge, no wall, and no far side of the map. Districts
  cluster: downtown canyons of 20–55 m towers, mid-rise office rows, low
  outskirts with strip lots, pocket parks with benches, and the occasional
  empty parking slab.
- **Two out of three buildings are open.** The wiki's rule holds: about a
  third of them are **solid cliffs of concrete behind mirror-tinted windows**
  — you can knock, but the door is a painting. The rest have a real **lit
  lobby** on the ground floor: a doorway on the street, columns, a reception
  desk, a bench, warm ceiling panels, and a floor that is dry and quiet. Walk
  in. A lobby is a safe haven — sanity recovers inside one, and the HUD tells
  you when you have found it. The arrival block opens on one straight away.
  Outside, nothing drains sanity either: on this safe floor the bar only
  ever stays level or recovers in a lobby.
- **Every facade is painted, not a placeholder.** Buildings carry procedural
  canvas textures at one storey per tile — **glass curtain walls** downtown
  (mullions, spandrel slab lines, a few windows still lit warm), **brick**
  courses with sashed windows, **concrete panels** with ribbon windows and
  damp stains, and **painted stucco** with cracked 4-pane windows — so the
  skyline reads at every distance and the far silhouettes wear the same
  palette and window pattern (no pop-in at the streaming edge). Glass,
  paint and car bodywork reflect a small gradient sky so the canyon shines.
- **The ground floor does business, or did.** Sealed low buildings have
  glass **shopfronts** with a glazed door, a push bar and a real painted
  sign — CAFÉ, LIQUOR, DELI, MARKET, PHARMACY, HARDWARE, LAUNDRY 24H,
  BODEGA — and the tall blocks bolt on **billboards with actual ads**
  (ALMOND WATER, MEGAHILL MALL, CITY AQUARIUM, and one that just says
  LOST? KEEP WALKING.).
- **The streets are dressed, not inhabited.** Streetlamps (most of them lit,
  their heads hanging over the roadway, a green trash bin beside every other
  one), rows of multi-cluster street trees lining every sidewalk, zebra
  crossings, pale-yellow lane lines, cracked asphalt with patched repairs
  and manhole covers, paving-slab sidewalks behind stone kerbs, traffic
  signals stuck on red with blue street-name plates, parked cars you cannot
  start (round wheels, bumpers, dead headlights), roadworks barricades,
  benches, rooftop **water towers** on the tall roofs, vertical orange
  advertising panels bolted to high walls, and loot along the sidewalks:
  Almond Water, batteries, a spare flashlight, and wanderers' notes. Notes
  read like the place was left mid-sentence — because it was.
- **Some towers you can climb.** The taller open buildings are real towers:
  a stair core of concrete risers climbs from the lobby up the east side, and
  every storey is a floor you can walk — desks and chairs, a filing cabinet,
  cold ceiling panels, a rail around the stairwell, and on one of the upper
  floors somebody's abandoned carry (an item or a note). The slab edges are
  honest: you walk up the risers, you do not walk off a slab, and stepping
  into the stairwell hole drops you one storey onto the landing below. The
  roof above the top storey is sealed. The arrival block's hub is a tower, so
  the climb is taught in the first minute.
- **The way out is north, and it is barricaded.** Every ~240 m on every
  north–south avenue stands an **exit gantry**: two posts, a beam, a lit green
  sign panel, and a barricade across the road. Walk into the band past it
  on the street (walking back south does nothing) or press **[E]** at the
  barricade — the mapped avenue ends there. **Coming soon:** what is past the
  barricade is not mapped yet.

Level 11 is reached from **Level 9** (the LEVEL 11 gantry over any suburb
street), from **Level 10** (the LEVEL 11 board at the end of the dirt track),
or from **Level 69** (the end of the service tunnel), and is selectable from
the title screen for a direct run. An ornate white **Window** stands on the
sidewalk ahead of the arrival — the wiki's Window entity — and staring into
it no-clips you to **Level 12**.

### LEVEL 12 — “Matrix” · Survival Difficulty 0

- Safe. Secure. No Hostile Entities.

> “There is a hole under the table of a small white room, and the table won't move.”

A small, brightly lit, white-painted room containing nothing more than a
**table and a chair** — and an adjacent **locked door**. Many wanderers
report entering and successfully escaping; the exact method is unknown, and
survivors rarely remember it. No Entity has ever been sighted here in the
M.E.G. database.

- **Self-censoring.** Any attempt to record Level 12 — a photograph, a
  camcorder, a file uploaded elsewhere — yields a **white image**, a mass of
  noise, or a standard SMPTE testing screen with no colour. Filenames and
  metadata vanish too. In-game, rolling the camcorder in this level does
  exactly that: one white flash, one line of static, nothing saved.
- **Two nooks lead out** — one in the west wall, one in the east — into an
  **infinite white abyss**. The place messes with heads: memories get foggy
  (not permanently). Things **break down** the further from the table you
  go, and random objects and furniture lie scattered out there — the blandest
  junk imaginable, lamps and chairs and tables and drawers, some halfway
  through the floor. An aggressive fog swallows anything past ~35 m.
- **The hole under the table.** In the main area there is a hole under the
  table. It is inaccessible. The table will not move. It will never move.
- **Copycat doors.** Similar doors to the main-area door exist out in the
  abyss — and walking through any of them **brings you back to the main
  room**. That is the whole trick, and it is the part nobody remembers:
  1. **Sit on the original, main room chair** — and remain there for an
     average of **fifteen minutes** (game time here runs fast: 1 real
     second = 1 game minute, so ~15 real seconds of sitting).
  2. **Get up, walk to the door, and try to open it.** It is locked. Try
     anyway. (Do this even if you already know it is locked.)
  3. **Return to the center of the room** and find one of the **nooks**
     that leads into the white open area.
  4. Find one of the **copycat doors** out there. Open and enter it. As
     usual, you will end up **back in the main room**.
  5. **Wait for exactly one hour, no more, no less**, and try the door
     again. **If it doesn't open, repeat the steps.** Try to turn the
     handle as close to the one-hour mark as possible (±5 game-minutes).
  6. If the door opens, it leads to **one of the early Levels** — Level 1,
     Level 4 or Level 10 in this build (the full wiki list also includes
     Levels 19, 23, 25, 34 and 287, none of which are built yet).
- **A clock on the wall** beside the door races 60× — one full hour there
  per real minute — and your captured footage will never show a thing.
- **Entrance:** Level 12 is selectable from the title screen, and a
  freestanding **Window Entity** standing on the arrival avenue of **Level
  11** (the wiki: “several reports say a Window Entity within Level 11 can
  be used as a guideline to safely no-clip in”) is how you stumble in from
  the city. Staring into the window no-clips you here.
- **Sanity:** Level 12 is not a safe floor in this build — the fog and the
  memory leaks take their toll. Bring Almond Water.

### LEVEL 69 — “The Road Trip of Affliction” · Survival Difficulty Unknown

- Unsafe. Unsecure. Unknown Entity Count.

A deserted interstate, dead straight, pinned between two concrete walls and
drowned in **fog thick enough to swallow the far lane**. There is no traffic,
no skyline and no moon: the only light on the road is what you carried in with
you, plus the **hazard blinkers of the cars nobody came back for**. You come to
standing in the open driver's door of one of them, with no memory of parking it.

- **You wake in a car.** The road is not the danger — the road is empty. The
  danger is the gap between one car and the next. **The fog will not come near
  a car**: every abandoned car casts a bubble of safety a few metres across,
  and the fog (and everything in it) stops at the edge. Walk the road car to
  car, following the hazard lights, and get to the service tunnel at the far
  end. Nine cars stand between you and it.
- **The Beings From Above.** Invisible, unkillable, and uninterested in
  introductions: **spider-and-crab legs** that come down out of the dark above
  the road the moment you are between cars. Stand out in the open too long and
  they take you — you wake behind a wheel again, sanity shredded, exactly where
  you last stood by a car. It is not a death. It is a **soft reset**, and it
  will happen again.
- **The Whispers.** Intrusive, negative, and they arrive for everyone in the
  area at once: your own voice from the back seat, other people's memories,
  and running commentary on how long the car will keep you. They fray your
  sanity steadily the whole time you are out of a bubble.
- **The Fragment of Destivinatia (Object 69).** Every car carries one, slotted
  into a hidden compartment under the seat: a triangular sliver of glass that
  is cold in every weather. It is what repels the fog, and it only works in its
  slot — **feel under the seat of the car you wake in** and you will find yours.
  Leave it there. Take it out and your bubble goes out with it.
- **Wretches and Smilers** are out there too, rarely, drawn to a car that has
  been parked too long. Still water on the asphalt, burnt-out coach and box
  truck in the lanes, sodium lamps that have almost finished dying — the rest
  of the road is scenery and silence.
- **The way out:** watch the east wall. At the far end, **a service tunnel is
  cut straight through it, perpendicular to the road** — easy to spot if you
  are watching the walls and impossible to see from the middle. Walk in: the
  fog gives up, and the **roof lights come on one at a time**, for you. That
  is **Level 11** — seventeen hours of one-lane tunnel further on. **Coming
  soon.**

Level 69 is entered from **Level 3**, canonically: very rarely, at the end of a
dead hall, there is an **unmarked door** — no number, no sign, painted the same
grey as everything else — standing open on a small **octagonal room** of bare
concrete that is empty except for **one small car of no recognisable brand**, a
car that could not have fitted through that door. Get in **[E]**. You pass out
within minutes, and seven seconds later the car and everyone in it are gone
from Level 3 without a trace. It is also selectable from the title screen for
a direct run.

### LEVEL 154 — “The Laser Game” · Survival Difficulty 5

- Unsafe. Unsecure. Low Entity Count.

An infinite labyrinth of identical **black-painted stone corridors**, lit
only by dim colored bulbs. There is nothing to fight in the halls — only
the dark, the dust, and the doors. Follow the colored lights to a door
painted with a symbol; behind it is one of the **Laser Game** rooms, and
the only way out of Level 154 is to win one.

- **The corridor section.** Black stone in every direction, a maze that
  twists without end. The temperature rises as you near a laser room —
  and the bulbs tint toward that room's color, so the lights are your map.
  No food, no water, no entities. Just find a door.
- **Five symbol doors, five games.** Each door is **painted with its shape**
  (line / circle / triangle / square / pentagon) inside a glowing colored
  frame, so you can tell them apart from down the corridor. Each is a
  different challenge, and the door **locks behind you** once the game starts:
  - **LINE (light blue).** Weave past the gap-fences and **jump the low
    beams** — plus a **60-second timer** on the far wall. Reach the pendant
    before it hits zero, or the pedestal retracts and the door unlocks (a loss).
  - **CIRCLE (yellow).** Low beams that **slowly rotate** — **jump them** as
    they sweep past. No timer. The weakest beams in the level; a graze here
    only singes you.
  - **TRIANGLE (red).** One sweeping beam and **seven prisms**. Activate all
    seven prisms **[E]** to lift the pendant's casing, then take it.
  - **SQUARE (green).** A solid floor-to-ceiling wall of light with a
    **moving gap**. Time the gap and slip through to the pendant.
  - **PENTAGON (pink).** A **chasing wall of light** that advances from the
    entrance. Sprint the length of the room and grab the pendant before it
    catches you.
- **The beams burn.** Touching a laser costs sanity and spikes the glitch —
  the deeper rooms hit harder. Weave, **jump the low beams**, wait, and read
  the pattern.
- **The way out:** reach the pedestal and **take the pendant [E]**. Winning
  carries you back to **Level 1**, in front of the door you came through.
  You keep the pendant.

Level 154 is entered from **Level 1**: follow the colored fluorescent
lights through the corridors to a symbol door (look for the light-blue
**LINE** door) and step through. It is also selectable from the title
screen for a direct run.

---

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run smoke    # headless check: every level builds and survives a simulated frame
npm run check:l7 # Level 7's own contract test: the water, the swim, the breath, both exits
```

Every visit uses a seed (`?seed=…` in the URL): each level is regenerated,
so the Manila Room, the Red Rooms, the blackout quadrant, the corridor
complexes, the tunnels, the breakers — and Level 3's brick maze, valve,
breaker, barred vistas and elevator — are never in the same place twice.

## Controls

| Default PC binding | Action |
|---|---|
| `WASD` / arrows | Move |
| Mouse (pointer lock) | Look |
| `Space` | Jump — and **swim up / RISE** in Level 7's water |
| `Shift` | Sprint (stamina); in water it is **DIVE / swim down** |
| `Ctrl` / `C` | Crouch (fit under fallen slabs and ducts; walk quietly on Level 2) |
| `E` / left-click | Interact / pick up / read / open doors, crates / throw breakers, turn the sludge valve |
| `F` / right-click | Use held item (flashlight, drink, read…) |
| `1–9` / mouse wheel | Hotbar slot |

On PC, **SETTINGS → CONTROL** lets you click a binding and press a new key;
keybinds persist in `localStorage`. On touch devices, **EDIT OVERLAYS** is
**COMING SOON**.

Mobile: left virtual joystick to move, drag right side to look, on-screen
buttons for Jump / Crouch / Sprint / Interact / Use, tap the hotbar to switch.
In water a sixth button appears — **DIVE**, a toggle that sinks you —
and holding **JUMP** swims you back up.

## Items

**Almond Water** (Object 1 — sanity & stamina), **Flashlight** (battery,
volumetric beam — a liability during a Flickering), **VHS Camcorder**
(scanlines + zoom), **Manila Notes** (lore scraps from wanderers and the
M.E.G.), **Energy Bars**, **Batteries**, **Liquid Silence** (Object 17 — pour
it out and nothing nearby can hear you; on Level 3 the Hounds hunt by ear,
so it buys you exactly that), **Firesalt** (burn [F] — a pinch of cold
orange fire that breaks off a Hound attack; the station's own fuel), **Staff Keycard** (Level 4's yellow staff card — presented to the stairwell reader), and
**supply crates** —
all through a 9-slot Minecraft-style hotbar.

## Presentation

ACES filmic tone mapping + sRGB, UnrealBloom, subtle Bokeh DOF, and a
custom film pass: chromatic aberration, lens distortion, animated grain,
vignette pulse (low sanity), VHS mode, reality tears near exits — plus the
signature **3-orb eye-afterimage** with persistence-of-vision linger when
you stare into a light fixture. Volumetric cones, camera-wrapped dust
motes, reflective puddles, PCF-soft shadows. Each level re-skins the mood:
warm yellow fog and hum-buzz on Level 0; cold grey-green air, machinery
rumble and distant pipe clangs on Level 1; near-black tunnels, live steam and
white, orange and violet lamps on Level 2;
dusty brick halls and purple Sanctum glow on Level 3; an ocean under a
concrete lid with a sourceless daylight on Level 7 — the air fading through
four depth zones into total black, an underwater lowpass, and a swell that
lifts the camera; and on Level 6
*Lights Out* no ambient light at all — pitch black, black fog, a near-silent
soundproof-room ambience, and the **sound-wave visualiser** standing in for
sound so muted or hard-of-hearing players can still find the exit.

Audio is 100 % procedural Web Audio: the 60 Hz mains hum (and its death
during a Flickering), damp-carpet and concrete footsteps, machinery drone,
metal pipe impacts, steam bursts, breakers, too many bare hands on concrete,
whispers and scratching from nowhere, Hound barks coordinating across the halls, a valve wheel grinding
against sludge, one clear elevator bell — and whatever breathes on the other side of a corridor door.

### Main menu

The title screen is a **Liminal Space / VHS found-footage** interface: the live
three.js scene of Level 0 keeps drifting behind a thin UI (no opaque card), with
a subtle vignette, faint scanlines and CSS film grain over it. Branding sits
top-left (`Backrooms ThreeJS` + the muted `Backrooms wikidot playable in webGL`
watermark); the five primary actions — **START**, **SETTINGS**, **WIKIDOT**,
**CHANGE LOG**, **ABOUT** — stack vertically on the left so the right of the
screen shows the world. Buttons slide/fade in staggered, shift horizontally on
hover with a crisp left highlight bar and a fluorescent flicker, and the START
panel is the **level picker** described below. **SETTINGS** opens a translucent
`backdrop-filter` modal with working **Graphics Quality** (Low/Med/High),
**Master Volume**, **Resolution Scale** (50–100 %), **Look Sensitivity** and
a **Sound Waves** toggle (Level 6's visual sound cues; forced on at 0 %
volume) persisted to `localStorage`. The **CONTROL** tab provides persistent
PC keybind editing; on touch devices its **EDIT OVERLAYS** panel is **COMING SOON**.
**CHANGE LOG** shows a concise,
newest-first summary of the Git milestones with dates and times in UTC+7;
**ABOUT** shows the dossier, controls and lore attribution. The **CHANGE LOG**
is updated after every completed change with a short description and its date/time
in UTC+7.
The layout is responsive down to landscape mobile (`100dvh` + safe-area insets).

#### The level picker (START)

START opens `ENTRY POINT // SELECT LEVEL` — a column that keeps the **search box
and the survival-class filter on top**, lets the **level list scroll on its own**
and pins the **dossier, the seed bar and ENTER at the bottom**, so ENTER is
always one tap away whatever the list is doing.

- **One data source.** Every level is one entry in `src/ui/levelCatalog.js`:
  `id` (the `LevelManager` registry key), `num`, `name`, `cls` (survival
  difficulty class), a one-line `summary` for the list row, plus the dossier
  `quote`/`objective` and the HUD `toast`/`collapse` copy main.js hands to the
  game. Adding a level means adding one entry there and its generate/build pair
  in `src/world/LevelManager.js` — the list, the search index, the filter chips
  and the dossier all follow automatically.
- **Class badges.** Each row and the dossier show a colour-coded badge:
  `CLASS 1` green, `CLASS 2` yellow, `CLASS 3` orange, `CLASS 4` deep orange,
  `CLASS 5` red, and **`UNKNOWN`** grey for a level nobody has sourced a class
  for (currently Level 6, whose page's class is still *pending*, and Level
  69, whose page is `SD: unknown`). The class values are
  the repo's own `Survival Difficulty` numbers from *The Levels* above, which
  come from each level's page on the **Backrooms Wikidot** — the same wiki the
  rest of the game cites ([SD class guide](https://backrooms-wiki.wikidot.com/sd-class-guide);
  the exact page link sits in every catalogue entry and behind the `WIKIDOT ↗`
  link in the dossier, with the guide itself credited at the end of the list).
  One caveat, stated openly: the wikidot currently tags Level 3 `sd-class-4`
  while this repo has shipped it as **5** since the level landed, so 5 is kept
  here — it is a single number to flip in the catalogue.
- **Filter chips** above the list (`ALL`, `1`, `2`, `3`, `4`, `5`, `?`) only show
  the classes that exist in the catalogue, in the class colour. `ALL` is pinned
  to the left of the row so it stays reachable when the chips scroll sideways.
- **Search** matches a level number (`2`, `level 2`, `LEVEL2`, `154`, prefix
  match) or its name/aliases (`hotel`, `bumper`, `laser`, `suburbs`) — case-,
  accent- and punctuation-insensitive, filtered on every keystroke and combined
  with the class filter (AND). No match shows `NO LEVEL MATCHES “…”` with a
  **CLEAR SEARCH & CLASS** button that resets both, and filtering can never
  leave the dossier pointing at a hidden level — it re-syncs to the first
  visible one (the live 3D scene only swaps when you tap a row or press ENTER).
- **Keyboard safety.** The search field is a real text field: a keydown aimed at
  it never reaches the game controls (`PCControls` drops events whose target is
  an editable element, and the field stops propagation itself), so typing
  `level 2` works with the space bar and the arrow keys move the caret. The
  first `Escape` in a non-empty field clears the search; the next one closes the
  panel.
- **Phones — full-screen sheet.** On a touch device (`body.touch`, set from the
  same detection the mobile controls use) START stops being a panel in the
  corner and becomes a sheet over the whole viewport: `position: fixed; inset: 0`
  with the safe-area insets as padding, a blurred dark backdrop, and a fade-in
  (not the desktop slide, which used to draw the sheet a few pixels off-screen).
  The branding behind it fades out so the two never print over each other.
  The type around the list is a size down — kicker 9 px, chip labels 12 px, row
  name 12.5 px, row summary 10 px, badge 9 px, objective 10.5 px, seed meta
  9 px — while every control keeps a ≥ 44 px hit area and the input stays 16 px
  so iOS Safari does not zoom on focus.
- **Phones — landscape.** Two columns, because stacking a search box, a chip row,
  a list and the whole dossier leaves no height for the list on a 320–390 px
  tall phone: the class chips ride along the top edge beside the close button,
  the search box sits under them, the list takes the rest of the left column
  (its own scroll), and the right column is the dossier — flavour text (fading
  at the last line when it overflows), objective, class source, seed bar, and
  ENTER pinned to the bottom. Measured with no panel scrolling at all:
  844 × 390 shows 6 levels, 667 × 320 shows 5, portrait 390 × 844 shows all 10
  with the flavour text, 1024 × 768 shows 15. Portrait phones taller than
  640 px keep the quote under the list.

A looping **menu track** (`src/audio/menu.mp3`) plays behind the menu — it
starts on the first user interaction (browsers block autoplay until then) and
**fades out smoothly when you enter a level**, giving way to that level's own
ambience. Its level follows the Master Volume setting.

## Architecture

```
src/
  main.js                     entry: renderer, game loop, state machine, level lifecycle
  shaders/
    dustShader.js             camera-wrapped dust motes
    volumetricLight.js        merged light cones + flashlight beam
    vhsGlitch.js              film/VHS/glitch composite + noclip wall
    steam.js                  pressurised steam vents (Level 2)
    soundWaves.js             Level 6 sound-wave visualiser shader (one shared ShaderMaterial + path-distance field)
    eyeAfterimage.js          3-orb afterimage GLSL (injected into film pass)
  postprocessing/
    composer.js               EffectComposer, bloom, bokeh, ACES output
  world/
    LevelManager.js           level registry: useLevel(name) disposes & boots levels
    SoundWaves.js             Level 6 sound waves: Dijkstra path-distance fields, shared materials, off-screen edge arcs
    textures.js               procedural canvas PBR textures (wallpaper, carpet, concrete, brick, rust, signs…)
    levels/
      level0.js               Level 0 gen: Manila Room, Red Room, blackout quadrant, exit wall
      buildLevel0.js          Level 0 meshes, fixtures, light pool, hallucination figure
      level1.js               Level 1 gen: sectors, corridors, crates, landmarks, exit throat
      buildLevel1.js          Level 1 meshes, Flickering, the Smiler, crates, EXIT doors, pipes
      level2.js               Level 2 gen: 45° tunnel graph, rooms, circuits, tramway, doors, navigation
      buildLevel2.js          Level 2 meshes, doors, breakers, steam, light pool, Smiler, Windows
      level3.js               Level 3 gen: brick maze, rooms, crawls, vistas, sludge/steam anchors, power chain
      buildLevel3.js          Level 3 meshes: valve/breaker/elevator, Hounds (BFS, gait hearing), Base Gamma, purpur
      level4.js               Level 4 gen: office grid, room blocks, cubicle partitions, dark wing, windows
      buildLevel4.js          Level 4 meshes: cubicle fields + live monitors, Base Omega, Dullers, keycard quest
      level5.js               Level 5 gen: hotel corridor maze + Beverly Room + Boiler Room, guest doors, speakers, moth nests
      buildLevel5.js          Level 5 meshes: mahogany halls, ballroom chandelier + Mahjong, boiler machinery, steam, deathmoths, jazz
      level6.js               Level 6 gen: tight 9x9 cold-concrete maze, protected spawn/exit/quiet-room/whisper dead-ends
      buildLevel6.js          Level 6 meshes: merged concrete bins, dead troffers, steel stairwell + wet landing, Quietest Room switch, pickups, title preview lamp, sound waves
      level9.js               Level 9 gen: an INFINITE suburb — pure per-cell generator (hash(seed,kx,kz)) for blocks, houses, trees, lamps, poles, mist, arrow boards and the LEVEL 11 exit rows
      buildLevel9.js          Level 9 meshes: 36 m tiles streamed around the player (detail ring + silhouette ring), per-tile colour bins, instanced ground patch, lamps + haloes + wet pools, mist + The Mangled, interiors, gantries, the field-lot stile to Level 10
      level10.js              Level 10 gen: an INFINITE pasture — pure per-cell generator (hash(seed,kx,kz)) for crop, hedgerows, barns/stables/sheds, lakes, canola, worm mounds, mile boards, ns/ew dirt tracks, fog
      buildLevel10.js         Level 10 meshes: 48 m tiles streamed around you, per-tile bins, alpha-tested crop tufts with a wind shader, barns you can enter, lakes + reeds, rain/mist instances, worm eruption, the LEVEL 11 track gate
      level69.js              Level 69 gen: the highway, nine abandoned cars, lamp standards, the service tunnel
      buildLevel69.js         Level 69 meshes: road/walls/cars in the fog, hazard lights, the Beings From Above, tunnel
      level154.js             Level 154 gen: black corridor maze + five symbol-doored laser rooms
      buildLevel154.js        Level 154 meshes: stone halls, colored bulbs, laser rooms + the Laser Game logic
      level12.js              Level 12 gen: the white room (6.2×4.6 m), one door, two nooks, a 150 m-seeded infinite white abyss, six copycat doors, seeded bland furniture
      buildLevel12.js         Level 12 meshes: table/chair/hole-under-table, white abyss fog, six copycat doors (each teleports you back to the room), fast wall clock, the ritual state machine (sit 15 min → try door → enter a copycat door → wait 1 hour → open)
    entities/
      Clump.js                instanced limbs with two-bone IK, hunts by sound
    props/
      propBuilders.js         thermos / flashlight / camcorder / bar / battery / jar meshes
      symbolTex.js            canvas-drawn shape symbols for the Level 154 doors
      utilityKit.js           pipes, machines, doors, furniture merged into a few meshes per section
      level2Decor.js          Level 2 shell, light fittings, the EL3A wall map
  player/
    PlayerController.js       movement, collision, head-bob, breathing sway
    PCControls.js             pointer-lock mouse + keyboard
    MobileControls.js         joystick, look-drag, touch buttons
    PlayerStats.js            stamina / sanity / battery
  inventory/
    HotbarUI.js               9-slot hotbar
    ItemRegistry.js           item defs, SVG icons, readable notes (all levels)
    InteractionSystem.js      crosshair raycast prompts + highlights
  audio/
    AudioEngine.js            procedural hum, machinery, footsteps, whispers, SFX
  ui/
    Settings.js               persistent menu settings: quality / volume / resolution scale / sensitivity / soundWaves / keybinds
    Keybinds.js               keyboard action definitions, defaults and key labels
    KeybindSettings.js        Settings tabs + PC keybind editor / mobile COMING SOON panel
    levelCatalog.js           LEVEL DATA: one entry per level (id, num, name, class, summary, dossier + HUD copy)
    LevelSelect.js            START panel picker: search, class filter, scrolling list, dossier
```

See [AGENTS.md](AGENTS.md) for the conventions and the recipe for adding
new levels and features — every new level or feature is documented here, in
the README, in the same change (see “README Parity” in AGENTS.md).

## Credits

Lore adapted from the [Backrooms Wikidot](https://backrooms-wiki.wikidot.com/)
— “Level 0 — Threshold”, “Level 1 — Habitable Zone”, “Level 2 — Abandoned
Utility Halls”, “The Manila Room”, “Entity 5 — Clumps”, “Object 1 — Almond
Water” and “Object 17 — Liquid Silence”, “Level 3 — Electrical Station”, “Level 4 — Abandoned Office”, “Level 5 — Terror Hotel”, “Level 6 — Lights Out” (by Bart0nius), “Entity 8 —
Hounds”, “Entity 4 — Deathmoths”, “Level 69 — The Road Trip of Affliction”, “Object 69 — The Fragment of Destivinatia”, “Level 154 — The Laser Game” and “Object 56 — The Ultimate Backrooms Cookbook” (CC BY-SA 3.0), plus the original 4chan backrooms
photograph (Bob Mazza, CC0). Fan-made prototype; not affiliated with the wiki.
