# Justshitdeploying

A working record deck: a walnut turntable with one side of vinyl, three tracks and a real tonearm, set on a dark desk. Plain HTML/CSS/JS, no runtime dependencies.

## How it behaves

Nothing is scripted. The platter has weight, the stylus follows the groove, and what you hear is the groove at the speed the record is actually turning.

- **Motor switch** (the black knob, bottom): turn it to start the platter. The lamp lights; the platter spins up and, when you switch off, coasts to a stop. Tapping the record also works the switch.
- **Tonearm**: tap-and-hold (or drag) to lift it. Carry it onto the record to drop the needle anywhere. The rings on the record are the gaps between tracks, so wherever the needle lands is the track you hear. Carry it back to the rest stand to park it. A quick tap on the arm cues it (or parks it) for you.
- **Cue lever** (beside the arm base): lifts the arm where it is, silently.
- **Record**: put a finger on it to stop it, turn it either way at any speed, flick it. Backwards plays backwards.
- **Volume** (steel knob) and **speed trim** (small dial on the arm plate, ±6%, snaps to 0).
- Track arrows beneath the deck jump to the previous/next track. Keyboard: `Space` motor, `←` `→` tracks.
- **Progress line** shows the real position of the stylus in the current track. Click or drag it to carry the arm to that spot and play from there (the preview follows your finger; release to drop the needle). Focus it and use `←` `→` for ±5 s.
- **Track dots** (one per entry in `songs.json`) cue that track, just like the arrows.

At the end of the side the arm lifts, returns to its rest and the motor stops.

## Your tracks

Edit `public/songs/songs.json` and put the files next to it. `duration` (seconds) is optional.

```json
{ "tracks": [ { "filename": "song1.m4a", "title": "Hoor", "artist": "Sama, Starboy X", "duration": 158 } ] }
```

Everything in `public/` is served from the site root (`public/songs/…` → `/songs/…`).

## Make it yours

- The engraving bottom-left is plain text: `<p class="engrave">` in `index.html`.
- The tagline and links are in the `<footer class="caption">` block of `index.html`. Each link is an `<a>` holding an inline SVG icon (hairline, 24×24, `currentColor`); to add or remove one, copy/delete an `<a>` inside `<nav class="links">`. Ring, size and hover glow are `.links a` in `styles.css`.

## Run / build

```bash
npm install
npm run dev
npm run build   # → dist/  (Cloudflare Pages: build command `npm run build`, output `dist`)
```

## The look

The page is laid out on the 941 × 1672 reference scene (`--u` in the CSS = 1 scene unit), so the desk, header, deck and caption keep their proportions on every screen; on wide screens the scene sits centred and fades into the desk.

- `public/assets/scene.webp` – the desk, props and lighting (the deck itself is drawn live on top of it)
- `public/assets/deck.jpg` – the walnut plinth photograph the live parts sit on
- `public/assets/grooves.webp`, `label.webp`, `sheen.webp` – the record (spins), its label (spins) and the fixed highlights that stay still while it turns

## Layout

```
index.html        the deck's parts, in stacking order
src/styles.css    all artwork is CSS on a 1120 × 900 grid
src/geom.js       deck geometry and tonearm maths
src/parts.js      SVG artwork for the tonearm, rest stand, cue lever
src/audio.js      sound engine (decoded audio + AudioWorklet; <audio> fallback). The song you are on loads first (high priority), then the next, then the previous (low priority, one at a time), so a 5-8 MB track no longer competes with its own neighbours for the connection. `bands()` feeds the mascot's beat tracker
src/beat.js       beat / tempo / drop / mood tracker used by the mascot
src/mascot-fur.js, src/mascot-fur-shaders.js   the mascot's 3D furry body (hand-written WebGL2, no library)
src/mascot-props.js                              the real 3D props he holds or wears (meshes, materials, how each one is gripped)
src/mascot-variety.js   shuffle bags and the stage-spot picker (no DOM, unit-testable): nothing repeats until everything has played, and he remembers where he has just been
public/_headers   cache rules (Cloudflare Pages): songs 7 days, fonts 1 year, songs.json never. Tip: re-encode the 8 MB / 6.6 MB tracks (song4, song5) to ~192 kbps and they load twice as fast
src/main.js       physics, tonearm state machine, input
public/worklet.js plays audio at any signed speed
public/assets/    walnut, frame, label and groove textures, favicon
public/fonts/     Lora (OFL), a small engraving face
public/songs/     audio + songs.json
```

## Static, the mascot (`src/mascot.js`)

A silent little pet that lives on the page (no mic, no speech, no network). It reacts to how you treat it.

- **Body.** A plush 3D creature drawn live with its own WebGL2 renderer (`src/mascot-fur.js`): shell fur that parts under your finger, springy ears and tail, glossy eyes that follow you, paws with toe beans, a record-groove tummy and a brass antenna bulb. No model files and no library. `mascot.js` still runs all the behaviour and hands the renderer one pose per frame. The old flat SVG stays underneath, invisible, because hand and tap positions are measured on it, and it is what shows if WebGL2 is unavailable. Coats (`COATS`): toffee, cream, midnight, chosen in the `createPet3D(btn, { coat })` call.

