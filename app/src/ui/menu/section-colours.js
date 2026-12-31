/* One colour for each group of games, the same on the All games page (its mood buttons and headings) and on Home's rows below the bento box (a bar before the title),
   so "Get moving" is orange wherever it shows (consistency audit, 2026-12-15). Palette colours by name (games/assets/palette.js). */
export const SECTION_DOT = {
  season: 'touch.skyBlue', world: 'touch.sunflower', move: 'touch.tangerine', team: 'touch.mint', versus: 'touch.cherry', calm: 'touch.grape', made: 'touch.lagoon', fav: 'touch.bubblegum',
  dance: 'touch.bubblegum', race: 'touch.cherry', sport: 'touch.tangerine', jump: 'touch.mint', pop: 'touch.skyBlue', build: 'touch.sunflower', adventure: 'touch.lagoon', az: 'touch.grape',
  fresh: 'touch.bubblegum', gifts: 'touch.sunflower', testing: 'touch.lagoon', families: 'touch.mint', waiting: 'touch.sunflower'
};
/* a row's group: 'grp:world:outer' is 'world'; a row with no group is its own id */
export const sectionOf = (row) => String(row.group || row.id).split(':')[0];
/* each group's icon in Home's category menu (brand.js icon(); any other group: a star) */
export const SECTION_ICON = { bento: 'house', move: 'bolt', team: 'team', versus: 'cup', calm: 'moon', world: 'planet', dance: 'star', race: 'bolt', sport: 'cup', jump: 'up', pop: 'plus', build: 'hammer', adventure: 'planet', az: 'slot', fav: 'heart', gifts: 'gift', waiting: 'clock', testing: 'hammer', families: 'team' };
