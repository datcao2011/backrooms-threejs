// Item + lore registry: definitions, icons (inline SVG, zero asset files),
// and the readable notes scattered through Levels 0-2.

const svg = (inner) => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`

export const ITEM_DEFS = {
  almond: {
    name: 'Almond Water', stackable: true, maxStack: 64,
    icon: svg(`<rect x="19" y="10" width="10" height="6" rx="1" fill="#8a3324"/>
      <rect x="17" y="16" width="14" height="26" rx="3" fill="#d8cfb8"/>
      <rect x="17" y="24" width="14" height="9" fill="#f2ead2"/>
      <circle cx="24" cy="28.5" r="2.4" fill="#c96a3a"/>
      <rect x="21" y="16" width="3" height="26" fill="#ffffff" opacity="0.35"/>`),
    desc: 'Object 1. Restores sanity & stamina.'
  },
  flashlight: {
    name: 'Flashlight', stackable: false,
    icon: svg(`<rect x="8" y="20" width="18" height="8" rx="2" fill="#2c2c30"/>
      <path d="M26 17h7v14h-7z" fill="#3c3c40"/>
      <circle cx="34" cy="24" r="4.5" fill="#ffeeb0"/>
      <path d="M38 18l7-3M39 24h8M38 30l7 3" stroke="#ffe27a" stroke-width="2" stroke-linecap="round"/>`),
    desc: 'Toggle with [F]. Drains battery.'
  },
  camcorder: {
    name: 'VHS Camcorder', stackable: false,
    icon: svg(`<rect x="8" y="16" width="26" height="17" rx="3" fill="#202024"/>
      <rect x="11" y="26" width="20" height="3" fill="#b03030"/>
      <circle cx="19" cy="24" r="5" fill="#101418" stroke="#4a6a9a" stroke-width="2"/>
      <rect x="30" y="11" width="10" height="5" rx="1" fill="#202024"/>
      <circle cx="36" cy="28" r="2" fill="#ff5d5d"/>`),
    desc: 'Stronger VHS overlay + slight zoom [F].'
  },
  note: {
    name: 'Manila Note', stackable: true, maxStack: 16,
    icon: svg(`<path d="M13 6h17l6 7v29H13z" fill="#e6d9ae"/>
      <path d="M30 6v7h6" fill="#c9b884"/>
      <path d="M18 20h13M18 26h13M18 32h9" stroke="#7a5f22" stroke-width="2" stroke-linecap="round"/>`),
    desc: 'Read [F]. Fragments of someone who got out.'
  },
  energy: {
    name: 'Energy Bar', stackable: true, maxStack: 64,
    icon: svg(`<rect x="7" y="18" width="34" height="12" rx="2" fill="#a8232a" transform="rotate(-8 24 24)"/>
      <rect x="20" y="17" width="8" height="13" fill="#dcdcdc" transform="rotate(-8 24 24)"/>
      <path d="M10 20l4 8M38 20l-4 8" stroke="#7d161d" stroke-width="2"/>`),
    desc: 'Restores stamina & a little sanity.'
  },
  battery: {
    name: 'Battery', stackable: true, maxStack: 16,
    icon: svg(`<rect x="18" y="12" width="12" height="26" rx="2" fill="#2c2c30"/>
      <rect x="21" y="8" width="6" height="4" fill="#b8b8b8"/>
      <rect x="18" y="24" width="12" height="8" fill="#e8c96a"/>
      <path d="M25 14l-3 6h6l-3 6" stroke="#ffe27a" stroke-width="1.6" fill="none"/>`),
    desc: 'Recharges the flashlight [F].'
  },
  firesalt: {
    name: 'Firesalt', stackable: true, maxStack: 16,
    icon: svg(`<path d="M14 20h20l3 20H11z" fill="#7a5c38"/>
      <rect x="12" y="16" width="24" height="5" rx="2" fill="#4a3820"/>
      <path d="M20 6l3 6-4 1 3 5-6-1-1-5z" fill="#ff9a3a"/>
      <path d="M31 9l2 4-3 1 2 3-4-1-1-3z" fill="#ffb35c"/>`),
    desc: 'Object 15. Burn it [F]: warmth, steady hands — and things back off the light.'
  },
  keycard: {
    name: 'Staff Keycard', stackable: false,
    icon: svg(`<rect x="7" y="15" width="34" height="19" rx="3" fill="#c9a21c"/>
      <rect x="7" y="20" width="34" height="5" fill="#2c2c30"/>
      <rect x="13" y="29" width="9" height="3" fill="#f2ead2"/>
      <rect x="13" y="24" width="4" height="4" fill="#d8b62c"/>`),
    desc: 'Opens the Level 4 stairwell. Swipe it [E] at the reader.'
  },
  silence: {
    name: 'Liquid Silence', stackable: true, maxStack: 8,
    icon: svg(`<rect x="20" y="8" width="8" height="6" rx="1" fill="#6f7276"/>
      <path d="M19 14h10v5l5 8v12a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V27l5-8z" fill="#9aa4a6" opacity="0.55"/>
      <path d="M15 29h18v10a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2z" fill="#050506"/>
      <path d="M18 33c3-2 6 2 9 0" stroke="#3b3b44" stroke-width="1.6" fill="none"/>`),
    desc: 'Object 17. Pour it out [F]: nothing nearby can hear you. Neither can you.'
  }
}

export const NOTE_TEXTS = {
  intro: {
    title: '— found on the carpet, weighted by a bottle —',
    body: `If you're reading this, you fell through too. Don't run. Running just makes the humming louder in your head.

The carpet's wet everywhere. Don't drink anything that came OUT of the carpet — someone already learned that the hard way. Bottles are fine. The good ones are full to the brim — check the cap seal before you drink.

There's a small room somewhere in here nobody sane can find twice. Manila wallpaper. Table, chairs, a note like this one. People say it's the only place down here where you can actually SEE another wanderer — the Isolation doesn't work inside it. Rest there. Breathe. The hum gets quiet.

And if the walls start flickering wrong — tear your eyes away, no wait, DON'T. Walk at it. Throw yourself at it like a window in a burning building. That's the way out. That's how you get to Level 1.

— M.`
  },
  manila: {
    title: 'THE MANILA ROOM',
    body: `Whoever left the last note called this place a threshold. From inside this room, they're right.

Level 0 is Class 1: safe, secure, unconfirmed entities. That's the official line. Officially nobody sane stays here long enough to be sure about anything.

Details that matter:

• The buzzing gets loud enough to hurt given time. When it spikes, keep moving — don't stand under the fixtures.
• Sounds come from behind walls: whispering, your name in a familiar voice, scratching. Nothing has ever been found making them. It's probably just your brain, starving for input. Probably.
• Two wanderers can stand side by side in Level 0 and never find each other — the Isolation Effect. This room is the one exception: inside it, everyone can see everyone. If you meet someone here, believe them.
• Almond Water won't fix everything, but it helps. Carried bottles only. Sealed ones.

Stay calm. Stay hydrated. Find a flickering wall. Throw yourself through.`
  },
  scrap1: {
    title: 'scrap 1 — torn from a notebook',
    body: `Day I stopped counting: the halls behind me are NOT the halls I walked.
