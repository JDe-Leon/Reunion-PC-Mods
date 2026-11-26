// ---- ffec-fastsave (10-03): the 2.8 s freeze after some server responses. Stack sampler: MultiAreaBattleNewArrivalSaveUpdater.
// UpdateIsNewParameter(list) (RVA 0x15EF170) walks every co-op battle the player has and, for each cleared one, calls
// NewArrivalSaveParameter.RemoveIsNew(category 2, id, withSave: TRUE) - which re-serializes and AES-encrypts the whole
// "NEW" badge save file to disk every time, even when there was nothing to remove. Fix: that one call site passes
// withSave false (41 B1 01 -> 41 B1 00 at RVA 0x15EF338), and after the loop (onLeave) the file is written once, only if
// something actually changed (NewArrivalSaveParameter.SaveIfDirty - RemoveIsNew sets _isDirty when it removes a mark).
// Bytes are checked before patching; off -> original byte back. Any server. On unless "fastsave": false in ffec-features.json.
(function () {
  // game methods by name, not per-build addresses: cls is "Namespace.Class" or "Namespace.Class/Nested"; types only for overloads
  function gameFn(I, cls, name, types) {
    var path = cls.split("/"), ms = [], found = false;
    I.domain.assemblies.forEach(function (a) {
      var k = a.image.tryClass(path[0]);
      for (var i = 1; k && i < path.length; i++) { var nn = path[i]; k = k.nestedClasses.filter(function (c) { return c.name === nn; })[0] || null; }
      if (!k) return; found = true;
      ms = ms.concat(k.methods.filter(function (m) { return m.name === name && (!types || m.parameters.map(function (p) { return p.type.name; }).join(",") === types.join(",")); }));
    });
    if (!found) throw new Error("no class " + cls);
    if (ms.length !== 1) throw new Error(cls + "." + name + ": " + ms.length + " matches");
    return ms[0].virtualAddress;
  }
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function flog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [no-save-freeze] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).fastsave !== false; } catch (e) { on = true; }
    return on;
  }
  var ARG_OFF = 0x1C8, OLD = [0x41, 0xB1, 0x01], NEW = [0x41, 0xB1, 0x00];   // the save flag's mov inside UpdateIsNewParameter
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { flog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var loop = gameFn(I, "Command.Save.MultiAreaBattleNewArrivalSaveUpdater", "UpdateIsNewParameter", ["System.Collections.Generic.IReadOnlyList<Command.Entity.UserMultiAreaBattle>"]);
        var at = loop.add(ARG_OFF);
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
        Interceptor.attach(loop, {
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
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x15EF170  Command.Save.MultiAreaBattleNewArrivalSaveUpdater.UpdateIsNewParameter(IReadOnlyList`1[Command.Entity.UserMultiAreaBattle])
//   0x15EF338  inside +0x1C8 of Command.Save.MultiAreaBattleNewArrivalSaveUpdater.UpdateIsNewParameter(IReadOnlyList`1[Command.Entity.UserMultiAreaBattle])
