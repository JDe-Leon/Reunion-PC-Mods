// ---- ffec-cardheight (10-05, tester: "make THESE less tall"): stage cards on our quest screens (category 10+) at 190
// instead of Square's 233. Measured 10-06 02:03 (ffec-cardprobe): the card is pfb_out_game_battlelist_cell, 233 tall; its
// Container is inset 12 and stretches with the cell; Top (64) and Reward (y -91, 380 wide) hang from the top, the Select
// button (176x56) from the bottom right. At 190 the button rises beside the reward icons; nothing else moves.
// The height comes from BattleList.GetCellSize, whose machine code the game SHARES with other lists (ffec-rowheight v3
// collapsed the Gift Box), so this answers only when the caller really is a BattleList on our screens; every other
// caller gets the game's own answer. Off with "cardheight": 0 in ffec-features.json; a number 150..233 sets the height.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function clog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [short-stage-cards] " + s + "\n"); f.close(); } catch (e) {} }
  var DEF = 190, want = 0, readAt = 0;
  function height() {
    var t = Date.now(); if (t - readAt < 1000) return want; readAt = t;
    try { var j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); var v = j.cardheight; want = (v >= 150 && v <= 233) ? Number(v) : 0; } catch (e) { want = 0; }   // 10-15 (owner): off unless a height is set
    return want;
  }
  var I = globalThis.Il2Cpp;
  if (!I) { clog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var img = I.domain.assembly("Assembly-CSharp").image;
      var cat = 0, logs = 0;
      var scr = img.class("Command.OutGame.AreaBattle.AreaBattleScreenPresenter");
      Interceptor.attach(scr.method("ScreenWillOpen").virtualAddress, { onEnter: function (a) { try { cat = a[0].add(324).readS32(); } catch (e) { cat = 0; } } });
      Interceptor.attach(scr.method("ScreenWillClose").virtualAddress, { onEnter: function () { cat = 0; } });
      // v2 (10-06 02:15, Gift Box collapsed again): a bridge .implementation on shared code is unsafe - inside it, another
      // list's this.method("GetCellSize").invoke() lands back in the replacement. Native replace instead: the ORIGINAL is
      // called through a NativeFunction on the same address (Frida runs the original from inside its own replacement),
      // and only an object whose class pointer IS BattleList's gets the shorter height.
      var BL = img.class("Command.OutGame.BattleList"), at = BL.method("GetCellSize", 2).virtualAddress, blk = BL.handle;
      var orig = new NativeFunction(at, "float", ["pointer", "pointer", "int", "pointer"]);
      Interceptor.replace(at, new NativeCallback(function (self, sc, i, mi) {
        var h = orig(self, sc, i, mi);
        try {
          if (cat < 10 || self.isNull() || !self.readPointer().equals(blk)) return h;
          var w = height(); if (!w || w >= h) return h;
          if (logs++ < 3) clog("category " + cat + ": stage card " + h.toFixed(1) + " -> " + w);
          return w;
        } catch (e) { return h; }
      }, "float", ["pointer", "pointer", "int", "pointer"]));
      clog("ready (stage cards " + height() + " on quest-screen categories 10+, BattleList only)");
    } catch (e) { clog("NOT installed: " + e); }
  });
})();
