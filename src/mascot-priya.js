/* Priya mode: when the visitor says their name is Priya, the page turns pink and Static turns into a girly bunny.
   This file is only words and DOM dressing. The behaviours (praise, transformation, nakhre, girly acts) live in mascot.js, next to the state they drive. */

const R = (a, b) => a + Math.random() * (b - a);

/* the first word of the name, so "Priya", "priyaa", "PRIYA Sharma" and the Devanagari spelling all count (the same test runs in index.html before first paint) */
export const isPriyaName = (name) => {
  const w = String(name || '').trim().split(/\s+/)[0].toLowerCase();
  return /^pri+y+a+h?$/.test(w) || w === '\u092a\u094d\u0930\u093f\u092f\u093e';
};

/* what Static says to a visitor called Priya before the page changes (about twelve seconds in all). fx: what the body does while the line is up */
export const PRAISE = [
  { t: 'wait... your name is {n}?', m: 'surprised', hold: 500, fx: 'gasp' },
  { t: 'wow. you have such a beautiful name.', m: 'shy', hold: 600, fx: 'cheeks' },
  { t: 'honestly, the prettiest name a girl can have.', m: 'bliss', hold: 700, fx: 'hearts' },
  { t: 'it sounds like a soft song. {n}, {n}, {n}.', m: 'dreamy', hold: 700, fx: 'spin' },
  { t: 'okay, i am blushing now. you made my whole day.', m: 'shy', hold: 650, fx: 'blush' },
];
export const PRAISE_TURN = { t: 'hold on... something is happening to me!', m: 'excited', hold: 200 };

