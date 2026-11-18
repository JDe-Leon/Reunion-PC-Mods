// ---- ffec-storyretry (10-04, tester: an option for the "You have been defeated. Retry?" box, story battles only, the
// player picks Retry or Quit). A story dungeon's GameOverAsync (DungeonTypeStoryBehaviour GA+0xF4FB00, CharacterStory
// GA+0xF2C940, EventStory GA+0xF30480; Another/Crisis/Score/Chocobo dungeons never arm it) arms the mod for 30 s; the
// next two-button SimpleModalPresenter set up (Setup / SetupWithSubDescription / SetupWithUpdateColor) is the Retry box,
// and its Retry (_positiveButton) or Quit (_negativeButton) is pressed the way Enter/Esc press them:
// SingleTapButton.<RegisterSteamKey>b__233_0 (GA+0xD9BF50), repeated until the box reports IsClosed, bounded.
// (v1 armed on ConfirmationRetryAsync, GA+0xF5BE20, which never fired in a lost story battle on 10-04.)
// "storyretry" in ffec-features.json: "retry" | "quit" | anything else = ask as usual. Logged as [story-retry].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function tlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [story-retry] " + s + "\n"); f.close(); } catch (e) {} }
  function choice() { try { var v = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).storyretry; return (v === "retry" || v === "quit") ? v : ""; } catch (e) { return ""; } }
  var ARM_MS = 30000, armedBy = "", FIRST_MS = 500, STEP_MS = 250, TRIES = 20, armedAt = 0, fails = 0;
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { tlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var ga = Process.getModuleByName("GameAssembly.dll");
        var press = new NativeFunction(ga.base.add(0xD9BF50), "void", ["pointer", "pointer", "pointer"]);
        var step = function (p, what, n) {
          setTimeout(function () {
            I.perform(function () {
              try {
                if (p.method("get_IsClosed").invoke()) { tlog("defeated in a story battle: " + what + " pressed"); return; }
                if (n >= TRIES) { tlog("box still open after " + TRIES + " tries - left to the player"); return; }
                var v = p.field("_simpleModalView").value;
                if (!v.isNull()) {
                  var b = v.field(what === "Retry" ? "_positiveButton" : "_negativeButton").value;
                  if (!b.isNull()) press(b.handle, NULL, NULL);
                }
                step(p, what, n + 1);
              } catch (e) { if (fails++ < 8) tlog("press failed: " + e); }
            }, "main");
          }, n === 0 ? FIRST_MS : STEP_MS);
        };
        // armed by a story dungeon's game over (main story, character story, event story); other dungeon types never arm
        [[0xF4FB00, "story"], [0xF2C940, "character story"], [0xF30480, "event story"]].forEach(function (h) {
          Interceptor.attach(ga.base.add(h[0]), { onEnter: function () { if (choice()) { armedAt = Date.now(); armedBy = h[1]; tlog(h[1] + " game over - armed"); } } });
        });
        // the box itself: the next two-button SimpleModalPresenter set up after that game over
        var onSetup = function (a) {
          if (!armedAt || Date.now() - armedAt > ARM_MS) return;
          var c = choice();
          if (!c) return;
          armedAt = 0;
          try {
            var p = new I.Object(a[0]);
            var d = ""; try { d = new I.String(a[2]).content || ""; } catch (e) {}
            tlog(armedBy + " battle lost (box: " + d.replace(/\s+/g, " ").substr(0, 60) + ") -> " + c);
            step(p, c === "retry" ? "Retry" : "Quit", 0);
          } catch (e) { if (fails++ < 8) tlog("box hook failed: " + e); }
        };
        Interceptor.attach(ga.base.add(0xCB9DE0), { onEnter: onSetup });   // Setup(title, description, positive, negative)
        Interceptor.attach(ga.base.add(0xCB98F0), { onEnter: onSetup });   // SetupWithSubDescription(title, description, sub, positive, negative)
        Interceptor.attach(ga.base.add(0xCB9B40), { onEnter: onSetup });   // SetupWithUpdateColor(title, description, positive, negative)
        tlog("ready");
      } catch (e) { tlog("NOT installed: " + e); }
    });
  }
  install();
})();
