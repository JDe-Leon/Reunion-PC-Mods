# Reunion PC Mods

Reunion's PC client mods (`ffec-mods/*.js`, loaded by the Frida gadget from the game folder's `ffec-mods\`),
tracked so fixes can be proposed to Reunion's mod author (Jabro).

- The first commit is Reunion's mods exactly as the Reunion launcher installed them (2026-11-18).
- Later commits are proposed changes, one per commit, each saying what it fixes and how it was verified.

The Reunion launcher checks the installed mod files and restores (and refuses to run with) edited ones, so a change
here reaches players only once Jabro ships it in Reunion.

Sister repos: nyx/Reunion-Android-Mods, nyx/Reunion-iOS-Mods (their ports of these mods).
