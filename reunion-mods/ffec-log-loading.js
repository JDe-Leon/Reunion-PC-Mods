// ---- ffec-loadtrace (10-10): which asset files a battle was loading when the game crashed or hung. The battle-load
// crashes (UnityPlayer+0xDFB633 after "The file 'none' is corrupted!", inside BattleSystem.Setup -> CreatePlayer ->
// EffectWarmUp) and the endless loads never name the file. Read-only: watches AssetBundleManager.LoadAssetBundle (a file
// asked for), the AssetBundleData constructor (a file read from disk) and AssetBundleManager._UnloadAssetBundle (a file
// let go). At each BattleSystem.Setup, ffec-loadtrace.log in the game folder is started over: the last 20 file events
// before the battle, then every file event for the next 120 s, each written to disk as it happens (so a crash leaves it
// complete). Outside that window nothing is written; one summary line per battle goes to ffec-gadget.log.
// Off with "loadtrace": false in ffec-features.json (next start).
(function () {
  var TAG = "loadtrace";
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log", TR = GD + "\\ffec-loadtrace.log";
  function ts() { return new Date().toISOString().substr(11, 12); }
  function L(s) { try { var f = new File(LG, "a"); f.write(ts() + " [" + TAG + "] " + s + "\n"); f.close(); } catch (e) {} }
  function off() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, ""))[TAG] !== true; } catch (e) { return true; } }   // 10-12: off unless "loadtrace": true (server, per PC)
  if (off()) { L("off (ffec-features.json)"); return; }

  var WINDOW_MS = 120000, RING = 20;
  var ring = [], winEnd = 0, t0 = 0, battles = 0, cnt = null;
  function wtrace(line, mode) { try { var f = new File(TR, mode || "a"); f.write(line + "\n"); f.close(); } catch (e) {} }
  function summary() {
    if (!cnt) return;
    L("battle " + battles + ": " + cnt.req + " asked, " + cnt.disk + " read from disk, " + cnt.unl + " let go in the first " + (WINDOW_MS / 1000) + " s (ffec-loadtrace.log)");
    cnt = null;
  }
  function ev(kind, name) {
    var now = Date.now();
    if (now < winEnd) {
      cnt[kind]++;
      wtrace(ts() + " +" + ((now - t0) / 1000).toFixed(2) + "s " + kind + " " + name);
    } else {
      if (cnt) summary();
      ring.push(ts() + " " + kind + " " + name); if (ring.length > RING) ring.shift();
    }
  }

  // Il2CppString: length (int32) at 0x10, UTF-16 chars at 0x14
  function str(p) { try { if (p.isNull()) return ""; var n = p.add(0x10).readS32(); return n > 0 && n < 4096 ? p.add(0x14).readUtf16String(n) : ""; } catch (e) { return "?"; } }
  var nameOffs = null;
  function itemName(item) {
    if (item.isNull()) return "(null item)";
    var out = [];
    for (var i = 0; i < nameOffs.length; i++) { var s = str(item.add(nameOffs[i]).readPointer()); if (s) out.push(s); }
    return out.length ? out.join(" | ") : "(item " + item + ")";
  }
  function findClass(full) {
    var as = Il2Cpp.domain.assemblies;
    for (var i = 0; i < as.length; i++) { try { var c = as[i].image.tryClass(full); if (c) return c; } catch (e) {} }
    return null;
  }
  function meth(c, name, n) { var m = c.methods.find(function (x) { return x.name === name && x.parameterCount === n; }); if (!m || m.virtualAddress.isNull()) throw new Error(c.name + "." + name + "/" + n + " not found"); return m; }

  Il2Cpp.perform(function () {
    try {
      var mgr = findClass("Octo.Asset.AssetBundleManager"), dat = findClass("Octo.Asset.AssetBundleData");
      var bs = findClass("Command.Battle.BattleSystem");
      if (!mgr || !dat || !bs) throw new Error("class missing: " + [mgr ? "" : "AssetBundleManager", dat ? "" : "AssetBundleData", bs ? "" : "BattleSystem"].join(" ").trim());
      var load = meth(mgr, "LoadAssetBundle", 5), unl = meth(mgr, "_UnloadAssetBundle", 2), ctor = meth(dat, ".ctor", 1);
      var setup = meth(bs, "Setup", 13);
      var itemCls = load.parameters[0].type.class;
      var sf = itemCls.fields.filter(function (f) { return !f.isStatic && f.type.name === "System.String"; });
      nameOffs = sf.map(function (f) { return f.offset; });
      if (!nameOffs.length) throw new Error(itemCls.name + " has no string fields");

      Interceptor.attach(load.virtualAddress, { onEnter: function (a) { try { ev("req", itemName(a[1])); } catch (e) {} } });
      Interceptor.attach(ctor.virtualAddress, { onEnter: function (a) { try { ev("disk", itemName(a[1])); } catch (e) {} } });
      Interceptor.attach(unl.virtualAddress, { onEnter: function (a) { try { ev("unl", itemName(a[1]) + ((a[2].toUInt32() & 255) ? " (forced)" : "")); } catch (e) {} } });
      Interceptor.attach(setup.virtualAddress, { onEnter: function () {
        try {
          if (cnt) summary();
          battles++; t0 = Date.now(); winEnd = t0 + WINDOW_MS; cnt = { req: 0, disk: 0, unl: 0 };
          wtrace("=== battle " + battles + " setup " + new Date(t0).toISOString() + " (game started " + startIso + ")", "w");
          wtrace("--- last " + ring.length + " file events before it:");
          for (var i = 0; i < ring.length; i++) wtrace("  " + ring[i]);
          wtrace("--- from setup on:");
          ring = [];
        } catch (e) {}
      } });
      L("ready (" + itemCls.name + " name fields: " + sf.map(function (f) { return f.name + "@0x" + f.offset.toString(16); }).join(", ") + ")");
    } catch (e) { L("NOT installed: " + e); }
  });
  var startIso = new Date().toISOString();
})();
