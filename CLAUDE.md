# Notes for Claude sessions

This repo is the **Reunion Nyx Mods Patch** (Nyx's mods added to Reunion's PC client). Read `README.md` first.

## Rules
- Edit `src/`, then `powershell -File build.ps1 -Version <x.y>` (bump the version); commit `src/` together with the rebuilt
  `dist/Reunion Nyx Mods Patch.bat`. The plain `dist/*.js` copies are for reading only (not tracked).
- Party Copy / Paste and Home Music are ports of the Android mods (Reunion-Android-Mods `mod-sources/party_share.js`,
  `home_music.js`): fix both, keep them in step. The PC differences are only the paths (game folder from
  `Process.mainModule.path`, backslashes), a load-once guard (`globalThis.__ffec…`) and `install()` at once (the PC core
  loads mods after its bridge is up).
- `reunion-mods/` is Reunion's own mods (Jabro's), kept as reference for the anchors the patcher relies on
  (`ffec-mods-tab.js`: `var ITEM = {};`, `var GROUPS`, `function inGroup(`). Refresh it from a Reunion install when
  Reunion updates; never edit it to change behaviour.
- Never edit Reunion's own folder (`C:\Ever Crisis\FF7EC Reunion\mods`): its launcher restores it from the server.
  The patch works only in the game folder.
- Commit after each change confirmed in game; say what was verified and how.
- NEVER commit binaries (gadget DLLs, version.dll, steamfree), logs, account IDs or tokens. `.gitignore` is a whitelist.

## Testing
- In-game log: the game folder's `ffec-gadget.log` (Steam: `C:\Program Files (x86)\Steam\steamapps\common\FF7EC`),
  readable from WSL; patch log `%ProgramData%\ReunionNyxMods\patch.log`.
- Writing to the game folder needs administrator rights: run the .bat (Install / Patch once / Play) rather than copying
  files in by hand.
