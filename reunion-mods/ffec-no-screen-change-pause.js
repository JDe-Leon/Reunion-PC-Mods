// ---- ffec-unloadthrottle (10-04): Unity's "unload unused assets" pass (Resources.UnloadUnusedAssets, GA 0x6146170) scans
// the whole heap on the main thread; the game asks for it on every screen change. Measured 10-04 (frida ffec-unloadcost,
// UnityPlayer GarbageCollectSharedAssets): 9 passes in ~80 s of menus, 80-190 ms frozen each. Here a real pass runs at most
// once per 5 minutes, or every time while the game uses more than 6 GB; a skipped call returns the last real pass's
// (finished) AsyncOperation, so the game's wait ends at once. The game's 5 call sites (RefreshMemory x2,
// SmoothRefreshMemory x2, NovelManager.Cleanup) are redirected to a NativeCallback (the function is too small to hook).
// Every call also sets globalThis.__ffecUnloadAsked, so gcskip still drops the GC.Collect that follows a skipped pass.
// Frida test 10-03 (ffec-unloadthrottle-test): 1 real + 7 skipped, no crash, game memory 1.17 -> 2.55 GB in ~2 min.
// Bytes checked first; nothing changes if they differ. Any server. Off with "unloadthrottle": false (next start).
(function () {
  var TAG = "unloadthrottle", EVERY_MS = 5 * 60 * 1000, MAX_WS = 6 * 1073741824;
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function L(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [" + TAG + "] " + s + "\n"); f.close(); } catch (e) {} }
  function off() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, ""))[TAG] === false; } catch (e) { return false; } }
  Il2Cpp.perform(function () {
    try {
      L("off for everyone (10-10: suspected cause of the battle-load crashes and endless loads)"); return;
      var ga = Process.getModuleByName("GameAssembly.dll"), k32 = Process.getModuleByName("kernel32.dll");
      var at = ga.base.add(0x6146170);
      var want = Il2Cpp.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Resources").method("UnloadUnusedAssets").virtualAddress;
      if (!at.equals(want)) { L("NOT installed: UnloadUnusedAssets is at " + want.sub(ga.base) + ", not 0x6146170"); return; }
      var sites = [0xD26393, 0xD2D3BA, 0xD2E1E7, 0xD2E3EE, 0x12F67F1].map(function (r) { return ga.base.add(r); });
      for (var i = 0; i < sites.length; i++) {
        var c = sites[i];
        if (c.readU8() !== 0xE8 || !c.add(5).add(c.add(1).readS32()).equals(at)) { L("NOT installed: " + c.sub(ga.base) + " is not 'call UnloadUnusedAssets' (game code is not 4.0.0)"); return; }
      }
      var gcNew = new NativeFunction(ga.getExportByName("il2cpp_gchandle_new"), "uint32", ["pointer", "int"]);
      var gcGet = new NativeFunction(ga.getExportByName("il2cpp_gchandle_get_target"), "pointer", ["uint32"]);
      var gcFree = new NativeFunction(ga.getExportByName("il2cpp_gchandle_free"), "void", ["uint32"]);
      var pmc = Memory.alloc(80), cur = new NativeFunction(k32.getExportByName("GetCurrentProcess"), "pointer", []);
      var gpmi = new NativeFunction(k32.getExportByName("K32GetProcessMemoryInfo"), "int", ["pointer", "pointer", "uint32"]);
      var ws = function () { pmc.writeU32(72); return gpmi(cur(), pmc, 72) ? pmc.add(16).readU64().toNumber() : 0; };
      var orig = new NativeFunction(at, "pointer", ["pointer"]);
      var handle = 0, lastReal = 0, real = 0, skipped = 0, savedLogAt = 0;
      var repl = new NativeCallback(function (mi) {
        try {
          var now = Date.now(), w = ws();
          globalThis.__ffecUnloadAsked = now;
          var prev = handle ? gcGet(handle) : NULL, done = false;
          if (!prev.isNull()) { try { done = !!new Il2Cpp.Object(prev).method("get_isDone").invoke(); } catch (e) { done = false; } }
          if (lastReal && now - lastReal < EVERY_MS && w < MAX_WS && done) {
            skipped++;
            if (now - savedLogAt > 60000) { savedLogAt = now; L("skipped " + skipped + " so far (last real one " + ((now - lastReal) / 1000).toFixed(0) + " s ago, game uses " + (w / 1073741824).toFixed(2) + " GB)"); }
            return prev;
          }
          var op = orig(mi);
          if (!op.isNull()) { if (handle) gcFree(handle); handle = gcNew(op, 0); }
          lastReal = now; real++;
          L("ran #" + real + " (" + (w >= MAX_WS ? "over 6 GB" : !done && handle ? "first / previous not finished" : "5 min since the last") + ", game uses " + (w / 1073741824).toFixed(2) + " GB; skipped " + skipped + " so far)");
          return op;
        } catch (e) { L("error, running the real one: " + e); return orig(mi); }
      }, "pointer", ["pointer"]);
      var thunk = Memory.alloc(Process.pageSize, { near: at, maxDistance: 0x7ff00000 });
      Memory.protect(thunk, Process.pageSize, "rwx");
      thunk.writeByteArray([0x48, 0xB8]); thunk.add(2).writePointer(repl); thunk.add(10).writeByteArray([0xFF, 0xE0]);   // mov rax, repl; jmp rax
      globalThis.__ffecUnloadthrottle = [repl, thunk, orig];   // keep the callback and thunk alive for the life of the game
      sites.forEach(function (c) { Memory.patchCode(c.add(1), 4, function (p) { p.writeS32(thunk.sub(c.add(5)).toInt32()); }); });
      L("ready (a real unload at most every " + (EVERY_MS / 60000) + " min, every time above " + (MAX_WS / 1073741824) + " GB; " + sites.length + " calls redirected)");
    } catch (e) { L("NOT installed: " + e); }
  });
})();