/* the lines, under the same keys as LINES in mascot.js: while Priya mode is on, a key found here wins; a key that is not here falls back to the usual one */
export const PRIYA_LINES = {
  hi: ['hii! finally, someone fun is here.', 'oh hello you. come, sit, stay a while.', 'namaste ji! today’s mood: soft and sparkly.', 'heyyy. i saved you the best seat.', 'aww, a visitor! hi hi hi!'],
  hiAgain: ['{n}! you came back. my favourite person!', 'yay, {n} is here! i missed you, you know.', '{n}, finally! i was getting bored.', 'hii {n}! pink looks good on you.'],
  tap: ['hehe, that tickles.', 'oh! hi. you booped me.', 'ahh, my ear! careful.', 'boop! one more and i giggle.', 'okayy okayy, i see you.', 'aww, you want attention? same.', 'psst. i like it. also stop. also continue.'],
  warn1: ['hey, not so many pokes.', 'hehe. that was cute. but no.', 'ek baar bas. okay?'],
  warn2: ['i said stop. i have feelings, you know.', 'ohhh, you are testing me.', 'second poke. i am noting this down.'],
  warn3: ['one more and i go naraz. seriously.', 'last warning. nakhre loading...', 'i am this close to sulking.'],
  sting: ['hmph. still sulking, you know.', 'no no no. i am not talking to you.', 'not yet. i am still naraz.', 'ouch. rude. i am still upset with you.'],
  mic: ['♪ mic check, one two!', '♪ la la laa, do you like my voice?', '♪ sa re ga ma, diva moment!'],
  sing: ['♪ this song is so pretty', '♪ ooh, i love this part', '♪ hmm hmm hmm', '♪ dil se, dil se~', '♪ ek baar fir se~'],
  wake: ['mmm... five more minutes.', 'huh? i was just resting my eyes, okay.', 'oh hi. i was dreaming of music.', '*yawn* hello, you.'],
  end: ['aww, it ended. play another?', 'noooo, one more song please?', 'and... silence. that was so pretty.'],
  angry: ['hmph! that was my spot!', 'excuse me?! rude.', 'ugh. i am not happy.', 'tum bahut bure ho!'],
  scared: ['aaah! put me down put me down!', 'eeek! i can’t fly!', 'mummyyyy!', 'careful, my ears!'],
  wallWarn: ['hey! screen ki edge hai, dheere!', 'wait wait— my little paws are stuck!', 'you are squishing me against the wall!'],
  wallEscape: ['THAT IS ENOUGH! i am breaking free!', 'no more bunny-pancake mode. BYE!', 'you thought you could trap me? nope!', 'angry bunny coming through!!'],
  land: ['oof. my hair!', 'ouch. i meant to do that.', 'ow, my dignity.', 'that was graceful. right? right?'],
  dizzy: ['the room is spinning, send help.', 'i see little hearts. or stars.', 'wobble wobble...'],
  touch: ['what is that over there?', 'ooh, shiny.', 'i saw that.'],
  purr: ['mmm, headpats. best thing ever.', 'ahhh yes. right there.', 'okay, you are officially my favourite.', 'don’t stop. i am melting.', 'pat pat pat... i am in heaven.'],
  calm: ['okay okay. i can’t stay naraz on you.', 'fine. i forgive you. just this once.', 'hehe, i was only acting. a little.', 'my nakhre are done. for now.'],
  reliefHover: ['hmm. you are just looking at me... okay fine, maaf kiya.', 'you came to say sorry? aww. okay.', 'okay okay, i am not naraz anymore.'],
  reliefPet: ['mmm. headpats? okay, you are forgiven.', 'ahh. fine. all forgiven. keep going.', 'that is cheating. but it works.'],
  reliefShake: ['okay okay okay!! i am not naraz, stop stop!', 'you shook the nakhre right out of me.', 'all good, all good! i am dizzy!'],
  annoyed: ['hey! i was enjoying that.', 'why did you stop it? hmph.', 'rude! i was in the middle of vibing.'],
  annoyedSkip: ['wait, i liked that one!', 'you skipped it?! i was listening.', 'hmph. not fair, i was dancing.'],
  tired: ['phew... dancing is hard work.', 'okay, tiny break. my feet hurt.', 'one sec, i need water and a mirror.'],
  recharged: ['okay! recharged. watch me now!', 'and i am back!', 'ready for the next song. let us go!'],
  chat: ['do headphones dream?', 'is it just me, or is this song extra pretty?', 'i wonder what is in that cup of chai.', 'psst, try petting my head. just saying.', 'i have two moods: sweet and sweeter.', 'someone should braid my ears.', 'today’s plan: dance, snack, repeat.', 'i am 70% fluff and 30% opinions.', 'fun fact: nakhre are my superpower.', 'be nice to me and i will be extra nice back.'],
  track: ['ooh, {t}. i love this one!', '{t}? good choice. you have taste.', 'yesss, {t}. turn it up a little?', '{t} hits right in the heart.', 'new song: {t}. i am so ready.'],
  hit_mug: ['careful with the chai!', 'ow. mug 1, me 0.'], hit_plant: ['the plant is judging me. politely.', 'leafy. and a little rude.'], hit_deck: ['ow. the deck is not soft.', 'the deck says no.'],
  feel_hype: ['okay this one has so much energy!', 'ahh, i can’t sit still now!', 'dance floor, are you ready?'],
  feel_groove: ['mmm, nice groove.', 'i am swaying and i can’t stop.', 'this beat is so smooth.'],
  feel_chill: ['ooh, a slow one. i am melting.', 'chai and rain kind of song.', 'soft song, soft mood.'],
  feel_moody: ['this one has feelings.', 'kind of sad, kind of pretty.', 'okay now i want to look out of a window.'],
  shift_up: ['ooh, tempo jump! let us go!', 'it is getting exciting!', 'faster, faster!'],
  shift_down: ['aaand we slow down. so pretty.', 'a breather. nice.', 'soft landing. i like it.'],
  drop: ['here it comes!', 'THE DROP!!', 'ahh, that drop!'],
  loud: ['too loud, too loud!!', 'my ears!! be gentle with me.', 'volume nahi, volcano!'],
  quiet: ['hello? did the sound leave?', 'psst. whisper mode.', 'i can hear my own heartbeat.'],
  mute: ['silence? so dramatic.', 'oh no, the music went on a break.'],
  fast: ['chipmunk mode! hehe.', 'speedy, speedy!'],
  slow: ['sloooow motion. so dreamy.', 'everything sounds like honey.'],
  norm: ['okay, back to normal. phew.', 'normal speed. thank you.'],
  needleUp: ['ooh, you are carrying the needle!', 'careful, careful, gently.'],
  needleDown: ['needle down. here we go.', 'smooth landing. ten out of ten.'],
  parked: ['needle is home. good night, little needle.', 'all tucked in.'],
  lever: ['pause? okay, i will wait.', 'lever up. so official.'],
  hold: ['whoa, you are holding the record!', 'is it okay? is it hurting?'],
  scratch: ['wiki wiki wiki! hehe!', 'DJ in the house!'],
  flick: ['WHEEE!', 'nice flick! respect.'],
  rewind: ['backwards? bold!', 'rewind! i love a time machine.'],
  seek: ['skipping ahead? spoilers!', 'jump, jump! i like it.'],
  motorOn: ['spinning up! here we go.', 'lights, music, action!'],
  spam: ['are we doing morse code?', 'flip flop flip. i am so dizzy.'],
  tickle: ['hehe stop! tickles!', 'ahahaha, not the ears!', 'okay okay okay okay!!'],
  konami: ['a secret code?! you know the secret code!', 'cheat code accepted. dance mode: MAX.'],
  moon: ['smooth. very smooth.', 'a glide, not a walk.'],
  idea: ['ooh, i had an idea!', 'idea! wait, where did it go?'],
  belly: ['hehe, that tickles my tummy!', 'tummy poke! not allowed.', 'press again and i will ask for chocolate.'],
  bow: ['thank you, thank you. you are too kind.', 'i accept all the claps.'],
  midnight: ['it is past midnight. a night owl, like me!', 'late night, soft lights, pretty songs.'],
  wakeSoft: ['mmh... oh. music. okay, i am up.', '*yawn* is that a beat? i am awake.'],
  lounge: ['this spot is mine now.', 'comfy comfy.', 'i could stay here forever.'],
  watchRec: ['round and round and round...', 'hypnotic, no?'],
  /* the girly extras */
  nakhra: ['hmph. i am naraz.', 'no. just no. i am upset.', 'wow. okay. i see how it is.', 'excuse me? now i am sulking.', 'i am not talking to you.'],
  nakhraAway: ['la la la. i can’t hear you.', 'hmph. i am not even looking at you.', 'kuch nahi. i am fine. (i am not fine.)', 'i am busy being naraz.'],
  nakhraStomp: ['hmph!', 'hmph! hmph!', 'tum bahut bure ho!'],
  nakhraCry: ['huhuhu... you don’t love me.', 'boohoo. (fake crying. but still.)', 'sniff sniff. so sad. so dramatic.'],
  nakhraAsk: ['hmm. i want a sorry. or a head pat.', 'maybe a little head pat would fix me.', 'if you hover near me, i might forgive you.', 'manao mujhe. then i will think about it.'],
  giggle: ['hehehe!', 'tee hee!', 'hihihi, stop it!'],
  twirl: ['twirl, twirl, twirl!', 'ta-da! did you see that?', 'main character moment.'],
  curtsy: ['thank you, thank you.', 'a little curtsy for you.', 'so kind of you.'],
  pose: ['how do i look?', 'photo ready.', 'pretty, right? you can say it.'],
  peek: ['peekaboo!', 'found you!', 'boo-hoo-hoo. no, peekaboo!'],
  hair: ['ear flip. very important.', 'shiny, shiny.', 'did you see my ears?'],
  offer: ['should i put a song on for you?', 'want to hear something pretty?'],
  welcomeNew: ['ta-da! welcome to my pink little world, {n}.', 'surprise! do you like it, {n}?', 'it is all pink now. just for you, {n}.'],
};

