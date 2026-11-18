// ---- ffec-cleanexit (09-28, TEST2): the game crashed in ffec-gadget.dll on every normal quit (event 1000, 0xc0000409 =
// fail-fast code 7, at ffec-gadget.dll+0xfb097d). Crash dump 09-28 21:25: the main thread was inside the il2cpp runtime's
// shutdown, waiting, while one of the mod's own threads (attached to il2cpp so the mod can call game code) took an
// exception and the mod runtime aborted. So when the game starts il2cpp_shutdown - after all game code has finished - we
// end the process right there (exit code 0) and that shutdown never runs. ExitProcess is caught too, in case a quit path
// skips il2cpp_shutdown. Off with "cleanexit": false in ffec-features.json. Logged to ffec-gadget.log.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function xlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [no-quit-crash] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).cleanexit !== false; } catch (e) { return true; } }
  try {
    var k32 = Process.getModuleByName("kernel32.dll");
    var term = new NativeFunction(k32.getExportByName("TerminateProcess"), "int", ["pointer", "uint32"]);
    function endNow(why, code) {
      if (!enabled()) { xlog(why + ": off in ffec-features.json, letting it run"); return; }
      xlog(why + ": ending the game here (exit code " + code + ")");
      term(ptr(-1), code);
    }
    Interceptor.attach(k32.getExportByName("ExitProcess"), {
      onEnter: function (a) { endNow("ExitProcess", a[0].toUInt32()); }
    });
    // GameAssembly.dll isn't loaded yet when this script starts: hook il2cpp_shutdown when it loads. Uses Frida's own
    // module observer, not Il2Cpp.perform, so this block never attaches a thread to il2cpp or waits on the bridge.
    var hooked = false;
    function hookShutdown(m) {
      if (hooked) return; hooked = true;
      try {
        Interceptor.attach(m.getExportByName("il2cpp_shutdown"), { onEnter: function () { endNow("il2cpp_shutdown", 0); } });
        xlog("ready");
      } catch (e) { xlog("il2cpp_shutdown hook NOT installed: " + e); }
    }
    var ga = Process.findModuleByName("GameAssembly.dll");
    if (ga) hookShutdown(ga);
    else { var obs = Process.attachModuleObserver({ onAdded: function (m) { if (m.name.toLowerCase() === "gameassembly.dll") { hookShutdown(m); } } }); }
  } catch (e) { xlog("NOT installed: " + e); }
})();
