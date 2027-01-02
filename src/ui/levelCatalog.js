// Level catalogue — the ONE place a level's identity lives for the UI.
//
// Everything the title screen needs about a level is here: its id (the
// LevelManager registry key), number, name, survival-difficulty class, the
// one-line summary used by the picker, the dossier quote and the HUD
// objective/ toast/ collapse lines main.js hands to the game. Adding a
// playable level = one entry below + its generate/build pair in
// src/world/LevelManager.js; the picker, the class filter and the search
// index all follow from this array.
//
// SURVIVAL DIFFICULTY CLASSES
// The class on each entry is the number the repo already shipped in its level
// dossier (`diffNum`), which mirrors the SD class printed on the level's page
// on the **Backrooms Wikidot** — the lore source this project already uses
// (see AGENTS.md §1 and the ABOUT modal):
//   · Scale, colours and the "undetermined" class:
//     https://backrooms-wiki.wikidot.com/sd-class-guide
//   · Per-level page (and therefore its class) is in each entry's `wiki` field.
//   · Level 0 / 1 / 4 / 10 → sd-class-1, Level 2 → sd-class-3,
//     Level 5 → sd-class-2, Level 9 / 154 → sd-class-5, Level 3 → sd-class-4,
//     Level 69 → SD "unknown" (the page ships no class at all),
//     Level 12 → sd-class-0 (the page prints SURVIVAL DIFFICULTY: 0).
// Everything matches that wiki except Level 3, which the repo has shown as
// class 5 since the level landed (the wiki's current page tags it 4). The
// repo value is kept on purpose — it is the one players already see — and the
// whole thing is one number to change here if we ever follow the wiki.
// A level whose class we cannot source is `'unknown'` and renders UNKNOWN; we
// never guess a class.

// Class badge palette + label. `cls` on a level indexes this map ('unknown'
// for levels with no sourced class). Colours are set on the element as
// `--class-color`, so the badge, the filter chip, the row stripe and the
// dossier all share one colour per class.
export const CLASS_META = {
  0: { label: 'CLASS 0', color: '#8ad0ff' },
  1: { label: 'CLASS 1', color: '#9be15d' },
  2: { label: 'CLASS 2', color: '#e7d264' },
  3: { label: 'CLASS 3', color: '#f0a24b' },
  4: { label: 'CLASS 4', color: '#f07a4b' },
  5: { label: 'CLASS 5', color: '#ff5d5d' },
  unknown: { label: 'UNKNOWN', color: '#9aa3a8' }
}

// Filter chips run safest → worst, UNKNOWN last. `'all'` is the default.
export const CLASS_FILTERS = ['all', '0', '1', '2', '3', '4', '5', 'unknown']

export const CLASS_SOURCE = {
  label: 'BACKROOMS WIKIDOT — SD CLASS GUIDE',
  url: 'https://backrooms-wiki.wikidot.com/sd-class-guide'
}

export const classKey = (cls) => (CLASS_META[cls] ? String(cls) : 'unknown')
export const classMeta = (cls) => CLASS_META[classKey(cls)]

// `“ T H R E S H O L D ”` — the spaced-out title used by the dossier. Derived
// from the name so the two can never drift apart.
export const styleTitle = (name) =>
  `“ ${name.toUpperCase().split(' ').map((word) => [...word].join(' ')).join('\u00a0\u00a0\u00a0')} ”`

