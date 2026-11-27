// ---- ffec-swap-speed (PC port of the Android "Character swap speed", Reunion-Android-Mods mod-sources/swap_speed.js at
// f2c4ce6). Key "swaptime" in ffec-features.json: the swap's time in seconds, 0.70 (x1, the game's own) down to 0.14 (x5);
// Mods > Battle > Battle Speed shows it as x1.00..x5.00.
// A swap is a battle command, ChangeControlCharacterCommandEntity, built with _duration 0.7 s of battle time; the new
// character can't act until its elapsed time reaches that. At its OnStart:
//  - _duration is set to the pick;
//  - the swap's darkening (PostProcessManager.PlayTemporaryProfileAsync, called from inside OnStart) gets 1 ms, so there's no dim;
//  - the Game time layer, which OnStart stops for the whole swap (the picture froze, then jumped ahead), is set running again.
// At each swap start (UserModel.StartChangeControlCharacter), the Player and Friend HUD managers' two waits
// (CharacterStatusManager._changeControlShowDelay / _changeableDelay) are scaled by pick / 0.7, from their own values
// (kept per battle, and put back outside real solo fights). Enemy/Boss HUD waits are left alone (on Android, scaling them
// made the fight seem to pause and dim at each swap).
// Real solo fights only (globalThis.ffecRealSolo, Reunion core's test, as battle turbo): co-op is left alone so the
// players stay in step.
// PC differences: paths, the load-once guard, install() at once, x64 hook-size check. PlayTemporaryProfileAsync's float
// duration is in xmm2 on x64, which Frida can't change in an attach, so that function is replaced (Interceptor.replaceFast,
// as Reunion's core does) and calls the original with 1 ms during a swap. It returns IObservable (a pointer), so there's
// no hidden return argument; OnStart and StartChangeControlCharacter return void (this = a[0]).
// Logged to ffec-gadget.log as [swap-speed].
(function () {
  if (globalThis.__ffecSwapSpeed) return;
  globalThis.__ffecSwapSpeed = true;
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  var logs = 0;
  function log(s) { if (logs++ > 40) return; try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [swap-speed] " + s + "\n"); f.close(); } catch (e) {} }
  var want = 0.7, readAt = 0;
  function wanted() {
    var t = Date.now(); if (t - readAt < 1000) return want; readAt = t;
    try { var v = Number(JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).swaptime); want = v >= 0.1 && v < 0.7 ? v : 0.7; } catch (e) {}
    return want;
  }
  function solo() { return !(typeof globalThis.ffecRealSolo === "function" && !globalThis.ffecRealSolo()); }
  // an inline hook overwrites the function's first bytes: a function that ends sooner would take the next one with it
  function longEnough(p) {
    for (var i = 0; i < 4; i++) { var ins = Instruction.parse(p); if (/^(ret|jmp|int3)$/.test(ins.mnemonic)) return false; p = ins.next; }
    return true;
  }
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { log("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var ACS = I.domain.assembly("Assembly-CSharp").image;
        var classOf = function (full) { var k = null; I.domain.assemblies.forEach(function (x) { if (!k) try { k = x.image.class(full); } catch (e) {} }); return k; };
        var E = ACS.classes.filter(function (k) { return k.name === "ChangeControlCharacterCommandEntity"; })[0];
        if (!E) { log("NOT installed: no ChangeControlCharacterCommandEntity"); return; }
        var st = E.method("OnStart"), off = E.field("_duration").offset;
        if (!longEnough(st.virtualAddress)) { log("NOT installed: OnStart too short to hook"); return; }
        var seen = 0, uf = 0, dims = 0, gameTL = null, inStart = false;
        // the swap's dim: duration cut to 1 ms when called from inside our OnStart; other callers untouched
        try {
          var ptp = classOf("Command.PostProcessManager").method("PlayTemporaryProfileAsync", 4);
          if (!longEnough(ptp.virtualAddress)) log("! dim left alone: PlayTemporaryProfileAsync too short to hook");
          else {
            var SIG = ["pointer", "pointer", "float", "pointer", "pointer", "pointer"];   // this, timeLayer, duration, profile, curve, MethodInfo
            var orig = null;
            var repl = new NativeCallback(function (me, tl, dur, prof, curve, mi) {
              if (inStart) { if (dims++ < 3) log("swap dim " + dur.toFixed(2) + " s -> off"); dur = 0.001; }
              return orig(me, tl, dur, prof, curve, mi);
            }, "pointer", SIG);
            orig = new NativeFunction(Interceptor.replaceFast(ptp.virtualAddress, repl), "pointer", SIG);
            globalThis.__ffecSwapSpeedKeep = repl;   // kept alive for the game's life
          }
        } catch (e) { log("! dim not installed: " + e); }
        try { var gG = classOf("Command.TimeManager").method("get_Game"); gameTL = function () { return gG.invoke(); }; } catch (e) { log("! no Game time layer: " + e); }
        Interceptor.attach(st.virtualAddress, {
          onEnter: function (a) {
            try {
              var w = wanted(); if (w >= 0.7 || !solo()) return;
              var d = a[0].add(off), was = d.readFloat();
              if (!(was > w)) return;
              d.writeFloat(w);
              if (seen++ < 5) log("swap " + was.toFixed(2) + " s -> " + w.toFixed(2) + " s");
              this.unfreeze = true; inStart = true;
            } catch (e) { log("! " + e); }
          },
          onLeave: function () {
            inStart = false;
            if (!this.unfreeze || !gameTL) return;
            try { var L = gameTL(); if (L && !L.isNull() && L.field("_localTimeScale").value === 0) { L.method("set_LocalTimeScale").invoke(1); if (uf++ < 3) log("swap: the fight's picture kept running"); } }
            catch (e) { if (uf++ < 3) log("! unfreeze: " + e); }
          }
        });
        // the HUD's waits, scaled at each swap start
        try {
          var CSM = ACS.classes.filter(function (k) { return k.name === "CharacterStatusManager"; })[0];
          var UM = ACS.classes.filter(function (k) { return k.name === "UserModel"; })[0];
          var gi = CSM.method("GetInstance", 1), sc = UM.method("StartChangeControlCharacter");
          if (!longEnough(sc.virtualAddress)) log("! HUD waits left alone: StartChangeControlCharacter too short to hook");
          else {
            var ORIG = {}, hl = 0;
            Interceptor.attach(sc.virtualAddress, { onEnter: function () {
              try {
                var w = wanted(), r = w < 0.7 && solo() ? w / 0.7 : 1, now = {};
                for (var hk = 0; hk < 2; hk++) {                         // HudKind Player, Friend
                  var m = null; try { m = gi.invoke(hk); } catch (e) {}
                  if (!m || m.isNull()) continue;
                  var f1 = m.field("_changeControlShowDelay"), f2 = m.field("_changeableDelay"), k = m.handle.toString();
                  if (now[k]) continue;
                  now[k] = ORIG[k] || [f1.value, f2.value];              // a new battle's managers: only they are kept
                  var a1 = now[k][0] * r, a2 = now[k][1] * r;
                  if (Math.abs(f1.value - a1) > 1e-4 || Math.abs(f2.value - a2) > 1e-4) {
                    f1.value = a1; f2.value = a2;
                    if (hl++ < 8) log("HUD " + hk + " waits " + now[k][0].toFixed(2) + " / " + now[k][1].toFixed(2) + " s -> " + a1.toFixed(2) + " / " + a2.toFixed(2) + " s");
                  }
                }
                ORIG = now;
              } catch (e) { if (hl++ < 8) log("! HUD waits: " + e); }
            } });
          }
        } catch (e) { log("! HUD waits not installed: " + e); }
        log("ready (" + wanted().toFixed(2) + " s; _duration at +0x" + off.toString(16) + ")");
      } catch (e) { log("NOT installed: " + (e.stack || e)); }
    });
  }
  install();
})();