- **Tour, only when asked, and remembered.** On a first visit a small "want a quick tour?" chip appears. The answer is stored **on the visitor's own device only** (`localStorage` key `static.guide.v1`, with a plain cookie `static_guide` as a fallback): *yes* or *no thanks* = never asked again; ignoring it 3 times = it stops asking. Nothing is sent anywhere. Add `?tour` to the URL (or clear site data) to see the offer again. During the tour the bot walks up to each real control, stands **next to** it, takes hold with both hands, and acts only once its hands are really on it; if it cannot get close enough without covering text (small phones) it says so and moves on. Steps live in `STEPS`.
- **Real controls, real motion.** Hands follow the control's actual movement: they turn with the volume/trim/power knob by the same angle and direction, ride the cue lever, and carry the tonearm onto the record (`armStart/armMove/armDrop` in `main.js` do exactly what a finger drag does). Strain time is random; sometimes it slips and retries.
- **Feelings.** The face has lids, brows, a mouth curve, a tongue and blush that change with its mood (calm, happy, excited, sleepy, angry, sad, scared, surprised, smug, curious, dizzy, shy). Idle life: blinks (sometimes twice), yawns, stretches, hiccups, sneezes, scratches its head, shivers, tilts its head, dances, spins, gets drowsy and falls asleep after 30 s untouched. Any touch, key press or throw wakes it at once.
- **Touch.** Tap = poke (fast repeated taps hurt and make it angry). Hold still or stroke slowly = petting (blush, hearts, purring). Too many hard taps: red monster tantrum (censored swearing, slams the switch, yanks the lever, shakes the record), then it calms down and puts everything back. Drag = pick it up (it panics); shake it and it gets dizzy; fling it: gravity, bounces on the deck, text, mug, headphones, plant and books (`PROPS`).
- **The record.** Drop it on a stopped record and it just stands there. On a spinning one it balances, runs against the spin, and at full speed gets flung off after a different time every try. It also lifts the real record with both hands, inspects it, spins and tosses it, then puts it back.
- **Music.** While a song plays the showcase comes first: it runs a programme (`perform()`): single dances, dance combos that end on a finishing pose, emotes, set-pieces, small bits (headbang, guitar, spin, sway, nod, hum) and now and then a stroll, all drawn from shuffle bags tilted by the mood of the song, so every move gets its turn before any repeats and he never does the same kind of thing three times running (`src/mascot-variety.js`). He sings into a mic *while* dancing, and now and then he picks up a real 3D prop that fits the move (`src/mascot-props.js`: lit meshes with their own wood, brass, lacquer and glass materials, not stickers): a guitar for the air-guitar bit and the slide (both paws grip the neck and the strings), dandiya sticks for the garba steps, drumsticks for the headbang, maracas for the salsa, headphones for the DJ steps, sunglasses for the cool poses, a rose for the heart moments, a trophy for the finish, dumbbells for the flex, a cap for the salute, and a water bottle or a mug when he rests. A prop never shows while the torch is out, because the torch and the mic share that hand too. Impacts never shake the page itself; they read through dust, rings and squash, chooses new places with a memory of where he has just been (`pickStage`), walks wherever there is a way and only rarely leaps, often with a flip, over a gap he cannot walk across (on a phone the turntable fills the width) — never camping on the books/mug props (a note ♪ floats off the mic every beat, the mouth opens on every syllable), and mixes in 19 dance steps (including garba, heel-toe shuffle, moonwalk glide, salsa, DJ scratch and a breakdance freeze — the newer ones with real footwork, weight-shift and landing squash), headbangs, spins, hops and emotes (hearts, wave, flex, cheer, clap, point, plus exclusive heart-hands, finger guns, chef's kiss, mic drop, namaste and a bodybuilder flex routine). The mic and the torch share one hand, so the mic is put away the moment the torch comes out, and the show carries on after the torch easter egg ends. Its mouth follows `audio.level()`. If you stop a song it was vibing to, it swears (censored), shows you the finger, and puts the song back on.
- **It listens, not just plays (`src/beat.js`).** A small beat tracker reads bass/mid/high from the same analyser (`audio.bands()`, a passive tap, nothing is recorded) and finds beats, a smoothed tempo, a *drop* (loudness slumps then comes back hard) and the mood of each track: **hype**, **groove**, **chill** or **moody**. Hops land on the beat; antenna, pupils and head tilt pulse with it; the bot walks to the tempo. Hype = jumps, headbangs, spins and air guitar; chill = slow sway with closed eyes; moody = sits with it. Each new track gets a one-line reaction (and a different one when the tempo jumps up or cools down). Without an analyser (audio fallback mode) it keeps a gentle metronome instead.
- **Attention.** Besides the cursor it looks at the control you just touched or selected with the keyboard, the needle while you carry it, and the record while you hold it, then at things around the desk when nothing is going on (eyes lead, head follows, a big glance comes with a blink, tiny eye darts in between). It reacts to what you do, never interrupting what it is doing: hands over its ears when you slam the volume to max, "hello?" at mute, a DJ scratch when you scratch, a whoosh when you flick the record, a moonwalk now and then when you play it backwards, "morse code?" when you flick the switch over and over, giggles when you wiggle the cursor over it. Tuning: `watchUser`.
- **Resting spots.** To rest it picks a real seat: the turntable's back edge facing the record, beside the plinth on wide screens, a prop (headphones, books, mug...) or a desk edge, never the same one twice in a row (`restSpots`, `pickRest`). It lounges there for a while (watches the record, hums, swings its legs), and falls asleep there: yawn, nod off, floating z's, breathing. A twitch of the mouse does not wake it; a click, a key, a real wave or music starting does (music = a gentle stretch and yawn).
- **Rare easter eggs.** Every few minutes at most it does something odd on its own: moonwalk, backflip, mime in a box, faces at its reflection in the record, a fake nap and a "BOO!", guitar solo, a bow after a side ends, a midnight remark after 00:00. Hidden: type the Konami code (the arrow keys then stop skipping tracks), or the words `static`, `neeraj`, `rock`, `moon`, `flip`, `boo`, `garba`, `shuffle`, `salsa`, `freeze`, `love`, `chef`, `namaste`, `flex`, `pew`, `micdrop`; tap the antenna bulb 3 times or the tummy button twice. Lists: `egg`, `pickEgg`, `WORDS`.
- **Polish.** Walking eases in and out and leans into the move, strides follow speed, arms trail and swing, hops crouch before take-off and squash on landing with a puff of dust. The shadow stays on the floor and shrinks in the air; a soft contact shadow sits under the feet. Sitting bots dangle their legs. Hands talk along with the bubble.
- **It cannot get stuck.** Every walk and hop the bot awaits is tracked, so grabbing or throwing it mid-walk can no longer leave the behaviour loop hanging (that was the "frozen in one pose forever" bug). On top of that a supervisor (`revive`) watches the loop: if nothing it waits for has finished for 25 s (and nobody is holding the bot and it is not asleep), whatever it was stuck on is abandoned and a fresh loop takes over. The queue of reactions is capped, and the visitor's volume is remembered while the bot turns the knob for a tour demo and always handed back. The volume prank no longer changes the volume at all: the bot tries the knob and it "won't budge".
- **Mischief, always undone.** While music plays it now and then stops the motor, lifts the needle with the lever, drops or blasts the volume, twists the speed trim or skips a track, then restores everything. Timing: `prankAt` in `decide`.
- **Speech.** Bubbles are soft floating clouds, typed with pauses after commas and sentences (faster when shouting, slower when sleepy), held for reading time (about 17 characters a second plus a beat per sentence); a reaction line never talks over one being read. Tap a bubble to dismiss it. Lines live in `LINES` (shuffle-bag, no repeats back to back).
- **Safety nets.** A watchdog resets any mode, flag or loop that gets stuck. `prefers-reduced-motion`: no wandering, pranks or rides. Keyboard: the bot is a focusable button. Add `?debug` to the URL to expose `window.__static`.

## Priya mode (blush & rose-gold)

Entering **Priya** in the name prompt unlocks a special easter-egg theme: the mascot praises the name for a good 8–15 seconds, then — with a blush bloom and falling petals — the page transforms into a soft pink blossom-and-lace theme with a pink lacquer deck, light-pink vinyl and rose-gold hardware, and the mascot transforms with it into a cream lop-eared bunny in pink headphones (a heart floating over her head, a heart charm on her tummy, no antenna, no bow). She twirls up to her spot above the deck, sits there, and wonders: *do headphones dream?* Her whole personality changes with the theme — her own lines, dances and moods (twirls, curtsies, hair flips, giggles, sass, nakhre, cute gussa — never pranks, never swears, never smashes anything).

- The choice is remembered on the device (`static.visitor-name.v1` / `static.priya.v1`), and a quiet *reset theme* link under the footer links clears it. Returning visits start with her already sitting in her spot.
- Theme art is pixel-matched to the prototype frame: the blush scene (centre erased), the pink plinth slab and the record disc were extracted from the prototype and are embedded as data URIs in `src/priya-art.css` (so the UTF-8-only snapshot push can ship them); layout rows sit at the prototype's measured positions and the scene fills the viewport height. The pink headphones are `phonesP` in `src/mascot-props.js`, the bunny form is `COATS.priya` + `EAR_BUNNY` + the `uBunny` shader paths in `src/mascot-fur.js` / `src/mascot-fur-shaders.js`; Priya's lines live in `PRIYA_LINES` in `src/mascot.js`, her moves in `src/mascot-moves.js`.
