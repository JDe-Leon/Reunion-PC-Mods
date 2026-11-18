// ---- ffec-eventseen (10-13, owner: the new Escalation cards played Abzu's intro + Event Info on first open). Core's
// eventskip seeds a FIXED list of event ids as already opened (Command.Save.OutGameSaveParameter
// FirstOpenedEventBaseIds), so every card Reunion added after that list was written (9950 Event Stories, 9960,
// 9971/9972 Escalation, ...) still plays its intro movie and pops the Event Info sheet the first time. This marks the
// whole Reunion card range 9890..9999 as opened, once per game start, on our server only (hosts file), same hook as
// core. Off with "eventseen": false in ffec-features.json. Logged to ffec-gadget.log as [skip-card-intros].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function elog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [skip-card-intros] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).eventseen === true; } catch (e) { return false; } }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  function ourServer() { try { return File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); } catch (e) { return false; } }
  var FROM = 9890, TO = 9999, done = false;
  var I = globalThis.Il2Cpp;
  if (!I) { elog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var osp = I.domain.assembly("Assembly-CSharp").image.class("Command.Save.OutGameSaveParameter");
      Interceptor.attach(osp.method("GetOrCreate", 0).virtualAddress, {
        onLeave: function (r) {
          if (done || r.isNull()) return;
          done = true;
          if (!enabled() || !ourServer()) { elog("skipped (" + (enabled() ? "not our server" : "off") + ")"); return; }
          try {
            var o = new I.Object(r), n = 0;
            for (var id = FROM; id <= TO; id++) { if (o.method("AddFirstOpenedEventBaseId", 1).invoke(id)) n++; }
            o.method("SaveIfDirty", 0).invoke();
            elog(n + " Reunion cards (" + FROM + ".." + TO + ") newly marked as opened");
          } catch (e) { elog("seed failed: " + e); }
        }
      });
      elog("ready");
    } catch (e) { elog("NOT installed: " + e); }
  });
})();
