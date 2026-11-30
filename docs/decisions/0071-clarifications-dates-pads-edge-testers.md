# 0071: Clarifications from the decisions summary: the beta date, phone pads, the avatars' edge, the testers
Status: Accepted (2026-11-30)
Date: 2026-11-30

## Context
Writing the "Where we stand" summary (`docs/decisions/CURRENT.md`) found records that disagree on four points. In each case, a newer record, the plan or the code already shows what is true.

## Decision
- **The gate is the beta on 1 February 2027:** two families (0053, `docs/plan-beta.md`). The earlier target dates in 0001 (27 March 2027), 0026 (28 May) and 0039 (30 April 2027) no longer apply.
- **Phone pads work on any phone with a browser** (iPhone 15 or equivalent, and Android), as 0019 and 0030 say. 0018's "Android only for Phase 1" no longer applies.
- **Avatars wear the thin cream paper-cut edge,** as built (0042, `ui/paper-cut.js`). The thin ink edge of 0038 and 0041 is for characters and things to catch in the creator kit's pieces. Both are "the edge" on a character, in two styles: paper for avatars, ink for library pieces.
- **The testers are the two beta families of 0053.** 0001's named testers no longer apply.

## Consequences
- CURRENT.md drops these four from its open questions.
- 0011's status line now reads "Replaced by 0044", matching the README index (a status line may change; the record is otherwise untouched).
