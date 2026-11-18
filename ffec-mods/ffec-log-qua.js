// ---- ffec-qualog (09-30, TEST): a readable copy of the game's own detailed log. The game's QuaLogger writes
// QuaLoggerLogs\app_log_*.log with every message RSA-encrypted to Square's public key (LoggerConfig.RsaPublicKey), so
// only Square could read it. QUA.Logger.FileLogger.Encrypt(string text) (RVA 0x5767C70, il2cpp dump of this build
// 4.0.0) is handed each message as plain text just before encrypting it; we copy that text into ffec-gadget.log as
// "[log-qua]" lines, which the launcher already uploads with the game logs. The game's own log is unchanged. Capped at
// 4 MB of copied text per game start. Off with "qualog": false in ffec-features.json.
// 10-10: the store's ~945 "[IAP] 商品初期化: <product id>" lines per start (3/4 of the whole log) are counted, not copied.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  var qbuf = [], qtimer = null;   // 10-03 perf: batched - one file write per 250 ms, not one open/write/close per line
  function qflush() { qtimer = null; if (!qbuf.length) return; var out = qbuf.join(""); qbuf = []; try { var f = new File(LG, "a"); f.write(out); f.close(); } catch (e) {} }
  function qlog(s) { qbuf.push(new Date().toISOString().substr(11, 12) + " [log-qua] " + s + "\n"); if (!qtimer) qtimer = setTimeout(qflush, 250); }
  var on = false, readAt = 0;   // 10-12: off unless ffec-features.json has "qualog": true (the server turns it on per PC)
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).qualog === true; } catch (e) { on = false; }
    return on;
  }
  var RVA_ENCRYPT = 0x5767C70;                 // QUA.Logger.FileLogger.Encrypt(string) -> string
  var CAP = 4 * 1024 * 1024, used = 0, capped = false, errs = 0, iap = 0;
  var installed = false;
  function install(m) {
    if (installed) return; installed = true;
    if (!enabled()) { qlog("off (ffec-features.json): not installed"); return; }   // 10-12: no hook at all while off
    try {
      Interceptor.attach(m.base.add(RVA_ENCRYPT), {
        onEnter: function (a) {            // a[0] = this (FileLogger), a[1] = text (Il2CppString*), a[2] = MethodInfo*
          if (capped || !enabled()) return;
          try {
            var s = a[1]; if (s.isNull()) return;
            var n = s.add(0x10).readS32();   // Il2CppString: klass, monitor, int length @0x10, UTF-16 chars @0x14
            if (n <= 0 || n > 1000000) return;
            var t = s.add(0x14).readUtf16String(n);
            if (t.indexOf("[IAP] 商品初期化") === 0) { if (iap++ === 0) setTimeout(function () { qlog("[IAP] product setup lines not copied: " + iap); }, 30000); return; }
            used += t.length;
            if (used > CAP) { capped = true; qlog("cap of " + CAP + " chars reached; copying stops for this game start"); return; }
            qlog(t.replace(/\r?\n/g, "\n    "));
          } catch (e) { if (errs++ < 5) qlog("read failed: " + e); }
        }
      });
      qlog("ready (on=" + enabled() + ")");
    } catch (e) { qlog("NOT installed: " + e); }
  }
  var ga = Process.findModuleByName("GameAssembly.dll");
  if (ga) install(ga);
  else Process.attachModuleObserver({ onAdded: function (m) { if (m.name.toLowerCase() === "gameassembly.dll") install(m); } });
})();