export const PRIYA_DANCES = [1, 2, 3, 5, 6, 14, 16, 17];      // soft, swaying and filmi ones: no drums, guitar, robot, moonwalk or break-dance
export const PRIYA_ACTS = ['twirl', 'curtsy', 'giggle', 'pose', 'peek', 'hair'];
export const PRIYA_EMOTES = [...PRIYA_ACTS, 'heart', 'wave', 'clap', 'cheer', 'kiss', 'hearthands', 'chefkiss', 'namaste', 'shrug', 'victory'];
export const PRIYA_SHOWS = ['cartwheel', 'slide', 'flip'];
export const PRIYA_BITS = ['spin', 'sway', 'nod', 'micSway', 'hum'];
export const PRIYA_COMBOS = { sweet: [1, 5, 3, 6], twirly: [14, 17, 2, 5], filmi: [3, 14, 16, 1] };
export const PRIYA_COMBO_MOOD = { sweet: 'groove', twirly: 'hype', filmi: 'chill' };
export const PRIYA_ANTICS = ['look', 'look', 'chat', 'chat', 'yawn', 'stretch', 'hum', 'spin', 'dance', 'dance', 'hiccup', 'scratch', 'tilt', 'emote', 'emote', 'emote', 'show'];

/* the pink bloom: a soft circle of colour that grows from the mascot until it covers the page, with petals and hearts drifting down in front of it.
   The caller flips the theme while the page is fully covered, then releases it. dark: the way back to the night theme, no petals. */
