# Beta plan: two families, from 1 March 2027

The owner's goal (2026-12-13, decision 0154): the Phase 1 beta (decision 0053) starts on **Monday 1 March 2027**, the first day of
Spring, so Home's real season (0148) is Spring for the testers. Two families install Orlis Play on their own Windows laptops, at
home, with no help. This plan works back from that date. (It replaces the 1 February plan of 2026-11-24.)

## The scope
"Finalize the home page, finalize the spring and summer themes, and then have 2+ 2D and 3D games in each theme" (the owner, 0154),
then for 3D: "Instead of 2 3d games, how about 1 3d sandbox level. The point is to be a proof of concept and make sure future 3D games
will look like they belong in the theme"; "small. Just a plan flat level which features cubo in 3d space, and I can move spring like
a platformer and it features 10 assets in 3d from the theme" (0155). A 2D game counts for a theme when it is drawn in it and is on Home.

| | 2D games (on Home) | 3D sandbox level (LABS) |
|---|---|---|
| **Spring** | Pop Party, Sky Painter, Rapid Riders. Done. | **Spring sandbox** on the 3D Spring place and its Blender meadow (being built, 2026-12-13) |
| **Summer** | Keep It Up + **Big Swing moved to Summer** (LABS today) | **Summer sandbox** on a **new Summer 3D place** |

A sandbox is small: one flat level, Cubo in 3D moved like a platformer (run, jump), and 10 of the theme's assets in 3D standing in
it. Nothing to win and no clock.

- **Home:** the season's land (0149) and the bento row (0150) are built; Spring and Summer get the owner's review pass, and the
  Spring and Summer games lists (`ui/menu/season-games.js`) are set to the beta's games.
- **Art still open:** the Summer 3D place, in Blender (0153: a beach, sea and sand, baked light); Big Swing's sky and land past the
  fence in Summer's pieces. Last Known Position's painting is not in the beta's scope.
- **No new 3D games** for the beta. Pop Party 3D was removed (the owner, 2026-12-15: 3D sandboxes per theme instead); Pterry Flight stays on Home.
- **Releases:** families get the release app, built from the `stable` tag when the owner says a build is good (0262, `docs/branching.md`).

## Weeks
| When | What | Done when |
|---|---|---|
| 14 - 21 Dec | The Spring sandbox in LABS. The Summer 3D place and its 10 assets in Blender. Big Swing on Summer. The owner's Home review for Spring and Summer. | Spring sandbox played; Summer 3D place in; Big Swing on Summer |
| 22 Dec - 2 Jan | Holidays: no planned work (owner's call). | - |
| 4 - 16 Jan | The Summer sandbox in LABS; the owner plays both sandboxes beside the 2D theme; fix rounds. Promote Big Swing; set the season games lists. | Both sandboxes look like their theme; two 2D games in each theme on Home |
| 19 Jan - 5 Feb | The release branch. Tune on real hardware with the owner's children (camera check limits, hops, pace). Beta readiness, below. Art freeze on 5 Feb. | Every readiness item ticked |
| 8 - 13 Feb | Release candidate from the release branch: no new features. Play it for a full week as a family. | A week with no new blocking bug |
| 15 - 26 Feb | Bug fixes only; final release; pre-approve both testers' emails. Spare days for slips. | Release out; testers on the allowlist |
| 1 Mar | Send both families the link and the short welcome email. | - |

## Beta readiness (by 5 Feb)
- **Release pipeline:** the update signing key is in GitHub; a test release from the `stable` tag updates an installed copy by itself.
- **The server:** the owner's laptop stays awake and plugged in; Orlis Server starts with Windows; Funnel reachable from a phone on
  mobile data; email set up and a test heads-up received.
- **A dry run as a tester:** on a Windows laptop that has never had Orlis (borrowed, or a fresh Windows user account): download from
  the email link, get past the Windows warning, sign up with an allowlisted email, add the kids, pass the camera check, play three games.
- **The Windows warning:** decided 2026-11-29: not signed for the beta (decision 0068); the welcome email tells testers how to get past it.
- **The welcome email:** three lines (sign up with this email; Windows will warn you - More info, Run anyway; play from a few steps back).

- **Approved versions only:** on the day the first family is invited, turn Settings > Automatic updates off on the server (0262).

## Risks
- Nothing has been tried with real children and a real webcam yet: every number so far comes from scripted bodies. The late-January
  tuning matters most.
- The Summer 3D place is the most new work. If it slips, the spare days in late February are the buffer, not the
  release-candidate week.
- The owner's laptop is the whole service: if it sleeps or loses Wi-Fi, testers see "Orlis is asleep".
