/* How Racket Rally is played by the playtest's people (brain, as BRAINS in rig.mjs), and what its report says (probe, as PROBES in playtest.mjs). */
import { A } from '../rig.mjs';

/* the hand on the ball's side waits outside it, then swings through as it arrives (a child's timing is looser); a grown-up aims away from Cubo */
export const brain = {
  act(ctx, p, now){
    const g = ctx.inst, b = g.ballFor(p.slot >= 0 ? p.slot : p.idx), m = p.mem; p.cmd.hold = false; p.state = 'on';
    if (b !== m.rrBall || b?.at !== m.rrAt){ m.rrBall = b; m.rrAt = b?.at; m.rrOff = (p.rng() - 0.5) * (p.isChild ? 0.3 : 0.12) + (p.rng() < (p.isChild ? 0.15 : 0.05) ? 1 : 0); m.rrSwung = false; }
    if (!b) return;
    const T = p.torso(), [a, up] = b.reach, right = b.side > 0, cx = (p.J.lSh.x + p.J.rSh.x) / 2, go = g.now > b.at - p.delay - 0.27 + m.rrOff;
    if (go && !m.rrSwung){ m.rrSwung = true; m.rrWay = !p.isChild && g.cubo.x * b.side < -0.5 ? 1.7 : -0.3; }
    const x = go ? (m.rrWay > 0 ? a * 1.7 : -a * 0.3) : m.rrWay > 0 && p.isChild === false && g.cubo.x * b.side < -0.5 ? a * 0.3 : a * 1.35;
    (right ? p.R : p.L).goal(cx + x * T / A, p.J.shY - (up * 0.8 - (go ? 0 : 0.25)) * T, now); (right ? p.L : p.R).release(now);
  }
};

export const probe = (ctx) => ({ frame(){ for (const k of ctx.inst.kids) k.levels = (k.levels || 0) + k.level / 30; }, finish(){ const g = ctx.inst; return { sent: g.sent, past: g.past, missed: g.missed, level: g.kids.map(k => +(k.levels / 90).toFixed(1)) }; } });
