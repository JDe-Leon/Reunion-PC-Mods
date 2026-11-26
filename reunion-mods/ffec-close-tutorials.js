// ---- ffec-tutorialskip (10-04, tester: tutorial pop-ups like "Force Gauge: Eclipse" need an option): the game's picture
// tutorials (ImageTutorialModalPresenter: picture + text + Next/OK, one or more pages) close by themselves. Help opened
// with a screen's "?" button uses the same window (_isHelp = true) and is left alone: the player asked for it.
// ImageTutorialModalPresenter.ModalWillOpen (RVA 0x17967D0) onLeave: a few hundred ms later, on the main thread, the
// view's _okButton (last page) or _nextButton (other pages) is pressed the way the Enter key presses it:
// SingleTapButton.<RegisterSteamKey>b__233_0 (GA+0xD9BF50, the same press core uses for movie skip buttons). Repeated
// until the window reports IsClosed, bounded. Any server. Only with "tutorialskip": true in ffec-features.json (the
// launcher's General option). Logged to ffec-gadget.log as [close-tutorials].
(function () {
  // game methods by name, not per-build addresses: cls is "Namespace.Class" or "Namespace.Class/Nested"; types only for overloads
  function gameFn(I, cls, name, types) {
    var path = cls.split("/"), k = null;
    I.domain.assemblies.some(function (a) { k = a.image.tryClass(path[0]); return !!k; });
    for (var i = 1; k && i < path.length; i++) { var nn = path[i]; k = k.nestedClasses.filter(function (c) { return c.name === nn; })[0] || null; }
    if (!k) throw new Error("no class " + cls);
    var ms = k.methods.filter(function (m) { return m.name === name && (!types || m.parameters.map(function (p) { return p.type.name; }).join(",") === types.join(",")); });
    if (ms.length !== 1) throw new Error(cls + "." + name + ": " + ms.length + " matches");
    return ms[0].virtualAddress;
  }
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function tlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [close-tutorials] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).tutorialskip === true; } catch (e) { return false; } }
  var FIRST_MS = 400, STEP_MS = 250, TRIES = 30, fails = 0, closed = 0;
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { tlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var press = new NativeFunction(gameFn(I, "Command.UI.SingleTapButton", "<RegisterSteamKey>b__233_0"), "void", ["pointer", "pointer", "pointer"]);
        var active = function (b) { try { return !!b.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke(); } catch (e) { return false; } };
        var step = function (p, n, pages) {
          setTimeout(function () {
            I.perform(function () {
              try {
                if (p.method("get_IsClosed").invoke()) { closed++; if (closed <= 5) tlog("closed by itself (" + pages + " press" + (pages === 1 ? "" : "es") + ")"); return; }
                if (n >= TRIES) { tlog("still open after " + TRIES + " tries - left to the player"); return; }
                var v = p.field("_view").value;
                if (v.isNull()) return step(p, n + 1, pages);
                var ok = v.field("_okButton").value, nx = v.field("_nextButton").value;
                var b = (!ok.isNull() && active(ok)) ? ok : ((!nx.isNull() && active(nx)) ? nx : null);
                if (b) { press(b.handle, NULL, NULL); pages++; }
                step(p, n + 1, pages);
              } catch (e) { if (fails++ < 8) tlog("press failed: " + e); }
            }, "main");
          }, n === 0 ? FIRST_MS : STEP_MS);
        };
        Interceptor.attach(gameFn(I, "Command.OutGame.ImageTutorialModalPresenter", "ModalWillOpen"), {
          onEnter: function (a) { this.self = a[0]; },
          onLeave: function () {
            if (this.self.isNull() || !enabled()) return;
            try {
              var p = new I.Object(this.self);
              if (p.class.name !== "ImageTutorialModalPresenter") { if (fails++ < 3) tlog("arg is " + p.class.name); return; }
              if (p.field("_isHelp").value) return;
              step(p, 0, 0);
            } catch (e) { if (fails++ < 8) tlog("open hook failed: " + e); }
          }
        });
        tlog("ready");
      } catch (e) { tlog("NOT installed: " + e); }
    });
  }
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0xD9BF50  Command.UI.SingleTapButton.<RegisterSteamKey>b__233_0(InputAction+CallbackContext)
//   0x17967D0  Command.OutGame.ImageTutorialModalPresenter.ModalWillOpen()
