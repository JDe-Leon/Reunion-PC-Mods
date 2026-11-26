// ---- ffec-stamp-sheet (PC port of the Android/iOS "Skip to the final stamp", Reunion-Android-Mods
// mod-sources/stamp_sheet.js at 63c4807). The stamp sheet after a draw plays normally; a click anywhere while its stamps
// play (the sheet itself ignores clicks then) runs it at SHEET_X game speed to its last stamp, then the speed goes back.
// From GachaStampSheetModalPresenter.PlayAnimations until the sheet takes clicks again (SetTapDead(false)) or closes
// (OnDestroy). Clicks are read once a frame (Canvas.SendWillRenderCanvases) with Input.GetMouseButtonDown(0).
// Built on Reunion's "stampfast" (3x for the whole sheet), which this replaces: the patcher keeps "stampfast" off.
// PC differences: paths, the load-once guard and install() at once. Every hooked method returns void, so the x64
// argument indexes are the phone's (SetTapDead's bool is a[1]).
// ON unless "stampsheetskip": false in ffec-features.json. Logged to ffec-gadget.log as [stamp-sheet].
(function () {
  if (globalThis.__ffecStampSheet) return;
  globalThis.__ffecStampSheet = true;
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  var SHEET_X = 100;   // Unity's top speed: the stamps land almost at once
  function wlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [stamp-sheet] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function isOn() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).stampsheetskip !== false; } catch (e) {}
    return on;
  }
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { wlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var img = I.domain.assembly("Assembly-CSharp").image;
        var time = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Time");
        var setTS = function (v) { time.method("set_timeScale").invoke(v); };
        var ssm = img.class("Command.OutGame.Gacha.GachaStampSheetModalPresenter");
        var fast = false, armed = false, was = 1, at = 0;
        var inp = null;
        try { inp = I.domain.assembly("UnityEngine.InputLegacyModule").image.class("UnityEngine.Input").method("GetMouseButtonDown", 1); } catch (e) { wlog("! no Input.GetMouseButtonDown: " + e); }
        var clicked = function () { try { return inp ? !!inp.invoke(0) : false; } catch (e) { wlog("! click read: " + e); inp = null; return false; } };
        var go = function () {
          armed = false;
          try { was = time.method("get_timeScale").invoke(); if (!(was > 0) || was > 4) was = 1; } catch (e) { was = 1; }
          fast = true; at = Date.now(); setTS(SHEET_X);
          wlog("stamp sheet - clicked, " + SHEET_X + "x to its final stamp");
        };
        var back = function (why) {
          if (armed) { armed = false; wlog("stamp sheet played out unclicked (" + why + ")"); }
          if (!fast) return;
          fast = false; setTS(was);
          wlog("sheet animation done (" + why + ") after " + (Date.now() - at) + " ms - speed back to " + was + "x");
        };
        Interceptor.attach(ssm.method("PlayAnimations").virtualAddress, { onEnter: function () {
          if (!isOn() || fast) return;
          armed = true; at = Date.now();
        } });
        Interceptor.attach(I.domain.assembly("UnityEngine.UIModule").image.class("UnityEngine.Canvas").method("SendWillRenderCanvases", 0).virtualAddress, { onEnter: function () {
          if (armed && clicked()) go();
        } });
        Interceptor.attach(ssm.method("SetTapDead", 1).virtualAddress, { onEnter: function (a) {
          if ((a[1].toUInt32() & 255) === 0) back("clicks on");
        } });
        Interceptor.attach(ssm.method("OnDestroy").virtualAddress, { onEnter: function () { back("sheet closed"); } });
        wlog("ready (on=" + isOn() + ")");
      } catch (e) { wlog("NOT installed: " + (e.stack || e)); }
    });
  }
  install();
})();
