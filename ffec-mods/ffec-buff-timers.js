// ---- ffec-buff-timers (Reawakened-P, 10-20): a countdown on each buff/debuff/status icon for its last 9 seconds.
// The game's icon is Command.Battle.StatusEffectIcon: _restTime (float s; 9999 for effects that don't run out) is what
// its Update() counts down, and it blinks below _animationRestTime (5 s). The icons have no text of their own, so each
// gets a copy of a TextMeshPro text the battle UI already has (its font and outline), named "ffec-timer", centred on
// it, in its own CanvasGroup that ignores the icon's blink. The digits are floor(_restTime): 9 at 9.x s ... 0 in the
// last second; nothing at 10 s and more.
// The icons are collected where the game lays out an icon row (CharacterStatusEffectIconPresenter.UpdateIconsActive /
// Setup: its _activeIconInfos), for the party and the enemies alike; every 200 ms each one's digit is refreshed, and
// only written when it changes. OFF unless "bufftimers": true in ffec-features.json (read every second).
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function ilog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [buff-timers] " + s + "\n"); f.close(); } catch (e) {} }
  var on = false, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).bufftimers === true; } catch (e) { on = false; }
    return on;
  }
  var SHOW_BELOW = 10, TICK_MS = 200, NAME = "ffec-timer";
  // 10-20 (tester): light yellow digits on everything (green on buffs was harder to read); the stroke tells buffs
  // from debuffs / ailments (ActiveIconInfo.positive)
  var BUFF_RGB = [1, 1, 0.55], DEBUFF_RGB = [1, 1, 0.55];
  // 10-20 (tester): a dark blue / dark red stroke as the icons' stack arrows have, the digit at the icon's left edge
  // (TextAlignmentOptions.Left = 513), as large as before. TMP's outline eats into the face at this size (0.3 left
  // only the stroke), so the stroke is thinner and the face dilated, which puts the stroke outside the coloured digit.
  var BUFF_STROKE = [10, 45, 125], DEBUFF_STROKE = [125, 15, 25], STROKE_WIDTH = 0.15, FACE_DILATE = 0.25;
  var DIGIT_FONT = 20, DIGIT_NUDGE = [1, -2];
  // 10-20 (tester): at the icon's left edge, a little outside it. The alignment setting showed no effect (the digit
  // stayed centred), so the text's own box is placed instead: a narrow column on the icon's left edge (anchors
  // x 0..0, y 0..1), DIGIT_BOX wide, its centre DIGIT_X in from the edge - the digit centres in it.
  var DIGIT_BOX = 12, DIGIT_X = 3;
  var I = globalThis.Il2Cpp;
  if (!I) { ilog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var img = I.domain.assembly("Assembly-CSharp").image;
      var core = I.domain.assembly("UnityEngine.CoreModule").image;
      var P = img.class("Command.Battle.CharacterStatusEffectIconPresenter");
      var UOb = core.class("UnityEngine.Object");
      function findClass(name, first) {   // in the assemblies named first, else in any loaded one
        var found = null;
        first.some(function (a) { try { found = I.domain.assembly(a).image.tryClass(name); } catch (e) { found = null; } return !!found; });
        if (!found) I.domain.assemblies.some(function (a) { try { found = a.image.tryClass(name); } catch (e) { found = null; } return !!found; });
        return found;
      }
      var TMP = findClass("TMPro.TMP_Text", ["Unity.TextMeshPro"]);
      if (!TMP) throw new Error("no TMPro.TMP_Text class");
      var CG = findClass("UnityEngine.CanvasGroup", ["UnityEngine.UIModule"]);   // optional: else the digits blink with the icon
      if (!CG) ilog("no CanvasGroup class: the digits blink with the icon");
      var instantiate = UOb.method("Instantiate").overload("UnityEngine.Object", "UnityEngine.Transform");
      var icons = {};                 // icon handle -> {icon, text (TMP_Text), shown}
      var source = null, logs = 0, fails = 0, sourceLogs = 0;
      // 11-04 (tester's handoff): every Unity object kept between ticks is pinned with a GC handle, so the game cannot
      // free and reuse its memory while we hold it (an icon destroyed mid-fight stays a valid dead object and alive()
      // answers false); all let go at the fight's end, an icon's own pins when it is dropped.
      var pins = {}, pinCount = 0;
      function pin(o) {
        if (!o || o.isNull()) return o;
        var k = o.handle.toString();
        if (!pins[k]) { try { pins[k] = o.ref(false); } catch (e) { pins[k] = true; if (fails++ < 8) ilog("pin: " + e); } pinCount++; }
        return o;
      }
      function unpin(o) { if (!o) return; var k = o.handle.toString(), h = pins[k]; if (!h) return; delete pins[k]; pinCount--; if (h.free) { try { h.free(); } catch (e) {} } }
      function unpinAll() { Object.keys(pins).forEach(function (k) { var h = pins[k]; if (h && h.free) { try { h.free(); } catch (e) {} } }); var n = pinCount; pins = {}; pinCount = 0; return n; }
      function dropIcon(k) { var e = icons[k]; if (!e) return; delete icons[k]; unpin(e.icon); unpin(e.text); unpin(e.group); }
      // 11-04 (as Ed's 2.142.2, tester's handoff): the hot reads come straight from memory. Every object this mod keeps is
      // pinned (above), so its memory stays valid: "still there?" is Unity's own m_CachedPtr (0 once the game destroys
      // the object) and an icon's time left is its _restTime float - two memory reads instead of two bridge calls into
      // the game. If an offset can't be found, the old calls are used.
      var O_CACHED = -1, O_REST = -1;
      try { O_CACHED = UOb.field("m_CachedPtr").offset; } catch (e) { ilog("m_CachedPtr offset not found - alive() through op_Implicit: " + e); }
      function restOffset(icon) {
        if (O_REST >= 0) return O_REST;
        for (var c = icon.class; c && O_REST < 0; c = c.parent) { var f = c.tryField("_restTime"); if (f) O_REST = f.offset; }
        if (O_REST >= 0) ilog("fast path: _restTime at +0x" + O_REST.toString(16) + ", m_CachedPtr at +0x" + O_CACHED.toString(16));
        else { O_REST = -2; ilog("_restTime offset not found - time read through the bridge"); }
        return O_REST;
      }
      function alive(o) {
        if (!o || o.isNull()) return false;
        if (O_CACHED >= 0) { try { return !o.handle.add(O_CACHED).readPointer().isNull(); } catch (e) { return false; } }
        try { return !!UOb.method("op_Implicit", 1).invoke(o); } catch (e) { return false; }
      }
      function restOf(icon) { return O_REST >= 0 ? icon.handle.add(O_REST).readFloat() : icon.field("_restTime").value; }
      function nm(t) { try { return t.method("get_gameObject").invoke().method("get_name").invoke().content || ""; } catch (e) { return ""; } }
      function v2set(t, getter, setter, x, y) { var v = t.method(getter).invoke(); v.field("x").value = x; v.field("y").value = y; t.method(setter).invoke(v); }

      // a TextMeshPro text from the battle UI to copy: the first one under the presenter's own panel (names, HP...)
      function findSource(p) {
        if (alive(source)) return source;
        for (var t = p.method("get_transform").invoke(), d = 0; d < 6 && !t.isNull(); d++, t = t.method("get_parent").invoke()) {
          var found = t.method("GetComponentInChildren", 2).invoke(TMP.type.object, true);
          if (!found.isNull() && nm(found.method("get_transform").invoke()) !== NAME) {
            source = pin(found);
            if (sourceLogs++ < 3) ilog("text to copy: " + nm(found.method("get_transform").invoke()) + " (" + found.class.name + ") under " + nm(t));
            return source;
          }
        }
        return null;
      }

      function makeText(icon) {
        var src = source, it = icon.method("get_transform").invoke();
        var go = instantiate.invoke(src.method("get_gameObject").invoke(), it);
        go.method("set_name").invoke(I.string(NAME));
        var tr = go.method("get_transform").invoke();
        var text = go.method("GetComponent", 1).invoke(TMP.type.object);
        v2set(tr, "get_anchorMin", "set_anchorMin", 0, 0);       // a column on the icon's left edge
        v2set(tr, "get_anchorMax", "set_anchorMax", 0, 1);
        v2set(tr, "get_pivot", "set_pivot", 0.5, 0.5);
        v2set(tr, "get_sizeDelta", "set_sizeDelta", DIGIT_BOX, 0);
        v2set(tr, "get_anchoredPosition", "set_anchoredPosition", DIGIT_X, DIGIT_NUDGE[1]);
        var s = tr.method("get_localScale").invoke(); s.field("x").value = 1; s.field("y").value = 1; s.field("z").value = 1; tr.method("set_localScale").invoke(s);
        try { text.method("set_enableAutoSizing").invoke(false); } catch (e) {}
        try { text.method("set_fontSize").invoke(DIGIT_FONT); } catch (e) {}
        try { text.method("set_enableWordWrapping").invoke(false); } catch (e) {}
        try { text.method("set_alignment").invoke(514); } catch (e) { if (fails++ < 4) ilog("alignment: " + e); }   // Center (in its column)
        try { text.method("set_raycastTarget").invoke(false); } catch (e) {}
        if (CG) try {                                            // its own group: the icon's blink doesn't fade it
          var g = go.method("GetComponent", 1).invoke(CG.type.object);
          if (g.isNull()) g = go.method("AddComponent", 1).invoke(CG.type.object);
          g.method("set_ignoreParentGroups").invoke(true); g.method("set_alpha").invoke(1);
          g.method("set_blocksRaycasts").invoke(false); g.method("set_interactable").invoke(false);
        } catch (e) { if (fails++ < 4) ilog("canvas group: " + e); }
        text.method("set_text").invoke(I.string(""));
        go.method("SetActive", 1).invoke(true);
        return { text: text, group: (CG && g && !g.isNull()) ? g : null };
      }

      function setColour(text, positive) {
        var c = text.method("get_color").invoke(), rgb = positive ? BUFF_RGB : DEBUFF_RGB;
        c.field("r").value = rgb[0]; c.field("g").value = rgb[1]; c.field("b").value = rgb[2]; c.field("a").value = 1;
        text.method("set_color").invoke(c);
        try {                                                    // the stroke (its own material instance per text)
          var o = text.method("get_outlineColor").invoke(), st = positive ? BUFF_STROKE : DEBUFF_STROKE;
          o.field("r").value = st[0]; o.field("g").value = st[1]; o.field("b").value = st[2]; o.field("a").value = 255;
          text.method("set_outlineColor").invoke(o);
          text.method("set_outlineWidth").invoke(STROKE_WIDTH);
          var mat = text.method("get_fontMaterial").invoke();     // this text's own material instance
          mat.method("SetFloat").overload("System.String", "System.Single").invoke(I.string("_FaceDilate"), FACE_DILATE);
        } catch (e) { if (fails++ < 4) ilog("stroke: " + e); }
      }

      // 10-20 (tester): the digits ignore the icon's own CanvasGroup (its blink), so they also ignored the groups above
      // it that the game fades out to hide the battle UI (limit breaks, summons, cutscenes) and stayed on screen. So
      // each row's visibility is worked out from the CanvasGroups above its icons - their alphas multiplied, up to the
      // first that ignores its parents - and every digit in that row gets it as its own group's alpha.
      var rowGroups = {};             // row (icon parent) handle -> [CanvasGroup...] above it
      function groupsAbove(t) {
        var k = t.handle.toString(), have = rowGroups[k];
        if (have && have.every(alive)) return have;
        var out = [];
        for (var d = 0, x = t; d < 24 && !x.isNull(); d++, x = x.method("get_parent").invoke()) {
          var g = x.method("GetComponent", 1).invoke(CG.type.object);
          if (!g.isNull()) { out.push(pin(g)); if (g.method("get_ignoreParentGroups").invoke()) break; }
        }
        rowGroups[k] = out;
        return out;
      }
      // 11-04 (lag): each icon's row is looked up once (it was two Unity calls per icon per tick), and a row's visibility
      // - the groups' "alive?" test and their alphas - is worked out at most every VIS_MS (was every 200 ms tick)
      var VIS_MS = 500, rowVis = {};
      function visibility(e) {
        if (!CG) return 1;
        if (!e.row) { var row = e.icon.method("get_transform").invoke().method("get_parent").invoke(); if (row.isNull()) return 1; e.row = pin(row); e.rowKey = row.handle.toString(); }
        var now = Date.now(), v = rowVis[e.rowKey];
        if (!v || now - v.at >= VIS_MS) v = rowVis[e.rowKey] = { at: now, a: groupsAbove(e.row).reduce(function (a, g) { return a * g.method("get_alpha").invoke(); }, 1) };
        return v.a;
      }

      function track(p) {
        var list = p.field("_activeIconInfos").value; if (list.isNull()) return;
        for (var i = 0, n = list.method("get_Count").invoke(); i < n; i++) {
          var info = list.method("get_Item", 1).invoke(i), icon = info.field("statusIcon").value;
          if (icon.isNull()) continue;
          var k = icon.handle.toString();
          if (O_REST === -1) { try { restOffset(icon); } catch (e) { O_REST = -2; } }
          if (!icons[k]) icons[k] = { icon: pin(icon), text: null, group: null, shown: -2, alpha: -1, colour: null };
          try { icons[k].positive = !!info.field("positive").value; } catch (e) {}
        }
      }

      var pending = {};
      function readPending() {
        var keys = Object.keys(pending); if (!keys.length) return;
        var rows = pending; pending = {};
        keys.forEach(function (k) {
          var p = rows[k];
          try { if (!alive(p)) return; findSource(p); track(p); } catch (e) { if (fails++ < 8) ilog("track: " + e); }
        });
      }
      function tick() {
        if (enabled()) readPending(); else pending = {};
        if (!enabled()) {                                        // off: hide what was shown
          Object.keys(icons).forEach(function (k) { var e = icons[k]; if (e.text && e.shown !== -1 && alive(e.text)) { e.text.method("set_text").invoke(I.string("")); e.shown = -1; } });
          return;
        }
        Object.keys(icons).forEach(function (k) {
          var e = icons[k];
          try {
            if (!alive(e.icon)) { dropIcon(k); return; }
            var rest = restOf(e.icon);
            var digit = (rest > 0 && rest < SHOW_BELOW) ? Math.floor(rest) : -1;
            if (digit >= 0 && (!e.text || !alive(e.text))) {
              if (!alive(source)) return;
              var made = makeText(e.icon);
              unpin(e.text); unpin(e.group);
              e.text = pin(made.text); e.group = pin(made.group); e.shown = -2; e.alpha = -1; e.colour = null;
              if (logs++ < 3) ilog("timer added to an icon (" + rest.toFixed(1) + " s left)");
            }
            if (!e.text) { e.shown = digit; return; }   // no digit object (yet): remember what was seen, so the scan below is quiet
            if (digit >= 0 && e.colour !== e.positive) { setColour(e.text, e.positive); e.colour = e.positive; }
            if (digit !== e.shown) { e.text.method("set_text").invoke(I.string(digit >= 0 ? String(digit) : "")); e.shown = digit; }
            if (digit >= 0 && e.group) {
              var a = visibility(e);
              if (Math.abs(a - e.alpha) > 0.01) { e.group.method("set_alpha").invoke(a); e.alpha = a; }
            }
          } catch (err) { if (fails++ < 8) ilog("tick: " + err); dropIcon(k); }
        });
      }

      [["UpdateIconsActive", 0], ["Setup", 1]].forEach(function (d) {
        Interceptor.attach(P.method(d[0], d[1]).virtualAddress, {
          onEnter: function (args) { this.p = args[0]; },
          onLeave: function () {
            if (!enabled()) return;
            // 11-04: no reset here any more - Setup runs on every character switch, not only at a new fight (the canary
            // log: "text to copy" 63 times in one run, a parent walk each time). A fight's objects go at its end (above).
            // 11-04 (stall on character switch, as all-buff-icons 1.6.151): the game updates a row many times in one frame
            // on a switch, and each update re-read its whole icon list. Now the row is only marked (and pinned, so it stays
            // a valid object until the fight ends) and read once at the next 200 ms tick - which is when its digits are
            // drawn anyway.
            var k = this.p.toString();
            if (!pending[k]) { try { pending[k] = pin(new I.Object(this.p)); } catch (e) { if (fails++ < 8) ilog("mark after " + d[0] + ": " + e); } }
          }
        });
      });
      // 11-04 (as all-buff-icons 1.6.146): the icons, their digits, the text to copy and the row groups are the fight's
      // objects; the handles do not keep them alive, so after the battle screen is gone the 200 ms tick's "alive?" test
      // read freed (reused) memory. When the fight's LimitBreakManager is destroyed, all of them are let go - only JS
      // references are dropped, no Unity calls - and the tick has nothing to do until the next fight's rows are laid out.
      var releases = 0;
      try {
        var lbm = img.tryClass("Command.Battle.LimitBreakManager");
        var lbd = lbm && (lbm.tryMethod("OnDestroyInternal", 0) || lbm.tryMethod("OnDestroy", 0));
        if (lbd) {
          Interceptor.attach(lbd.virtualAddress, { onEnter: function () {
            var n = Object.keys(icons).length;
            icons = {}; source = null; rowGroups = {}; rowVis = {}; pending = {};
            var np = unpinAll();
            if (n && releases++ < 20) ilog("battle over: " + n + " icons let go, " + np + " pins freed");
          } });
          ilog("battle end: watched (LimitBreakManager." + lbd.name + ")");
        } else ilog("battle end: NOT watched (no LimitBreakManager destroy method) - icons from a fight stay held after it");
      } catch (e) { ilog("battle end: not hooked: " + e); }
      // 11-04: the 200 ms timer first looks from its own thread (memory reads only, no game calls) whether anything needs
      // doing - a row to read, a digit to change, an icon or digit gone, a row's visibility due while a digit shows - and
      // only then queues the work on the game's main thread. Most ticks (no icon under 10 s) now cost the game nothing.
      function needsMain() {
        if (O_CACHED < 0 || O_REST < 0) return true;          // no fast path: every tick on the main thread, as before
        for (var pk in pending) return true;
        var on = enabled(), now = Date.now();
        for (var k in icons) {
          var e = icons[k];
          if (!on) { if (e.text && e.shown !== -1) return true; continue; }
          if (e.icon.handle.add(O_CACHED).readPointer().isNull()) return true;
          var rest = e.icon.handle.add(O_REST).readFloat(), digit = (rest > 0 && rest < SHOW_BELOW) ? Math.floor(rest) : -1;
          if (digit !== e.shown) return true;
          if (digit >= 0) {
            if (!e.text || e.text.handle.add(O_CACHED).readPointer().isNull()) return true;
            var v = e.rowKey && rowVis[e.rowKey];
            if (e.group && (!v || now - v.at >= VIS_MS)) return true;
          }
        }
        return false;
      }
      var mainTicks = 0, skipped = 0;
      setInterval(function () {
        var go = true; try { go = needsMain(); } catch (e) { if (fails++ < 8) ilog("scan: " + e); }
        if (!go) { skipped++; return; }
        mainTicks++;
        I.perform(function () { try { tick(); } catch (e) { if (fails++ < 8) ilog("tick: " + e); } }, "main");
      }, TICK_MS);
      setTimeout(function () { ilog("after 5 min: " + mainTicks + " ticks on the game thread, " + skipped + " skipped (nothing to do)"); }, 300000);
      ilog("ready (on=" + enabled() + ")");
    } catch (e) { ilog("NOT installed: " + e); }
  });
})();
