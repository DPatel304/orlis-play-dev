/* Kinds of game: what you do in it. Every game is one kind; the moods (moods.js) say how it feels and who plays. */
export const KINDS = { dance: 'Dance', race: 'Races', sport: 'Sports', jump: 'Jump and dodge', pop: 'Pop and catch', build: 'Build and make', adventure: 'Adventures' };
/* (PROTOTYPE: each game's kind moves into its own folder) */
const OF = { dance: ['glow-beats', 'telephone-dance', 'mirror-me'], race: ['turbo-cubo', 'tiny-dash', 'white-water', 'move-train', 'big-sticky'], sport: ['basketball-shootout', 'big-swing', 'goalie-rush', 'keep-it-up'],
  jump: ['ninja-course', 'robot-rope', 'ice-hop'], pop: ['pop-party', 'apple-catch', 'puff-up', 'hedgehog-hollow', 'leaf-pile', 'save-the-harvest', 'garden-grow', 'sleepy-bear'],
  build: ['stack-it-high', 'tumble-town', 'sky-painter', 'strike-a-pose', 'paint-plane', 'crumbs'] };
const BY = new Map(Object.entries(OF).flatMap(([k, ids]) => ids.map(id => [id, k])));
export const kindOf = (g) => g.kind || (g.discover && g.discover.kind) || BY.get(g.id) || 'adventure';
