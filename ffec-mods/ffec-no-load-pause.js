// ---- ffec-scenegc (10-03): after every scene load Unity's CleanupAfterLoad (UnityPlayer+0x4A0410, public symbols of this
// build, 2021.3.58f1) forces a full garbage collection: `call scripting_gc_collect_unsafe` at UnityPlayer+0x4A044E.
// The game's GC is incremental (boot.config gc-max-time-slice=3) and keeps collecting every frame anyway. Measured 10-03
// on tester's PC, 12 loads alternating: forced GC 34-180 ms (avg 114 ms) per load; with it removed 0 ms; heap stayed
// 404-624 MB. The call becomes a 5-byte no-op while on; original bytes back when off. Bytes checked first. Any server.
// Off with "scenegc": false in ffec-features.json.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [no-load-pause] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).scenegc !== false; } catch (e) { on = true; }
    return on;
  }
  var NOP = [0x0F, 0x1F, 0x44, 0x00, 0x00];
  function install(up) {
    try {
      var site = up.base.add(0x4A044E), target = up.base.add(0x626D60);
      var orig = Array.prototype.slice.call(new Uint8Array(site.readByteArray(5)));
      if (orig[0] !== 0xE8 || !site.add(5).add(site.add(1).readS32()).equals(target)) { slog("NOT installed: UnityPlayer is not the build this was written for"); return; }
      var patched = false;
      var apply = function () {
        var want = enabled(); if (want === patched) return;
        Memory.patchCode(site, 5, function (c) { c.writeByteArray(want ? NOP : orig); });
        patched = want; slog(want ? "on - no forced full GC after scene loads" : "off (game default)");
      };
      apply(); setInterval(apply, 1000);
      slog("ready (on=" + enabled() + ")");
    } catch (e) { slog("NOT installed: " + e); }
  }
  var tries = 0;                     // poll, no module observer (modder_checks refuses a release that starts one)
  (function find() { var up = Process.findModuleByName("UnityPlayer.dll"); if (up) install(up); else if (tries++ < 150) setTimeout(find, 200); else slog("NOT installed: UnityPlayer.dll never loaded"); })();
})();
