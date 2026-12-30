/* Which games Home and All games show, and what was played lately. */
import { about } from '../games/index.js';
import { isFamilyHidden } from './family-hidden.js';

/* Games kept off the home screen for now (still there, just not shown). */
export const HIDDEN = new Set();   /* (Last Known Position came back on 2026-12-16 with every LABS game, the owner: "I want to show them all") */
/* (Sleepy Bear, Stack It High and Save the Harvest came back for the Spring playtest, the owner 2026-12-14: "Yes, put those three back please") */
/* A game's theme: its own `theme`, or `homeTheme` (a game whose art picks its world itself). */
export const themeOf = (g) => (g && (g.theme || about(g).homeTheme)) || null;
/* (No theme focus: every game shows all year round, whatever the season, the owner 2026-12-16 (0177).) */
/* on Home and All games: not HIDDEN, and not hidden by a grown-up (Settings > Games, family-hidden.js) */
export const onShow = (g) => !HIDDEN.has(g.id) && !isFamilyHidden(g.id);
/* What's been played lately, newest first (Jump back in). */
const RECENT = 'orlis.recent';
export const recent = () => { try { const r = JSON.parse(localStorage.getItem(RECENT)); return Array.isArray(r) ? r : []; } catch { return []; } };
export function played(id){ try { localStorage.setItem(RECENT, JSON.stringify([id, ...recent().filter(x => x !== id)].slice(0, 8))); } catch {} }
