# Beta plan: two families, from 1 March 2027

The owner's goal (2026-12-13, decision 0154): the Phase 1 beta (decision 0053) starts on **Sunday 1 March 2027**, the first day of
Spring, so Home's real season (0148) is Spring for the testers. Two families install Orlis Play on their own Windows laptops, at
home, with no help. This plan works back from that date. (It replaces the 1 February plan of 2026-11-24.)

## The scope
"Finalize the home page, finalize the spring and summer themes, and then have 2+ 2D and 3D games in each theme" (the owner).
A game counts for a theme when it is drawn in it and is on Home.

| | 2D | 3D |
|---|---|---|
| **Spring** | Pop Party, Sky Painter, Rapid Riders (on Home). Done. | Pop Party 3D (LABS) + **one new game** |
| **Summer** | Keep It Up (on Home) + **Big Swing moved to Summer** (LABS) | Pterry Flight (on Home, in the Summer games list) + **one new game** on a **new Summer 3D place** |

- **Home:** the season's land (0149) and the bento row (0150) are built; Spring and Summer get the owner's review pass, and the
  Spring and Summer games lists (`ui/season-games.js`) are set to the beta's games.
- **Art still open:** the Summer 3D place, in Blender (0153: a beach, sea and sand, baked light); Big Swing's sky and land past the
  fence in Summer's pieces; the new games use existing pieces (0147). Last Known Position's painting is not in the beta's scope.
- **Release branch:** before the release candidate, the TV builds only from a `release` branch that main reaches when the owner
  promotes a build (the `stable` tag stays as the way back).

## Weeks
| When | What | Done when |
|---|---|---|
| 14 - 21 Dec | Briefs and mockups for the Spring 3D game and the Summer 3D game (new-orlis-game skill). The Summer 3D place in Blender. Big Swing on Summer. The owner's Home review for Spring and Summer. | Both briefs approved; Summer 3D place in; Big Swing on Summer |
| 22 Dec - 2 Jan | Holidays: no planned work (owner's call). | - |
| 4 - 22 Jan | Build both new 3D games in LABS; the owner plays them and every LABS game in scope; fix rounds. Promote Big Swing, Pop Party 3D and the two new games to Home; set the season games lists. | Two 2D and two 3D games in Spring and Summer, on Home |
| 25 Jan - 5 Feb | The release branch. Tune on real hardware with the owner's children (camera check limits, hops, pace). Beta readiness, below. Art freeze on 5 Feb. | Every readiness item ticked |
| 8 - 13 Feb | Release candidate from the release branch: no new features. Play it for a full week as a family. | A week with no new blocking bug |
| 15 - 26 Feb | Bug fixes only; final release; pre-approve both testers' emails. Spare days for slips. | Release out; testers on the allowlist |
| 1 Mar | Send both families the link and the short welcome email. | - |

## Beta readiness (by 5 Feb)
- **Release pipeline:** the update signing key is in GitHub; a test release from the release branch updates an installed copy by itself.
- **The server:** the owner's laptop stays awake and plugged in; Orlis Server starts with Windows; Funnel reachable from a phone on
  mobile data; email set up and a test heads-up received.
- **A dry run as a tester:** on a Windows laptop that has never had Orlis (borrowed, or a fresh Windows user account): download from
  the email link, get past the Windows warning, sign up with an allowlisted email, add the kids, pass the camera check, play three games.
- **The Windows warning:** decided 2026-11-29: not signed for the beta (decision 0068); the welcome email tells testers how to get past it.
- **The welcome email:** three lines (sign up with this email; Windows will warn you - More info, Run anyway; play from a few steps back).

## Risks
- Nothing has been tried with real children and a real webcam yet: every number so far comes from scripted bodies. The late-January
  tuning matters most.
- Two new 3D games and a new 3D place are the most work; Pterry Flight 3D took about five days of review rounds. If one slips, the
  spare days in late February are the buffer, not the release-candidate week.
- The owner's laptop is the whole service: if it sleeps or loses Wi-Fi, testers see "Orlis is asleep".
- Cost tracking: note Claude usage (Settings > Usage) before the two new games start, and again when they land.
