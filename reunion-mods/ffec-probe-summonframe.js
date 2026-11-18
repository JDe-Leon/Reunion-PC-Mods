// ---- ffec-probe-summonframe (10-15, owner: Neo Bahamut's tile in Summon Stream > Switch Summon has no frame and is drawn
// bigger than the others; Bahamut's has one. Its icon bundles match Bahamut's in every field (only the pixels differ),
// m_summon has its row, and the player's summon / Pact rows look like Bahamut's.) Read-only: logs how each Switch Summon
// tile is built so Neo's can be compared with a framed one. v2: every 2 s the open Command.UI.SummonThumbnail objects are
// found (Object.FindObjectsOfType); each new set (up to 3) has every tile's child tree written to ffec-gadget.log as
// [summonframe]: each object's name, active/inactive, size and position, its components, and every Image's sprite and
// enabled flag. Every read is guarded on its own (v1 hooked SetupAsync and died on a bad read). Writes nothing into the
// game. A probe: loaded only on PCs turned on with reunion_cmd.py diag <steamid> probe-summonframe.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log";
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [summonframe] " + s + "\n"); f.close(); } catch (e) {} }
  var I = globalThis.Il2Cpp;
  if (!I) { slog("NOT installed: no Il2Cpp bridge"); return; }
  var fails = 0, rounds = 0, lastSig = "", MAXR = 3, MAXD = 7;
  I.perform(function () {
    try {
      var cs = I.domain.assembly("Assembly-CSharp").image, core = I.domain.assembly("UnityEngine.CoreModule").image;
      var GO = core.class("UnityEngine.GameObject"), CO = core.class("UnityEngine.Component"), OB = core.class("UnityEngine.Object");
      var CompType = CO.type.object;
      var getComps = GO.methods.filter(function (x) { return x.name === "GetComponents" && x.parameterCount === 1 && !x.isGeneric && x.parameters[0].type.name === "System.Type"; })[0];
      var findAll = OB.methods.filter(function (x) { return x.name === "FindObjectsOfType" && x.parameterCount === 1 && !x.isGeneric && x.parameters[0].type.name === "System.Type"; })[0];
      if (!getComps || !findAll) { slog("NOT installed: GetComponents(Type) " + !!getComps + ", FindObjectsOfType(Type) " + !!findAll); return; }
      var THType = cs.class("Command.UI.SummonThumbnail").type.object;
      function g(fn, dflt) { try { return fn(); } catch (e) { return dflt === undefined ? "?" : dflt; } }
      function v2(v) { return Math.round(v.field("x").value) + "x" + Math.round(v.field("y").value); }
      function nm(o) { var s = o.method("get_name").invoke(); return (s && !s.isNull()) ? s.content : "null"; }
      function has(c, m) { for (var k = c.class; k; k = k.parent) { if (k.methods.some(function (x) { return x.name === m && x.parameterCount === 0; })) return true; } return false; }
      function dump(t, depth, out) {
        var go = g(function () { return t.method("get_gameObject").invoke(); }, null);
        if (!go) { out.push("(node unreadable)"); return; }
        var line = "";
        for (var k = 0; k < depth; k++) line += "  ";
        line += g(function () { return nm(go); }) + (g(function () { return go.method("get_activeSelf").invoke(); }, true) ? "" : " [OFF]");
        line += " size " + g(function () { return v2(t.method("get_sizeDelta").invoke()); }) +
                " pos " + g(function () { return v2(t.method("get_anchoredPosition").invoke()); }) +
                " amin " + g(function () { return v2(t.method("get_anchorMin").invoke()); }) +
                " amax " + g(function () { return v2(t.method("get_anchorMax").invoke()); }) +
                " scale " + g(function () { var s = t.method("get_localScale").invoke(); return s.field("x").value.toFixed(2) + "," + s.field("y").value.toFixed(2); });
        var cl = [];
        var arr = g(function () { return getComps.bind(go).invoke(CompType); }, null);
        var n = arr ? g(function () { return arr.length; }, 0) : 0;
        for (var i = 0; i < n; i++) {
          var c = g(function () { return arr.get(i); }, null); if (!c || c.isNull()) continue;
          var cn = g(function () { return c.class.name; });
          if (cn === "RectTransform" || cn === "Transform" || cn === "CanvasRenderer") continue;
          var d = cn;
          if (has(c, "get_enabled") && g(function () { return !c.method("get_enabled").invoke(); }, false)) d += "(disabled)";
          if (has(c, "get_sprite")) d += "{sprite " + g(function () { var sp = c.method("get_sprite").invoke(); return (sp === null || sp.isNull()) ? "none" : nm(sp); }) + "}";
          if (has(c, "get_alpha")) d += "{alpha " + g(function () { return c.method("get_alpha").invoke().toFixed(2); }) + "}";
          cl.push(d);
        }
        out.push(line + (cl.length ? "  <" + cl.join(", ") + ">" : ""));
        if (depth >= MAXD) return;
        var cc = g(function () { return t.method("get_childCount").invoke(); }, 0);
        for (var j = 0; j < cc; j++) {
          var ch = g(function () { return t.method("GetChild").invoke(j); }, null);
          if (ch) dump(ch, depth + 1, out); else out.push("(child " + j + " unreadable)");
        }
      }
      function one(th) {
        var out = [];
        var tr = g(function () { return th.method("get_transform").invoke(); }, null);
        if (tr) dump(tr, 0, out); else out.push("(no transform)");
        var key = out.join("|").match(/img_thumb_su\d+_\d+/); key = key ? key[0] : "no-icon";
        slog("tile " + key + " (" + out.length + " lines)");
        for (var i = 0; i < out.length; i++) slog("  " + out[i]);
      }
      setInterval(function () {
        if (rounds >= MAXR) return;
        I.perform(function () {
          try {
            var arr = findAll.invoke(THType); var n = arr.length; if (!n) return;
            var hs = []; for (var i = 0; i < n; i++) hs.push(arr.get(i).handle.toString());
            var sig = hs.sort().join(","); if (sig === lastSig) return; lastSig = sig; rounds++;
            slog("round " + rounds + ": " + n + " SummonThumbnail objects");
            for (var j = 0; j < n; j++) { try { one(arr.get(j)); } catch (e) { slog("tile failed: " + e); } }
          } catch (e) { if (fails++ < 5) slog("scan failed: " + e); }
        }, "main");
      }, 2000);
      slog("ready v2 (scans for open tiles every 2 s)");
    } catch (e) { slog("NOT installed: " + e); }
  });
})();
