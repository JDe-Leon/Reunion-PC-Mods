// ---- ffec-battle-turbo (1.6.140, 10-30): battle speed x1-x3 on top of the game's own speed setting, from the launcher's
// "Battle turbo" slider ("turbo" in ffec-features.json; 1 = off, 0.25 steps). Moved out of ffec-core.js, whose "turbomult"
// part no launcher option ever set. Command.Battle.BattleSystem.ApplyBattleSpeedIndex: each time the game applies its speed
// setting, SettingData.Instance.timeScaleSetting.timeScales above index 0 (x1, kept) are multiplied, so the game's own
// speed button still works and turbo stacks on it. Only in a fight the game simulates itself (core's real-solo test,
// globalThis.ffecRealSolo): co-op and server-run fights stay as the game sets them, or they'd run out of step with the hub.
// Only while the game points at our server. Ranking times don't change: the game counts elapsedBattleTime with the same
// battle clock it fights on (BattleSystem.UpdateLogic, TimeLayer.DeltaTime), so a fight takes the same battle time at any
// speed. The value is read again at each speed change, so a new slider value applies from the next fight. Logged to
// ffec-gadget.log as [battle-turbo].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function tlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [battle-turbo] " + s + "\n"); f.close(); } catch (e) {} }
  var MAX = 3;
  function mult() {
    var t = 1;
    try { t = Number(JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).turbo); } catch (e) { t = 1; }
    if (!(t >= 1)) return 1;
    return Math.min(MAX, Math.round(t * 4) / 4);
  }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  var ours = false, hostsAt = 0;
  function ourServer() {    // same test as the launcher's Get-HostsTarget; re-read at most every 5 s
    var t = Date.now(); if (t - hostsAt < 5000) return ours; hostsAt = t;
    try { ours = File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { ours = false; }
    return ours;
  }
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { tlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var img = I.domain.assembly("Assembly-CSharp").image;
        var sd = img.class("Command.Battle.SettingData");
        var orig = null, last = 1;
        Interceptor.attach(img.class("Command.Battle.BattleSystem").method("ApplyBattleSpeedIndex").virtualAddress, { onEnter: function () {
          try {
            var arr = sd.method("get_Instance").invoke().field("timeScaleSetting").value.field("timeScales").value;
            if (!orig) {
              orig = [];
              for (var i = 0; i < arr.length; i++) orig.push(arr.get(i));
              tlog("game's battle speeds [" + orig.join(", ") + "]");
            }
            var solo = typeof globalThis.ffecRealSolo === "function" && globalThis.ffecRealSolo();
            var m = solo && ourServer() ? mult() : 1;
            for (var j = 1; j < orig.length; j++) arr.set(j, orig[j] * m);
            if (m !== last) { last = m; tlog("x" + m + (m === 1 ? (solo ? "" : " (not a solo fight)") : "") + " -> [" + orig.map(function (v, k) { return (k ? v * m : v).toFixed(2); }).join(", ") + "]"); }
          } catch (e) { tlog("! " + e); }
        } });
        // 11-05 hot reload: the speed table is the game's and outlives this script - put the game's values back at unload,
        // or the next copy reads our multiplied values as the originals and multiplies again (seen 10-02: 2 -> 5 -> 12.5)
        if (globalThis.ffecOnUnload) globalThis.ffecOnUnload(function () {
          if (!orig) return;
          var arr = sd.method("get_Instance").invoke().field("timeScaleSetting").value.field("timeScales").value;
          for (var i = 0; i < orig.length; i++) arr.set(i, orig[i]);
        });
        tlog("ready (turbo x" + mult() + ")");
      } catch (e) { tlog("NOT installed: " + e); }
    }, "main");
  }
  install();
})();
