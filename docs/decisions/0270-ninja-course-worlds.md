# 0270: Ninja Course: up from the grass, through one world after another
Status: Accepted (owner, 2026-12-27); changes the setting of [0265](0265-ninja-course-is-endless.md) and the slide of [0266](0266-ninja-course-chase-the-ninja.md), adds to [0269](0269-ninja-course-learn-the-trail.md)
Date: 2026-12-27

## Context
The owner: "Visually the level looks weird. Are there bushes high up in the trees or something? How about we start on the ground, we use our hands up to swing on ropes that go over ponds. Missing the rope swing and running through the pond is fine ... then we start to slowly go upwards ... The trees should be significantly bigger (tree trunks need to be 5x larger and trees are 10x taller)." Then: "I want the level to have variety, so progress feels like progress. We should gracefully transition from one level to another, it's all endless but it should feel like different levels have different looks." On the picture of five worlds: "Gorgeous!! After night sky we keep going higher and higher into space and then eventually on to another cube planet. But I want the cube planet to be almost impossible to reach." And: "Make each 'level' 5 minutes long." Asked whether to start short instead, he picked "Start short, build up to 5", and added: "Make it a slow build up so that most people still don't make it far. The first level should be pretty forgiving though."

## Decision
1. **It starts on the grass** with four ponds, a rope over each, to practise the swing. A miss there is a splash and a wade, never out. Then a ramp up to the first deck.
2. **Everything stands at its own height.** Bushes stand on the grass and sink out of the picture as the trail climbs. Trunks are five times as wide, and their tops are never seen.
3. **One world after another:** ponds, giant trees, autumn treetops at sunset, above the clouds, the night sky, space, the cube planet. After the ponds (about 14 s) they last 30 s, 1, 2, 3.5 and 5 minutes, and each turns into the next at the first flag after that, so the cube planet is about a quarter of an hour in without everybody being out at once. It has no end. In space it hangs far off and comes nearer: its picture is made from Cubo's Board Game's own 3D planet. Skies fade, the forest's trees turn one after the other, and the trail's own trees and clouds come with the trail. The slide after the flag is the way from one to the next.
4. **A slow climb:** the trail gains height on the whole, and a slide takes back only part of it. Flags come sooner: 14 s after the ramp, then 3 s further apart each time, up to 45 s.
5. **A forgiving first world, then a slow build up.** In the giant trees a jump may begin up to 0.8 s before and 0.25 s after, things are 1.5 s or more apart, and the start is slower again than 0269's (1.4 u a second). After that everything tightens slowly: 1 s apart at a minute and a half, 0.7 s after three; a jump's 0.8 s goes down towards 0.42 s; 2.9 u a second on the cube planet.
6. Existing painted pieces and palette colours; only the trunk's bark, its roots, the ponds, the ropes and the cube planet's blocks are drawn new.

## Consequences
- `COURSE` is 2: furthest places from before start over.
- Every run begins with about 14 s of practice.
- Not checked yet: real people in front of a real camera, and the real TV.