Turned around at a dead end for maybe ten seconds. Gone. Different corridor.
If you're marking your path with notes — stop. Nobody will ever see them.
Unless you find the manila room. There, people can see each other.`
  },
  scrap2: {
    title: 'scrap 2 — on the back of a cafeteria receipt',
    body: `The arches are the only stable places. They don't move when the layout does.
Rest under the arches if you must sleep. The carpet is deep there and quiet — like it's listening.
My feet swelled up twice my size. Keep moving was wrong too.
Drink. Rest under arches. Then find a wall that flickers.`
  },
  scrap3: {
    title: 'scrap 3 — waterlogged, half the ink gone',
    body: `…heard my sister call my name from inside the wall. Twice. I answered.
[water damage]
Nothing lives here. That's what the file says. Safe. Secure.
But the scratching keeps time with my footsteps now, and I don't remember
starting it.`
  },
  scrap4: {
    title: 'scrap 4 — pinned-confidence handwriting',
    body: `Research note (recovered): Level 0 carpet samples contain everything from
salt water to things with DNA in them. Don't eat the carpet. Don't drink
from the floor, no matter how thirsty.
Almond Water in sealed thermoses remains safe on this level.`
  },

  // ===================== Level 1 — Habitable Zone =====================
  arrival1: {
    title: '— an off-colour room, filled with notes —',
    body: `So the flickering wall worked. Congratulations — you're on Level 1. The Habitable Zone. You traded the buzz for silence, the carpet for concrete. Don't celebrate too hard.

The halls are NOT what they look like. Distances lie here — non-Euclidean, the notes call it. Pick a landmark: a pillar, a crate, a colored cloth. Walk at it and never look away. If it doesn't get closer, it was never where you thought. Pick another.

There ARE people down here. Groups. They leave colored cloth landmarks with supplies and notes tied to them. Find the cloth, find the people.

— M. (still alive, somehow)`
  },
  arrival2: {
    title: '— taped to the wall, newest ink —',
    body: `THE FLICKERING. Read this twice.

Sometimes every light in the halls dies at once. Everything that hunts does it by dark. Three rules and they will keep you breathing:

1. Kill your flashlight. You do NOT want to be the only bright thing in the dark.
2. Find the green EXIT light — it stays on. It marks a corridor door. Feel along the wall to it, don't run, they HEAR you.
3. Corridors are safe. Whatever comes out at night does not follow you in. Sit tight in a room until the lights return.

— Ale, M.E.G. Team "Compass Point"`
  },
  'meg-aquila': {
    title: 'M.E.G. landmark — Aquila Sector patrol drop',
    body: `Hello, wanderer!

How auspicious that you've made it here — the fact that you're reading this safely is no small feat. Your reward is this Almond Water, courtesy of the Major Explorer Group.

You're in the Aquila Sector — grey halls, big pillars, the usual. This is where most people no-clip in, so our Base Alpha is close by. Patrols in lime-yellow outfits sweep these halls looking for newcomers. Flag one down, or follow the cloth landmarks door to door.

Please leave the empty bottle here with the note so we can refill it. Thanks and good luck!`
  },
  'meg-gild': {
    title: 'M.E.G. landmark — Gild Sector patrol drop',
    body: `Hello, wanderer!

The Gild Sector — more lights, more color, and more crates than anywhere else on the level. The B.N.T.G. run their Trader's Keep around here; they don't shelter anyone for free, so pocket anything valuable you find.

Crate etiquette, in case nobody taught you:
• Check behind you. Crates like to appear there.
• After a Flickering, new ones turn up. So do other things.
• Take what you need and MOVE ON — a crate unwatched may not be there when you look back.
• Before reaching in: identify. People have found worse than canned peaches in there.

— Ale, M.E.G. Team "Compass Point"`
  },
  'meg-gothic': {
    title: 'M.E.G. landmark — Gothic Sector patrol drop',
    body: `Hello, wanderer!

Arches and round pillars mean you've reached the Gothic Sector. The Ariane Circle's Hippocrates-1 is headquartered here — if you're hurt or sick, they treat wanderers for free.

If you hear grating or rustling from INSIDE a wall, step away from it. Dullers no-clip through walls to ambush. If a wall or the ceiling vibrates for no reason, leave the area quietly — something big is burrowing through it.

Stick to the middle of the halls, keep your landmark habit, and you'll do fine.

— Ale, M.E.G. Team "Compass Point"`
  },
  'meg-crate': {
    title: '— on M.E.G. letterhead, folded eight times —',
    body: `FIELD BULLETIN — SUPPLY CRATES

The crates are why we call this place the Habitable Zone. Nobody packs them. Nobody owns them. They contain what you need, roughly when you need it: water, cans, tools, the occasional vintage toy. M.E.G. sorters stencil them for the Vault.

Field observations:
• They appear behind your back or after a Flickering event. Check your six.
• They vanish once not looked at. Never walk away from an open one.
• Contents are not guaranteed harmless. Identify before you reach in.
• Do not over-encumber yourself. The heaviest thing you carry should be your caution.`
  },
  'corridor-camp': {
    title: 'Creating an Encampment in the Corridors — Nomad Troop "Ariane thread"',
    body: `Congratulations on finding the corridors, wanderer! The halls warp and lie; the corridors don't. Their geometry is honest — finally a place you can trust your own eyes.

