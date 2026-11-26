  /*draw-intro-plus:groups*/ (function () {
    // the Draw Intro rows go on the Draws button (or the button that already had Reunion's Draw Intro Outfit rows)
    var g = GROUPS.filter(function (x) { return x.titles.indexOf("Draw Intro Outfit") >= 0; })[0] || GROUPS.filter(function (x) { return x.name === "Draws" || x.titles.indexOf("Draws") >= 0; })[0] || GROUPS[GROUPS.length - 1];
    if (!g) return;
    // (rows show in the menu's row order, set in the items block; this only says which button they are on)
    ["Draw Intro Outfit", "Draw Intro Swordsman", "Stamp Sheet"].forEach(function (x) { if (g.titles.indexOf(x) < 0) g.titles.push(x); });
    // Nyx's menu mods' own sections (used only when Reunion has no Menu Behaviour rows) on the Menus button (else the last)
    var mg = GROUPS.filter(function (x) { return x.name === "Menus"; })[0] || GROUPS[GROUPS.length - 1];
    ["Party Copy / Paste", "Home Music"].forEach(function (x) { if (mg.titles.indexOf(x) < 0) mg.titles.push(x); });
  })();
