/* The small number helpers every part of the app uses (one copy, 2026-12-18 audit; games get them through the kit). */
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
