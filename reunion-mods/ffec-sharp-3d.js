// ---- ffec-gfxboost (10-04, tester: hair "is trash" on Ultra). gfxprobe measured Ultra as: 1366x768 window, URP
// renderScale 1, MSAA off, Main Camera FXAA (aa=1). The dithered hair edges need more pixels, so this draws the 3D scene at
// "renderscale" x the window size (default 2.0 = 4x the pixels, URP's maximum; the result is scaled down to the window) and
// switches every camera from FXAA to SMAA High. UI is not affected (it is drawn after, at window size).
// Applied after QualitySettingsManager.SetQualityLevel (RVA 0xE43620) and at each battle start
// (CharacterStatusPresenter.Setup, RVA 0x1382010), game thread only. "renderscale" 1..2 in ffec-features.json. OPT-IN (tester:
// checkbox): on only with "gfxboost": true (launcher Graphics > "Sharper 3D graphics"); switched off -> Square's values
// back on the next quality change / battle. Logged as [sharp-3d].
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
  function blog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [sharp-3d] " + s + "\n"); f.close(); } catch (e) {} }
  var on = false, scale = 2, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { var j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); on = j.gfxboost === true; var r = parseFloat(j.renderscale); scale = (r >= 1 && r <= 2) ? r : 2; } catch (e) { on = false; scale = 2; }
    return on;
  }
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { blog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var core = I.domain.assembly("UnityEngine.CoreModule").image;
        var urp = I.domain.assembly("Unity.RenderPipelines.Universal.Runtime").image;
        var GS = core.class("UnityEngine.Rendering.GraphicsSettings"), CAM = core.class("UnityEngine.Camera");
        var UACD = urp.class("UnityEngine.Rendering.Universal.UniversalAdditionalCameraData").type.object;
        function ev(x) { try { if (x !== null && typeof x === "object" && typeof x.field === "function") return x.field("value__").value; } catch (e) {} return x; }
        var orig = {}, logs = 0, fails = 0;     // Square's renderScale per URP asset name, to restore when switched off
        var touched = false, ours = {};         // cameras we moved FXAA -> SMAA (only those go back when switched off)
        function apply(why) {
          var want = enabled(), out = [];
          if (!want && !touched) return;        // off and never on this session: leave Square's settings alone
          if (want) touched = true;
          var rp = GS.method("get_currentRenderPipeline").invoke();
          if (!rp.isNull()) {
            var n = String(rp.method("get_name").invoke().content), cur = rp.method("get_renderScale").invoke();
            if (!(n in orig)) orig[n] = cur;
            var target = want ? scale : orig[n];
            if (Math.abs(cur - target) > 0.001) rp.method("set_renderScale").invoke(target);
            out.push(n + " renderScale " + cur + " -> " + rp.method("get_renderScale").invoke());
          }
          var arr = CAM.method("get_allCameras").invoke();
          for (var i = 0; i < arr.length; i++) {
            var c = arr.get(i), d = c.method("GetComponent", 1).invoke(UACD); if (d.isNull()) continue;
            var a = ev(d.method("get_antialiasing").invoke());
            var k = d.handle.toString();
            if (want && a === 1) { d.method("set_antialiasing").invoke(2); d.method("set_antialiasingQuality").invoke(2); ours[k] = 1; }
            if (!want && a === 2 && ours[k]) { d.method("set_antialiasing").invoke(1); delete ours[k]; }
            out.push(String(c.method("get_name").invoke().content) + " aa " + a + " -> " + ev(d.method("get_antialiasing").invoke()) + "/" + ev(d.method("get_antialiasingQuality").invoke()));
          }
          if (logs++ < 12) blog(why + " (" + (want ? "on, x" + scale : "off") + "): " + out.join(", "));
        }
        function hook(addr, why) {
          Interceptor.attach(addr, { onLeave: function () { try { apply(why); } catch (e) { if (fails++ < 8) blog(why + " failed: " + e); } } });
        }
        hook(gameFn(I, "Command.QualitySettingsManager", "SetQualityLevel", ["Command.QualitySettingsManager.Level"]), "quality level set");
        hook(gameFn(I, "Command.Battle.CharacterStatusPresenter", "Setup"), "battle start");
        blog("ready");
      } catch (e) { blog("NOT installed: " + e); }
    });
  }
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0xE43620  Command.QualitySettingsManager.SetQualityLevel(QualitySettingsManager+Level)
//   0x1382010  Command.Battle.CharacterStatusPresenter.Setup(ICharacter, RectTransform)
