/* Last Known Position's levels. Everything that makes one level itself
   lives here, in one entry - the rest of the game reads it:

     name, goal     shown big as the level opens
     palette        its colours (lkp-art.js PAL): sky, floor, trees ...
     plan           the way through it, in order: corridor, cross (the
                    doors), room (whichever door won), depot (the story
                    moment that wakes the robots), boss, end
     enemies        who's in its fights: `wild` before the robots wake,
                    `awake` after (the art draws each kind)
     boss           its boss (the game's BOSSES: scout, warden ...)
     things         what the corridor's things are, here - for Nova
     tips           Nova's first word on each thing in a corridor
     lines          what's said in its scenes: [who, text, words] - who
                    is 'nova' or 'robot'; words, a few under the speaker,
                    or none. 'PRAISE' in `won` is each player, by colour.

   A run is five levels, one after another (only the first is built so
   far): hard, Slay the Spire hard - losing is normal, and the fun is
   getting further next time. The doors are the run's path, chosen
   blind: there's no map of what's ahead.

   A new level is a new entry (and, if it needs one, a new boss). */

/* The friendly giant's name, as Nova calls it (still to be chosen). */
export const GIANT = 'Zubu';

export const LEVELS = [
  {
    id: 'verdant', name: 'Verdant Crash Site', goal: 'Find the Star Core',
    palette: {
      bg: '#14261b', floor: '#2d4b2b', edge: 'rgba(255,255,255,.3)', trees: '#1f5a34',
      blocker: '#7a5230', beam: '#6b4423', post: '#3d2a17', gap: '#0b0e09', fountain: '#38bdf8',
      wall: '#22402a', hall: '#14261b', hallFloor: '#2d4b2b', hallRed: '#45282a',
      /* The real look (lkp-world.js): a fresh morning on an alien planet. */
      world: {
        /* The painted house style (as Pop Party): a calm morning - a soft
           blue sky going to cream at the horizon, sage hills fading into
           the haze, muted greens, a sandy path. Still a strange planet:
           its trees and crystals keep their odd shapes and soft lilacs. */
        key: 'verdant-painted-1',
        sky: ['#8fbde0', '#b9d6e6', '#e4e6dc', '#f6ead2'], sun: '#fff3cf', haze: '#e6e4d6',
        cloud: '#fbf8f0', cloudShade: '#ced8e4', planet: ['#e7dccb', '#b9b2c9'], planetAlpha: 0.45, smoke: '#e6e2ea', ship: '#7d7a8a',
        hillLit: '#b4c79a', hillDark: '#8ea383', rim: '#fff3dc',
        ground: ['#b2cc8e', '#93bb72', '#7eaa60'], grass: ['#a3c98a', '#5f8a4c'], path: ['#dcc8a2', '#c8b28a'],
        rock: ['#b8b2c4', '#8a8399'], crystal: ['#d9cdf0', '#a99ad0', '#7a6aa6'], trunk: ['#6a5848', '#9a8268'], wood: '#c9a77a',
        tree: ['#8fb873', '#4f7350'], bulb: '#f2b6c6', glow: '#c9ecd9', water: '#8fd0dc', flowers: ['#fff6d8', '#ffd2e0', '#e3f0cf'],
        warm: '#ffe0b0', cool: '#3a3360', stars: false
      }
    },
    /* The way through: the tutorial run (and the healing pond); a first,
       easy fight, straight in, to learn fighting; a run with the team
       jump over a gorge; the Star Core (the robots wake); a run with
       a ride on Mossy, the forest giant; a fork and a room; a run with a bigger gorge; the
       boss. */
    /* (Level 1 is all running, no fighting: it ends at the Star Core -
       the robots wake, and a friendly giant carries the crew away. After
       its 'end', the rest - the tutorial fight, a fork, a room, the big
       gorge and the Sweeper - kept for level 2: not played yet.) */
    plan: ['corridor', 'corridor', 'sneak', 'wing', 'depot', 'ride', 'end', 'tutorial', 'corridor', 'cross', 'room', 'corridor', 'boss', 'end'],
    /* What happens in each corridor (lkp-game.js _layout): one event
       apiece - the path squeezing narrow then opening wide, a big jump
       over a ravine, a zip line - and the run of obstacles round it,
       the set pieces it mixes in (pieces). big: a wider ravine. */
    corridors: [
      /* level 1: the crash site and the first run; the trail and the team jump */
      {},
      { event: 'leap', big: true },
      /* (level 2, to come) */
      { pieces: ['duckrun', 'slalom', 'logs', 'arc'] },
      { event: 'leap', big: true, pieces: ['slalom', 'logs', 'duckrun', 'arc'] }
    ],
    enemies: { wild: 'beast', awake: 'rustbot', wildName: 'wild beasts', awakeName: 'robots' },
    boss: 'scout', bossName: 'Sweeper',
    tips: {
      crystal: ['Lean to catch the crystals!', ''],
      blocker: ['Debris! Lean around it.', 'LEAN!'],
      beam: ['Duck!', ''],
      gap: ['A ditch! Hop over it!', 'HOP!'],
      /* (no word for the herd, or the sky jellies: they just happen) */
      ravine: ['Everyone, get ready. JUMP!', '']
      /* (no word for the springs: they're seen, healing) */
    },
    lines: {
      /* The opening (lkp-intro.js): answering her call, inside the helmet. */
      wakeup: [['nova', 'Crew! Are you okay? Give me a wiggle!', '']],
      /* At the ship, its Star Core gone; and at the summit, its glow far off (lkp-summit.js). */
      shipCore: [['nova', 'Oh no, the Star Core is gone! The ship can\'t fly without it.', '']],
      summit: [['nova', 'See that blue glow? That\'s it! Let\'s go!', '']],
      /* The healing pond, a stop at the end of the first run; and leaving it, a deep, faraway thump. */
      pondIn: [['nova', 'Ahh, healing water. Give yourself a hug!', '']],
      thump: [['nova', 'What was that?', '']],
      /* The giant's trail. */
      offTrail: [['nova', 'Those footprints are huge! Lean around the trees!', '']],
      /* The hill that wasn't: her wing, lifting with them on it (lkp-wing.js). */
      wingStart: [['nova', 'The hill is moving! Run!', '']],
      wingEnd: [['nova', 'That was her wing! And she\'s still asleep.', '']],
      /* The gentle giant from the glade, carrying them off (lkp-ride.js). */
      rideMeet: [['nova', 'Look who it is! The giant from the glade. The robots woke it up too. Run, crew, catch up!', 'CATCH UP!']],
      rideOn: [['nova', 'Everyone on? Sit down and rest, crew. You\'ve earned it.', 'SIT AND RELAX']],
      rideOff: [['nova', `What a ride! Say thank you, crew. I think we'll call it... ${GIANT}!`, `BYE, ${GIANT.toUpperCase()}!`]],
      depot: [
        ['nova', 'There it is! The Star Core! Everyone, roll your arms to power it up!', 'ROLL YOUR ARMS']
      ],
      waking: [
        ['robot', 'Clean. The planet. Of everything.', 'CLEAN THE PLANET.'],
        ['nova', 'That surge woke every robot on the planet. And they think we\'re the mess. Stay sharp, crew!', '']
      ],
      boss: [
        ['robot', 'Contamination detected. Cleaning.', 'CLEANING.'],
        ['nova', 'An old street sweeper, gone haywire! Watch the red, dodge its charges, and hit it when it stops!', 'DODGE!']
      ],
      won: [
        ['nova', 'We\'ve got the Star Core! Brilliant work, crew.', 'LEVEL CLEAR!'],
        'PRAISE',
        ['nova', 'The ship\'s still a long way off, and more robots are waking. Rest up, crew.', '']
      ],
      lost: [
        ['nova', 'Everyone\'s down! Hang on, I\'m pulling you back.', ''],
        ['nova', 'That was brave, crew. We\'ll try again!', 'NEXT TIME!']
      ]
    }
  }
];
