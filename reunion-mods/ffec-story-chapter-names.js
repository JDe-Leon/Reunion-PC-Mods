// ffec-story-chapter-names (Reunion 1.6.116; 10-21 list-only fix): release of ffec-probe-chapnames v4. Loads when chapternames is true (Story tab box).
// ---- ffec-probe-chapnames (10-21, owner: "a patch allowed, to rename the dropdowns instead of 'Chapter 1'"). On the
// Story screen, the chapter dropdown of every Story title shows "N  ◆  <chapter name>" (IStoryChapterInfo.StoryChapterName,
// set server side) instead of "Chapter N" (owner 10-21: "expand that to ALL the stories", "Ch. #: before", then "3 · Name" with a diamond and double spaces). Other
// dropdowns are left alone. How: the game builds one DropdownOptionModel per chapter in StorySelectScreenPresenter.SetupLowPriorityAsync,
// Label = text 202014 ("Chapter {0}") with the chapter's OrderNo. StorySelectScreenPresenter.OnDropdownOpen (RVA 0x19C3390)
// onEnter: each model whose label ends in a chapter OrderNo of the selected chapter's title gets "N  ◆  name", then DropdownPresenter.RefreshOption redraws. A probe: shipped to everyone, loaded only on a PC the server turned on (reunion_cmd.py diag <id> probe-chapnames),
// which writes "probe-chapnames": true into
// ffec-features.json. Logged to ffec-gadget.log as [chapnames].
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
  function clog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [chapnames] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).chapternames === true; } catch (e) { return false; } }
  if (!enabled()) { clog("off (ffec-features.json) - nothing installed"); return; }
  var SEP = "   <size=60%>\u25C6</size>   ", fails = 0, logs = 0;   // owner 10-21: smaller diamond (rich-text size tag), 3 spaces each side
  var I = globalThis.Il2Cpp;
  if (!I) { clog("NOT installed: no Il2Cpp bridge"); return; }
  function list(o) {   // List<T> -> [T]
    var out = [], n = o.method("get_Count").invoke();
    for (var i = 0; i < n; i++) out.push(o.method("get_Item", 1).invoke(i));
    return out;
  }
  I.perform(function () {
    try {
      Interceptor.attach(gameFn(I, "Command.OutGame.Story.StorySelectScreenPresenter", "OnDropdownOpen"), {
        onEnter: function (a) {
          if (a[0].isNull() || !enabled()) return;
          try {
            var p = new I.Object(a[0]);
            if (p.class.name !== "StorySelectScreenPresenter") { if (fails++ < 3) clog("arg is " + p.class.name); return; }
            var sel = p.field("_selectChapterInfo").value;
            if (sel.isNull()) return;
            var tid = Number(sel.method("get_StoryTitleId").invoke());
            var byOrder = {};
            list(p.field("_chapterInfos").value).forEach(function (c) {
              if (Number(c.method("get_StoryTitleId").invoke()) !== tid) return;
              var o = c.method("get_OrderNo").invoke(), nm = c.method("get_StoryChapterName").invoke();
              if (!nm.isNull() && nm.content) byOrder[o] = o + SEP + nm.content;
            });
            var n = 0;
            list(p.field("_dropdownModels").value).forEach(function (md) {
              var lab = md.method("get_Label").invoke(), s = lab.isNull() ? "" : lab.content, k = /(\d+)\s*$/.exec(s);
              if (!k || byOrder[Number(k[1])] === undefined) return;
              // 10-21 fix: OptionLabel, not Label. The list cells show OptionLabel when it is set; the closed box (_selectedText)
              // always shows Label, so it keeps the game's own "Chapter N" next to the big chapter name (Label overlapped it).
              var ol = md.method("get_OptionLabel").invoke(), want = byOrder[Number(k[1])];
              if (!ol.isNull() && ol.content === want) return;   // already set: leave it
              md.method("set_OptionLabel", 1).invoke(I.string(want)); n++;
            });
            if (n) { var dp = p.field("_dropdownPresenter").value; if (!dp.isNull()) dp.method("RefreshOption").invoke(); }
            if (logs++ < 5) clog("title " + tid + ": " + n + " labels renamed");
          } catch (e) { if (fails++ < 8) clog("rename failed: " + e); }
        }
      });
      clog("ready");
    } catch (e) { clog("NOT installed: " + e); }
  });
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x19C3390  Command.OutGame.Story.StorySelectScreenPresenter.OnDropdownOpen()  (same code as its <ScreenDidOpenSteam>b__105_0)
