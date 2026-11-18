// ---- ffec-probe-hideui (10-28, owner: record Titan's entrance for Titan & Odin's opening movie; after Ed's Reawakened-P
// 1.84.0-1.84.2 ffec-hide-battle-ui.js): F8 hides every battle UI canvas, F8 again shows them. While hidden and a fight is
// on (a Command.Battle.HUD exists), every UnityEngine.Canvas in the scene stops drawing (Canvas.enabled = false): the
// HUD, damage numbers, skill names. The fight runs on as before; nothing is destroyed or moved. A canvas showing a CRI
// movie is left alone (summon / limit movies still play). New canvases (next wave, damage numbers) are caught on the next
// look (every 0.4 s, on the game's own thread inside Canvas.SendWillRenderCanvases). F8 again, or the fight ends: exactly
// the canvases this mod turned off are turned on again. F8 is read with user32 GetAsyncKeyState (pressed since the last
// look), so it works with the game window in front or not. Logged as [hide-ui] in <game>\ffec-gadget.log.
// A probe: loaded only on PCs turned on with reunion_cmd.py diag <steamid> probe-hideui.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log", logs = 0;
  function ilog(s) { if (logs++ > 80) return; try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [hide-ui] " + s + "\n"); f.close(); } catch (e) {} }
  var VK_F8 = 0x77, keyState = null, on = false, wasDown = false;
  try { keyState = new NativeFunction(Process.getModuleByName("user32.dll").getExportByName("GetAsyncKeyState"), "int16", ["int"]); } catch (e) { ilog("NOT installed: no GetAsyncKeyState: " + e); return; }
  function wanted() {
    try {                                     // a press since the last look, or held down now and not then
      var st = keyState(VK_F8), down = (st & 0x8000) !== 0;
      if ((st & 1) || (down && !wasDown)) { on = !on; ilog("F8: " + (on ? "hide" : "show")); }
      wasDown = down;
    } catch (e) {}
    return on;
  }
  var I = globalThis.Il2Cpp;
  if (!I) { ilog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      function find(name) {
        var all = I.domain.assemblies;
        for (var i = 0; i < all.length; i++) { var c = all[i].image.tryClass(name); if (c) return c; }
        return null;
      }
      var Canvas = find("UnityEngine.Canvas"), HUD = find("Command.Battle.HUD"), UO = find("UnityEngine.Object");
      var Movie = find("CriWare.CriManaMovieMaterialBase");
      if (!Canvas || !HUD || !UO) { ilog("NOT installed: no " + (!Canvas ? "Canvas" : !HUD ? "Command.Battle.HUD" : "UnityEngine.Object")); return; }
      var hidden = [], skip = {}, busy = false, fails = 0;   // hidden: [GC handle, name] of the canvases this mod turned off
      function alive(o) { try { return !!o && !o.isNull() && UO.method("op_Implicit", 1).invoke(o); } catch (e) { return false; } }
      function name(c) { try { return c.method("get_gameObject").invoke().method("get_name").invoke().content || "?"; } catch (e) { return "?"; } }
      // 1.84.2 (log: "fight on screen: no" in a fight): FindObjectOfType(Type) failed here and the error read as "no
      // fight"; FindObjectsOfType (as the icon mod uses) instead, and an error is logged
      var fightFails = 0;
      function inFight() {
        try { return UO.method("FindObjectsOfType", 1).invoke(HUD.type.object).length > 0; }
        catch (e) { if (fightFails++ < 4) ilog("fight check: " + e); return false; }
      }
      function showAll(why) {
        var n = 0;
        hidden.forEach(function (h) {
          try { var c = h[0].target; if (alive(c) && !c.method("get_enabled").invoke()) { c.method("set_enabled", 1).invoke(true); n++; } } catch (e) {}
          try { h[0].free(); } catch (e) {}
        });
        if (hidden.length) ilog("shown again (" + why + "): " + n + " canvases");
        hidden = []; skip = {};
      }
      function hideAll() {
        var arr = UO.method("FindObjectsOfType", 1).invoke(Canvas.type.object), names = [];
        for (var i = 0; i < arr.length; i++) {
          var c = arr.get(i), k = c.handle.toString();
          if (skip[k] || !c.method("get_enabled").invoke()) continue;
          if (Movie) {
            try {
              var m = c.method("GetComponentInChildren", 2).invoke(Movie.type.object, true);
              if (alive(m)) { skip[k] = true; ilog("left on (movie): " + name(c)); continue; }
            } catch (e) {}
          }
          c.method("set_enabled", 1).invoke(false);
          var h = null; try { h = c.ref(false); } catch (e) {}
          if (h) hidden.push([h, name(c)]);
          skip[k] = true; names.push(name(c));
        }
        if (names.length) ilog("hid " + names.length + ": " + names.slice(0, 30).join(", ") + (names.length > 30 ? ", ..." : ""));
      }
      function look(want) {
        try {
          if (!want) { if (hidden.length) showAll("switch off"); return; }
          if (!inFight()) { if (hidden.length) showAll("fight over"); return; }
          hideAll();
        } catch (e) { if (fails++ < 8) ilog("look: " + e); }
        finally { busy = false; }
      }
      // 1.84.1 (tester: nothing hid): 1.84.0 looked from a half-second timer through Il2Cpp.perform(..., "main"),
      // which never ran here. Now the look runs inside UnityEngine.Canvas.SendWillRenderCanvases - Unity calls it on
      // the game's own thread every frame, before drawing the UI - at most every LOOK_MS.
      var LOOK_MS = 400, lookedAt = 0, lookedAt0 = 0, wasWanted = false;
      var tick = Canvas.method("SendWillRenderCanvases", 0);
      Interceptor.attach(tick.virtualAddress, {
        onEnter: function () {
          var t = Date.now(); if (busy || t - lookedAt < LOOK_MS) return; lookedAt = t;
          if (!lookedAt0) { lookedAt0 = t; ilog("first frame seen"); }
          var want = wanted();
          if (want !== wasWanted) { wasWanted = want; ilog("switch " + (want ? "on" : "off") + (want ? ", fight on screen: " + (inFight() ? "yes" : "no") : "")); }
          if (!want && !hidden.length) return;
          busy = true;
          look(want);
        }
      });
      ilog("ready (hooked " + tick.class.name + "." + tick.name + ")");
    } catch (e) { ilog("install: " + e); }
  });
})();
