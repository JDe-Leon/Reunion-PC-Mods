// ---- ffec-fastsave (10-03): the 2.8 s freeze after some server responses. Stack sampler: MultiAreaBattleNewArrivalSaveUpdater.
// UpdateIsNewParameter(list) (RVA 0x15EF170) walks every co-op battle the player has and, for each cleared one, calls
// NewArrivalSaveParameter.RemoveIsNew(category 2, id, withSave: TRUE) - which re-serializes and AES-encrypts the whole
// "NEW" badge save file to disk every time, even when there was nothing to remove. Fix: that one call site passes
// withSave false (41 B1 01 -> 41 B1 00 at RVA 0x15EF338), and after the loop (onLeave) the file is written once, only if
// something actually changed (NewArrivalSaveParameter.SaveIfDirty - RemoveIsNew sets _isDirty when it removes a mark).
// Bytes are checked before patching; off -> original byte back. Any server. On unless "fastsave": false in ffec-features.json.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function flog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [no-save-freeze] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).fastsave !== false; } catch (e) { on = true; }
    return on;
  }
  var RVA_LOOP = 0x15EF170, RVA_ARG = 0x15EF338, OLD = [0x41, 0xB1, 0x01], NEW = [0x41, 0xB1, 0x00];
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { flog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var ga = Process.getModuleByName("GameAssembly.dll"), at = ga.base.add(RVA_ARG);
        var b = new Uint8Array(at.readByteArray(3));
        var isOld = b[0] === OLD[0] && b[1] === OLD[1] && b[2] === OLD[2], isNew = b[0] === NEW[0] && b[1] === NEW[1] && b[2] === NEW[2];
        // isNew: an earlier copy of this mod patched it and wasn't unloaded cleanly - take it over instead of giving up
        if (!isOld && !isNew) { flog("NOT installed: game code is not the 4.0.0 bytes this was written for"); return; }
        var P = I.domain.assembly("Assembly-CSharp").image.class("Command.Save.NewArrivalSaveParameter");
        var getOrCreate = P.method("GetOrCreate"), patched = isNew, saves = 0, runs = 0;
        function apply() {
          var want = enabled(); if (want === patched) return;
          Memory.patchCode(at, 3, function (code) { code.writeByteArray(want ? NEW : OLD); });
          patched = want; flog(want ? "on (one save after the co-op NEW-mark loop instead of one per battle)" : "off (game default)");
        }
        apply(); var timer = setInterval(apply, 1000);
        // on unload: put the game's byte back, or the next copy (or no mod at all) runs with saves switched off
        if (globalThis.ffecOnUnload) globalThis.ffecOnUnload(function () {
          clearInterval(timer);
          if (patched) Memory.patchCode(at, 3, function (code) { code.writeByteArray(OLD); });
          patched = false;
        });
        Interceptor.attach(ga.base.add(RVA_LOOP), {
          onLeave: function () {
            if (!patched) return;
            try {
              var p = getOrCreate.invoke(); if (p.isNull()) return;
              var dirty = p.field("_isDirty").value;
              if (dirty) { p.method("SaveIfDirty").invoke(); saves++; }
              if (runs++ < 5) flog("loop done, " + (dirty ? "changed - saved once" : "nothing changed - no save") + " (" + saves + " saves so far)");
            } catch (e) { flog("save after loop failed: " + e); }
          }
        });
        flog("ready (on=" + enabled() + ")");
      } catch (e) { flog("NOT installed: " + e); }
    });
  }
  install();
})();
