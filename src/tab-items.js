  /*draw-intro-plus:items*/ (function () {
    // Reunion's launcher starts the game right after rewriting ffec-mods.txt; if the list was read before the patch put
    // our mods back in it, each is loaded from here (each mod itself makes sure it runs only once)
    [["__ffecDrawIntroPlus", "ffec-draw-intro-plus.js", "Draw Intro Plus"], ["__ffecPartyShare", "ffec-party-share.js", "Party Copy / Paste"],
     ["__ffecHomeMusic", "ffec-home-music.js", "Home Music"], ["__ffecStampSheet", "ffec-stamp-sheet.js", "Stamp Sheet Skip"], ["__ffecSwapSpeed", "ffec-swap-speed.js", "Character Swap Speed"],
     ["__nyxCoopHost", "ffec-coop-host-fix.js", "Co-op Host Fix"]].forEach(function (m) {
      try {
        if (!globalThis[m[0]]) {
          Script.evaluate("/ffec-mods/" + m[1], '"use strict";\n' + File.readAllText(GD + "\\ffec-mods\\" + m[1]));
          mlog(m[2] + " was not in the mod list - loaded from the Mods menu file");
        }
      } catch (e) { mlog(m[2] + ": could not load - " + e); }
    });
    // 3.0: Battle Speed steppers as on Android/iOS - Limit Break speed x1.5..x6 in halves (x2 when unset, core's default),
    // Battle turbo x1.00..x3.00 in quarters. A saved value off those steps shows as the nearest step.
    var fj = readFeat();
    var turboAt = null;
    var near = function (v, a, b, d, dflt) { v = Number(v); if (!(v >= a && v <= b)) return dflt; return Math.round(Math.round((v - a) / d) * d * 100 + a * 100) / 100; };
    ITEMS.forEach(function (it) {
      if (it.key === "speed") { it.label = "Limit Break speed"; it.choice = steps(1.5, 6, 0.5); it.init = near(fj.speed, 1.5, 6, 0.5, 2); it.fmt = function (v) { return "x" + v.toFixed(1); }; it.desc = "How fast a skipped Limit Break plays."; delete it.radio; }
      if (it.key === "turbo") turboAt = it;
      if (it.key === "turbo") { it.label = "Battle turbo"; it.choice = steps(1, 3, 0.25); it.init = near(fj.turbo, 1, 3, 0.25, 1); it.fmt = function (v) { return "x" + v.toFixed(2); }; it.desc = "Speeds up solo fights, from the next fight."; delete it.radio; }
    });
    // 3.1: Character swap speed (ffec-swap-speed.js, the Android row): x1.00..x5.00 in quarters, saved as the swap's time
    // "swaptime" = 0.7 / speed (x1 = 0.7 s, the game's own), after Battle turbo
    var SWT = []; for (var sc = 100; sc <= 500; sc += 25) SWT.push(Math.round(70000 / sc) / 1000);
    var swSaved = Number(fj.swaptime), swInit = 0.7;
    if (swSaved >= 0.1 && swSaved <= 0.7) swInit = SWT.reduce(function (b, v) { return Math.abs(v - swSaved) < Math.abs(b - swSaved) ? v : b; }, 0.7);
    var SWAP = { key: "swaptime", title: "Battle Speed", sub: true, label: "Character swap speed", choice: SWT, init: swInit,
      fmt: function (v) { return "x" + (Math.round(0.7 / v * 4) / 4).toFixed(2); },
      desc: "Solo fights: x1 is the game's own swap. Higher, the next character can act and swap sooner." };
    ITEMS = ITEMS.filter(function (it) { return it.key !== "swaptime"; });
    var ti = ITEMS.indexOf(turboAt);
    if (ti < 0) ITEMS.forEach(function (it, i) { if (it.title === "Battle Speed") ti = i; });
    if (ti >= 0) ITEMS.splice(ti + 1, 0, SWAP); else { SWAP.sub = false; ITEMS.unshift(SWAP); }
    // 3.0: laid out as the Android/iOS Draws menu - Reunion's Draws rows, then Outfit + Sword, the swordsmen, the stamp
    // sheet. Reunion's own draw intro rows (drawoutfit / drawmatch / drawcast) are taken out (Draw Intro Plus does them).
    // Outfit + Sword is one 3-way row (the phones' pips); before 3.0 it was the drawpair / drawmix switches, read for its start value.
    var OSEL = ["pair", "mix", "off"];
    var OURS = [
      { key: "drawoutfitsel", title: "Draw Intro Outfit", label: "Outfit + Sword", choice: OSEL, radio: true,
        init: OSEL.indexOf(fj.drawoutfitsel) >= 0 ? fj.drawoutfitsel : fj.drawmix === true ? "mix" : fj.drawpair === false ? "off" : "pair",
        fmt: function (v) { return v === "mix" ? "Random" : v === "off" ? "Default" : "Matched"; },
        desc: "Outfit and sword combo" },
      { key: "drawch_cloud", title: "Draw Intro Swordsman", label: "Cloud",
        desc: "Include Cloud. All off: the normal intro; only one on: just that character." },
      { key: "drawch_zack", title: "Draw Intro Swordsman", sub: true, label: "Zack", def: false,
        desc: "Include Zack." },
      { key: "drawch_ysephiroth", title: "Draw Intro Swordsman", sub: true, label: "Young Sephiroth", def: false,
        desc: "Include Young Sephiroth." },
      { key: "drawch_sephiroth", title: "Draw Intro Swordsman", sub: true, label: "Sephiroth", def: false,
        desc: "Include Sephiroth." },
      { key: "drawch_angeal", title: "Draw Intro Swordsman", sub: true, label: "Angeal", def: false,
        desc: "Include Angeal." },
      { key: "drawch_glenn", title: "Draw Intro Swordsman", sub: true, label: "Glenn", def: false,
        desc: "Include Glenn." },
      { key: "drawch_matt", title: "Draw Intro Swordsman", sub: true, label: "Matt", def: false,
        desc: "Include Matt." }
    ];
    var HIS = { drawoutfit: 1, drawmatch: 1, drawcast: 1 }, MINE = { drawhairfix: 1, drawcoatfix: 1, drawpair: 1, drawmix: 1 }, his = -1, kept = [];
    OURS.forEach(function (it) { MINE[it.key] = 1; });
    ITEMS.forEach(function (it) { if (HIS[it.key]) { if (his < 0) his = kept.length; } else if (!MINE[it.key]) kept.push(it); });
    // after Reunion's last "Draws" row (else where its draw intro rows were, else at the end)
    var at = -1; for (var i = 0; i < kept.length; i++) if (kept[i].title === "Draws") at = i + 1;
    if (at < 0) at = his >= 0 ? his : kept.length;
    ITEMS = kept.slice(0, at).concat(OURS, kept.slice(at));
    // Stamp Sheet: Reunion's "Faster stamp sheet" (stampfast, 3x) gives way to the phones' "Skip to the final stamp"
    // (ffec-stamp-sheet.js; the patcher keeps stampfast off). Added at the end of the Draws rows if Reunion's row is gone.
    var SS = { key: "stampsheetskip", title: "Stamp Sheet", sub: true, label: "Skip to the final stamp",
      desc: "Click while the stamp sheet after a draw plays and it races to the last stamp." };
    ITEMS = ITEMS.filter(function (it) { return it.key !== "stampsheetskip"; });
    var sf = -1; ITEMS.forEach(function (it, i) { if (it.key === "stampfast") sf = i; });
    if (sf >= 0) { SS.sub = !!ITEMS[sf].sub; ITEMS[sf] = SS; }
    else { var ls = -1; ITEMS.forEach(function (it, i) { if (it.title === "Stamp Sheet") ls = i; }); if (ls >= 0) ITEMS.splice(ls + 1, 0, SS); else { SS.sub = false; at += OURS.length; ITEMS.splice(at, 0, SS); } }
    // Nyx's menu mods (11-18), on the Menus button: 3.0, rows under Menu Behaviour as on Android/iOS (after its last
    // row); their own sections at the end if Reunion has no Menu Behaviour rows (see the groups block)
    var MENU_MODS = [
      { key: "partyshare", title: "Menu Behaviour", sub: true, label: "Party Copy/Paste Team Codes",
        desc: "Copy also gets the team's Reunion code (on the clipboard). Paste opens Paste/Import: Paste puts this PC's copied team in the slot, Import brings in a team by its code." },
      { key: "homemusic", title: "Menu Behaviour", sub: true, label: "Music Box on Home",
        desc: "A drop-up box in the bottom-right corner of Home: pick the song for Home and the menus that share it (or silence)." }
    ];
    ITEMS = ITEMS.filter(function (it) { return it.key !== "partyshare" && it.key !== "homemusic"; });
    var mb = -1; ITEMS.forEach(function (it, i) { if (it.title === "Menu Behaviour") mb = i; });
    if (mb >= 0) ITEMS.splice.apply(ITEMS, [mb + 1, 0].concat(MENU_MODS));
    else { MENU_MODS[0].title = "Party Copy / Paste"; MENU_MODS[1].title = "Home Music"; MENU_MODS.forEach(function (it) { it.sub = false; }); ITEMS = ITEMS.concat(MENU_MODS); }
  })();
