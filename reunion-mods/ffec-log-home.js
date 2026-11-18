// ---- ffec-homeprobe (10-05, read-only probe): why the home screen flashes black every few seconds with ONE wallpaper.
// HomeBackgroundController.IsSingle() is just _movieModels.Count == 1 (disassembly, RVA 0x18850D0), so this logs what the
// controller was actually given (Setup: _movieModels ids, _isRandom), what IsSingle answers, and each movie it picks
// (GetNextMoviePath / StartLoopPlay). Changes nothing. Logged as [log-home], first 40 lines per game start.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log", n = 0;
  try { if (JSON.parse(File.readAllText(GD + "\\ffec-features.json").replace(/^\uFEFF/, "")).homeprobe !== true) return; } catch (e) { return; }   // 10-12: off unless the server turns it on for this PC
  function hlog(s) { if (n++ >= 40) return; try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [log-home] " + s + "\n"); f.close(); } catch (e) {} }
  var I = globalThis.Il2Cpp;
  if (!I) { hlog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var K = I.domain.assembly("Assembly-CSharp").image.class("Command.OutGame.HomeBackground.HomeBackgroundController");
      function ids(list) {
        if (list.isNull()) return "null";
        var c = list.method("get_Count").invoke(), out = [];
        for (var i = 0; i < c && i < 12; i++) { var m = list.method("get_Item", 1).invoke(i); out.push(m.isNull() ? "null" : String(m.method("get_Id").invoke())); }
        return c + " [" + out.join(",") + "]";
      }
      Interceptor.attach(K.method("Setup", 4).virtualAddress, {
        onEnter: function (a) { this.self = a[0]; },
        onLeave: function () { try { var o = new I.Object(this.self); hlog("Setup: movieModels " + ids(o.field("_movieModels").value) + " isRandom=" + o.field("_isRandom").value); } catch (e) { hlog("Setup read failed: " + e); } }
      });
      Interceptor.attach(K.method("IsSingle").virtualAddress, { onLeave: function (r) { hlog("IsSingle -> " + (r.toInt32() & 1)); } });
      Interceptor.attach(K.method("GetNextMoviePath").virtualAddress, {
        onLeave: function (r) { try { hlog("next movie: " + (r.isNull() ? "null" : new I.Object(r).method("get_Id").invoke())); } catch (e) { hlog("next read failed: " + e); } }
      });
      ["StartLoopPlay", "ReStartMovie", "ShowAndPlay"].forEach(function (m) {
        try { Interceptor.attach(K.method(m).virtualAddress, { onEnter: function () { hlog(m); } }); } catch (e) { hlog("no hook on " + m + ": " + e); }
      });
      hlog("ready");
    } catch (e) { hlog("NOT installed: " + e); }
  });
})();
