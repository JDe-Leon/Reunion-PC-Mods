// ---- ffec-homeloop (10-05, tester: one home wallpaper flashes black every few seconds): measured 10-06 02:02
// (ffec-homeprobe): with ONE wallpaper the controller gets movieModels [1], yet StartLoopPlay still runs every ~9 s and
// switches to the next movie - the same one - through HomeBackgroundSwitcher.SwitchMovie, which fades through black.
// This skips a SwitchMovie to the movie that is already showing, so the movie just keeps playing. The first switch still
// happens (the movie it started with is only known from SwitchMovie; ShowAndPlayMovieAsync returns a UniTask struct, so
// reading its arguments is not safe). Off with "homeloop": false in ffec-features.json. Logged as [no-wallpaper-flash].
// #1264 (11-11): a skipped switch never finishes, so the home loop stops there. With several wallpapers a random (or
// repeated) pick of the movie already showing left that movie looping for good. The skip now only happens when the
// controller holds exactly ONE wallpaper (HomeBackgroundController.Setup: _movieModels.Count == 1, what IsSingle()
// answers); with two or more every switch goes through as in the unmodded game. Count unknown = no skip.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function hlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [no-wallpaper-flash] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).homeloop !== false; } catch (e) { on = true; }
    return on;
  }
  var I = globalThis.Il2Cpp;
  if (!I) { hlog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var img = I.domain.assembly("Assembly-CSharp").image;
      var single = null, slogs = 0;   // #1264: wallpapers the home controller was given is exactly one (null = not known)
      try {
        var C = img.class("Command.OutGame.HomeBackground.HomeBackgroundController");
        var setup = C.methods.find(function (m) { return m.name === "Setup" && m.parameterCount === 4; }) || C.method("Setup");
        Interceptor.attach(setup.virtualAddress, {
          onEnter: function (a) { this.self = a[0]; },
          onLeave: function () {
            try {
              var l = new I.Object(this.self).field("_movieModels").value;
              single = l.isNull() ? null : l.method("get_Count").invoke() === 1;
            } catch (e) { single = null; if (slogs++ < 3) hlog("wallpaper count not read: " + e); return; }
            if (slogs++ < 6) hlog("home wallpapers: " + (single === null ? "none" : single ? "one" : "several"));
          }
        });
      } catch (e) { hlog("no wallpaper count (same-movie switches all go through): " + e); }
      var K = img.class("Command.OutGame.Home.HomeBackgroundSwitcher");
      var last = null, logs = 0;
      K.method("SwitchMovie", 3).implementation = function (path, sprite, cb) {
        var p = path && !path.isNull() ? path.content : null;
        if (enabled() && single === true && p && p === last) { if (logs++ < 3) hlog("same movie again (" + p + ") - kept playing, no switch"); return; }
        last = p;
        return this.method("SwitchMovie", 3).invoke(path, sprite, cb);
      };
      hlog("ready (on=" + enabled() + ")");
    } catch (e) { hlog("NOT installed: " + e); }
  });
})();
