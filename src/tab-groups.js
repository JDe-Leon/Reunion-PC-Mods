  /*draw-intro-plus:groups*/ (function () {
    // the Draw Intro rows go on the Draws button (or the button that already had Reunion's Draw Intro Outfit rows)
    var g = GROUPS.filter(function (x) { return x.titles.indexOf("Draw Intro Outfit") >= 0; })[0] || GROUPS.filter(function (x) { return x.name === "Draws" || x.titles.indexOf("Draws") >= 0; })[0] || GROUPS[GROUPS.length - 1];
    if (!g) return;
    var t = g.titles.filter(function (x) { return x !== "Draw Intro Outfit" && x !== "Draw Intro Swordsman"; });
    g.titles.length = 0; ["Draw Intro Outfit", "Draw Intro Swordsman"].concat(t).forEach(function (x) { g.titles.push(x); });
    // Nyx's menu mods on the Menus button (else the last button)
    var mg = GROUPS.filter(function (x) { return x.name === "Menus"; })[0] || GROUPS[GROUPS.length - 1];
    ["Party Copy / Paste", "Home Music"].forEach(function (x) { if (mg.titles.indexOf(x) < 0) mg.titles.push(x); });
  })();
