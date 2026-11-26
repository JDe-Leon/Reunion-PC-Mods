// ffec-story-heading (Reunion 1.6.119): release of ffec-probe-storyhead. Loads when storyheading is true (Story tab box).
// ---- ffec-probe-storyhead (10-21, owner: the Story screen's heading shows the title you're on, e.g. "Crossover Stories",
// instead of "Story"). StorySelectScreenPresenter.get_HeaderTitle (RVA 0x19C60E0, used only by that class) returns text
// 202001 "Story"; ScreenBase.SetupHeaderTitle reads it once when the screen opens. onLeave swaps in the selected title's
// StoryTitleName (_selectStoryTitleInfo @0x180) when it is set, and logs whether it was. A probe: shipped to
// everyone, loaded only on a PC the server turned on (reunion_cmd.py diag <id> probe-storyhead). Logs [storyhead].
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
      Interceptor.attach(gameFn(I, "Command.OutGame.Story.StorySelectScreenPresenter", "get_HeaderTitle"), {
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
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x19C60E0  Command.OutGame.Story.StorySelectScreenPresenter.get_HeaderTitle()
