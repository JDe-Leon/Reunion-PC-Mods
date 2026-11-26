// ---- ffec-guildtabs (10-03): Guild Records' Guild / Individual switch froze ~340 ms. GuildAchieveSingleContent.
// <SetEvent>b__5_0 (RVA 0xBD4C80) only switches its two pages on/off, but Unity then calls LayoutRebuilder.
// MarkLayoutForRebuild (RVA 0x6380A00) for every image and text in the page, each walking up the hierarchy (90% of the
// freeze). While the switch runs, MarkLayoutForRebuild returns at once (first byte C3); right after, each page and every
// layout controller in them is marked once, so the layout still updates. A safety timer puts the byte back if the switch
// never returns. Any server. Off with "guildtabs": false in ffec-features.json.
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
  function glog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [fast-guild-records] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).guildtabs !== false; } catch (e) { on = true; }
    return on;
  }
  var SW0 = [0x40, 0x57, 0x48, 0x83, 0xEC, 0x20], MK0 = [0x41, 0x54, 0x48, 0x83, 0xEC, 0x30];
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { glog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var SW = gameFn(I, "Command.OutGame.Guild.GuildAchieveSingleContent", "<SetEvent>b__5_0"), MK = gameFn(I, "UnityEngine.UI.LayoutRebuilder", "MarkLayoutForRebuild");
        var same = function (p, want) { var b = new Uint8Array(p.readByteArray(want.length)); for (var i = 0; i < want.length; i++) if (b[i] !== want[i]) return false; return true; };
        if (!same(SW, SW0) || !same(MK, MK0)) { glog("NOT installed: game code is not the 4.0.0 bytes this was written for"); return; }
        var mark = new NativeFunction(MK, "void", ["pointer", "pointer"]);
        var ctlType = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.ILayoutController").type.object;
        var gated = false, gatedAt = 0, fails = 0, logs = 0;
        function gate(g) { Memory.patchCode(MK, 1, function (c) { c.writeU8(g ? 0xC3 : MK0[0]); }); gated = g; gatedAt = Date.now(); }
        setInterval(function () { if (gated && Date.now() - gatedAt > 250) { try { gate(false); glog("safety: layout calls restored after a switch that never returned"); } catch (e) { } } }, 100);
        Interceptor.attach(SW, {
          onEnter: function (a) {
            this.self = a[0]; this.go = false;
            if (!enabled() || a[0].isNull()) return;
            try { if (MK.readU8() !== MK0[0]) return; gate(true); this.go = true; this.t0 = Date.now(); } catch (e) { if (fails++ < 5) glog("gate failed: " + e); }
          },
          onLeave: function () {
            if (!this.go) return;
            try { gate(false); } catch (e) { glog("restore failed: " + e); }
            var n = 0;
            try {
              var sc = new I.Object(this.self);
              ["_guildAchieveGuildPage", "_guildAchieveIndividualPage"].forEach(function (f) {
                var pg = sc.field(f).value; if (pg.isNull()) return;
                mark(pg.method("get_transform").invoke().handle, NULL); n++;
                var arr = pg.method("GetComponentsInChildren", 2).overload("System.Type", "System.Boolean").invoke(ctlType, false);
                for (var i = 0; i < arr.length; i++) { mark(arr.get(i).method("get_transform").invoke().handle, NULL); n++; }
              });
            } catch (e) { if (fails++ < 5) glog("re-mark failed: " + e); }
            if (logs++ < 5) glog("switch " + (Date.now() - this.t0) + " ms, " + n + " layout parts re-marked");
          }
        });
        glog("ready (on=" + enabled() + ")");
      } catch (e) { glog("NOT installed: " + e); }
    });
  }
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0xBD4C80  Command.OutGame.Guild.GuildAchieveSingleContent.<SetEvent>b__5_0(ToggleButton)
//   0x6380A00  [UnityEngine.UI] UnityEngine.UI.LayoutRebuilder.MarkLayoutForRebuild(RectTransform)
