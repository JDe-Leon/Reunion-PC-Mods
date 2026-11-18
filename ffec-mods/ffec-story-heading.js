// ffec-story-heading (Reunion 1.6.119): release of ffec-probe-storyhead. Loads when storyheading is true (Story tab box).
// ---- ffec-probe-storyhead (10-21, owner: the Story screen's heading shows the title you're on, e.g. "Crossover Stories",
// instead of "Story"). StorySelectScreenPresenter.get_HeaderTitle (RVA 0x19C60E0, used only by that class) returns text
// 202001 "Story"; ScreenBase.SetupHeaderTitle reads it once when the screen opens. onLeave swaps in the selected title's
// StoryTitleName (_selectStoryTitleInfo @0x180) when it is set, and logs whether it was. A probe: shipped to
// everyone, loaded only on a PC the server turned on (reunion_cmd.py diag <id> probe-storyhead). Logs [storyhead].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function clog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [storyhead] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).storyheading === true; } catch (e) { return false; } }
  if (!enabled()) { clog("off (ffec-features.json) - nothing installed"); return; }
  var I = globalThis.Il2Cpp;
  if (!I) { clog("NOT installed: no Il2Cpp bridge"); return; }
  var logs = 0, fails = 0;
  function call(o, names) {   // public getter or explicit interface implementation
    for (var i = 0; i < names.length; i++) { var m = o.class.tryMethod(names[i]); if (m) return m.bind(o).invoke(); }
    throw new Error("no " + names[0] + " on " + o.class.name);
  }
  I.perform(function () {
    try {
      var m = Process.getModuleByName("GameAssembly.dll");
      Interceptor.attach(m.base.add(0x19C60E0), {
        onEnter: function (a) { this.p = a[0]; },
        onLeave: function (ret) {
          if (this.p.isNull() || !enabled()) return;
          try {
            var p = new I.Object(this.p);
            if (p.class.name !== "StorySelectScreenPresenter") { if (fails++ < 3) clog("this is " + p.class.name); return; }
            var t = p.field("_selectStoryTitleInfo").value, nm = null, src = "";
            if (!t.isNull()) {
              var s = call(t, ["get_StoryTitleName", "Command.Work.IStoryTitleInfo.get_StoryTitleName"]);
              if (!s.isNull() && s.content) { nm = s.content; src = "selected title " + t.class.name; }
            }
            if (logs++ < 8) clog("heading read: selected title " + (t.isNull() ? "NOT SET yet" : "set") + (nm ? ", name \"" + nm + "\"" : ""));
            if (nm) ret.replace(I.string(nm).handle);
          } catch (e) { if (fails++ < 8) clog("failed: " + e); }
        }
      });
      clog("ready");
    } catch (e) { clog("NOT installed: " + e); }
  });
})();
