  /*draw-intro-plus:items*/ (function () {
    // Reunion's launcher starts the game right after rewriting ffec-mods.txt; if the list was read before the patch put
    // our mods back in it, each is loaded from here (each mod itself makes sure it runs only once)
    [["__ffecDrawIntroPlus", "ffec-draw-intro-plus.js", "Draw Intro Plus"], ["__ffecPartyShare", "ffec-party-share.js", "Party Copy / Paste"],
     ["__ffecHomeMusic", "ffec-home-music.js", "Home Music"],
     ["__nyxCoopHost", "ffec-coop-host-fix.js", "Co-op Host Fix"]].forEach(function (m) {
      try {
        if (!globalThis[m[0]]) {
          Script.evaluate("/ffec-mods/" + m[1], '"use strict";\n' + File.readAllText(GD + "\\ffec-mods\\" + m[1]));
          mlog(m[2] + " was not in the mod list - loaded from the Mods menu file");
        }
      } catch (e) { mlog(m[2] + ": could not load - " + e); }
    });
    // Reunion's own draw intro rows (drawoutfit / drawmatch / drawcast) are swapped for the Draw Intro Plus rows, in the same place
    var OURS = [
      { key: "drawpair", title: "Draw Intro Outfit", label: "Matching outfit + sword", clears: "drawmix",
        desc: "Draw intros show the swordsman in a random outfit holding that outfit's own sword. Only one of these two can be on." },
      { key: "drawmix", title: "Draw Intro Outfit", sub: true, label: "Random outfit + sword", def: false, clears: "drawpair",
        desc: "A random outfit and a random sword, picked separately. Only one of these two can be on." },
      { key: "drawch_cloud", title: "Draw Intro Swordsman", label: "Cloud",
        desc: "Who fights in the draw intro: one of the characters switched on here, picked at random each time (all off: Cloud), in one of their outfits with the sword set above." },
      { key: "drawch_zack", title: "Draw Intro Swordsman", sub: true, label: "Zack", def: false,
        desc: "Zack in one of his outfits." },
      { key: "drawch_ysephiroth", title: "Draw Intro Swordsman", sub: true, label: "Young Sephiroth", def: false,
        desc: "Sephiroth (Shinra's Hero) in one of his outfits." },
      { key: "drawch_sephiroth", title: "Draw Intro Swordsman", sub: true, label: "Sephiroth", def: false,
        desc: "Sephiroth (Original) in one of his outfits." },
      { key: "drawch_angeal", title: "Draw Intro Swordsman", sub: true, label: "Angeal", def: false,
        desc: "Angeal in one of his outfits." },
      { key: "drawch_glenn", title: "Draw Intro Swordsman", sub: true, label: "Glenn", def: false,
        desc: "Glenn in one of his outfits, with his axe." },
      { key: "drawch_matt", title: "Draw Intro Swordsman", sub: true, label: "Matt", def: false,
        desc: "Matt in one of his outfits." }
    ];
    var HIS = { drawoutfit: 1, drawmatch: 1, drawcast: 1 }, MINE = { drawhairfix: 1, drawcoatfix: 1 }, at = -1, kept = [];
    OURS.forEach(function (it) { MINE[it.key] = 1; });
    ITEMS.forEach(function (it) { if (HIS[it.key]) { if (at < 0) at = kept.length; } else if (!MINE[it.key]) kept.push(it); });
    if (at < 0) { at = kept.length; for (var i = 0; i < kept.length; i++) if (kept[i].title === "Draws") { at = i; break; } }
    ITEMS = kept.slice(0, at).concat(OURS, kept.slice(at));
    // Nyx's menu mods (11-18), on the Menus button (see the groups block)
    var MENU_MODS = [
      { key: "partyshare", title: "Party Copy / Paste", label: "Team codes",
        desc: "Copy also gets the team's Reunion code (on the clipboard). Paste opens Paste/Import: Paste puts this PC's copied team in the slot, Import brings in a team by its code." },
      { key: "homemusic", title: "Home Music", label: "Music box on Home",
        desc: "A drop-up box in the bottom-right corner of Home: pick the song for Home and the menus that share it (or silence)." }
    ];
    ITEMS = ITEMS.filter(function (it) { return it.key !== "partyshare" && it.key !== "homemusic"; }).concat(MENU_MODS);
  })();