export function bloom(x, y, { reduce = false, dark = false } = {}) {
  const veil = document.createElement('div'); veil.className = 'pzv' + (dark ? ' dark' : ''); veil.setAttribute('aria-hidden', 'true');
  veil.style.setProperty('--x', x.toFixed(0) + 'px'); veil.style.setProperty('--y', y.toFixed(0) + 'px');
  const fall = document.createElement('div'); fall.className = 'pzp'; fall.setAttribute('aria-hidden', 'true');
  if (!reduce && !dark) for (let i = 0; i < 38; i++) {
    const p = document.createElement('i'); p.className = i % 4 === 0 ? 'pzh' : 'pzl'; if (i % 4 === 0) p.textContent = '\u2665';
    p.style.cssText = `left:${R(-3, 103).toFixed(1)}%;--s:${R(.6, 1.5).toFixed(2)};--d:${R(0, 1.5).toFixed(2)}s;--t:${R(3.6, 5.8).toFixed(2)}s;--sx:${R(-80, 80).toFixed(0)}px;--r:${R(-200, 200).toFixed(0)}deg`;
    fall.append(p);
  }
  document.body.append(veil, fall);
  let gone = false; const kill = () => { gone = true; veil.remove(); fall.remove(); };
  return {
    cover() { if (reduce) return Promise.resolve(); veil.classList.add('grow'); return new Promise((res) => setTimeout(res, 1180)); },      // resolves once the colour has reached every corner
    release() { if (gone) return; veil.style.setProperty('--pzr', '210vmax'); veil.classList.remove('grow'); veil.classList.add('fade'); setTimeout(() => veil.remove(), reduce ? 60 : 1500); setTimeout(() => fall.remove(), reduce ? 60 : 6400); },
    kill,
  };
}

/* the glossy heart sticker that sits on the corner of her speech card (SVG source, drawn at x,y in the card's own coordinates) */
export const heartSticker = (x, y) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(12) scale(1.15)" style="pointer-events:none"><defs><linearGradient id="phg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc6d7"/><stop offset="1" stop-color="#ee6f9a"/></linearGradient></defs><path d="M12 21.3C5 15.6 1.6 12 1.6 7.8 1.6 4.6 4 2.4 7 2.4c2.1 0 4 1 5 2.9 1-1.9 2.9-2.9 5-2.9 3 0 5.4 2.2 5.4 5.4 0 4.2-3.4 7.8-10.4 13.5z" fill="url(#phg)" stroke="#fff" stroke-width="1.1" stroke-opacity=".9"/><ellipse cx="7.6" cy="6.4" rx="2.7" ry="1.5" transform="rotate(-32 7.6 6.4)" fill="#fff" opacity=".75"/></g>`;
