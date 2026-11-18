// ---- ffec-gcskip (09-28, TEST): skip the game's extra GC.Collect() when Unity's own Resources.UnloadUnusedAssets
// ran < 2 s earlier (that unload already does a full collection). Traced 09-28: every scene change does unload ->
// GC.Collect 0.65-0.9 s later, blocking 94-254 ms; any other GC.Collect still runs. Off with "gcskip": false in
// ffec-features.json. Logs each skip to ffec-gadget.log. 10-04: a pass skipped by unloadthrottle counts as an unload
// (globalThis.__ffecUnloadAsked), so the GC.Collect right after it is dropped too.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function glog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [fast-scene-changes] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { var j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); on = j.gcskip !== false; } catch (e) { on = true; }
    return on;
  }
  Il2Cpp.perform(function () {
    try {
      var core = Il2Cpp.domain.assembly("UnityEngine.CoreModule").image;
      var unload = core.class("UnityEngine.Resources").method("UnloadUnusedAssets");
      var lastUnload = 0;
      Interceptor.attach(unload.virtualAddress, { onEnter: function () { lastUnload = Date.now(); } });
      var collect = Il2Cpp.domain.assembly("mscorlib").image.class("System.GC").methods.find(function (m) { return m.name === "Collect" && m.parameterCount === 0; });
      if (!collect || collect.virtualAddress.isNull()) throw new Error("GC.Collect() not found");
      var orig = null, skipped = 0;
      var repl = new NativeCallback(function (mi) {
        var last = Math.max(lastUnload, globalThis.__ffecUnloadAsked || 0), dt = Date.now() - last;
        if (last && dt < 2000 && enabled()) { skipped++; glog("skipped GC.Collect " + dt + " ms after UnloadUnusedAssets (#" + skipped + ")"); return; }
        orig(mi);
      }, "void", ["pointer"]);
      orig = new NativeFunction(Interceptor.replaceFast(collect.virtualAddress, repl), "void", ["pointer"]);
      glog("ready (on=" + enabled() + ")");
    } catch (e) { glog("NOT installed: " + e); }
  });
})();
