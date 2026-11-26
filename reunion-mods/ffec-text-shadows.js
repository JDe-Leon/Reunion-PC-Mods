// ---- ffec-exshadow (10-03): a soft black drop shadow under text that sits on busy art, plus Menu clean-up.
//  * Exchange tiles: ShopGroupClusterPanel.CreateAndSetShopGroupButtonAsync (RVA 0xD36290; a[3] = the tile's ShopTopButton).
//  * Exchange / shop window (side tabs, header, items): ShopModalPresenter.ModalDidOpen (0x1B2ACE0) and ChangeContent (0x1B2A520).
//  * Menu window: GlobalMenuModalPresenter.ModalWillOpen (0x176B410): every label gets the shadow, the icons a UGUI Shadow,
//    and the Season Pass and Refund buttons are hidden (their grid closes up on its own).
// Text shadow = TextMeshPro underlay on each text's own material (fontMaterial): UNDERLAY_ON + _UnderlayColor black
// (these materials default it to WHITE) + offsets below. Game 4.0.0 RVAs (il2cpp dump). Our server only.
// Off with "exshadow": false in ffec-features.json. Logged to ffec-gadget.log as [text-shadows].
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
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [text-shadows] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).exshadow !== false; } catch (e) { on = true; }
    return on;
  }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  var ours = false, hostsAt = 0;
  function ourServer() {
    var t = Date.now(); if (t - hostsAt < 5000) return ours; hostsAt = t;
    try { ours = File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { ours = false; }
    return ours;
  }
  var SH = { _UnderlayOffsetX: 1.0, _UnderlayOffsetY: -1.0, _UnderlayDilate: 0.55, _UnderlaySoftness: 0.35 };   // 12:59 (tester 13:00: "so much better")
  var SHADOW_ALPHA = 1.0;
  var SH_LIGHT = { _UnderlayOffsetX: 0.6, _UnderlayOffsetY: -0.6, _UnderlayDilate: 0.3, _UnderlaySoftness: 0.4 };   // 13:28: shop window (tabs, Purchase All) a teeny bit lighter
  var LIGHT_ALPHA = 0.85;
  var HIDE_MENU = { 18: "Season Pass" };          // GlobalMenuButtonType; Refund has no type of its own, matched by its label
  var HIDE_LABELS = ["Season Pass", "Refund"];
  var fails = 0, logged = {}, shopLogs = 0;
  function once(k, s) { if (!logged[k]) { logged[k] = 1; slog(s); } }
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { slog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var tmpType = I.domain.assembly("Unity.TextMeshPro").image.class("TMPro.TextMeshProUGUI").type.object;
        var core = I.domain.assembly("UnityEngine.CoreModule").image;
        slog("install: TMP type ok");
        // 13:12: v7 scanned every assembly for TintButton here and the script thread never came back (no log at all after
        // start-up); the UI types are now looked up lazily, inside the menu hook, and TintButton comes from a live button.
        var imgType = null, shadowType = null, tintType = null;
        function uiTypes() { if (imgType) return; var ui = I.domain.assembly("UnityEngine.UI").image; imgType = ui.class("UnityEngine.UI.Image").type.object; shadowType = ui.class("UnityEngine.UI.Shadow").type.object; }
        var skipped = 0;
        // 10-03 16:30 perf (stack sampler: shop/exchange tab changes froze ~0.5 s each, all inside this block): every
        // il2cpp call below now goes through cached Method handles (no per-call name/overload lookup), each shared
        // material's styled/crisp decision is computed once, and a text whose current material is the instance we
        // already wrote is skipped. A text Square re-styles (shared material reset) no longer matches and is redone.
        var MC = {}, sCache = {}, cCache = {}, mine = {}, nMine = 0;
        function look(o, name, sig) {
          var k = o.class.handle + "|" + name + "|" + sig, mm = MC[k];
          if (mm === undefined) {
            var b = typeof sig === "number" ? o.method(name, sig) : o.method(name, sig.split(",").length).overload.apply(null, sig.split(","));
            mm = MC[k] = new I.Method(b.handle);
          }
          return mm;
        }
        function inv(o, name, sig) { var mm = look(o, name, sig), a = [o.handle]; for (var i = 3; i < arguments.length; i++) a.push(arguments[i]); return mm.invokeRaw.apply(mm, a); }
        function kwOn(mt, k) { try { return !!inv(mt, "IsKeywordEnabled", "System.String", I.string(k)); } catch (e) { return false; } }
        function fget(mt, k) { try { return inv(mt, "GetFloat", "System.String", I.string(k)); } catch (e) { return null; } }
        function fset(mt, k, x) { inv(mt, "SetFloat", "System.String,System.Single", I.string(k), x); }
        function cset(mt, k, c) { inv(mt, "SetColor", "System.String,UnityEngine.Color", I.string(k), c); }
        function remember(txt, mat) { if (++nMine > 20000) { mine = {}; nMine = 0; } mine[txt.handle] = mat.handle.toString(); }
        function styled(sm, light) {       // 14:00 / 14:03: Square-styled text (outline, or underlay/glow in the shop window) is left alone
          var key = sm.handle + "|" + light, r = sCache[key];
          if (r !== undefined) return r;
          r = false;
          try {
            var kw = ["OUTLINE_ON"].concat(light ? ["UNDERLAY_ON", "UNDERLAY_INNER", "GLOW_ON"] : []);
            for (var i = 0; i < kw.length && !r; i++) if (kwOn(sm, kw[i])) r = true;
            if (!r) { var ow = fget(sm, "_OutlineWidth"); r = ow !== null && ow > 0.05; }
          } catch (e) { r = false; }
          return sCache[key] = r;
        }
        // 14:12 / 18:40: Square-styled shop text keeps its effect, tightened. Values come from the SHARED (original) material,
        // written to the text's own instance; the plan per shared material is computed once.
        var CRISP = { _UnderlaySoftness: 0.12, _UnderlayDilate: 0.25, _GlowOuter: 0.35, _GlowPower: 0.5 };   // caps / factors
        var CRISP_OFF = 0.5, CRISP_ALPHA = 0.55, CRISP_SHARP = 0.3;
        var crisped = 0;
        function crispPlan(sm) {
          var key = sm.handle.toString(), p = cCache[key];
          if (p !== undefined) return p;
          var u = kwOn(sm, "UNDERLAY_ON") || kwOn(sm, "UNDERLAY_INNER"), g = kwOn(sm, "GLOW_ON");
          var v = { us: fget(sm, "_UnderlaySoftness"), ud: fget(sm, "_UnderlayDilate"), go: fget(sm, "_GlowOuter"), gp: fget(sm, "_GlowPower") };
          once("crisp", "crispen first: underlay=" + u + " soft=" + v.us + " dilate=" + v.ud + " glow=" + g + " outer=" + v.go + " power=" + v.gp);
          p = null;
          if (u || g) {
            p = { f: [], c: null };
            if (u) {
              if (v.us !== null) p.f.push(["_UnderlaySoftness", Math.min(v.us, CRISP._UnderlaySoftness)]);
              if (v.ud !== null) p.f.push(["_UnderlayDilate", Math.min(v.ud, CRISP._UnderlayDilate)]);
              var ox = fget(sm, "_UnderlayOffsetX"), oy = fget(sm, "_UnderlayOffsetY");
              if (ox !== null) p.f.push(["_UnderlayOffsetX", ox * CRISP_OFF]); if (oy !== null) p.f.push(["_UnderlayOffsetY", oy * CRISP_OFF]);
              try { var c = inv(sm, "GetColor", "System.String", I.string("_UnderlayColor")); c.field("a").value = Math.min(c.field("a").value, CRISP_ALPHA); p.c = c; }
              catch (e) { if (fails++ < 8) slog("crispen color: " + e); }
              var sp = fget(sm, "_Sharpness"); if (sp !== null) p.f.push(["_Sharpness", Math.max(sp, CRISP_SHARP)]);
            }
            if (g) { if (v.go !== null) p.f.push(["_GlowOuter", v.go * CRISP._GlowOuter]); if (v.gp !== null) p.f.push(["_GlowPower", v.gp * CRISP._GlowPower]); }
          }
          return cCache[key] = p;
        }
        function crispen(txt, sm) {
          if (mine[txt.handle] === sm.handle.toString()) return;          // already crisped, Square has not re-styled it
          var p = crispPlan(sm); if (!p) return;
          var mat = inv(txt, "get_fontMaterial", 0);
          for (var i = 0; i < p.f.length; i++) fset(mat, p.f[i][0], p.f[i][1]);
          if (p.c) { try { cset(mat, "_UnderlayColor", p.c); } catch (e) { if (fails++ < 8) slog("crispen color: " + e); } }
          remember(txt, mat); crisped++;
        }
        var black = {};
        function shadeText(txt, light) {
          var sm = inv(txt, "get_fontSharedMaterial", 0);
          if (sm === null || sm.isNull()) return;
          if (mine[txt.handle] === sm.handle.toString()) return;          // still wearing the material we wrote
          if (styled(sm, light)) { skipped++; if (light) { try { crispen(txt, sm); } catch (e) { if (fails++ < 8) slog("crispen: " + e); } } return; }
          var P = light ? SH_LIGHT : SH, A = light ? LIGHT_ALPHA : SHADOW_ALPHA;
          var mat = inv(txt, "get_fontMaterial", 0);
          inv(mat, "EnableKeyword", "System.String", I.string("UNDERLAY_ON"));
          if (!black[A]) { var col = core.class("UnityEngine.Color").method("get_black").invoke(); col.field("a").value = A; black[A] = col; }
          cset(mat, "_UnderlayColor", black[A]);
          Object.keys(P).forEach(function (k) { fset(mat, k, P[k]); });
          remember(txt, mat);
        }
        // 13:29: the shop Exchange button is no longer skipped; it gets the lighter shop-window shadow like the rest
        function shadeUnder(comp, what, skip) {      // every text under a component/GameObject (inactive ones too)
          var arr = comp.method("GetComponentsInChildren", 2).invoke(tmpType, true), n = 0;
          for (var i = 0; i < arr.length; i++) { try {
            var tx = arr.get(i);
            shadeText(tx, skip); n++; } catch (e) { if (fails++ < 8) slog(what + " text: " + e); } }
          return n;
        }
        function label(comp) { try { var t = comp.method("GetComponentInChildren", 2).invoke(tmpType, true); return t.isNull() ? "" : String(t.method("get_text").invoke().content || ""); } catch (e) { return ""; } }
        function iconShadows(btn) {             // UGUI Shadow on the button's icon image(s): images named *icon*
          uiTypes();
          var imgs = btn.method("GetComponentsInChildren", 2).invoke(imgType, true), names = [];
          for (var i = 0; i < imgs.length; i++) {
            var im = imgs.get(i), go = im.method("get_gameObject").invoke(), nm = String(go.method("get_name").invoke().content || "");
            names.push(nm);
            if (!/icon/i.test(nm)) continue;
            if (!go.method("GetComponent", 1).invoke(shadowType).isNull()) continue;
            var sh = go.method("AddComponent", 1).invoke(shadowType);
            var c = core.class("UnityEngine.Color").method("get_black").invoke(); c.field("a").value = 1.0;
            sh.method("set_effectColor").invoke(c);
            var v = core.class("UnityEngine.Vector2").method("get_one").invoke(); v.field("x").value = 5; v.field("y").value = -5;   // 13:16: 2.5 too weak to see
            sh.method("set_effectDistance").invoke(v);
          }
          return names;
        }
        // Exchange tiles
        Interceptor.attach(gameFn(I, "Command.UI.ShopGroupClusterPanel", "CreateAndSetShopGroupButtonAsync"), {
          onEnter: function (a) { this.btn = a[3]; },
          onLeave: function () {
            if (!enabled() || !ourServer() || this.btn.isNull()) return;
            try {
              var btn = new I.Object(this.btn);
              if (btn.class.name !== "ShopTopButton") { if (fails++ < 5) slog("arg is " + btn.class.name + ", not ShopTopButton"); return; }
              var n = shadeUnder(btn, "tile"); once("tile", "exchange tiles shadowed (" + n + " texts on the first)");
            } catch (e) { if (fails++ < 8) slog("tile failed: " + e); }
          }
        });
        // 14:20: product cards (Memory Pack titles etc.) are filled later by ShopProductCellBase.ApplyModel (RVA 0x1B5AB00,
        // every cell, also on scroll reuse); the window hooks never saw them. Their Square-styled texts get tightened here.
        Interceptor.attach(gameFn(I, "Command.OutGame.Shop.ShopProductCellBase", "ApplyModel"), {
          onEnter: function (a) { this.self = a[0]; },
          onLeave: function () {
            if (!enabled() || !ourServer() || this.self.isNull()) return;
            try { var n = shadeUnder(new I.Object(this.self), "product cell", true); once("cell", "product cells: " + n + " texts on the first, " + crisped + " tightened so far"); }
            catch (e) { if (fails++ < 8) slog("product cell failed: " + e); }
          }
        });
        // 18:50: Square's TextMeshProTextStyle re-applies the style's shared material when a card is enabled
        // (OnEnable -> ApplyStyle -> static ApplyTextStyle(style, fontSizeType, defaultFont, text), RVA 0xCE30F0), after our
        // window hooks ran. Crispen the shop product texts right after that. 10-03 16:30 perf: this fires for every styled
        // text in the game, so whether a text sits under a shop_product is worked out once per text and remembered.
        var styleLogs = 0, prod = {}, nProd = 0;
        Interceptor.attach(gameFn(I, "Command.UI.TextMeshProTextStyle", "ApplyTextStyle"), {
          onEnter: function (a) { this.t = a[3]; },
          onLeave: function () {
            if (this.t.isNull() || !enabled() || !ourServer()) return;
            try {
              var key = this.t.toString(), hit = prod[key], tx = new I.Object(this.t);
              if (hit === undefined) {
                hit = false;
                var tr = inv(tx, "get_transform", 0);
                for (var k = 0; k < 6 && !tr.isNull(); k++, tr = inv(tr, "get_parent", 0)) if (String(inv(tr, "get_name", 0).content).indexOf("shop_product") >= 0) { hit = true; break; }
                if (++nProd > 50000) { prod = {}; nProd = 0; }
                prod[key] = hit;
              }
              if (!hit) return;
              var sm = inv(tx, "get_fontSharedMaterial", 0);
              crispen(tx, sm);
              if (styleLogs++ < 6) slog("style applied \"" + String(inv(tx, "get_text", 0).content || "").replace(/\n/g, " ").slice(0, 30) + "\" -> mat=" + String(inv(sm, "get_name", 0).content));
            } catch (e) { if (fails++ < 8) slog("style hook: " + e); }
          }
        });
        // Exchange / shop window
        var shopHook = function (what) { return {
          onEnter: function (a) { this.self = a[0]; },
          onLeave: function () {
            if (!enabled() || !ourServer()) return;
            try { var n = shadeUnder(new I.Object(this.self), what, true); if (shopLogs++ < 30) slog(what + ": " + n + " texts seen, " + skipped + " already-outlined skipped (" + crisped + " tightened) so far"); }
            catch (e) { if (fails++ < 8) slog(what + " failed: " + e); }
          } }; };
        Interceptor.attach(gameFn(I, "Command.OutGame.Shop.ShopModalPresenter", "ModalDidOpen"), shopHook("shop window"));
        Interceptor.attach(gameFn(I, "Command.OutGame.Shop.ShopModalPresenter", "ChangeContent"), shopHook("shop tab change"));
        Interceptor.attach(gameFn(I, "Command.OutGame.Shop.ShopModalPresenter", "SetEvent"), shopHook("shop SetEvent"));     // 13:16: exchange side tabs were missed
        Interceptor.attach(gameFn(I, "Command.OutGame.Shop.ShopModalPresenter", "SetupSingleContentOnce"), shopHook("shop content setup"));
        // Menu window
        Interceptor.attach(gameFn(I, "Command.OutGame.GlobalMenuModalPresenter", "ModalWillOpen"), {
          onEnter: function (a) { this.self = a[0]; },
          onLeave: function () {
            if (!enabled() || !ourServer()) return;
            try {
              var pres = new I.Object(this.self), view = pres.field("_view").value;
              var infos = view.field("_buttonInfos").value, hidden = [], seen = [];
              for (var i = 0; i < infos.length; i++) {
                var info = infos.get(i); if (info.isNull()) continue;
                var btn = info.field("button").value; if (btn.isNull()) continue;
                if (!tintType) tintType = btn.class.type.object;
                var ty = info.field("globalMenuButtonType").value, lb = label(btn);
                seen.push(ty + ":" + lb);
                if (HIDE_MENU[ty] || HIDE_LABELS.indexOf(lb.trim()) >= 0) { btn.method("get_gameObject").invoke().method("SetActive", 1).invoke(false); hidden.push(lb || ty); continue; }
                try { var names = iconShadows(btn); once("icons", "first menu button images: " + names.join(", ")); } catch (e) { if (fails++ < 8) slog("icons: " + e); }
              }
              if (hidden.length < HIDE_LABELS.length && tintType) {        // a label not in _buttonInfos: hide its button by text
                var arr = view.method("GetComponentsInChildren", 2).invoke(tmpType, true);
                for (var j = 0; j < arr.length; j++) {
                  var t = arr.get(j), s = String(t.method("get_text").invoke().content || "").trim();
                  if (HIDE_LABELS.indexOf(s) < 0 || hidden.indexOf(s) >= 0) continue;
                  var b = t.method("GetComponentInParent", 1).invoke(tintType);
                  if (!b.isNull()) { b.method("get_gameObject").invoke().method("SetActive", 1).invoke(false); hidden.push(s + " (by text)"); }
                }
              }
              var n = shadeUnder(view, "menu");
              once("menu", "menu: " + n + " texts shadowed, hidden " + JSON.stringify(hidden) + ", buttons " + seen.join(" | "));
            } catch (e) { if (fails++ < 8) slog("menu failed: " + e); }
          }
        });
        slog("ready (on=" + enabled() + ", our server=" + ourServer() + ")");
      } catch (e) { slog("NOT installed: " + e); }
    });
  }
  // 10-03 14:00: started like gcskip (Il2Cpp.perform at script load). It used to call perform from the GameAssembly.dll
  // module-observer callback, the only block that did; 2 of ~10 launches since then (17:07, 17:46 UTC) never reached
  // "perform: il2cpp ready" and the whole il2cpp side of the mod (solocards, LB skip, shadows, gcskip) stayed off.
  // DO NOT put the observer start back: modder_checks.py (run by modder_publish.py) refuses a release that does.
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0xD36290  Command.UI.ShopGroupClusterPanel.CreateAndSetShopGroupButtonAsync(CancellationToken, ShopTopButton, IShopGroupInfo)
//   0x1B5AB00  Command.OutGame.Shop.ShopProductCellBase.ApplyModel(ShopProductCellModelBase)
//   0xCE30F0  Command.UI.TextMeshProTextStyle.ApplyTextStyle(TextMeshProTextStyleConfigStyle, TextMeshProFontSizeType, TMP_FontAsset, TMP_Text)
//   0x1B2ACE0  Command.OutGame.Shop.ShopModalPresenter.ModalDidOpen()
//   0x1B2A520  Command.OutGame.Shop.ShopModalPresenter.ChangeContent(Int64)
//   0x1B2B080  Command.OutGame.Shop.ShopModalPresenter.SetEvent()
//   0x1B2B640  Command.OutGame.Shop.ShopModalPresenter.SetupSingleContentOnce(ShopSingleContent, IShopInfo)
//   0x176B410  Command.OutGame.GlobalMenuModalPresenter.ModalWillOpen()
