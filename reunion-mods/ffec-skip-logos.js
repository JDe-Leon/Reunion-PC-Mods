// ---- ffec-logoskip (09-28, TEST2): press the start-up screen's own skip button for the player. The entry scene
// (Command.EntryPointSceneBehaviour) plays a notice page and the SQUARE ENIX x applibot logo movie, and has a skip
// button that becomes usable 0.5 s in (_canSkip). Each frame (Command.Device.Update, main thread) we check the live
// entry scene: once _canSkip is set while a notice/logo is playing, we call the button's own handler
// (<SetupEvent>b__29_0), exactly what a click does. Addresses from the il2cpp dump of this build (4.0.0), like the rest
// of the mod; no Il2Cpp.perform. Off with "logoskip": false in ffec-features.json. Logged to ffec-gadget.log.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function llog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [skip-logos] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).logoskip !== false; } catch (e) { on = true; }
    return on;
  }
  var RVA = { onBeginExecute: 0xAEB450, onDestroy: 0xAEB6A0, skipClick: 0xAEBDA0, deviceUpdate: 0x17F98B0 };
  var OFF_STATUS = 0xA0, OFF_CANSKIP = 0xA4;     // EntryPointSceneBehaviour._displayStatus (int), _canSkip (bool)
  var STATUS = ["Ready", "NoticePlaying", "LogoPlaying", "Skip", "Finished"];
  var installed = false;
  function install(m) {
    if (installed) return; installed = true;
    try {
      var b = m.base, ep = null, pressedFor = -1, t0 = 0;
      var click = new NativeFunction(b.add(RVA.skipClick), "void", ["pointer", "pointer", "pointer"]);
      // 09-30 "fastentry": the fade-in + notice page before the logo are plain animations on game time, so the
      // entry scene runs at FAST x game speed (UnityEngine.Time::set_timeScale icall) and goes back to 1 when it ends.
      var FAST = 4, setTS = null, fastOn = false;   // 10-02: was 20. The game's HTTP stall timer runs on scaled time: at x20 a first request got ~3 s real before 'Curl error 42', far players (Germany) hit the retry limit every start and the setup chain degraded (Home never loaded). x4 = 15 s real.
      try {
        var ri = new NativeFunction(m.getExportByName("il2cpp_resolve_icall"), "pointer", ["pointer"]);
        var p = ri(Memory.allocUtf8String("UnityEngine.Time::set_timeScale(System.Single)"));
        if (!p.isNull()) setTS = new NativeFunction(p, "void", ["float"]);
      } catch (e) { llog("fastentry: no set_timeScale (" + e + ")"); }
      function fast(on) { if (!setTS || on === fastOn) return; try { setTS(on ? FAST : 1); fastOn = on; llog("fastentry: game speed x" + (on ? FAST : 1)); } catch (e) { llog("fastentry failed: " + e); } }
      Interceptor.attach(b.add(RVA.onBeginExecute), { onEnter: function (a) { ep = a[0]; pressedFor = -1; t0 = Date.now(); llog("entry scene started"); if (enabled()) fast(true); } });
      Interceptor.attach(b.add(RVA.onDestroy), { onEnter: function (a) { if (ep !== null && a[0].equals(ep)) { fast(false); llog("entry scene done after " + (Date.now() - t0) + " ms"); ep = null; } } });
      Interceptor.attach(b.add(RVA.deviceUpdate), {
        onEnter: function () {
          if (ep === null) return;
          try {
            var st = ep.add(OFF_STATUS).readS32();
            if (st === 4 && fastOn) { fast(false); return; }       // Finished: normal speed before the title loads
            if ((st !== 1 && st !== 2) || st === pressedFor) return;
            if (ep.add(OFF_CANSKIP).readU8() === 0) return;
            if (!enabled()) return;
            pressedFor = st;
            llog("skipping " + (STATUS[st] || st) + " (" + (Date.now() - t0) + " ms in)");
            click(ep, NULL, NULL);
          } catch (e) { llog("skip failed: " + e); ep = null; }
        }
      });
      llog("ready");
    } catch (e) { llog("NOT installed: " + e); }
  }
  var ga = Process.findModuleByName("GameAssembly.dll");
  if (ga) install(ga);
  else Process.attachModuleObserver({ onAdded: function (m) { if (m.name.toLowerCase() === "gameassembly.dll") install(m); } });
})();
