// ---- ffec-cardprobe (10-05, read-only probe): the stage card layout on our quest screens, to shorten the cards safely.
// v3 ffec-rowheight shrank BattleList.GetCellSize; that function body is shared with other lists (the Gift Box rows
// collapsed onto each other), and a smaller cell only overlaps the card's fixed-size contents. Before moving anything,
// this logs ONE stage card's RectTransform tree (name, anchors, pivot, position, size; 4 levels) after its first
// RefreshView on a quest-screen category 10+, then stays quiet. Changes nothing. Logged as [log-cards].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log";
  try { if (JSON.parse(File.readAllText(GD + "\\ffec-features.json").replace(/^\uFEFF/, "")).cardprobe !== true) return; } catch (e) { return; }   // 10-12: off unless the server turns it on for this PC
  function plog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [log-cards] " + s + "\n"); f.close(); } catch (e) {} }
  var I = globalThis.Il2Cpp;
  if (!I) { plog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var img = I.domain.assembly("Assembly-CSharp").image;
      var cat = 0, done = 0;
      var scr = img.class("Command.OutGame.AreaBattle.AreaBattleScreenPresenter");
      Interceptor.attach(scr.method("ScreenWillOpen").virtualAddress, { onEnter: function (a) { try { cat = a[0].add(324).readS32(); } catch (e) { cat = 0; } } });
      Interceptor.attach(scr.method("ScreenWillClose").virtualAddress, { onEnter: function () { cat = 0; } });
      function v(t, m) { try { var x = t.method(m).invoke(); return "(" + x.field("x").value.toFixed(1) + "," + x.field("y").value.toFixed(1) + ")"; } catch (e) { return "?"; } }
      function nm(t) { try { return t.method("get_gameObject").invoke().method("get_name").invoke().content; } catch (e) { return "?"; } }
      function act(t) { try { return t.method("get_gameObject").invoke().method("get_activeSelf").invoke() ? "" : " [off]"; } catch (e) { return ""; } }
      function walk(t, depth, pre) {
        plog(pre + nm(t) + act(t) + " amin" + v(t, "get_anchorMin") + " amax" + v(t, "get_anchorMax") + " piv" + v(t, "get_pivot") + " pos" + v(t, "get_anchoredPosition") + " size" + v(t, "get_sizeDelta"));
        if (depth >= 4) return;
        var n = t.method("get_childCount").invoke();
        for (var i = 0; i < n; i++) walk(t.method("GetChild", 1).invoke(i), depth + 1, pre + "  ");
      }
      // v3: neither RefreshView nor ApplyModel/RefreshCell fired on the Critical Threats screen (23:51 log) - likely
      // inlined into the list. The list's own GetCell(scroller, dataIndex, cellIndex) returns the card: hook its return.
      var seen = 0;
      Interceptor.attach(img.class("Command.OutGame.BattleList").method("GetCell", 3).virtualAddress, {
        onLeave: function (ret) {
          if (seen++ < 3) plog("GetCell (category " + cat + ")");
          if (cat < 10 || done || ret.isNull()) return; done = 1;
          try { var c = new I.Object(ret); plog("category " + cat + ", card class " + c.class.name); walk(c.method("get_transform").invoke(), 0, ""); }
          catch (e) { plog("walk failed: " + e); }
        }
      });
      plog("ready");
    } catch (e) { plog("NOT installed: " + e); }
  });
})();
