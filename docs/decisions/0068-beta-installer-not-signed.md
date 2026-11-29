# 0068: The beta installer is not code-signed; the welcome email shows testers past the Windows warning
Status: Accepted (2026-11-29)
Date: 2026-11-29

## Context
The beta plan (docs/plan-beta.md) asked the owner to decide by 12 Dec whether to sign the Windows installer.
- **What signing costs:** a code-signing certificate or Microsoft's signing service costs roughly $200–400 a year and needs an identity check that can take days.
- **What happens without it:** Windows SmartScreen shows "Windows protected your PC" the first time an unsigned installer runs. The user clicks "More info", then "Run anyway".
- **Updates are unaffected.** Updates are checked with Orlis's own update signing key (Tauri updater), which is separate from Windows code signing.

The beta is two families, both known to the owner (0053).

## Decision
- **No code signing for the beta** (owner, 2026-11-29).
- **The welcome email** tells testers, in one line with a picture, that Windows will warn them and to click More info, then Run anyway.
- **The dry run as a tester** (docs/plan-beta.md) includes getting past the warning.
- **The update signing key** stays as it is: required, and kept in GitHub.

## Consequences
- No cost or identity check before the beta.
- Windows may warn again when a new installer version is downloaded by hand. Updates installed through the app do not show the warning.
- Signing comes back as a decision before any public release, alongside payments (BACKLOG "At ship time").
