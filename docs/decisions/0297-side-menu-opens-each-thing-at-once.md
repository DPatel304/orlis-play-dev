# 0297: Each line of Home's side menu opens its thing at once
Status: Accepted by Claude; the owner has not seen it yet
Date: 2026-12-30

## Context
The owner asked for an audit of all screens. It found that Settings in Home's side menu opened Cubo's profile card on the far side of the screen, where Settings had to be picked again, while Quit under it acted at once.

## Decision
- Settings opens Settings.
- Profile (Who's playing?) has its own line above it, because on this Home that card was the only way to it without a controller.

## Consequences
- The profile card still opens from the face on All games and from a controller's Select.