export const LEVEL_CATALOG = [
  {
    id: 'level0',
    num: 0,
    name: 'Threshold',
    cls: 1,
    summary: 'Mono-yellow maze, wet carpet, buzzing lights. No way out but through.',
    aliases: ['lobby', 'yellow', 'manila'],
    quote: 'You awaken to the grating sound of buzzing fluorescent lights and the rancid stench of soggy carpet. A barren, sprawling maze stretches before you, insidiously yellow, frustratingly random.',
    objective: 'Find the <b>Manila Room</b>. Stay sane. Then find a wall that flickers — and throw yourself through it.',
    hudObjective: 'Find the Manila Room — or a flickering wall. [E] picks things up',
    hudObjectiveAlt: 'Find the Manila Room — or a flickering wall.',
    toast: 'You are alone here. The Isolation makes sure of it.',
    collapse: 'You don\'t remember the walk back. Your throat tastes of carpet.',
    rating: ['Safe.', 'Secure.', 'Unconfirmed Entities.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-0'
  },
  {
    id: 'level1',
    num: 1,
    name: 'Habitable Zone',
    cls: 1,
    summary: 'Concrete halls and warehouse dark. The Flickering hunts anything lit.',
    aliases: ['warehouse', 'flickering', 'base alpha'],
    quote: 'An endless chimera between an underground parking lot and an abandoned warehouse. The hum is gone. The dark is not empty. Distances here lie to you.',
    objective: 'Follow the <b>colored cloth</b> to the others. Survive the <b>Flickering</b>. Then walk until the pipes appear.',
    hudObjective: 'Find the others — or at least their supplies. Green EXIT lights mark safe corridors.',
    hudObjectiveAlt: 'Green EXIT lights mark corridor doors — the only safe dark.',
    toast: 'Level 1 — The Habitable Zone. The silence is yours now. The rest of it is not.',
    collapse: 'You come to under a pipe that shouldn\'t be dripping. Your head is pounding.',
    rating: ['Safe.', 'Secure.', 'Presence of Anomalous Resources.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-1'
  },
  {
    id: 'level2',
    num: 2,
    name: 'Utility Halls',
    cls: 3,
    summary: 'Maintenance tunnels, pipes, tram rails. Most doors down here are locked.',
    aliases: ['abandoned utility halls', 'tunnels', 'el3a', 'breakers'],
    quote: 'Miles of maintenance tunnel, pipes on every wall, machines that grew back after they were stripped. Most of the doors are locked. Some of the lights are violet. Nothing down here needs to see you to find you.',
    objective: 'Follow the <b>tram rails</b> to EL3A. Throw breakers <b>A, B and C</b>. Then find the door marked <b>3</b> — quietly.',
    hudObjective: 'Follow the tram rails. They end at EL3A — the only room down here with good light.',
    hudObjectiveAlt: null,
    toast: 'Level 2 — Abandoned Utility Halls. Unsafe. Unsecure. Walk softly.',
    collapse: 'You wake on concrete with someone else\'s handprints up both your arms.',
    rating: ['Unsafe.', 'Unsecure.', 'Low Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-2'
  },
  {
    id: 'level3',
    num: 3,
    name: 'Electrical Station',
    cls: 5,
    summary: 'Live wires and sludge over brick. Something tall is learning your habits.',
    aliases: ['electrical', 'generator', 'boiler', 'hounds', 'gamma'],
    quote: 'An old electrical facility that never got the memo about being abandoned. The machinery runs itself, the pipes carry something black and hot, and behind the indestructible bars, something tall is learning your habits. The supplies are endless. So is the attention.',
    objective: 'Open the <b>sludge valve</b> in the Boiler Room. Let the pressure build. Throw the <b>main breaker</b> in the Generator Hall. Then take the <b>elevator</b> down — quietly.',
    hudObjective: 'The elevator needs main power. Boiler first, Generator Hall second — and nothing down here hunts by sight alone.',
    hudObjectiveAlt: null,
    toast: 'Level 3 — Electrical Station. Mind the gates. Mind the dark. Mind what\'s listening.',
    collapse: 'You come to in a brick hall, hands cleaner than you left them. That\'s worse.',
    rating: ['Extreme Danger.', 'Unsecure.', 'High Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-3'
  },
  {
    id: 'level4',
    num: 4,
    name: 'Abandoned Office',
    cls: 1,
    summary: 'A frozen office floor, well stocked. The blacked-out windows are not a view.',
    aliases: ['office', 'cubicles', 'keycard', 'omega'],
    quote: 'An empty office building, frozen at 4:47 PM. Almost all the windows are blacked out — and the ones that were not are traps. This is the safest floor in the building. It is also the best-stocked. Wander. Gather. Leave before the standing figures gather too.',
    objective: 'Find the <b>staff keycard</b> in the Security Office (far north-east). Swipe it at the <b>stairwell door</b> in the south wall. Then go down — and take the Almond Water with you.',
    hudObjective: 'Stock up, then find the staff keycard in the Security Office (far north-east). The way down is the locked stairwell, south wall centre.',
    hudObjectiveAlt: 'This floor is safe. The next one may not be — fill your pockets while the water is free.',
    toast: 'Level 4 — Abandoned Office. Safe, secure, minimal entities. The windows were blacked out for a reason.',
    collapse: 'You surface in a quiet office, chair tipped over, coffee still warm. You do not remember falling out of the elevator.',
    rating: ['Safe.', 'Secure.', 'Minimal Entities.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-4'
  },
  {
    id: 'level5',
    num: 5,
    name: 'Terror Hotel',
    cls: 2,
    summary: 'A 1930s hotel where the jazz plays itself. The way down is hot.',
    aliases: ['hotel', 'jazz', 'ballroom', 'boiler', 'beverly'],
    quote: 'An endless hotel, built in the 1930s and furnished with 1920s antiques. Mahogany halls, gold-ornate wallpaper, and smooth jazz that plays by itself from turntables nobody wound. The doors are numbered. The numbers mean nothing. Something is always just behind you.',
    objective: 'Cross the <b>Main Hall</b> to the <b>Boiler Room</b> and take the deep door down. Mind the <b>heat</b>, the <b>steam</b>, and the <b>moths</b>. <b>E</b> interacts.',
    hudObjective: 'Cross the hotel to the Boiler Room and take the deep door down. Mind the heat, the steam, and the moths.',
    hudObjectiveAlt: 'Smooth jazz, mahogany halls, and a ballroom that wants you to stay. The way down is hot.',
    toast: 'Level 5 — Terror Hotel. An endless 1930s hotel. The jazz plays by itself. Do not press 13.',
    collapse: 'You come to on a red carpet, a cold glass sweating in your hand, the jazz still playing. You do not remember sitting down.',
    rating: ['Unsafe.', 'Unsecure.', 'Low Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-5'
  },
  {
    id: 'level6',
    num: 6,
    name: 'Lights Out',
    cls: 'unknown',
    summary: 'Total darkness and cold concrete halls that eat light and sound. Listen for the water.',
    aliases: ['lights out', 'dark', 'darkness', 'quiet', 'concrete', 'silent', 'switch', 'water'],
    quote: 'A series of tight, cold, smooth concrete hallways in total darkness. No light works here — flashlights and lamps brought in simply do not function, and the silence is the silence of a soundproof room. There are no entities on record. What finds you instead is the isolation: the paranoia, the scuttling, the breathing, the whispering. One outpost, “The World’s Quietest Room”, has a figure beside a light switch. Do not flip it.',
    objective: 'No light works in Level 6. Follow the <b>drip of water</b> to the steel <b>stairwell</b> in the far south-east corner (down to Level 7). In the dark, the floor shows what your ears cannot: <b>pale-blue double rings</b> walk the corridors from the exit, <b>dark-red serrated rings</b> spread from the whisper dead-ends, <b>faint white rings</b> are your own boots. <b>E</b> interacts.',
    hudObjective: 'Follow the pale-blue double rings and the water drip to the stairwell (Level 7). Keep out of the red serrated rings. No light works here.',
    hudObjectiveAlt: 'The dark does not care about your flashlight. The water still drips — follow the blue rings to the stairwell.',
    toast: 'Level 6 — Lights Out. Total darkness: your flashlight is dead weight here. The floor rings pale blue toward the water and dark red toward the whispers. Stay out of the red.',
    collapse: 'You come to on cold smooth concrete, hands raw from the walls. The silence has not moved an inch. Somewhere, water is still dripping.',
    rating: ['Pending.', 'Unsecure.', 'No Documented Entities.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-6'
  },
  {
    id: 'level7',
    num: 7,
    name: 'Thalassophobia',
    cls: 4,
    summary: 'An ocean under a concrete ceiling. The doorway is 4.5 m above the water — and you have to hold your breath.',
    aliases: ['ocean', 'sea', 'water', 'thalassophobia', 'dive', 'swim', 'breath', 'entrance room', 'tiny', 'thing'],
    quote: 'An impossibly large ocean that seems to stretch infinitely in all directions, with a high concrete ceiling suspended above the water. The entrance room is the most habitable point in the level and should be used as a home base. Dropping a rope or ladder from the doorway to the surface of the ocean is essential — it is the only conceivable way to climb back up to safety.',
    objective: 'Step through the <b>doorway</b> into the sea. <b>DIVE</b> with the sprint key (SPRINT / SHIFT) and <b>RISE</b> with the jump key (SPACE) — on mobile it is the <b>DIVE</b> button, and JUMP held swims up. Watch the new <b>BREATH</b> bar: black out and your sanity goes. Follow the <b>guide cable</b> and its three <b>air pockets</b> down to the cave in the mountain (46 m) — Level 8. The <b>pipes and pillars</b> 95 m west and 78 m down hide a wooden door: Level 9.',
    hudObjective: 'Step through the doorway into the sea. DIVE (sprint key) / RISE (jump key). Follow the guide cable down to the cave — breathe at the air pockets. The BREATH bar has to last the dive.',
    hudObjectiveAlt: 'The entrance room is the only dry floor here. The sea is 4.5 m below the doorway.',
    toast: 'Level 7 — Thalassophobia. The doorway opens onto open water, four and a half metres down. The room behind you is the only dry floor in the level. The lamp still works. The rope still holds.',
    collapse: 'You come to on the carpet of the entrance room, soaked through, the fluorescent buzzing above you. The doorway is still open. The sea below it has not moved.',
    rating: ['Unsafe.', 'Unsecure.', 'Presence of Hostile Entities.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-7'
  },
  {
    id: 'level8',
    num: 8,
    name: 'Cave Systems',
    cls: 4,
    summary: 'Organic karst caves under a black sky of rock. The 9th Road — M.E.G. markers every 50 m — is the only ground that behaves.',
    aliases: ['cave', 'caves', '9th road', 'rock', 'underground', 'handyland', 'rottnest', 'hyperspace'],
    quote: 'A sprawling network of underground caves, its web of tunnels is interwoven into a suffocating prison. It is cold, dark, and fraught with peril, predators lurking at every turn.',
    objective: 'You surface in the lake. Wade out to the <b>9th Road</b> sign and follow its marker plates east — Hyperspace Lane, Rottnest Jungle, New Movile, Handyland, Outpost <b>Hollow Nest</b>, the Breakdown — to the mouth that opens on <b>Level 9</b>. Off the road the caves do not behave. <b>E</b> reads signs.',
    hudObjective: 'Follow the 9th Road marker plates east to the mouth at Level 9. Outpost Hollow Nest is a safe fire. Do not touch the floating rock.',
    hudObjectiveAlt: 'Cold dark stone. The 9th Road is the only safe way through — and the light guides know it.',
    toast: 'Level 8 — Cave Systems. You come out of the lake into the dark. The 9th Road is the only ground here that behaves: follow the M.E.G. marker plates east.',
    collapse: 'You come to on cold stone at the edge of the pool, the echo of water in your ears. The 9th Road sign is a few paces away.',
    rating: ['Unsafe.', 'Unsecure.', 'High Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-8'
  },
  {
    id: 'level9',
    num: 9,
    name: 'The Suburbs',
    cls: 5,
    summary: 'An infinite midnight suburb. The houses are open. The mist is not weather.',
    aliases: ['suburbs', 'houses', 'mist', 'mangled', 'night'],
    quote: 'An infinite suburb at midnight. Identical streets of small furnished houses, lawns nobody mows, and wet black asphalt that has never been painted. The darkness here is the darkness of Level 6 — but the neighbourhood is quiet, and the houses are warm, and the mist only comes for what stands in the road.',
    objective: 'Follow the <b>arrow signs</b> north — every street leaves the suburb, all of them, a hundred miles of them. The <b>houses are open</b>. The <b>mist</b> gathers where the light fails — stand in it long enough and <b>The Mangled</b> comes apart out of it. <b>E</b> interacts.',
    hudObjective: 'Follow the arrow signs north on any street until a LEVEL 11 gantry will take you. Stay out of the mist. [E] opens doors.',
    hudObjectiveAlt: 'The houses are open. The mist is not weather. It is a mouth.',
    toast: 'Level 9 — The Suburbs. Midnight on a street with no end, every door a front door, and the lamps mostly out. The mist gathers where the light fails. Do not stand in it.',
    collapse: 'You come to face-down on a wet lawn, dew and dead leaves on your cheek. The street is the same street. The mist has come a little closer.',
    rating: ['Unsafe.', 'Unsecure.', 'Moderate Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-9'
  },
  {
    id: 'level10',
    num: 10,
    name: 'Bumper Crop',
    cls: 1,
    summary: 'Endless wheat under a flat overcast. Barns, lakes — and worms under it.',
    aliases: ['field', 'wheat', 'pasture', 'barn', 'farm'],
    quote: 'An endless pasture of wheat and barley, cut into plots by lines of trees and shrubbery. The sky is a flat leaden lid that never opens: brief rain, drifting fog, and a daylight that does not move. The barns are empty and the lakes are clean. There are no hostile entities here. There are worms under the soil.',
    objective: 'Find a <b>dirt track</b> and follow it north — the boards count the metres down to a <b>LEVEL 11</b> gate. <b>E</b> digs the soil mounds, drinks at the lakes, reads the boards. Digging <b>past a metre</b> is how people get hurt.',
    hudObjective: 'Find a dirt track and walk it north. The boards count the metres down to a LEVEL 11 gate. [E] digs, drinks, reads.',
    hudObjectiveAlt: 'Endless wheat under a sky that never changes. The road is the only thing here that goes anywhere.',
    toast: 'Level 10 — Bumper Crop. A pasture to the horizon, split by hedgerows, under one flat overcast. No power, no night, no hostile thing you can name. The soil is a metre deep and then it is worms.',
    collapse: 'You come to face-down in the wheat, soil in your teeth and a taste of iron under it. The sky has not moved. The crop has, a little.',
    rating: ['Low Environmental Risk.', 'Unsecure.', 'No Hostile Entities.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-10'
  },
  {
    id: 'level11',
    num: 11,
    name: 'The City That Never Sleeps',
    cls: 2,
    summary: 'An endless empty metropolis of skyscrapers, parked cars, and quiet streets.',
    aliases: ['city', 'metropolis', 'urban', 'skyscrapers', 'hub'],
    quote: 'An endless Western metropolis, empty of traffic and people, aligned in quiet grid blocks of concrete and glass. A third of the buildings are solid cliffs behind black-tinted mirrors. The cars have no fuel. The city moves its roadworks and billboards only when nobody is looking.',
    objective: 'Explore the <b>city grid</b>. Follow any avenue north to an <b>exit barricade</b>. Mind the quiet streets — and do not cross what is not mapped.',
    hudObjective: 'Explore the city grid. Follow any avenue north to an exit barricade. [E] interacts.',
    hudObjectiveAlt: 'An endless empty city. The lights still work. The cars have no fuel.',
    toast: 'Level 11 — The City That Never Sleeps. An empty metropolis stretching to the haze. The unofficial hub of the Backrooms.',
    collapse: 'You come to on a cool concrete sidewalk beside a parked car that was not there a moment ago. The city has not noticed you.',
    rating: ['Safe.', 'Unsecure.', 'Low Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-11'
  },
  {
    id: 'level12',
    num: 12,
    name: 'Matrix',
    cls: 0,
    summary: 'A white room, a table, a chair, a locked door. The escape method you will forget.',
    aliases: ['matrix', 'white', 'table', 'chair', 'hole', 'window'],
    quote: 'An infinite white abyss, containing a hole under the table of a small white room, a locked door, and furniture you would call the blandest shit you have ever seen. The escape: sit on the chair 15 minutes, try the door, walk the white, come back, wait an hour, try again. Then forget all of it.',
    objective: '<b>Sit</b> on the chair until the room has forgotten you. <b>Try the door</b>. It is locked. Walk out into the <b>white</b>, find a door out there, and it will bring you back. Then wait <b>one hour</b> and try again. [E] interacts.',
    hudObjective: 'Sit on the chair for 15 minutes. Try the door. Find a door in the white. Wait one hour. Try the door again.',
    hudObjectiveAlt: 'The memories feel foggy. The table will not move. The doors out there all bring you back.',
    toast: 'Level 12 — Matrix. A white room with a table and a chair, and beyond its nooks an infinite white abyss. Sit, try the door, wait. You will not remember how you got out.',
    collapse: 'You come to in the white room, seated in the chair, a clock ticking too fast. You do not remember sitting down. You do not remember the way out.',
    rating: ['Safe.', 'Secure.', 'No Hostile Entities.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-12'
  },
  {
    id: 'level69',
    num: 69,
    name: 'The Road Trip of Affliction',
    cls: 'unknown',
    summary: 'A fogbound highway between concrete walls. Stay in the car.',
    aliases: ['road', 'highway', 'cars', 'fog', 'beings from above'],
    quote: 'A deserted interstate pinned between two concrete walls, fog so thick it has a taste, and no light on the road except the one you brought. You come to behind the wheel of a car you do not remember parking. The fog will not come near a car. The things that live above the fog are not so particular, and they have all the time in the world.',
    objective: 'Stay near the <b>parked cars</b>. Walk the road car to car, following the <b>hazard lights</b>, to the <b>service tunnel</b> in the east wall. Away from a car, the <b>Beings From Above</b> come down. <b>E</b> interacts.',
    hudObjective: 'Stay close to the parked cars. Walk the road car to car, and follow the hazard lights to the service tunnel.',
    hudObjectiveAlt: 'The fog will not come near a car. You will not last long away from one.',
    toast: 'Level 69 — The Road Trip of Affliction. You come to in the open door of a car you do not remember parking. Do not leave it for long.',
    collapse: 'You come to in the driver\'s seat, engine off, hands on the wheel. The fog outside has not moved an inch.',
    rating: ['Unsafe.', 'Unsecure.', 'Unknown Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-69'
  },
  {
    id: 'level154',
    num: 154,
    name: 'The Laser Game',
    cls: 5,
    summary: 'Black stone corridors, colored bulbs, and a door that wants to play.',
    aliases: ['laser', 'game', 'pendant', 'symbols', 'line room'],
    quote: 'Black stone corridors, dim colored bulbs, and a door that wants to play. Behind each symbol door is a wide room of red light and a pendant on a pedestal. Cross the beams. Take the prize. Do not touch the light.',
    objective: 'Find a <b>symbol door</b>. Cross the <b>lasers</b> to the pedestal and take the pendant. <b>E</b> interacts.',
    hudObjective: 'Find a symbol door. Cross the lasers to the pendant and take it. Do not touch the beams.',
    hudObjectiveAlt: null,
    toast: 'Level 154 — The Laser Game. Black corridors, colored bulbs, and a door that wants to play.',
    collapse: 'You come to on cold black stone, the smell of burnt carpet in your throat. The hum is different here.',
    rating: ['Unsafe.', 'Unsecure.', 'Low Entity Count.'],
    wiki: 'https://backrooms-wiki.wikidot.com/level-154'
  }
]

export const LEVEL_BY_ID = Object.fromEntries(LEVEL_CATALOG.map((lvl) => [lvl.id, lvl]))
export const DEFAULT_LEVEL_ID = 'level0'

// The in-game copy the HUD reads (`LEVEL_COPY[levelName].objective`, …). Kept
// derived from the catalogue so the picker and the HUD can never disagree.
export const LEVEL_COPY = Object.fromEntries(LEVEL_CATALOG.map((lvl) => [lvl.id, {
  objective: lvl.hudObjective,
  objectiveAlt: lvl.hudObjectiveAlt,
  toast: lvl.toast,
  collapse: lvl.collapse
}]))