Camp rules, learned the hard way:
• Bedroom-sized rooms are ideal. Too big and the dread follows you in.
• Avoid natural door locks AT ALL COSTS. They disappear when looked at, and they do not reappear with you on the wrong side.
• Barricade with furniture. Make no noise during a Flickering.
• There's no food out here. Gather everything in the halls FIRST.
• When you wake: abandon the camp and retrace your steps. The halls keep no promises about what's behind you.`
  },
  'pipes-hint': {
    title: '— charcoal on cardboard, heavy hand —',
    body: `Found the way onward. No wall to throw yourself through this time — a SMOOTH door, the notes call it. A threshold you just walk across.

The pipes told me. Out past the far halls they stop pretending: ceiling pipes running thicker, dial panels bolted to the walls, the air going cold and mineral. Keep walking that way — one corridor, two — and you're in Level 2. The Abandoned Utility Halls. People say it's where the real maze begins.

If the pipes are calling you, follow them. That's the whole secret. That's how you get to Level 2.

— M.`
  },
  'carlot': {
    title: 'M.E.G. Field Memo — pinned under a wiper blade',
    body: `The car dump again. Aquila keeps its parking-lot roots, I suppose — just minus the cars that still run.

Do NOT sleep in these vehicles, no matter how much the doors tempt you. Metal sings when the Flickering comes, and things in the dark have learned what that singing means. We lost a wanderer that way in March. The hatch was still locked from the inside.

Take the batteries from the wrecks if you need them. Leave the hood ornaments — the B.N.T.G. counts them for trade routes.

— Team "Compass Point", M.E.G.`
  },
  'flicker-warning': {
    title: '— shaky handwriting, pressed hard enough to tear —',
    body: `It came out of the dark with the lights gone. Slapping. Skin on concrete. I held the door and it breathed on the other side of it and scraped four claws down the metal, slow, like it had all the time there ever was.

When the lights came back it was gone. Long sets of four marks. Foam on the handle.

I don't care what the difficulty class says. Class 1. Safe. Secure. NOTHING in these halls is safe when the Flickering comes. Corridors. Green light. Go.`
  },
  // ================= Level 2 — Abandoned Utility Halls =================
  'l2-arrival': {
    title: '— laminated, zip-tied to a pipe —',
    body: `LEVEL 2. The Abandoned Utility Halls. Survival Difficulty 3: unsafe, unsecure, low entity count. "Low" is not "none".

The good news is that the geometry is honest here. Tunnels run straight, then turn 45 degrees, always 45, and the distances come out in fives. If you count your steps you can come back the way you went.

The bad news is everything else.

Most doors are locked. The unlocked ones go where they want to. There is ONE you care about: a steel one with a 3 scratched into it. Follow the painted arrows with the 3. It runs on mains power, and it has no power.

Follow the old tram rails from here first. They end at EL3A, and EL3A is the only room on this level where I have slept.`
  },
  'l2-el3a': {
    title: 'EL3A OFFICE SPACE — shift handover, B.N.T.G.',
    body: `If you can read this, the lights in here are on, which is more than we could say for two years.

The lamps are wired in SERIES. One fault takes out a whole block of tunnels, three junctions by three. Three blocks never came back after the blackout. You'll know them by the violet emergency lamps.

Each dead block has a breaker panel in its machine room: A, B and C. Throw all three and the Level 3 door gets its power back. The arrows on the floor are ours, trust those. The map on this wall is ours too.

Before you go:
• The breakers are LOUD. Things come to look. Have your way out picked before you pull the lever.
• The black jars on the shelf are Liquid Silence. Pour one out and nothing within a room's length can hear you. You won't enjoy it either.
• No Clump has ever come through this door. We don't know why. We don't ask.`
  },
  'l2-circuits': {
    title: '— maintenance card, coffee ring on it —',
    body: `BROWNOUT PROCEDURE
1. Confirm the block is dead. (Violet lamps ON = mains OFF.)
2. Proceed to the machine room of that block.
3. Lever UP. Wait for the tubes to strike.
4. LEAVE.

[added in pen]
Step 4 is the one people forget. The bang carries down the pipes to every corner of the level.

[added in a different pen]
The violet lamps are worth more than they look. The grin won't cross the light under them. Walk lamp to lamp.`
  },
  'l2-clump': {
    title: '— written on the back of a rota —',
    body: `CLUMPS. A knot of arms and legs, about waist high, mouth in the middle. They fold themselves up just around a corner and wait. In a tunnel this narrow they don't have to wait well.

What we know:
• They hunt by SOUND. Walk near one and it wakes. Crouch and it might let you by.
• Eight feet. That's how far the long arm reaches. It rears back before it grabs, and that's your half second.
• It is faster than walking and slower than running. You can outrun it. You cannot outrun it for long.
• Break away, round two corners, and be quiet. It loses you.

Sasha says some of the eyes were crying.`
  },
  'l2-doors': {
    title: '— DOORS: a list, much corrected —',
    body: `White, grey, cream: ours. Locked, mostly. If the handle turns, it's a storeroom. Usually.

Window in it, and nothing on the other side but black: NOT A ROOM. No walls in there, no floor you can see, no sound at all. The doorway is the only light. People who walked in came out of a different door, if they came out.

Pink: don't.
Blue: don't.
The big one, floor to ceiling, painted like a rainbow: we have a volunteer who says it's lovely. We have not seen him since.

And if there is a window at the end of a corridor, with a warm light on and someone waving:
there is no outside down here. Do not wave back. Do not go and see.`
  },
  'l2-macchina': {
    title: 'survey notes — machinery, east halls',
    body: `None of it is connected to anything. I traced eleven pipes today and every one of them ends in a wall.

The plates that are still legible are in Italian, the latest dated 1849. The old hands call the people who bolted these on "the Macchina". They stripped machines for parts and wore the parts. By 1850 there was nobody left to ask.

Here is what bothers me. The machines they stripped have grown back. Same castings, same serial numbers, a wheel where a wheel should be, turning. Not driving anything. Just turning.`
  },
  'l2-stragglers': {
    title: '— a page from a very old binder —',
    body: `AIDING STRAGGLERS, est. 1995. If you're lost, sit down under a lit tube and wait. We walk this section every four hours.

[the rest of the page is a tally of patrols, in a dozen hands. It stops in 2013.]

[below it, newer ink]
Hounds. The rescue team got as far as the third junction and something came up through the floor behind them.

We're what's left. We still walk the section. If you see green paint, that's us.`
  },
  'l2-tramway': {
    title: 'B.N.T.G. TRAMWAY — incident sheet 31',
    body: `Units lost this quarter: 6. Cause: wall. Cause: wall. Cause: wall. Cause: wall. Cause: unknown, driver missing. Cause: wall.

We tore out half the pipes on this level to lay narrow gauge, ran twenty battery trains on it, and then someone put a third battery on the charger in EL3A. You know the rest. Everyone knows the rest. Two years of the rest.

The trains stay where they stopped. Take the cable off the wagons if you need cable.

The rails still go home, though. Walk with them.`
  },
  'l2-smilers': {
    title: '— burnt along one edge —',
    body: `When the power went we thought we'd starve. We didn't get the chance to starve.

First the pipes blocked. Then they burst, and the halls smelled like a butcher's drain. Then the violet lamps came on, all at once, and we cheered, because we could finally see each other.

That's how we saw how many of the faces weren't ours.

They like the dark blocks. They like your torch even more: it tells them where you are. Turn it off, keep a lamp over your head, and get that breaker up. They cannot stand it when the tubes strike.`
  },
  // ================= Level 3 — Electrical Station =================
  'l3-arrival': {
    title: '— grease-pencil on the doorframe, still wet —',
    body: `LEVEL 3. The Electrical Station. Survival Difficulty 4: unsafe, unsecure, high entity count — and "high" is doing a lot of work in that sentence.

You came through the Level 2 door. That steel leaf behind you goes back. Everything else here goes somewhere worse, so read the walls:

• The level runs on MAIN POWER and the mains are dead. The elevator in the Base Gamma annex takes you to Level 4 or 5 — but only once the Generator Hall breaker holds, and the breaker only holds once the Boiler Room valve is open and pressure is built.
• Generator Hall: south-west. Boiler Room: north-east. Follow the heat for the boiler; follow the hum for the hall. The Assembly Line hall in the middle is lit and stocked — restock there.
• The dark narrow stretches are hotspots. People hear things in them. Things that agree with each other. Walk through, don't linger, don't listen for words.
• Indestructible bars block half this level. What's behind them is not your business. Mine neither. Keep walking.

— off the last Level 2 maintenance card, someone added a line in different ink: "They hear the breaker. They always hear the breaker."`
  },
  'l3-generator': {
    title: 'GENERATOR HALL — MAIN BREAKER procedure',
    body: `The big panel on the south wall is the MAIN BREAKER. It has one job: power the elevator annex.

If you throw it with the boiler shut, it trips instantly and the whole hall hears it. The generator is starved until the Boiler Room sludge valve is open and pressure has built. You'll know: the floor stops shaking, the gauges come up, the hum goes from a cough to a note.

• Throw it only when pressure holds. Then LEAVE — every ear on this level just heard where you're standing.
• The machines here run themselves. Some of them spark. Some of them grow back. Don't put your hand near a wheel that isn't plugged into anything.
• Firesalt turns up in the trays here. Burn it if a Hound is close. It hates the light-back.`
  },
  'l3-boiler': {
    title: 'BOILER ROOM — sludge valve card',
    body: `The black stuff in the pipes is not oil. It's scalding, it's poison, and the fumes alone will cook your brain given time. The pools on the floor are the same stuff. Step around them. If you step in them, keep moving and don't breathe deep — and get the burns looked at in Base Gamma.

The big wheel on the south pipe is the sludge valve. Open it and the boiler drinks. Pressure builds over a minute or so — you'll feel it in the floor. When the gauges hold steady, the Generator Hall breaker will stay up.

The floor vents blow steam on a cycle. Count the cycle, then cross in the gap. Heat burns stamina here — you will not catch your breath in this room. Work fast, then get out.`
  },
  'l3-assembly': {
    title: 'ASSEMBLY LINE — sector inventory sheet',
    body: `Whatever this place assembles, it assembles everything. Bottles, bars, batteries, tools — the line sets them out in piles like it's apologising. M.E.G. estimates say most of what the organisation owns came off floors like this one. Take what you can carry. Then take a little less, because you still have to walk.

Notes from the last inventory team:
• The belt never stops. The stock replenishes itself through means nobody will sign their name to.
• Crates here are honest crates. Open them.
• If the line-side lights start sagging rhythmically, that's the mains breathing. Count it. When it stops breathing, move.`
  },
  'l3-basegamma': {
    title: 'BASE GAMMA — PUBLIC SECTOR welcome card',
    body: `Welcome to Base Gamma, wanderer. Minerva Muñoz, Base Leader. This annex (public sector checkpoint) is open to anyone who reaches it — food, water, a bunk, and the strongest Wi-Fi signal in the Backrooms, such as it is.

House rules, non-negotiable:
• Everyone gets finger-pricked at the desk. Blood colour check. No exceptions, no ranks, no "you know who I am". We lost good people to a Skin-Stealer who smiled nicely at the door. Don't argue with the guard.
• Hounds will not cross the threshold while the annex lamps are up. Keep them up. If a lamp dies, report it, don't just walk past it.
• Don't wander toward the blue lounge the Jerry people run, and don't accept anything from Scylla Colony. There is a reason both are banned.
• The elevator east takes you onward — Level 4 or 5, whichever it has decided. It needs main power: Generator Hall breaker, Boiler Room valve. Both are marked.

Rest. Eat. Then go quietly.`
  },
  'l3-sanctum': {
    title: '— diary page, frantic hand, seed-stained endpapers —',
    body: `They covered the bricks with canvas again. The tall one, with wings. Someone has scribbled the face out so hard the paper tore. It is always the face.

I did not make her. But I tend what she left, and these dim vault rooms are the only quiet left in the whole station. The pests from Base Gamma can have their machines. She had this place once, before him, before the burning and the long fall. The paintings are newer than the walls. I know. I have been... careful. Quiet. Present, in the way weather is present.

If you are reading this, you are one of the pests. Leave the offerings alone. Leave the statues alone. The one in the corner with the purple in her bricks was like you, once, in the way that matters.`
  },
  'l3-purpified': {
    title: '— inscription, painted by hand beside something purple —',
    body: `My beautiful creation, seeing you in such a state hurts me more than the burning ever did. I did not make you to be a beast that hides behind furniture and waits to pounce. One day I will heal your broken body and mind. I will return you to what you were meant to be. I promise — though promises are the one thing this place still manufactures, and I have so few left to give.

[the rest is tally marks, hundreds of them, in groups of five, going up the wall and across the ceiling]`
  },
  'l3-hotspot': {
    title: 'M.E.G. WARNING — PARANOIA HOTSPOT',
    body: `This section is a documented scopophobia/paranoia hotspot. Wanderer reports agree across groups, decades, and languages:

— distant crying, screaming, shouting for help
— laughter, whispering, heavy breathing close behind you
— machinery clanking in time with your steps
— a voice that speaks to you, whose words and owner you will not remember afterwards
— one further sound. Every report describes it the same way and nobody can finish the sentence.

Cameras record none of it. The sounds are selective: they avoid being documented, and they are worst in the dark, narrow parts of the level.

Signage is posted at every known hotspot. If you are reading this, you are standing at the edge of one. Cross it in one walk. Do not stop to listen. Do not answer.`
  },
  'l3-hounds': {
    title: '— field card, "WHAT THE DOGS ARE DOING NOW" —',
    body: `Hounds on Level 3 are not the Hounds you know. These ones plan.

• They hide. Behind desks, in bar-side alcoves, around the one corner a junction offers. The first you know is the pounce.
• They hunt in pairs and talk. Barks speed up when you're following noise toward mistake — a dead end, or a second set of teeth.
• They know the floor plan better than you do. They will cut you off at a junction you were counting on, and they love herding you somewhere narrow.
• They maim slowly. A bite to the neck that paralyses instead of kills is a choice these ones make on purpose.

What works:
• Break line of sight, then go quiet and still — crouched. They hunt by ear and by the shape of your noise.
• Sprint flat-out if you must; they are faster than your walk and slower than your run, and they know it, so they don't waste the chase.
• Firesalt. Open a pouch near one and it backs off the light — briefly.
• Base Gamma thresholds stop them. So does standing your ground under very bright lamps. Briefly.`
  },
  'l3-bars': {
    title: '— B.N.T.G. salvage note, nailed to a bar —',
    body: `We have tried everything on these bars. Chainsaws, explosives, acid, the sludge itself, Clumpshots. The metal doesn't care, doesn't heat, doesn't bend, doesn't even register on the instruments. Reality Refresheners just make the air smell of peppermint around them.

Behind some of them there are rooms. Statues. Paintings. Pools of the black stuff. A whole carriage of train parts, once. And once — only once — a fellow standing very still behind the bars, in a part of the level no drone has ever mapped. When the light came back he was a statue. When it didn't, he wasn't.

Don't stand and stare at the bars. Wanderers who do start reporting crying from behind them, and the crying has never once, in any report, been anybody's idea of a good sign.

Take the supplies the level offers near the bars. Skip the view.`
  },
  'l3-firesalt': {
    title: 'Object 15 — Firesalt, handling notes',
    body: `The crystals burn cold and orange and do not melt. Palmful in the open air: warmth like a stove door, steadier hands, breath that comes back.

On Level 3 they are everywhere the machines are — this level manufactures them the way it manufactures everything else, in quantities that should not be possible. Almond Water in the Generator Hall, Firesalt in the trays, batteries on the line.

Burn one when:
• a Hound has your scent — the light-back makes it flinch and rethink its angle;
• the dark stretch ahead is longer than your nerve; or
• your hands won't stop shaking and you need to work a valve wheel anyway.

Don't burn it in Base Gamma. House rule. The guards don't like open flames near the blood-test desk, and they have veto power over everyone.`
  },
  cookbook: {
    title: 'Object 56 — "The Ultimate Backrooms Cookbook" (recovered copy)',
    body: `The book is mostly missing. What remains is recipes in a hand that knows too much: how to render Floor Jelly safe, what the almond trees on Level 11 do to pork, three preparations for an ingredient listed only as "the grey one (do not ask where it grazes)".

The B.N.T.G. found it near the bars on this level and reeled it in with a pipe. The original is kept in Storage Unit's museum. This copy is what Base Gamma issues to wanderers heading for the elevator. Author unknown. Fingerprints: none that match.

One page is intact enough to read whole:

"Whatever you are cooking down here, cook it for someone. A meal eaten alone in the Backrooms is just fuel. A meal shared is a rumour that you are human, and rumours keep people alive."

— underlined twice, in someone else's hand`
  },
  'l4-arrival': {
    title: '— a typed memo, coffee-ringed, left on a bunk —',
    body: `If you came down in the elevator: welcome to Level 4. Officially the safest floor in the building. Class 1. Safe, secure, minimal entities. The most Almond Water per square metre anywhere in the Backrooms, and nobody here will try to sell it to you.

Stock up before you leave. Level 5 is not kind to the thirsty.

The way down is the staff stairwell in the south wall, centre of the building. It is locked, and the electronic lock wants the yellow staff keycard that lives in the Security Office, far north-east corner. Security keep the duty flashlight in the same desk. Take both.

Base Omega rules, briefly: do not approach a window that still has light in it (read the other memo — the window one). If you see a tall grey figure standing between the cubicles, do not stare at it. Keep walking.

There is a phone on the security desk that rings sometimes. Nobody has ever answered it in time. Nobody has ever answered it at all.`
  },
  'l4-omega': {
    title: 'BASE OMEGA — house notes (M.E.G.)',
    body: `Omega is the second M.E.G. base and the nearest thing this level has to a town square. Bunks, hot water when the boiler behaves, a noticeboard, and guards at the elevator lobby who will absolutely ask how you got in.

Rules that exist because somebody learned them:
• Blacked-out windows are boarded windows. Leave them boarded. A window with warm light and a person-shape behind it is not in the building plan. Do not wave back. Do not go and look. It knows.
• Dullers. Tall, grey, standing very still among the cubicles, facing nothing in particular. Being near one makes the world go flat and quiet inside your head. Walk past without staring. They have never chased anyone. That is not the same as safe.
• The stairwell exits here are fickle. The south stairwell was there yesterday. If your exit is not where it was, walk the south perimeter and keep it in sight once you find it again.
• Take the Almond Water. Take two.`
  },
  'l4-keycard': {
    title: 'SECURITY LOG — last page',
    body: `Day shift: stairwell reader replaced. Still takes the yellow card only. Card stays on the security desk hook — do not lend it to Meeting B againyou know who you are.

Night shift: the phone rang at 03:14, 03:19, 03:22. I stopped writing down the times. Screen three shows this office. I checked screen three against the room. We match. I wish we didn't.

If you are reading this because night security is gone: the card is on the desk. The SE wing lights are dead; take the duty torch from the drawer. The stairwell is south, middle of the building. Swipe, wait for green, push.

Do not answer the phone.`
  },
  'l4-windows': {
    title: 'Entity 2 — WINDOWS (do not approach lit glass)',
    body: `Most windows on Level 4 were blacked out by wanderers who learned why. Paint them black, board them, forget them.

A window that still shows a warm lit room is NOT a window into anything. It is Entity 2 wearing a window. Inside it: furniture that almost matches this building, and sometimes a figure — a colleague, a friend, you — waving you closer. The glass is not glass. Pressing a hand to it has cost people an arm, a name, or both.

Signs it is real glass: your reflection arrives at the same time you do. Signs it is not: the figure in the room is already looking at you when you round the corner. It was looking at the corner before you got there.

Blacked out = safe. Lit = walk away, and keep it out of the corner of your eye until the corridor turns.`
  },
  'l4-duller': {
    title: '— a witness statement, taken at Base Omega —',
    body: `"I saw it between the cubicle rows, about ten metres off, standing where the aisle bends. Grey suit, grey face, arms hanging too long. It wasn't doing anything. That's the part I keep coming back to. It was just standing there being grey at me.

My head went quiet. Not peaceful quiet — emptied. Like someone turned the volume down on me. I realised I'd been staring for a while and I couldn't remember deciding to.

When I looked away it was closer. I don't think it moved — I think the distance was part of it, and looking was the price.

Walk past Dullers with your eyes on the carpet tiles. Count the tiles if you have to. Do not stop to be sure about what you saw. Sureness is the whole trap."`
  },
  'l4-vending': {
    title: 'BREAK ROOM — sticky note on the machine',
    body: `Machines are FULL and they are FREE. Almond Water in every slot, cans restocked nightly by a process nobody has ever witnessed and everybody has agreed not to investigate.

Take what you need. Leave the change in the tray. (There is no change. There never is. Handwritten sign inside the glass says THANK YOU in an office font.)

The hum from the drinks fridge matches the lights. When both stop at the same time, finish your drink, get up, and go somewhere with people in it. It has only happened twice. The second time we waited by the vending machine and something tall used the corridor like a road, going somewhere with its whole body.

Eat seated. Watch the door like a normal break room.`
  },
  'l4-stairwell': {
    title: 'MAINTENANCE MEMO — south stairwell',
    body: `The south stairwell door (centre of the south wall) is the staff exit to Level 5. Card reader, push bar, red lamp until the card goes green. Do not prop it open. Do not hold it for people you cannot see on camera.

Exits on this level are known to relocate when unobserved for long stretches. Facilities has checked three times. Facilities has stopped checking. If the door is not where the memo says, walk the perimeter. Keep the door in direct sight once found; look away down a side corridor and you may be walking to a blank wall with a water stain shaped like an apology.

Stairs go down. Level 5 is a hotel that thinks it is a hotel. Mind the staff. Mind the guests. Mind whichever is whichever.`
  },
  'l4-meeting': {
    title: 'MEETING B — whiteboard, transcribed',
    body: `AGENDA:
1. Q3 targets — missed quarters 1 through whenever.
2. The coffee budget. (Motion carried: yes.)
3. THE GREY MAN IN CUBICLE ROW 9. He is not on the rota. He is not on the cameras. He is, as of this meeting, also not to be scheduled.
4. Whoever keeps booking Meeting B for 4:47 PM daily: the room is booked. You have checked. Stop booking it.
5. Welcome to our new starter. He arrived by elevator on Tuesday, is doing great, and has not aged since. Please stop asking him about Tuesday.

Action points: none. The meeting adjourned itself at 4:47, as usual, when the room emptied of everyone who had been sitting in it.`
  },
  'l5-register': {
    title: 'THE GUEST REGISTER — reception desk, Level 5',
    body: `The register is open at today's page. The handwriting is beautiful, copperplate, and it does not vary once — the same pen, the same ink, the same small loop on every g.

Names, room numbers, dates of arrival. There is no column for departure. Somebody has drawn one in, by hand, in pencil, and left it empty down the whole page.

Three entries matter:

ROOM 412 — ARRIVED 14th — DEPARTED: —
ROOM 76 — ARRIVED 14th — DEPARTED: —
ROOM — (the number has been gone over so many times the paper has worn through)

At the bottom, in a different hand, too hard, almost through the page:

"The rooms are all made up. All of them. I have checked every corridor twice and there is no housekeeping cart, no linen closet, no one to make them. Do not sleep in a bed that has been turned down for you. Do not drink the water that has been poured. Ring the bell if you need anything. Nobody will come, and that is the only honest thing in this hotel."

Under that, in fresh ink, dated tomorrow:

ROOM 5 — ARRIVED TOMORROW — DEPARTED: —

The next line is blank and waiting. The pen is still warm.`
  },
  'l9-arrival': {
    title: '— taped inside a kitchen cabinet, above a stack of clean plates —',
    body: `If you got in through the dark door, welcome. You are in Level 9. Somebody upstairs in the M.E.G. insists on calling it "The Suburbs," as if that makes it a rest stop.

It is midnight here. It stays midnight. The lamps on the street are mostly dead and the houses have no power at all, so your light is the only light you get to trust.

Two things and then I will leave you alone:

The houses are safe. The front doors are never locked. Nothing that lives out here will follow you across a threshold. Sleep on a sofa if you have to.

And the mist is not weather. Where the lamps have gone out it collects in the road, and if you stand in it, it collects in you. When it gets thick enough, The Mangled comes apart out of it. You will not see it coming and you will not outrun it. You will just be somewhere else, on a porch, shaking.

— W.`, 
  },
  'l9-pantry': {
    title: '— on a pantry shelf, under a tin of peaches —',
    body: `Whoever furnished this house did it from a catalogue and then left. The pans are new. The plates are clean. There is no dust anywhere, and there is no power, and the fridge is cold anyway.

Eat what you find. It is real food. It does not go bad here, which is either a mercy or the reason nobody has to come back for it.

I have been through eleven houses on this street. Every one of them had a sofa, a bed, and a television. Not one television has ever worked. The screens are all warm.

Do not look for the two houses that grew into each other. You will find them. You will not like what the doorways do.

— W.`, 
  },
  'l9-window': {
    title: '— on a windowsill, weighted down with a dead battery —',
    body: `You can hear the street from inside. That is the part that gets people.

Water running in a gutter that has not rained. A screen door. Somebody's radio three lawns over, playing a song you almost know. None of it is real and all of it is close, and the moment you go out to check, the mist has moved.

Keep the curtains shut. Keep your lamp low. If the noise stops, that is worse — it means something out there has decided to listen instead.

The arrow signs are real, though. Somebody nailed them up by hand, plank by plank. Follow them and you will come out of this. It is a long walk.

— W.`, 
  },
  'l9-school': {
    title: '— pinned to a corkboard by a bus schedule —',
    body: `There is a school two streets over. I do not recommend it.

It is the only building on this level with its lights on, all of them, every window, and the playground is full of tubes — the plastic kind you crawl through. They breathe. If you go in one you will come out somewhere with a number, not a name.

The streets are the safe part, strangely. Wet asphalt with no paint on it, leaves in the gutter, stone sidewalks with an edge you can follow in the dark. Walk the sidewalk. Do not cut across the fields at the end of the walkway — the grass out there is not on this level at all.

If you see a street sign that reads OAK ST with an arrow under it, you are close to the edge of this place. Follow it.

— W.`, 
  },
  'l9-streets': {
    title: '— in a plastic sleeve nailed to a mailbox post —',
    body: `M.E.G. FIELD NOTE — SURVEY 9/04 — THE SUBURBS

Access: unmarked dark-wood door, Level 5, Main Hall corridor. Not on any hotel plan. Do not prop it open; it does not stay propped.

Conditions: permanent midnight. No mains power. Street lamps ~1 in 12 lit, remainder intermittent or dead. Ambient temperature 6°C and falling, always.

Hazard: localized mist, road level where illumination fails. Standing in it escalates to a Class 63 encounter within ~15 seconds. Two confirmed survivors, both of whom describe "waking up on a porch" rather than any memory of being taken.

Exit: painted arrow signs (LEVEL 11, 100 miles) mounted on utility poles, pointing off the avenue at the far end. Walk. Do not turn down a side street that the sign does not name.

Do not enter the houses with two front doors. We are still counting how many there are.

— M.E.G. Outpost Survey Team`, 
  },
  'l10-arrival': {
    title: '— folded into a nail tin, in the first barn —',
    body: `So you came over the stile too. Sit down on the hay bale, you look like you need it.

This is Level 10. Everyone up top calls it \"Bumper Crop\" and everyone is very impressed that there is a farm on this side of things, as if a farm were the same as being safe. It is safe. Mostly. That is the trouble.

The sky does not change. Not for the night, not for the season. It is the same grey at what should be dawn as it is at what should be dusk, and after a week you stop counting and start watching the crop instead, because the crop is the only thing here that moves.

There are barns. There are sheds with nails in them. There is water in the low places, clean and cold and tasting of the ground. Help yourself to all of it.

And do not dig deep. One spadeful is a gamble you can survive. Past a metre you find out what the soil is standing on.

— W.`,
  },
  'l10-field': {
    title: '— under a stone at the corner of a barley plot —',
    body: `I have walked this level for eleven days and I can tell you the shape of it: wheat, barley, a line of trees, more wheat. The plots all come out the same size. The trees all come out the same height, whichever species you name — they do not outgrow each other, they just stand there being exactly as tall as each other.

The wind is the only clock. It comes over the crop in long slow waves, and between waves the field holds its breath, and you can hear your own blood.

There is a game I used to play at home. Put an apple core on the step, watch it every day until it is not an apple core any more. I tried it here. Three weeks, and it was still an apple core. Something came up out of the soil in the night and ate it, and then went back down and left the shape of it pressed into the dirt, which is somehow worse than rot.

Do not try the canola. I know what the page says. I am telling you not to.

— W.`,
  },
  'l10-worms': {
    title: '— nailed to a fence post, the nail rusted through the paper —',
    body: `READ THIS BEFORE YOU DIG.

The soil on this level is one metre deep. I am not being poetic. One metre of dirt, and then you are through it, and under the dirt there is no rock and no clay, there is only worms — a mass of them, moving, in the dark, with no bottom to it that anyone has found.

Dig a small hole and you can take what is in it. Somebody has buried things out here for years: jars, bars, batteries, pages. Take them and fill the hole back in.

Dig deeper than a metre and they come up. All of them, at once, over your hands and your boots and up your sleeves, and they are not curious, they are looking for somewhere to be. Two people from my group went in for that. One of them is fine. One of them still will not put her hands in water.

Carry a spade, not a pick. Fill your holes.

— W.`,
  },
  'l10-road': {
    title: '— pinned under a mile board with a roofing nail —',
    body: `M.E.G. FIELD NOTE — SURVEY 10/07 — BUMPER CROP

Access: walkways out of the Level 9 suburb that end in grass rather than a yard. There is one on the arrival block there, north-east lot: gravel path, stile, wheat. Step over the stile and you are here.

Conditions: permanent overcast. No mains, no lamps, no night. Light rain, 20-40 minute intervals, no thunder. Fog in the low ground at all hours. Ambient temperature 11°C, dead stable.

Water: drinkable. Earthy. No algae, no fauna, microbial load negligible. Lakes all sit at the same elevation — the soil will not take the water, which is worth thinking about.

Entity: none confirmed, other than the worms beneath the topsoil. One metre of soil, then them. Do not excavate past a metre.

Exit: the dirt tracks. Two ruts, a strip of grass down the middle, and they do not regrow where they have been driven on — nothing sown on them will germinate. Follow one north for a long time, past the boards, and it hands you to Level 11. The boards count the metres for you. Keep to the track.

No outposts. It is not worth building one here; the way out is a road, not a settlement.

— M.E.G. Outpost Survey Team`,
  },
  'l69-fragment': {
    title: 'OBJECT 69 — THE FRAGMENT OF DESTIVINATIA · hidden compartment, under the seat',
    body: `The compartment is where nobody thinks to look: bottom centre of the car, under the seat, under the carpet, a slot cut to one shape and no other.

The shape is a triangle of glass that is not glass. Cold, always, even after a day in a car with the heater going. Look through it and the fog looks back at something it does not want to argue with.

Every car out here has one. That is the whole reason the fog stops a few metres short of a bumper, and the whole reason the things above the fog do not come down over a parked car.

Take it out of its slot and the car becomes a box of metal that smells of old vinyl. The bubble is in the slot, not in the car. Put it back and the fog steps away again, sulking.

Useless anywhere else. In here it is the only furniture that matters.`
  },
  'l69-driver': {
    title: 'A DRIVER\'S NOTE — glovebox, Level 69',
    body: `Written on the back of a service-station receipt, in biro, in a hand that gets worse towards the bottom.

DAY 1 — Woke up in the driver's seat with the door hanging open and my hands still on the wheel. No keys in the ignition. Engine starts anyway. Fuel gauge is a blank plate. Do not look for a fuel tank; there is not one, and the hole where it should be is not a hole.

DAY 2 — Walked out to look at the walls. Stay in the car. Say it out loud because the first time you will not believe it: STAY IN THE CAR. There are legs. Not a body, not a face, just legs, coming down out of the dark like a spider lowering itself onto a leaf. They got around my shoulders before I could turn. I woke up behind the wheel. I do not remember the drive back.

DAY 3 — The hazards still blink. Same rhythm as yesterday. I have started steering by them, car to car, like a man following streetlights home.

DAY 4 — Found the tunnel. It is cut into the east wall, straight off the side of the road, roof lights coming on as you walk in, one at a time, like someone is showing you the way. Took the car in. Fog gave up about a mile in.

DAY 17 (I think) — Still in the tunnel. Still walking. The car died about six hours in. There was nothing wrong with it. It just stopped, the way a machine stops when it has done its job.

If you are reading this you are already out of the car. Get back in. Then follow the green.`
  },
  'l4-late': {
    title: '— plant label, security office —',
    body: `The screens in here loop four cameras: the lobby, the corridor, the south doors, and this office.

Screen three is this office. Only it isn't — the desk is empty when you look at the screen and at the room in the same moment, and full when you look at either one alone.

Do not wave at screen three. The person at the desk waves back half a second BEFORE you raise your hand, and the half second is the whole problem.

If the phone rings while you are in here: the card is on the desk hook, torch in the drawer, door behind you. Keep it that way.`
  },
  'l11-bntg': {
    title: 'B.N.T.G. LOG — on the lobby desk, Level 11',
    body: `Level 11 is quiet today. Three cars moved overnight along 4th Ave when nobody was looking. No fuel in any of them, as usual.

We count the cars the way other people count birds. The streets do the rest: empty, swept, lit, and going nowhere in every direction at once.

If you are new here — the lobbies are open. Two out of three buildings will let you in and the lights inside still work, which is more than the lights outside can say. The other third are solid all the way through. Do not waste an hour knocking; we did that already, for all of us.`
  },
  'l11-exit': {
    title: 'EXIT SURVEY — taped inside a barricade plank',
    body: `Do not cross the barricade north of here unless you know where you are going.

Spray-painted arrows only point to what has already been mapped. Past the last mapped block the avenues keep going and the buildings keep standing and nothing changes except that the survey team is no longer in it.

Every avenue has a gantry. Every gantry says the same thing. That is not a way out; that is the city keeping its own books. Walk through anyway, if you must. People do. Some of them even send word back.`
  },
  'l11-meg': {
    title: 'M.E.G. MEMO — folded into a newspaper box',
    body: `One in three buildings on this block is a solid cliff of concrete with mirror-tinted windows.

Try the lit lobbies if you need somewhere dry to rest. Desk, chairs, ceiling panels that hum at 60Hz like they still have a mains somewhere. Nothing in them has ever been disturbed except by weather, and the weather out here has never once come indoors.

Do not sleep on the sidewalk. Not because of anything in particular. Because there is nothing in particular, and that is the thing this level does to people.`
  },
  'l11-scribble': {
    title: 'SCRIBBLED NOTE — ballpoint on a parking receipt',
    body: `"I walked from the Suburbs straight into daylight and a street full of skyscrapers. Thought I was home. Still no people.

Sat in a lobby for a while. The desk chair spins. I spun it. That was the whole day, and honestly it was a good one.

If you find this: the avenues north have barricades on them every so often, and the markings past them are not spray paint. That is all I know. The city is not empty. It is unattended. There is a difference and I have stopped trying to explain it to anyone."`
  }
