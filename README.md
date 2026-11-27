# Reunion Nyx Mods Patch

Nyx's mods for FF7EC Reunion's PC client. They're added to the game folder next to Reunion's own mods.

There's one self-contained file to hand out: **`dist/Reunion Nyx Mods Patch.bat`**. Run it; it asks for administrator rights.

| Mod | Mods menu | What it does |
|---|---|---|
| Draw Intro Plus (`ffec-draw-intro-plus.js`) | Draws | Picks the swordsman in the draw intro (Cloud, Zack, Young Sephiroth, Sephiroth, Angeal, Glenn, Matt). **Outfit + Sword** (one row, as on Android/iOS): Matched (a random outfit with its own sword), Random (outfit and sword picked separately) or Default (each swordsman's default outfit and sword; Cloud alone then gets the game's own intro). The giant is picked at random. Replaces Reunion's own drawoutfit, drawmatch and drawcast. |
| Stamp Sheet Skip (`ffec-stamp-sheet.js`) | Draws > Stamp Sheet | **Skip to the final stamp**: click while the stamp sheet after a draw plays and it races to its last stamp (game speed 100x until the sheet takes clicks again). A PC port of the Android/iOS mod (`mod-sources/stamp_sheet.js`). Replaces Reunion's "Faster stamp sheet" (`stampfast`, 3x). On unless `"stampsheetskip": false`. |
| Character Swap Speed (`ffec-swap-speed.js`, 3.1) | Battle > Battle Speed | **Character swap speed** x1.00-x5.00 (quarters; x1 = the game's own 0.7 s). Solo fights only: the swap's time is cut, the HUD's waits for the new character's status and the next swap are scaled with it, the swap's screen dim is taken out and the fight keeps animating during it. A PC port of the Android mod (`mod-sources/swap_speed.js`). Saved as `"swaptime"` (seconds, 0.7 / speed). |
| Party Copy / Paste (`ffec-party-share.js`) | Menus > Menu Behaviour | **Copy** gets the team's Reunion code: it goes on the clipboard and into the server's Team Code popup.<br>**Paste** opens "Paste/Import Team". In that window, Paste brings in the team copied on this PC, and Import brings in a team by its code (Reunion's `!share` / `!copy`). |
| Home Music (`ffec-home-music.js`) | Menus > Menu Behaviour | A drop-up box in Home's bottom-right corner. It sets the song for Home and the menus that share it: any of 286 tracks (titled where known; the box shows the code, e.g. "FF7 001", and the title), Game default, Silence, or Random (a new track each time you come back to Home). On a new account, the new-player missions bar along the bottom is moved up above the box. |
| Co-op Host Fix (`ffec-coop-host-fix.js`, plus edits to Reunion's `ffec-co-op.js`) | none (on unless `"coophost": false`) | With this PC hosting a co-op fight, the guests control their own characters, and every player's damage reaches the results. A PC port of the Android/iOS host fixes: the fight stays multi, every room member gets a user, each character is made for the player who brought it, the results numbers are built from the score's own fields (the game's ToBattleInput can't run), Retry works after the fight, a guest's stance changes reach the fight (the host's check took every stance change as its own player's; `"coopstance": false` turns that off), a guest that loads after the host closed the intro-skip vote still skips the intro, by itself, also when the host's skip arrives during this PC's intro (`"coopskiplate": false` turns that off; this part works with this PC as a guest), the fight runs at 1x (the host's saved x2 battle speed made its ATB and animations run twice as fast as the guests'; solo fights keep the saved speed) and the speed button is hidden (it sat on the co-op chat button; `"coophostspeed": true` keeps both the speed and the button), and SpecialGaugeSync isn't relayed. `"coophostsolo": true` puts back Reunion's solo setup. |

Party Copy / Paste and Home Music are PC ports of the Android mods (`mod-sources/party_share.js` and `home_music.js` in nyx/Reunion-Android-Mods). The iOS ports are in nyx/Reunion-iOS-Mods.

## Using it
| Option | What it does |
|---|---|
| **1 Install + play** | Patches now, then starts the game.<br>Also adds a background task, "Reunion Nyx Mods Patch" in Task Scheduler, which starts at sign-in. It re-applies the patch within a second of Reunion rewriting its mod files (every Play, every Reunion update).<br>Installing removes the pre-2.0 "Reunion Draw Intro Patch" task. |
| **2 Play** | Makes sure the patch is in, then starts `FF7EC.exe` straight from the game folder.<br>This skips Reunion's Play button, which rewrites the mod folder right before the game starts. Reunion's mod loader stays in the game folder and still loads everything.<br>Connect with the FF7EC Reunion launcher at least once first.<br>Shortcut form: `"Reunion Nyx Mods Patch.bat" play` |
| **3 Patch once** | Patches now only. This is undone the next time Reunion's Play button rewrites the files. |
| **4 Remove** | Stops the task and restores Reunion's files. |

- To skip the menu, run `"Reunion Nyx Mods Patch.bat"` with `install`, `play`, `once` or `remove`.
- After updating the .bat, run **Install** again, because the background task keeps its own copy.

## Why it's a patch
The patch has to re-apply itself because of how Reunion's launcher (`ff7ec-connect.ps1`) handles mod files. The launcher is a mirror, not anti-tamper:
- **At every start:** it re-downloads any of its own files that differ from the server's list (`/modder/manifest`).
- **When you press Play:**
  - it copies the server's mods into the game folder's `ffec-mods\`;
  - it deletes anything the server doesn't list;
  - it rewrites `ffec-mods.txt`.

Reunion's core loads whatever `ffec-mods.txt` lists and verifies nothing.

So the patch only touches the game folder and never changes Reunion's own folder.

## What it changes (game folder only)
- **Mod files:** adds the six mod files to `ffec-mods\` and lists them in `ffec-mods.txt`.
- **Reunion's Mods menu** (`ffec-mods\ffec-mods-tab.js`):
  - Laid out as the Android/iOS Draws menu (3.0): Reunion's Draws rows, then Draw Intro Outfit (Outfit + Sword), Draw Intro Swordsman, Stamp Sheet. Draw Intro Plus's rows replace Reunion's three draw intro rows; "Skip to the final stamp" replaces "Faster stamp sheet".
  - Party Copy / Paste and Home Music rows go at the end of Menus > Menu Behaviour, as on Android/iOS (their own sections if Reunion has no Menu Behaviour rows).
  - Frame Rate (Android/iOS Menus > Display) is not added: the PC game has its own frame rate setting.
  - Battle > Battle Speed steppers as on Android/iOS: Limit Break speed x1.5-x6 in steps of 0.5 (x2 when unset), Battle turbo x1.00-x3.00 in steps of 0.25, then Character swap speed (3.1).
  - The inserted code sits between `/*draw-intro-plus:…*/` markers. It's anchored on `var ITEM = {};` and `function inGroup(`, not on Reunion's row text, so it carries over to new Reunion versions.
  - If Reunion wrote its mod list without our mods, the Mods menu file loads them itself. Each mod runs only once.
- **Edits of Reunion's own mod files** (each replacement marked `/*nyx:<tag>*/`, taken out by Remove; skipped with a warning if Reunion's text changed):
  - `ffec-atb-spacing.js`: no 10-bar cap (the gauge shows up to 14).
  - `ffec-mods-tab.js` (3.1): a stepper row with more than 10 steps is set up with 2 digits (with 1, the game's NumericStepper stops at its 10th step, so Character swap speed ended at x3.25), and a stepper row's description stops short of the stepper (it ran under it).
  - `ffec-co-op.js`: BOSS_SOLO off, the role/room/fight shared as `globalThis.__nyxCoop`, results through `__nyxBattleInput`, type 75 not relayed.
- **Switches** (`ffec-features.json`):
  - Reunion's `drawoutfit`, `drawmatch`, `drawcast` and `stampfast` are kept false.
  - Our switches are kept through Reunion's rewrites, because its launcher keeps keys it doesn't know: `drawoutfitsel` (`pair` / `mix` / `off`; before 3.0 the `drawpair` / `drawmix` switches, still read while `drawoutfitsel` isn't set), `drawch_*`, `stampsheetskip`, `swaptime`, `partyshare`, `homemusic`, `homemusictrack`, `homemusicbarlift` (how far the missions bar is raised, default 85).

### Draw Intro Plus details
- **Physics:** the hair and coat fixes are always on for swordsmen other than Cloud.
  - Hair: the springs get "cancel move" (`drawhaircancel` 0.8), and hair is kept within `drawhairdeg` (20°) of rest.
  - Coat: the colliders that keep it off the body are enlarged ×`drawcoatpad` (1.2).
  - Hair rest (since 2.2): each hair spring returns to the outfit's own angles, not to the Cloud pose it can start in.
  - Bang roots (since 2.3): hair bones with no spring that share a name with Cloud's are held at the outfit's own angle. Cloud's animation would otherwise set them to his angles every frame, which swept Zack's Festive Jacket bangs to the side.
- **Proportions:** the swapped-in body keeps its own proportions under Cloud's animation (since 1.8).
- **Data (3.0):** Zack's outfit 20019 (a low-poly model) holds the Buster Sword Origin (20002), as on Android.
- **Testing:** `"drawforce": "49:49010"` (character:outfit) picks that combination every time.

### Game folders
- **Patched:** every game folder that has Reunion's mods.
- **Where it looks:**
  - the "Play without Steam" copy listed in `%LOCALAPPDATA%\FF7EC Reunion\steamfree.json`, checked for every user profile;
  - Steam's own install, in every Steam library.

### Logs
- **Patch:** `%ProgramData%\ReunionNyxMods\patch.log`
- **In game:** `ffec-gadget.log`, lines tagged `[draw-intro+]`, `[stamp-sheet]`, `[swap-speed]`, `[party-share]`, `[home-music]`, `[co-op]` and `[co-op host]`

## Layout
| Path | What |
|---|---|
| `src/patcher.ps1` | the patcher (embedded in the .bat) |
| `src/tab-items.js`, `src/tab-groups.js` | the code inserted into Reunion's Mods menu |
| `src/ffec-draw-intro-plus.tpl.js`, `src/drawdata.json` | Draw Intro Plus; the build fills `__DRAWDATA__` in from the JSON |
| `src/ffec-party-share.js`, `src/ffec-home-music.js`, `src/ffec-coop-host-fix.js`, `src/ffec-stamp-sheet.js`, `src/ffec-swap-speed.js` | the PC ports |
| `build.ps1` | builds `dist/` |
| `dist/Reunion Nyx Mods Patch.bat` | the file to hand out (built) |
| `reunion-mods/` | Reunion's own PC mods as its launcher installed them on 2026-11-26 (adds `ffec-shop-4col.js`; atb-spacing now finds its method by name). Kept for reference: it shows what the patch anchors to. |

## Build
Run `powershell -File build.ps1 -Version 3.1`. It turns `src/` into `dist/`: the .bat, plus the plain mod files for reading.