,
  'l12-matrix': {
    title: 'NOTE — on the table, Level 12',
    body: `Expedition log — Cmdr. Harris, Provisional Team Matrix, final entry:

"It's no longer a room, it's an infinite white abyss. Everything breaks down the further you go from the table and the chair. Random things, the blandest shit you can imagine — lamps, chairs, tables, drawers. Some of them are halfway through the floor.

There is a hole under the table. It's inaccessible. The table won't move.

And the doors out there — they look just like the one in here. They bring you back to this room if you walk through 'em.

It looks like the way out starts with the chair. Sit in it a while. Get up. Try the door. Come back through one of the others. Wait.

We've only been here an hour and my memory is already Swiss cheese. Write it down before you forget."`
  },
  'l6-arrival': {
    title: 'NOTE — taped to the wall outside the entrance',
    body: `Welcome to Level 6. There are no entities here. That is not the same as safe.

Nothing lights in these halls. Not a torch, not a match, not a lamp you bring in with you. Save your battery for a floor that deserves it, and stop waiting for your eyes to adjust — they will not.

The concrete is cold and tight and every corridor sounds like the last one. Stay too long and the quiet gets inside your head: scuttling behind you, breathing beside your ear, your own name whispered from a dead end. Walk out of the red rings when you see them.

Find the stairwell. You will hear water dripping before you see anything. Follow it.`
  },
  'l6-switch': {
    title: 'WARNING — pinned beside the light switch',
    body: `DO NOT FLIP THE SWITCH.

The figure in the corner has been standing there since before you arrived, one hand on the wall, begging you to turn on the lights. It says it has been dark for years. It says the switch is the only thing that works.

It is lying, or it has forgotten what it is. The switch does nothing — no light, no hum, no power — and every time it is thrown the whispering gets closer and your hands will not stop shaking.

Leave it down. Take the water if you need it. Keep walking toward the drip.`
  },
  'l6-waves': {
    title: 'SCRAP — water-stained, beside the stairwell',
    body: `If you cannot hear the water, watch the floor.

Pale blue, two rings, walking out of the walls in a ring that follows the hallways: that is the drip in the stairwell. That is the way down. When it leaves your sight, a small blue arc at the edge of your vision still points to it, brighter the nearer you are.

Dark red, one ring with a jagged saw-tooth and a low red arc at the screen edge: a dead end with nothing in it but breathing. Do not go in there. If you are already inside, back out the way you came.

Faint white rings are only your own boots. Nobody is following you. Probably.

The stairwell goes down to Level 7. There are waves down there. Real ones.`
  },

  // ===================== Level 7 — Thalassophobia =====================
  'l7-arrival': {
    title: 'NOTE — under the almond water, on the coffee table',
    body: `So you came down the stairs. Welcome to the sea.

Everything you can see from that doorway is water, and above it there is a ceiling of poured concrete with a daylight under it that comes from nothing. Don't look for the sun. There isn't one. Don't swim to the edge either — there isn't one of those either, not one you'll reach.

Read this part twice.

You can hold your breath a long time down here. Longer than you should. It still runs out. When the bar goes, your head starts going with it, and the dark starts talking. Go up. There is always air above you, and if you are too deep for that, the guide cable is knotted at three rock spires and every crown of rock in this level has a pocket of air trapped under it. Look for the bubbles.

The water is cold enough to hurt. It does not get warmer.

The mountain out from the doorway has a crack in it that runs down past the halfway dark. That is the way to Level 8. Out west, past the blues, there is a circle of pipes and stone pillars with a wooden door laid in the floor. That is Level 9, and I would not go down there without a light you trust.

One more thing. When the water goes completely black and it is not your eyes, and the pressure changes — that is not the depth. Turn your light on it. It hates that.`
  },
  'l7-fort': {
    title: 'SCRAP — nailed to a tar-sealed table leg',
    body: `FORT SURRENDER. That is what the others called it before they stopped being the others.

The wiki has a word for this place: an outpost. Somebody dragged a bookcase, a coffee table and a chair out of the entrance room and set them up on the only island for a kilometre, and then sealed every joint of it with tar so it would hold. It holds. It has held a long time.

Four to nine of them live here, depending on who you ask and when. They do not talk first. They do not talk much at all. If you come up on this beach, come up with your hands where they can see them and do not touch the furniture, because the furniture is the walls.

Take the water if it is out. Take the battery. Leave the note. Do not stay the night.`
  },
  'l7-cable': {
    title: 'NOTE — wrapped around the cable at the second spire',
    body: `Tied this here so the next one finds it about a minute before the air does.

Follow the cable down. It is anchored at the doorway and at the cave, and it is knotted at three spires: two, three, four pulls. Each of those spires breaks the surface of the water — a pocket of air under the rock, kept there since before anyone came down. Swim up the rock, not the cable. The bubbles will find you.

Do not follow the cable past the third spire. It ends at the cave, yes, but between here and there the water stops being water and starts being a mouth. Past forty metres the light goes out of everything and something in it notices.

If it comes up at you: your flashlight. Everything else down here has lived without light for a very long time, and that one cannot bear it. It will fold away from the beam.

Tiny is a different problem. Tiny hears. If you hear a long, low sound like a hull being struck, it is already turning, and the only thing that will stop it is noise loud enough to hurt: the bell at the pipe circle, or nothing at all — go still, let it pass, and do not swim.`
  },

  // ===================== Level 8 — Cave Systems =====================
  'l8-arrival': {
    title: "NOTE — water-swollen, in a dead man's backpack",
    body: `If you are reading this you came out of the water like I did. Sit down. Warm up. Then read it twice.

You are in the caves. Level 8. The 9th Road is the only part of them that behaves: it is marked every fifty metres with an M.E.G. plate, it runs from the entrance pool to the mouth at Level 9, and it goes through the islands of stability — stretches where space and gravity work like they should. Off the road they do not. Tunnels loop back on themselves. The floor pulls sideways. Do not go exploring.

Take the orange suit. It is warm on the inside and waterproof on the outside. Do not get in the water again — it is cold enough to kill you, and the almond water is only safe to drink, not to swim in.

Follow the plates. If you lose them, go back to the last one you saw. If you see a sign you cannot read, do not touch anything near it.

I am sorry about the suit.`
  },
  'l8-road': {
    title: 'SCRAP — nailed to the post at Marker #69',
    body: `The road is not the tunnels. The road is the plates.

Fifty metres, give or take. If you have walked more than fifty metres and not seen one, you are off it — the cave will feel wrong first: the floor softens under you, the water runs the wrong way up a wall, the rock starts to look like something it is not. Go back to the last plate.

The four things that kill people on the road, in order:

Water. It rises faster than you can back out. When you hear it, go up — not forward.
Air. New Movile smells of rotten eggs. Do not stop in it. Do not sleep in it.
Tar. The black pools with a hand in them. Stay out of arm's reach.
Rock. The floating ones. Do not touch them. They fall.

And the batteries. Your light goes faster down here than it should. Carry two.`
  },
  'l8-hive': {
    title: 'SCRAP — torn, beside a glyph',
    body: `If you have found this, you have found the glyph, and that means you are already too close.

The symbol is a Veiled mark. They kept these colonies — spiders, thousands of them, in a cave that has no food to feed them and no reason to hold them. Whatever they did to them, the things are territorial and they are venomous and they come as one body when you disturb a nest.

Do not touch the nests. Do not touch the glyph. Sketch it if you can, back out the way you came, and tell the first M.E.G. person you meet — Outpost Hollow Nest is east along the road.

If they are already on you: water. Most of them cannot swim. Otherwise — the road. Get back to the road.`
  },
  'l8-outpost': {
    title: 'NOTE — pinned to the Hollow Nest board',
    body: `OUTPOST HOLLOW NEST — M.E.G. / Harmouth Speleological Society

Water, batteries, a fire. Take what you need. Leave the rest for the next one.

East from here the road climbs: the Breakdown first — the roof came down there and some of the boulders never landed, so keep to the middle of the road and do not touch the ones that hang. Then the gate, and then the mouth, where the rock turns to sand, and sand to gravel, and gravel to asphalt, and the dark gets a light in it.

That light is Level 9.

What is behind you: Handyland (do not touch the stone hands), New Movile (do not linger), the temple (do not harm the fungi), the Hive (do not go in at all), and the road itself, which brought you here.

Travel in threes, sleep in shifts, and keep your eyes open. Hypothermia takes people the way sleep does — quietly, and only when they stop walking.`
  },
  'l8-road-end': {
    title: 'SCRAP — a last marker, at the mouth',
    body: `The rock turns to sand, the sand to gravel, and the gravel to asphalt under your feet.

From here you can see it — a dim glow ahead, the first light in the caves that is not alive and not burning something. Walk toward it. Do not run, and do not look back. The road does not go back.

The nightmare is over. Probably.`
  }
}

