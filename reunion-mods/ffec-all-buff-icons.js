// ---- ffec-iconrows (10-03): every buff / debuff / status icon at once, in rows, instead of Square's 6-at-a-time pages.
// Square: CharacterStatusEffectIconPresenter (MaxDisplayCount = 6). A timer lambda (<Setup>b__15, RVA 0x138BAC0) bumps
// displayIndex and calls UpdateIconsActive (RVA 0x1381610) every few seconds - for EVERY icon row, even with <= 6 icons;
// UpdateIconsActive shows icons displayIndex*6 .. +5, hides the rest, and lays the visible ones out in one line.
// v2 (16:03, tester: "janky", "only re-lay icons when the set of icons actually changes"): while on, two code patches:
//   * the page timer lambda returns at once (C3) - no more flips, no per-tick work;
//   * UpdateIconsActive's page window becomes 0 .. 0x7fffffff, so the game itself shows every icon (no SetActive from us).
// UpdateIconsActive then runs only when an icon is added / removed / changed (the game's own subject) and at Setup; after it
// (Interceptor.attach onLeave, game thread) the icons are laid out PER_ROW to a row (default 7, "iconsperrow" 6..8) at 90%,
// extra rows below, and the main character's panel (CharacterInfoRoot in pfb_ui_battle_player_status) sits one row higher
// from the start (+1 per extra row). Bytes are checked before patching; off -> original bytes back.
// v3 (10-06, tester: "I like it" on the partyup test): the whole left column moves up so every panel has room for more
// rows - main character one more row (2 from the start, +1 per row past 3) with its target label, the middle party
// panel (friend_status_2) 3 rows, the top one (friend_status_1) 4 rows; the F1/F2 pop-ups (friend_status_mini_N) follow.
// Any server. OFF unless "iconrows": true in ffec-features.json (Reunion > Battle). Takes effect next fight.
(function () {
  // game methods by name, not per-build addresses: cls is "Namespace.Class" or "Namespace.Class/Nested"; types only for overloads
  function gameFn(I, cls, name, types) {
    var path = cls.split("/"), ms = [], found = false;
    I.domain.assemblies.forEach(function (a) {
      var k = a.image.tryClass(path[0]);
      for (var i = 1; k && i < path.length; i++) { var nn = path[i]; k = k.nestedClasses.filter(function (c) { return c.name === nn; })[0] || null; }
      if (!k) return; found = true;
      ms = ms.concat(k.methods.filter(function (m) { return m.name === name && (!types || m.parameters.map(function (p) { return p.type.name; }).join(",") === types.join(",")); }));
    });
    if (!found) throw new Error("no class " + cls);
    if (ms.length !== 1) throw new Error(cls + "." + name + ": " + ms.length + " matches");
    return ms[0].virtualAddress;
  }
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function ilog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [all-buff-icons] " + s + "\n"); f.close(); } catch (e) {} }
  // Reawakened (10-17): the layout is adjustable from Reawakened's Battle layout panel, which writes these keys to
  // ffec-features.json while the game runs; a change re-lays every icon row on screen at once (relayoutAll), so the
  // fight in progress is the preview. Defaults are the layout above. Canvas units; "up" values are added to y.
  var LAYOUT = {   // key: [default, min, max]
    iconsperrow: [7, 3, 12], maxrows: [3, 1, 6], iconscale: [0.9, 0.5, 1.5], icongapx: [6, 0, 30], icongapy: [2, 0, 30],
    mainup: [20, -200, 400], party1up: [40, -200, 400], party2up: [60, -200, 400], targetdx: [-18, -600, 600],
    party1iconsx: [0, -300, 300], party2iconsx: [0, -300, 300], mainiconsx: [8, -300, 300], limitdmgscale: [1, 0.5, 3],
    // 10-20 (tester): the target labels ("Ultima Weapon Majeure" above each character) - a size for all, and each
    // panel's own up / right (the main one's right is targetdx). Defaults: the tester's tuned values (10-20).
    targetscale: [0.65, 0.5, 1.5], targetup: [-16, -150, 150], target1up: [-10, -150, 150], target1dx: [0, -300, 300],
    target2up: [-10, -150, 150], target2dx: [0, -300, 300]
  };
  // Reunion (10-21, owner + Ed): Ed's package (Reawakened-P) taken whole, his tuned layout as it is - stationary panels,
  // max rows with auto-fit, even spacing between the three panels clear of the sigil bar and score, icon rows 8 right on
  // the main panel, target labels at 65% sitting 16 / 10 / 10 lower, limit break total on one line / its size, the
  // gauge-full effects rising with the main panel. (The first Reunion build kept Reunion's old lifts 27 / 108 / 81 and
  // zero offsets instead: uneven spacing and over the sigil bar - Ed 10-21.) Reunion's launcher has no sliders for these
  // keys, so the defaults are what every player gets.
  var L = {}; Object.keys(LAYOUT).forEach(function (k) { L[k] = LAYOUT[k][0]; });
  var on = false, readAt = 0, layoutSig = null, mirrorOn = false;   // mirrorOn: the Mirror HUD option ("hudmirror")   // null until the first read: saved values at start-up are not a "change"
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try {
      var j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); on = j.iconrows === true; mirrorOn = j.hudmirror === true;
      Object.keys(LAYOUT).forEach(function (k) {
        var v = parseFloat(j[k]), d = LAYOUT[k];
        L[k] = (isFinite(v) && v >= d[1] && v <= d[2]) ? (k === "iconsperrow" || k === "maxrows" ? Math.round(v) : v) : d[0];
      });
    } catch (e) { on = false; }
    return on;
  }
  var fails = 0, logs = 0;
  // code patches (game 4.0.0 bytes checked): [[class, method, offset inside it], original bytes, patched bytes]
  var IP = "Command.Battle.CharacterStatusEffectIconPresenter";
  var PATCHES = [
    [[IP + "/<>c__DisplayClass37_0", "<Setup>b__15", 0], [0x40], [0xC3]],                // page timer lambda: ret
    [[IP, "UpdateIconsActive", 0x82], [0x44, 0x8D, 0x24, 0x40, 0x45, 0x03, 0xE4, 0x8D, 0x04, 0x40, 0x8D, 0x04, 0x45, 0x05, 0x00, 0x00, 0x00],
                [0x45, 0x31, 0xE4, 0xB8, 0xFF, 0xFF, 0xFF, 0x7F, 0x90, 0x90, 0x90, 0x90, 0x90, 0x90, 0x90, 0x90, 0x90]]  // window 0..max
  ];
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { ilog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var at = PATCHES.map(function (p) { return gameFn(I, p[0][0], p[0][1]).add(p[0][2]); });
        var ok = PATCHES.every(function (p, i) { var b = new Uint8Array(at[i].readByteArray(p[1].length)); for (var k = 0; k < b.length; k++) if (b[k] !== p[1][k]) return false; return true; });
        if (!ok) { ilog("NOT installed: game code is not the 4.0.0 bytes this was written for"); return; }
        var patched = false;
        function applyPatches() {
          var want = enabled();
          if (want === patched) return;
          PATCHES.forEach(function (p, i) { var bytes = want ? p[2] : p[1]; Memory.patchCode(at[i], bytes.length, function (code) { code.writeByteArray(bytes); }); });
          patched = want; ilog(want ? "on (page flips off, all icons shown, " + L.iconsperrow + " per row)" : "off (Square's pages of 6)");
        }
        var P = I.domain.assembly("Assembly-CSharp").image.class("Command.Battle.CharacterStatusEffectIconPresenter");
        var moved = {};
        function v2(t, m) { var v = t.method(m).invoke(); return [v.field("x").value, v.field("y").value]; }
        // 11-04 (lag on a character switch): a re-lay writes only what changed - most icons are already in place
        function setPos(t, x, y) { var v = t.method("get_anchoredPosition").invoke(); if (Math.abs(v.field("x").value - x) < 0.001 && Math.abs(v.field("y").value - y) < 0.001) return; v.field("x").value = x; v.field("y").value = y; t.method("set_anchoredPosition").invoke(v); }
        // 11-04: what a character switch costs - the time spent in the re-lays and in the label / panel hooks, summed per
        // burst (logged once nothing has run for 1 s, when it took 30 ms or more; 30 lines a run). Lines "[cost]".
        var perf = { fix: [0, 0], bar: [0, 0], ps: [0, 0], draw: [0, 0], worst: [0, 0], calls: 0 }, perfAt = 0, perfLogs = 0;
        function pf(k, t0) { var e = perf[k], now = Date.now(); e[0]++; e[1] += now - t0; if (k !== "draw") perfAt = now; }
        setInterval(function () {
          if (!perfAt || Date.now() - perfAt < 1000) return;
          var tot = perf.fix[1] + perf.bar[1] + perf.ps[1];
          if (tot >= 30 && perfLogs++ < 30) ilog("[cost] " + tot + " ms: re-lays " + perf.fix[0] + "x " + perf.fix[1] + " ms, label hooks " + perf.bar[0] + "x " + perf.bar[1] + " ms, main panel hooks " + perf.ps[0] + "x " + perf.ps[1] + " ms; before drawing " + perf.draw[0] + " frames " + perf.draw[1] + " ms; row updates " + perf.calls + ", worst frame " + perf.worst[0] + " ms (" + perf.worst[1] + " re-lays)");
          perf = { fix: [0, 0], bar: [0, 0], ps: [0, 0], draw: [0, 0], worst: [0, 0], calls: 0 }; perfAt = 0;
        }, 500);
        function setScale(t, s) { var v = t.method("get_localScale").invoke(); if (Math.abs(v.field("x").value - s) < 0.001) return; v.field("x").value = s; v.field("y").value = s; t.method("set_localScale").invoke(v); }
        function nm(t) { try { return t.method("get_gameObject").invoke().method("get_name").invoke().content || ""; } catch (e) { return ""; } }
        // 21:58 (tester): with the main panel raised, its target label ("Bahamut" etc.) sits on the portrait; move it right.
        // The label is PlayerStatusPresenter._lookTargetDisplayBar / _phaseTargetDisplayBar (outside CharacterInfoRoot).
        var PST = null, shiftLogs = 0, lastPS = null, lastCI = null;   // TARGET_DX: "targetdx" in ffec-features.json, default -18 (10-07 tester: above the main panel, its left edge in line with the party labels' - measured 13 px at 960 wide)
        // 10-21 (Ed: target labels jump in the Mirror HUD): the game puts a label back at x 0 now and then (the bar's own
        // reset, logged as "moved by PhaseTargetDisplayBar..."), and the offset was then applied from 0 as in the normal HUD.
        // With the Mirror HUD on, a label's "right" offset is its mirror image: the mirror mod leaves the label at the
        // mirrored x 0, and this mod puts it at -dx from there, every time.
        function sx(d) { return mirrorOn ? -d : d; }
        // 11-04 (tester's handoff): every Unity object this mod keeps between calls is pinned with a GC handle, so the game
        // cannot free and reuse its memory while we hold it - an object destroyed mid-fight then stays a valid (dead)
        // object, and the op_Implicit "still there?" test answers false instead of reading someone else's memory. All
        // pins are let go with the rest at the fight's end (releaseBattle).
        var pins = {}, pinCount = 0;
        function pin(o) {
          if (!o || o.isNull()) return o;
          var k = o.handle.toString();
          if (!pins[k]) { try { pins[k] = o.ref(false); } catch (e) { pins[k] = true; if (fails++ < 8) ilog("pin: " + e); } pinCount++; }
          return o;
        }
        function unpinAll() {
          Object.keys(pins).forEach(function (k) { var h = pins[k]; if (h && h.free) { try { h.free(); } catch (e) {} } });
          var n = pinCount; pins = {}; pinCount = 0; return n;
        }
        // 11-04: the main panel's PlayerStatusPresenter, looked up by Unity once per panel per fight (was twice per re-lay)
        var psOf = {};
        function presenterOf(ci) {
          var k = ci.handle.toString(); if (k in psOf) return psOf[k];
          if (!PST) PST = I.domain.assembly("Assembly-CSharp").image.class("Command.Battle.PlayerStatusPresenter").type.object;
          var ps = ci.method("GetComponentInParent", 1).invoke(PST);
          return (psOf[k] = ps.isNull() ? null : pin(ps));
        }
        function shiftTargets(ci, rise) {
          var ps = presenterOf(ci); if (!ps) { if (shiftLogs++ < 3) ilog("target label: no PlayerStatusPresenter above CharacterInfoRoot"); return; }
          lastPS = ps; lastCI = pin(ci);
          ["_lookTargetDisplayBar", "_phaseTargetDisplayBar"].forEach(function (f) {
            var bar = ps.field(f).value; if (bar.isNull()) return;
            // 10-07: rises with the main panel, so it keeps Square's place above it; 10-20: + targetup, x targetscale
            var t = pin(bar.method("get_transform").invoke());
            labelJobs["label:" + t.handle.toString()] = { t: t, where: "main " + f, dxy: function () { return [sx(L.targetdx), rise + L.targetup]; } };
            watchLayout("label:" + t.handle.toString(), t);
            watchBar(bar, "label:" + t.handle.toString());
            placeLabel(t, sx(L.targetdx), rise + L.targetup, "main " + f);
          });
        }
        // A target label: moved by (dx, dy) from where the game put it and scaled by targetscale, both remembered like
        // the panels' positions, so a re-lay never adds them twice.
        var labelLogs = {}, labelLogCount = 0;
        function placeLabel(t, dx, dy, where) {
          var k = "label:" + t.handle.toString(), cur = v2(t, "get_anchoredPosition"), m = moved[k];
          var sc = t.method("get_localScale").invoke().field("x").value;
          var ox = (m && Math.abs(cur[0] - m.wx) < 0.01) ? m.ox : cur[0], oy = (m && Math.abs(cur[1] - m.wy) < 0.01) ? m.oy : cur[1];
          var os = (m && Math.abs(sc - m.ws) < 0.001) ? m.os : sc;
          var wx = ox + dx, wy = oy + dy, ws = os * L.targetscale;
          if (Math.abs(cur[0] - wx) > 0.01 || Math.abs(cur[1] - wy) > 0.01) setPos(t, wx, wy);
          if (Math.abs(sc - ws) >= 0.001) setScale(t, ws);
          moved[k] = { ox: ox, oy: oy, wx: wx, wy: wy, os: os, ws: ws };
          // 11-04: keyed by the label (no name lookup - two Unity calls - on every placement); 12 first-placement lines a run
          var lk = where + ":" + k;
          if (!labelLogs[lk] && labelLogCount < 12) {
            labelLogs[lk] = true; labelLogCount++;
            var comps = "";
            try { var arr = t.method("get_gameObject").invoke().method("GetComponents", 1).invoke(I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Component").type.object);
                  for (var ci = 0; ci < arr.length; ci++) comps += (ci ? ", " : "") + arr.get(ci).class.name; } catch (e) { comps = "?"; }
            ilog("target label " + where + " (" + nm(t) + "): (" + ox.toFixed(1) + "," + oy.toFixed(1) + ") x" + os.toFixed(2) + " -> (" + wx.toFixed(1) + "," + wy.toFixed(1) + ") x" + ws.toFixed(2) + " [" + comps + "]");
          } else if (Math.abs(cur[1] - wy) > 0.01 && m && (labelLogs[lk + ":moved"] = (labelLogs[lk + ":moved"] || 0) + 1) <= 3) {
            ilog("target label " + where + ": the game moved it to y " + cur[1].toFixed(1) + "; offset applied again");
          }
        }
        // the party panels' own target labels: the same bar classes, found inside the panel
        var BAR_TYPES = null, partyLabels = {}, MINI_LABEL_DY = -10;
        function partyTargets(panelT, kind) {
          if (!BAR_TYPES) {
            var img = I.domain.assembly("Assembly-CSharp").image;
            BAR_TYPES = ["Command.Battle.LookTargetDisplayBar", "Command.Battle.PhaseTargetDisplayBar"]
              .map(function (n) { return img.tryClass(n); }).filter(function (c) { return !!c; });
          }
          var k = panelT.handle.toString(), list = partyLabels[k];
          if (!list) {
            list = [];
            BAR_TYPES.forEach(function (c) {
              var arr = panelT.method("GetComponentsInChildren", 2).invoke(c.type.object, true);
              for (var i = 0; i < arr.length; i++) list.push({ t: pin(arr.get(i).method("get_transform").invoke()), cls: c.name, bar: arr.get(i) });
            });
            partyLabels[k] = list;
            if (!list.length) ilog("target label: none found in " + nm(panelT));
          }
          // 10-21: kind "m" = the main character's limit-break pop-up. Same prefab as the party pop-ups (its labels start at
          // the same (0,-24) / (0,0)), so it gets the party labels' offsets (the middle panel's), not the main label's
          // (-18 / -16 put it 18 left and 6 lower than the other two - Ed, screenshots in both HUDs).
          // 10-21 (Ed: "move all 3 target labels lower so they almost touch the character box"): [layout snap] - with the
          // same box (CharacterInfoRoot top 420.3), a pop-up's label sat at 428.3 and its panel's at 418.7: 9.6 higher = 10
          // units (the pop-ups' own lift above). Pop-up labels go 10 lower, onto the panels' place (bottom 1.6 into the box).
          var popDy = (kind === "m" || /_mini_/.test(nm(panelT))) ? MINI_LABEL_DY : 0;
          var dx = sx(kind === "1" ? L.target1dx : L.target2dx), dy = (kind === "1" ? L.target1up : L.target2up) + popDy;
          list.forEach(function (x) {
            try {
              labelJobs["label:" + x.t.handle.toString()] = { t: x.t, where: "party " + kind + " " + x.cls, dxy: function () {
                return kind === "1" ? [sx(L.target1dx), L.target1up + popDy] : [sx(L.target2dx), L.target2up + popDy]; } };
              watchLayout("label:" + x.t.handle.toString(), x.t);
              watchBar(x.bar, "label:" + x.t.handle.toString());
              placeLabel(x.t, dx, dy, "party " + kind + " " + x.cls);
            } catch (e) { delete partyLabels[k]; }
          });
        }
        // 10-20 (tester): when an enemy first targets someone, the game shows the label at its own height and it kept
        // that until the next icon re-lay (a couple of seconds later). So every label placed once is placed again
        // every 150 ms: placeLabel sees the game's new position (not what we wrote) and applies the offset to it.
        var labelJobs = {}, UOL = null;
        // 10-20 (tester: "a fraction of a second up"): the labels carry a LayoutElement - their container's layout group
        // puts them back whenever it rebuilds (a label shown, hidden...). So the label is placed again right after that
        // group lays out its children: Unity runs layout before it draws the frame, so the game's position is never
        // seen. The group's own SetLayoutVertical / SetLayoutHorizontal is hooked once per class (found at run time),
        // and filtered by the group object (only the label containers). The 150 ms timer stays as a fallback.
        // 10-20: there is no layout group above them (no hook was made) - it is the bar itself: every reset was a
        // PhaseTargetDisplayBar going back to y 0. So after any instance method of the two bar classes runs on one of
        // our labels, the label is placed again on the spot (and the method that moved it is logged, 6 times at most).
        var barJobs = {}, barHooked = false, barMoves = 0;
        function watchBar(bar, jobKey) {
          barJobs[bar.handle.toString()] = jobKey;
          if (barHooked) return;
          barHooked = true;
          var img = I.domain.assembly("Assembly-CSharp").image, n = 0;
          ["Command.Battle.LookTargetDisplayBar", "Command.Battle.PhaseTargetDisplayBar"].forEach(function (cn) {
            var c = img.tryClass(cn); if (!c) return;
            c.methods.forEach(function (m) {
              if (m.isStatic || m.name === ".ctor" || m.virtualAddress.isNull()) return;
              // 11-04: not while the game tears a label down - placing it from its own OnDestroy / OnDisable worked on
              // an object being destroyed (the crash 2 s after four "moved by PhaseTargetDisplayBar.OnDestroy" lines)
              if (/^(OnDestroy|OnDisable)$/.test(m.name)) return;
              try {
                Interceptor.attach(m.virtualAddress, {
                  onEnter: function (a) { this.b = a[0].toString(); },
                  onLeave: function () {
                    var jk = barJobs[this.b]; if (!jk || !patched) return;
                    var j = labelJobs[jk]; if (!j) return;
                    var t0 = Date.now();
                    try {
                      var mv = moved[jk], before = v2(j.t, "get_anchoredPosition");
                      if (mv && (Math.abs(before[0] - mv.wx) > 0.01 || Math.abs(before[1] - mv.wy) > 0.01) && barMoves++ < 6)
                        ilog("target label moved by " + cn.split(".").pop() + "." + m.name + " to (" + before[0].toFixed(1) + "," + before[1].toFixed(1) + "); placed again");
                      var d = j.dxy(); placeLabel(j.t, d[0], d[1], j.where);
                    } catch (e) {}
                    pf("bar", t0);
                  }
                });
                n++;
              } catch (e) {}
            });
          });
          ilog("target labels: " + n + " bar methods watched");
        }
        var groupJobs = {}, hookedLayout = {}, COMP = null, layoutWatched = {};
        function watchLayout(jobKey, t) {
          // 11-04: once per label per fight (was every re-lay: parent, its components and their class names each time)
          if (layoutWatched[jobKey]) return; layoutWatched[jobKey] = true;
          var parent = t.method("get_parent").invoke(); if (parent.isNull()) return;
          if (!COMP) COMP = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Component").type.object;
          var arr = parent.method("get_gameObject").invoke().method("GetComponents", 1).invoke(COMP);
          for (var i = 0; i < arr.length; i++) {
            var c = arr.get(i); if (!/LayoutGroup$/.test(c.class.name)) continue;
            var gk = c.handle.toString(); groupJobs[gk] = groupJobs[gk] || {}; groupJobs[gk][jobKey] = true;
            ["SetLayoutVertical", "SetLayoutHorizontal"].forEach(function (mname) {
              var m = null;
              for (var k = c.class; k && !m; k = k.parent) m = k.tryMethod(mname, 0);
              if (!m || hookedLayout[m.virtualAddress.toString()]) return;
              hookedLayout[m.virtualAddress.toString()] = true;
              Interceptor.attach(m.virtualAddress, {
                onEnter: function (a) { this.g = a[0].toString(); },
                onLeave: function () {
                  var jobs = groupJobs[this.g]; if (!jobs || !patched) return;
                  Object.keys(jobs).forEach(function (jk) {
                    var j = labelJobs[jk]; if (!j) { delete jobs[jk]; return; }
                    try { var d = j.dxy(); placeLabel(j.t, d[0], d[1], j.where); } catch (e) { delete jobs[jk]; }
                  });
                }
              });
              ilog("target labels: re-placed after " + m.class.name + "." + mname + " (container " + nm(parent) + ")");
            });
          }
        }
        function relabel() {
          if (!patched) return;
          if (!UOL) UOL = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Object");
          Object.keys(labelJobs).forEach(function (k) {
            var j = labelJobs[k];
            try {
              if (!UOL.method("op_Implicit", 1).invoke(j.t)) { delete labelJobs[k]; return; }
              var d = j.dxy(); placeLabel(j.t, d[0], d[1], j.where);
            } catch (e) { delete labelJobs[k]; }
          });
        }
        // 10-21 (tester, video): after a limit break the main panel showed at the game's own height for a frame and then
        // jumped up - it was lifted only when its icons were laid out again. Like the target labels (1.35.5): after any
        // instance method of the PlayerStatusPresenter that owns it runs, and every 150 ms as a fallback, a main panel
        // the game has moved (its y is not our last write) gets its lift again on the spot. The mover is logged 8 times.
        var mainJob = null, psHooked = false, psKey = "", mainMoves = 0;
        function relift(src) {
          var j = mainJob; if (!j || !patched) return;
          if (!UOL) UOL = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Object");
          if (!UOL.method("op_Implicit", 1).invoke(j.ci)) { mainJob = null; return; }
          var cur = v2(j.ci, "get_anchoredPosition"), m = moved[j.k];
          if (m && Math.abs(cur[1] - m.wrote) < 0.01) return;
          var want = cur[1] + j.rise;
          setPos(j.ci, cur[0], want);
          moved[j.k] = { orig: cur[1], wrote: want };
          if (mainMoves++ < 8) ilog("main panel moved to y " + cur[1].toFixed(1) + " (seen " + src + "); lifted again to " + want.toFixed(1));
        }
        // 10-21 (Ed; [panels] log from his fight): during a limit break the column shows the three pop-up panels. The party
        // ones (friend_status_mini_N) ride with their panels' lift, the main one (Over/PlayerStatusMini/
        // pfb_ui_battle_player_status_mini) had none: world tops 631 / 449 / 190, so the main one sat 77 lower than the
        // party spacing (182). It now gets the main panel's lift too (74 at the default layout), less MINI_MAIN_DY below.
        // 10-21 (Ed: "when the limit break is finished, they jump back to their normal positions"): the pop-ups do not sit
        // where their panels sit, so every panel jumped when the limit break ended. Measured world tops (Ed's fights, both
        // HUDs): party panels 641 / 459, their pop-ups 631 / 449 - 10 units lower; main panel 240, its pop-up 261 with the
        // main lift - 22 units higher (0.9595 world per unit). The pop-ups now get those 10 / -22 on top of their lifts.
        // 10-21 (Ed: "move the bottom character alongside its elements to the same even spacing the top two have"):
        // [layout snap] in his fight - pop-up tops 641.0 / 458.7 / 239.9, so the top two are 182.3 apart; the main one goes
        // to 458.7 - 182.3 = 276.3, 36.5 higher = 38 units: -22 + 38 = +16. Its Tuning button and labels are inside it.
        var MINI_PARTY_DY = 10, MINI_MAIN_DY = 16;
        var miniLogs = 0;
        function liftMini(j) {
          if (!j.mini || !UOL.method("op_Implicit", 1).invoke(j.mini)) {
            j.mini = null;
            var safe = j.ci;
            for (var d = 0; d < 12 && safe && !safe.isNull() && nm(safe) !== "SafeArea"; d++) safe = safe.method("get_parent").invoke();
            if (!safe || safe.isNull()) return;
            j.mini = pin(childPath(safe, "Over/PlayerStatusMini/pfb_ui_battle_player_status_mini"));
            if (!j.mini) { if (miniLogs++ < 1) ilog("main pop-up panel: not found"); return; }
            // 10-21 (Ed, video): its target label was Square's size and place while the party pop-ups' were ours
            try { partyTargets(j.mini, "m"); } catch (e) { if (fails++ < 8) ilog("main pop-up target label: " + e); }
          }
          var k = "mini:" + j.mini.handle.toString(), cur = v2(j.mini, "get_anchoredPosition"), m = moved[k];
          var base = (m && Math.abs(cur[1] - m.wrote) < 0.01) ? m.orig : cur[1], want = base + j.rise + MINI_MAIN_DY;
          if (Math.abs(cur[1] - want) > 0.01) setPos(j.mini, cur[0], want);
          moved[k] = { orig: base, wrote: want };
          if (miniLogs++ < 3) ilog("main pop-up panel: y " + base.toFixed(1) + " -> " + want.toFixed(1));
        }
        function watchPresenter(ci) {
          var ps = presenterOf(ci); if (!ps) return;
          psKey = ps.handle.toString();
          if (psHooked) return;
          psHooked = true;
          var c = I.domain.assembly("Assembly-CSharp").image.class("Command.Battle.PlayerStatusPresenter"), n = 0;
          // 10-30 (audit): not the property accessors - their code is shared with dozens of hot methods all over the game
          // (get_AtbGaugePresenter's with Character.get_IsDead, ScreenManager.get_CurrentScreen ...), so every one of those
          // calls went through JS every frame for the rest of the session. Nor any address two of these methods share.
          var seen = {};
          c.methods.forEach(function (m) { if (!m.virtualAddress.isNull()) { var k = m.virtualAddress.toString(); seen[k] = (seen[k] || 0) + 1; } });
          c.methods.forEach(function (m) {
            if (m.isStatic || m.name === ".ctor" || m.virtualAddress.isNull()) return;
            if (/^(get_|set_|add_|remove_|op_)/.test(m.name) || seen[m.virtualAddress.toString()] > 1) return;
            if (/^(OnDestroy|OnDisable)$/.test(m.name)) return;   // 11-04: never lift the panel while the game destroys it
            try {
              Interceptor.attach(m.virtualAddress, {
                onEnter: function (a) { this.p = a[0].toString(); },
                onLeave: function () { if (this.p !== psKey || !mainJob) return; var t0 = Date.now(); try { relift("after PlayerStatusPresenter." + m.name); } catch (e) {} pf("ps", t0); }
              });
              n++;
            } catch (e) {}
          });
          ilog("main panel: " + n + " PlayerStatusPresenter methods watched");
        }
        // 10-21 (tester): during a limit break the main character sits lower than the even spacing of the party panels.
        // Which panels show then, and where: during a limit break once a second, and for 4 s after it every 100 ms,
        // each panel's active flag, anchored position and world top, logged when anything changed. 100 lines a run.
        var PANEL_PATHS = ["Left/FriendStatusManager/pfb_ui_battle_friend_status_1", "Left/FriendStatusManager/pfb_ui_battle_friend_status_2",
          "Over/PlayerStatusMini/pfb_ui_battle_friend_status_mini_1", "Over/PlayerStatusMini/pfb_ui_battle_friend_status_mini_2",
          "Over/PlayerStatusMini/pfb_ui_battle_player_status_mini", "Bottom/PlayerStatusManager/pfb_ui_battle_player_status",
          "Bottom/PlayerStatusManager/pfb_ui_battle_player_status/StatusRoot", "Bottom/PlayerStatusManager/pfb_ui_battle_player_status/StatusRoot/CharacterInfoRoot"];
        var panelProbe = { last: "", logs: 0, at: 0 };
        function childPath(root, path) {
          var t = root, parts = path.split("/");
          for (var i = 0; i < parts.length && t; i++) {
            var hit = null;
            for (var c = 0, n = t.method("get_childCount").invoke(); c < n && !hit; c++) { var ch = t.method("GetChild", 1).invoke(c); if (nm(ch) === parts[i]) hit = ch; }
            t = hit;
          }
          return t;
        }
        // 10-21 measurement only (changes nothing): where every piece of each panel and pop-up is drawn - world rect
        // [x0,y0,x1,y1] of each active piece down to 4 levels (buff icon rows skipped) - during a limit break (1.5 s in)
        // and 60 ms, 400 ms and 2 s after it ends. Two limit breaks a run. Lines start "[layout snap <when>] <panel>".
        var SNAP_ROOTS = PANEL_PATHS.concat(["Bottom/PlayerStatusManager/pfb_ui_battle_player_status/TutorialFocus/SkillRoot/pfb_ui_battle_player_skill_frame/SkillButtons/pfb_ui_battle_over_accel_button",
          "Bottom/pfb_ui_battle_tactics"]);
        var snap = { lbs: 0, inLb: false, startAt: 0, endAt: 0, done: {} };
        function wrect(t) {
          if (t.class.name !== "RectTransform") return null;
          var r = t.method("get_rect").invoke(), x0 = r.field("m_XMin").value, y0 = r.field("m_YMin").value, w = r.field("m_Width").value, h = r.field("m_Height").value;
          if (w <= 0 || h <= 0) return null;
          var a = t.method("TransformPoint", 1).invoke(vec3(x0, y0)), b = t.method("TransformPoint", 1).invoke(vec3(x0 + w, y0 + h));
          return [Math.min(a.field("x").value, b.field("x").value), Math.min(a.field("y").value, b.field("y").value), Math.max(a.field("x").value, b.field("x").value), Math.max(a.field("y").value, b.field("y").value)];
        }
        function snapRoot(t, path, depth, out) {
          if (!t.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke()) return;
          var r = wrect(t);
          if (r) out.push(path + " [" + r.map(function (v) { return v.toFixed(1); }).join(",") + "]");
          if (depth >= 4) return;
          for (var i = 0, n = t.method("get_childCount").invoke(); i < n && out.length < 90; i++) {
            var c = t.method("GetChild", 1).invoke(i), cn = nm(c);
            if (/buff|debuff|Icon|icon_/.test(cn)) continue;
            snapRoot(c, path + "/" + cn, depth + 1, out);
          }
        }
        function takeSnap(when) {
          var safe = lastCI;
          for (var d = 0; d < 12 && safe && !safe.isNull() && nm(safe) !== "SafeArea"; d++) safe = safe.method("get_parent").invoke();
          if (!safe || safe.isNull()) return;
          ilog("[layout snap " + when + "] mirror=" + mirrorOn + " screen top-level labels: " + Object.keys(labelJobs).map(function (k) {
            var j = labelJobs[k]; try { var r = wrect(j.t); var on = j.t.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke(); return j.where + (on ? "" : " off") + (r ? " [" + r.map(function (v) { return v.toFixed(1); }).join(",") + "]" : ""); } catch (e) { return j.where + " ?"; }
          }).join(" | "));
          SNAP_ROOTS.forEach(function (p) {
            try {
              var t = childPath(safe, p), short = p.split("/").pop().replace("pfb_ui_battle_", "");
              if (!t) { ilog("[layout snap " + when + "] " + short + " missing"); return; }
              var out = []; snapRoot(t, short, 0, out);
              ilog("[layout snap " + when + "] " + (out.length ? out.join(" ; ") : short + " off"));
            } catch (e) { ilog("[layout snap " + when + "] " + p + ": " + e); }
          });
        }
        function snapTick(lbOn) {
          if (!lastCI || snap.lbs > 2) return;
          var now = Date.now();
          if (lbOn && !snap.inLb) { snap.inLb = true; snap.startAt = now; snap.done = {}; snap.lbs++; }
          if (!lbOn && snap.inLb) { snap.inLb = false; snap.endAt = now; }
          var due = [];
          if (snap.inLb && now - snap.startAt >= 1500 && !snap.done.lb) { snap.done.lb = true; due.push("limit break"); }
          if (!snap.inLb && snap.endAt) [[60, "+60 ms"], [400, "+400 ms"], [2000, "+2 s"]].forEach(function (x) { if (now - snap.endAt >= x[0] && !snap.done[x[1]]) { snap.done[x[1]] = true; due.push("after " + x[1]); } });
          if (!due.length || snap.lbs > 2) return;
          I.perform(function () { due.forEach(function (w) { try { takeSnap(w); } catch (e) { ilog("[layout snap] " + e); } }); }, "main");
        }
        function probePanels(lbOn, sinceEnd) {
          if (!lastCI || panelProbe.logs >= 100) return;
          var now = Date.now(), after = !lbOn && sinceEnd < 4000;
          if (!lbOn && !after) return;
          if (lbOn && now - panelProbe.at < 1000) return;
          panelProbe.at = now;
          I.perform(function () {
            try {
              var safe = lastCI;
              for (var d = 0; d < 12 && safe && !safe.isNull() && nm(safe) !== "SafeArea"; d++) safe = safe.method("get_parent").invoke();
              if (!safe || safe.isNull()) { if (panelProbe.logs++ < 1) ilog("[panels] no SafeArea above the main panel"); return; }
              var parts = PANEL_PATHS.map(function (p) {
                var t = childPath(safe, p), short = p.split("/").pop().replace("pfb_ui_battle_", "");
                if (!t) return short + " missing";
                var act = t.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke(), a = v2(t, "get_anchoredPosition"), r = act ? yRange(t) : null;
                return short + (act ? "" : " off") + " a(" + a[0].toFixed(1) + "," + a[1].toFixed(1) + ")" + (r ? " top " + r[1].toFixed(3) : "");
              });
              var line = parts.join(" | ");
              if (line !== panelProbe.last) { panelProbe.last = line; panelProbe.logs++; ilog("[panels " + (lbOn ? "limit break" : "+" + sinceEnd + " ms") + "] " + line); }
            } catch (e) { if (panelProbe.logs++ < 100) ilog("[panels] " + e); }
          }, "main");
        }
        // 10-19 (tester + layout probe): when the limit gauge fills, the game plays a trail effect along the limit bar
        // (StatusRoot/LimitBreakChargedAnimation/pfb_eff_ui_battle_lb_trail). LimitBreakChargedAnimation is a sibling of
        // CharacterInfoRoot, so it stayed where the bar was before the panel was lifted; it now rises with the panel.
        // 10-19 (charged probe): that alone does nothing - the holder carries a Command.Tween.AnchoredPositionTweenBehaviour
        // that flies the trail from a fixed start by the gauges (-300,-54) to the button on the right, setting the
        // position itself. So the tween's start (each of its Vector2/3 values on the left, x < 0) rises with the panel too.
        var chargedLogs = 0, tweenFieldsLogged = false;
        function liftTween(holder, rise) {
          // Reunion 10-21: only the field named _start rises (Ed lifted every Vector field with x < 0; with "Mirror battle
          // HUD" on, mirror-hud flips x, so x < 0 is the END there).
          var Tw = I.domain.assembly("Assembly-CSharp").image.tryClass("Command.Tween.AnchoredPositionTweenBehaviour");
          if (!Tw) { if (chargedLogs++ < 3) ilog("limit charged effect: no AnchoredPositionTweenBehaviour class"); return; }
          var tw = holder.method("GetComponent", 1).invoke(Tw.type.object); if (tw.isNull()) return;
          tw = new I.Object(tw.handle);
          if (!tweenFieldsLogged) {
            tweenFieldsLogged = true;
            var all = []; for (var c = tw.class; c && c.name !== "MonoBehaviour"; c = c.parent) c.fields.forEach(function (f) { if (!f.isStatic) all.push(c.name + "." + f.name + ":" + f.type.name); });
            ilog("limit charged effect: tween fields " + all.join(", "));
          }
          var v; try { v = tw.field("_start").value; } catch (e) { if (chargedLogs++ < 3) ilog("limit charged effect: tween has no _start"); return; }
          var x = v.field("x").value, y = v.field("y").value, k = tw.handle.toString() + ":_start", m = moved[k];
          var base = (m && Math.abs(y - m.wrote) < 0.01) ? m.orig : y, want = base + rise;
          if (Math.abs(y - want) > 0.01) { v.field("y").value = want; tw.field("_start").value = v; }
          moved[k] = { orig: base, wrote: want };
          if (chargedLogs++ < 8) ilog("limit charged effect: tween _start (" + x.toFixed(1) + "," + base.toFixed(1) + ") -> y " + want.toFixed(1));
        }
        // 10-19 (tester): also the flash along the bar itself, StatusRoot/EffectParticle/pfb_eff_ui_battle_lb_gauge (and
        // any other "..._gauge" effect there); the button effects beside them (pfb_eff_ui_battle_lb_icon...) stay.
        var gaugeLogs = 0;
        function liftGaugeEffects(ep, rise) {
          for (var i = 0, n = ep.method("get_childCount").invoke(); i < n; i++) {
            var t = ep.method("GetChild", 1).invoke(i), name = nm(t); if (!/_gauge$/.test(name)) continue;
            var k = t.handle.toString(), cur = v2(t, "get_anchoredPosition"), m = moved[k];
            var base = (m && Math.abs(cur[1] - m.wrote) < 0.01) ? m.orig : cur[1], want = base + rise;
            if (Math.abs(cur[1] - want) > 0.01) setPos(t, cur[0], want);
            moved[k] = { orig: base, wrote: want };
            if (gaugeLogs++ < 6) ilog("gauge effect " + name + ": y " + base.toFixed(1) + " -> " + want.toFixed(1));
          }
        }
        // 11-04: StatusRoot's EffectParticle / LimitBreakChargedAnimation found once per panel per fight (was a walk of
        // all its children, two Unity calls each for the name, twice per re-lay); checked alive before each use
        var chargedOf = {};
        function liftCharged(ci, rise) {
          var ck = ci.handle.toString(), c = chargedOf[ck];
          if (!UOL) UOL = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Object");
          if (c && ((c.ep && !UOL.method("op_Implicit", 1).invoke(c.ep)) || (c.lb && !UOL.method("op_Implicit", 1).invoke(c.lb)))) c = null;
          if (!c) {
            var root = ci.method("get_parent").invoke(); if (root.isNull()) return;
            c = { ep: null, lb: null };
            for (var j = 0, nj = root.method("get_childCount").invoke(); j < nj; j++) {
              var ch = root.method("GetChild", 1).invoke(j), cn = nm(ch);
              if (cn === "EffectParticle" && !c.ep) c.ep = pin(ch); else if (cn === "LimitBreakChargedAnimation" && !c.lb) c.lb = pin(ch);
            }
            chargedOf[ck] = c;
          }
          if (c.ep) { try { liftGaugeEffects(c.ep, rise); } catch (e) { if (gaugeLogs++ < 6) ilog("gauge effects: " + e); } }
          for (var i = 0, n = c.lb ? 1 : 0; i < n; i++) {
            var t = c.lb;
            var k = t.handle.toString(), cur = v2(t, "get_anchoredPosition"), m = moved[k];
            var base = (m && Math.abs(cur[1] - m.wrote) < 0.01) ? m.orig : cur[1], want = base + rise;
            if (Math.abs(cur[1] - want) > 0.01) setPos(t, cur[0], want);
            moved[k] = { orig: base, wrote: want };
            if (chargedLogs++ < 3) ilog("limit charged effect: y " + base.toFixed(1) + " -> " + want.toFixed(1));
            try { liftTween(t, rise); } catch (e) { if (chargedLogs++ < 8) ilog("limit charged effect: tween " + e); }
            return;
          }
        }
        // Which panel an icon row belongs to: "main" (CharacterInfoRoot in pfb_ui_battle_player_status), "1" / "2" (the
        // party panels pfb_ui_battle_friend_status_N or their _mini_N pop-ups, found walking up), or "" (anything else).
        function panelOf(ci) {
          if (ci.isNull()) return { kind: "", t: null };
          if (nm(ci) === "CharacterInfoRoot") return { kind: "main", t: ci };
          for (var d = 0, t = ci; d < 4 && !t.isNull(); d++) {
            var mm = /^pfb_ui_battle_friend_status_(?:mini_)?(\d)$/.exec(nm(t));
            if (mm) return { kind: mm[1], t: t };
            t = t.method("get_parent").invoke();
          }
          return { kind: "", t: null };
        }
        function fix(p) {
          var list = p.field("_activeIconInfos").value; if (list.isNull()) return;
          var n = list.method("get_Count").invoke(), rts = [], i;
          for (i = 0; i < n; i++) { var icon = list.method("get_Item", 1).invoke(i).field("statusIcon").value; if (!icon.isNull()) rts.push(icon.method("get_transform").invoke()); }
          var sz = rts.length ? v2(rts[0], "get_sizeDelta") : [28, 28], p0 = rts.length ? v2(rts[0], "get_anchoredPosition") : [0, 0];
          var perRow = L.iconsperrow, SCALE = L.iconscale, maxRows = L.maxrows;
          var dy0 = (sz[1] + L.icongapy) * SCALE;   // a row's height at the chosen size: the main panel's fixed lift is counted in these
          // 10-17 (tester): never more than maxrows rows, and the block always fills the area of perRow x maxRows icons at
          // the chosen size. More icons than that: every icon of the character shrinks alike and the rows get longer, so a
          // row keeps its width (8 to a row at 7/8 the size, and so on), while the rows keep their usual spacing (dy0), so
          // the block keeps its height too.
          if (rts.length > perRow * maxRows) { var fit = Math.ceil(rts.length / maxRows); SCALE = SCALE * perRow / fit; perRow = fit; }
          var dx = (sz[0] + L.icongapx) * SCALE, dy = dy0;   // Square's slot = icon + 6 (28 -> 34)
          var ci = p.method("get_transform").invoke().method("get_parent").invoke(), panel = panelOf(ci);
          // Reawakened: "... icons right" per panel. The first icon's x where the game put it is remembered like the panels'
          // y, so a re-lay (ours, or the game's own) never adds the offset twice.
          var ox = panel.kind === "main" ? L.mainiconsx : panel.kind === "1" ? L.party1iconsx : panel.kind === "2" ? L.party2iconsx : 0;
          var pk = "icons:" + p.handle.toString(), pm = moved[pk];
          var x0 = (pm && Math.abs(p0[0] - pm.wrote) < 0.01) ? pm.orig : p0[0], xs = x0 + ox;
          if (rts.length) moved[pk] = { orig: x0, wrote: xs };
          for (i = 0; i < rts.length; i++) { setScale(rts[i], SCALE); setPos(rts[i], xs + (i % perRow) * dx, p0[1] - Math.floor(i / perRow) * dy); }
          if (panel.kind === "main") {
            var k = ci.handle.toString(), cur = v2(ci, "get_anchoredPosition"), m = moved[k];
            var base = (m && Math.abs(cur[1] - m.wrote) < 0.01) ? m.orig : cur[1];
            // 10-17 (tester): the portrait and all attached to it stay put - a fixed lift with room for maxRows rows (was
            // +1 row per extra row, so the panel jumped up as icons came in). "Main panel up" fine-tunes it.
            var want = base + Math.max(1, maxRows - 1) * dy0 + L.mainup;
            if (Math.abs(cur[1] - want) > 0.01) setPos(ci, cur[0], want);
            moved[k] = { orig: base, wrote: want };
            mainJob = { ci: pin(ci), k: k, rise: want - base };
            try { watchPresenter(ci); } catch (e) { if (fails++ < 8) ilog("main panel watch: " + e); }
            shiftTargets(ci, want - base);
            liftCharged(ci, want - base);
          } else if (panel.kind) {
            // party panels (or their pop-ups) move up as a whole
            var t = panel.t, fk = t.handle.toString(), fy = v2(t, "get_anchoredPosition"), fm = moved[fk];
            var fbase = (fm && Math.abs(fy[1] - fm.wrote) < 0.01) ? fm.orig : fy[1], fwant = fbase + (panel.kind === "1" ? L.party1up : panel.kind === "2" ? L.party2up : 0) + (/_mini_/.test(nm(t)) ? MINI_PARTY_DY : 0);
            if (Math.abs(fy[1] - fwant) > 0.01) setPos(t, fy[0], fwant);
            moved[fk] = { orig: fbase, wrote: fwant };
            try { partyTargets(t, panel.kind); } catch (e) { if (fails++ < 8) ilog("party target labels: " + e); }
          }
          if (timerProbe) { try { probeTimers(p, list, n); } catch (e) { if (timerLogs++ < 60) ilog("[timer probe] " + e); } }
          if (rts.length > 6 && logs++ < 10) ilog(rts.length + " icons -> " + Math.ceil(rts.length / perRow) + " rows of " + perRow);
          if (measuring && panel.kind) { try { measureNote(panel, panel.kind === "main" ? ci : panel.t, p, rts, dy0, maxRows); } catch (e) { if (fails++ < 8) ilog("measure: " + e); } }
        }
        // ---- Measurement (10-17): to space the three character panels evenly, each with room for maxRows rows. Dormant
        // unless <game>\ffec-measure-layout.txt exists. Once main, middle (2) and top (1) panels have all been laid out,
        // logs one [measure] JSON line per panel, in world (screen) units: the panel's on-screen extent (every active
        // RectTransform under the object we move), the icon area for maxRows rows, the current lift, and the scale that
        // turns world units back into the panel's own position units. Again after a layout change; 6 times at most.
        var measuring = false; try { File.readAllText(GD + "\\ffec-measure-layout.txt"); measuring = true; } catch (e) {}
        var measured = {}, measureLogs = 0, measureAt = 0, V3 = null;
        function vec3(x, y) { if (!V3) V3 = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Vector3"); var v = V3.alloc().unbox(); v.field("x").value = x; v.field("y").value = y; v.field("z").value = 0; return v; }
        function yRange(t) {   // world y extent of a RectTransform's rect, or null
          if (t.class.name !== "RectTransform") return null;
          var r = t.method("get_rect").invoke(), x0 = r.field("m_XMin").value, y0 = r.field("m_YMin").value, w = r.field("m_Width").value, h = r.field("m_Height").value;
          if (w <= 0 || h <= 0) return null;
          var a = t.method("TransformPoint", 1).invoke(vec3(x0, y0)).field("y").value, b = t.method("TransformPoint", 1).invoke(vec3(x0 + w, y0 + h)).field("y").value;
          return [Math.min(a, b), Math.max(a, b)];
        }
        function extent(t, depth, acc, skip) {   // union of active rects under t, skipping the icon presenter's own subtree
          if (acc.n++ > 400 || (skip && t.handle.equals(skip.handle))) return;
          if (!t.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke()) return;
          var r = yRange(t); if (r) { acc.lo = Math.min(acc.lo, r[0]); acc.hi = Math.max(acc.hi, r[1]); }
          if (depth < 8) for (var i = 0, n = t.method("get_childCount").invoke(); i < n; i++) extent(t.method("GetChild", 1).invoke(i), depth + 1, acc, skip);
        }
        function measureNote(panel, moveT, p, rts, dy0, maxRows) {
          var name = nm(moveT); if (/_mini_/.test(name)) return;   // the pop-ups are not the panels
          var pt = p.method("get_transform").invoke(), ps = pt.method("get_lossyScale").invoke().field("y").value;
          var acc = { lo: 1e9, hi: -1e9, n: 0 }; extent(moveT, 0, acc, pt);
          var icons = null;
          if (rts.length) { var r0 = yRange(rts[0]); if (r0) icons = { top: r0[1], firstBottom: r0[0], bottomAtMaxRows: r0[0] - (maxRows - 1) * dy0 * ps }; }
          else { var pr = yRange(pt); if (pr) icons = { presenter: pr }; }
          var cur = v2(moveT, "get_anchoredPosition"), m = moved[moveT.handle.toString()];
          var children = [];
          for (var i = 0, n = moveT.method("get_childCount").invoke(); i < n && i < 16; i++) {
            var c = moveT.method("GetChild", 1).invoke(i), ca = { lo: 1e9, hi: -1e9, n: 0 }; extent(c, 0, ca, pt);
            if (ca.hi > ca.lo) children.push(nm(c) + " " + ca.lo.toFixed(1) + ".." + ca.hi.toFixed(1));
          }
          measured[panel.kind] = {
            kind: panel.kind, name: name, parent: nm(moveT.method("get_parent").invoke()),
            panel: [acc.lo, acc.hi], icons: icons, iconCount: rts.length, rowPitchWorld: dy0 * ps,
            y: cur[1], base: m ? m.orig : cur[1], unitsPerWorld: 1 / moveT.method("get_parent").invoke().method("get_lossyScale").invoke().field("y").value,
            children: children
          };
          var now = Date.now();
          if (measured.main && measured["1"] && measured["2"] && measureLogs < 6 && now - measureAt > 3000) {
            measureAt = now; measureLogs++;
            var S = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Screen");
            ilog("[measure] screen " + S.method("get_width").invoke() + "x" + S.method("get_height").invoke() + ", layout " + JSON.stringify(L));
            ["main", "2", "1"].forEach(function (k) { ilog("[measure] " + JSON.stringify(measured[k])); });
          }
        }
        // 11-03 (crash a minute after a fight, at an address that is the number 1.5): this mod held the fight's Unity
        // objects - target labels, the main panel and its pop-up, the PlayerStatusPresenter, the limit total text - and
        // its 150 ms check, its every-frame check and its probes kept using them after the battle screen was gone. The
        // handles do not keep the objects alive, so once the game reused that memory the next read or write hit
        // garbage (op_Implicit on a freed object is no safe test either). Now, when the game destroys an icon row we
        // laid out (or the fight's LimitBreakManager), everything held from the fight is let go and the checks stop
        // until the next fight lays out its rows (rowsSeen). Only JS references are dropped here: no Unity calls on
        // objects being destroyed.
        var liveRows = {}, releases = 0;
        function releaseBattle(why) {
          labelJobs = {}; barJobs = {}; groupJobs = {}; partyLabels = {}; moved = {};
          mainJob = null; psKey = ""; lastPS = null; lastCI = null;
          psOf = {}; layoutWatched = {}; chargedOf = {};
          lcp = null; lcpText = null;
          if (timerWatch && timerWatch.timer) clearInterval(timerWatch.timer);
          timerWatch = null;
          liveRows = {}; dirtyRows = {};
          var np = unpinAll();
          if (rowsSeen && releases++ < 20) ilog("battle over: its objects let go (" + why + "), " + np + " pins freed");
          rowsSeen = false;
        }
        (function () {
          var n = 0;
          var od = null;
          for (var k = P; k && !od && k.name !== "MonoBehaviour"; k = k.parent) od = k.tryMethod("OnDestroy", 0);
          if (od) {
            try {
              // 11-04: one row going (a pop-up's, mid-fight) only forgets that row - clearing `moved` mid-fight would
              // lift the panels a second time from where we had put them. The fight ends with its LimitBreakManager,
              // or (should that hook be missing) when the last row we laid out is gone.
              Interceptor.attach(od.virtualAddress, { onEnter: function (a) {
                var key = a[0].toString(); if (!liveRows[key]) return;
                delete liveRows[key]; delete moved["icons:" + key]; delete dirtyRows[key];
                if (!Object.keys(liveRows).length) releaseBattle("last icon row destroyed");
              } });
              n++;
            } catch (e) { ilog("battle end: " + od.class.name + ".OnDestroy not hooked: " + e); }
          }
          try {
            var lbm = I.domain.assembly("Assembly-CSharp").image.tryClass("Command.Battle.LimitBreakManager");
            var lbd = lbm && (lbm.tryMethod("OnDestroyInternal", 0) || lbm.tryMethod("OnDestroy", 0));
            if (lbd) { Interceptor.attach(lbd.virtualAddress, { onEnter: function () { releaseBattle("LimitBreakManager." + lbd.name); } }); n++; }
          } catch (e) { ilog("battle end: LimitBreakManager not hooked: " + e); }
          ilog(n ? "battle end: watched (" + n + " hooks) - the fight's objects are let go when its screen goes"
                 : "battle end: NOT watched (no OnDestroy found) - objects from a fight stay held after it");
        })();
        var dirtyRows = {}, drawHooked = false;
        function flushRows() {
          var keys = Object.keys(dirtyRows); if (!keys.length) return;
          var rows = dirtyRows; dirtyRows = {};
          var t0 = Date.now();
          keys.forEach(function (k) {
            if (!liveRows[k]) return;   // destroyed since it was marked
            var t1 = Date.now();
            try { fix(new I.Object(rows[k])); } catch (e) { if (fails++ < 8) ilog("re-lay before drawing failed: " + e); }
            pf("fix", t1);
          });
          var ms = Date.now() - t0;
          if (ms >= perf.worst[0]) perf.worst = [ms, keys.length];
        }
        [["UpdateIconsActive", 0], ["Setup", 1]].forEach(function (d) {
          Interceptor.attach(P.method(d[0], d[1]).virtualAddress, {
            onEnter: function (args) { this.p = args[0]; },
            onLeave: function () {
              if (!patched) return;
              rowsSeen = true;
              liveRows[this.p.toString()] = true;
              if (d[0] === "Setup") partyLabels = {};   // a row set up (a new fight): label lists cached by an earlier fight's panel handles are stale
              // 11-04 (tester: "a stall on character switch - the lag we're used to, a notch or two worse"): the game
              // updates a row many times in one frame on a switch, and each update was a full re-lay (up to 128 in a
              // burst). Now a row is only marked, and laid out once just before the frame is drawn (flushRows, from
              // Canvas.SendWillRenderCanvases) - same frame, so nothing is drawn at the game's place. Without that hook,
              // at once as before.
              perf.calls++;
              if (drawHooked) { dirtyRows[this.p.toString()] = this.p; return; }
              var t0 = Date.now();
              try { fix(new I.Object(this.p)); } catch (e) { if (fails++ < 8) ilog("fix after " + d[0] + " failed: " + e); }
              pf("fix", t0);
            }
          });
        });
        // Reawakened (10-17): "Limit damage size" (limitdmgscale). A limit break runs from SpecialSkillCommandEntity.
        // OnStartForLimitBreak to its OnFinish / OnDispose (the hooks Reunion's limit break speed-up uses), +LB_GRACE ms.
        // First version scaled the DamageLabels the pool hands out then - the hit numbers over the enemies; the tester
        // meant the top-left total (below). DamageLabelManager is only looked up by the diagnostic.
        try {
          var img = I.domain.assembly("Assembly-CSharp").image, lbLive = {}, lbCount = 0, lbEnd = 0, LB_GRACE = 1500;
          var lbActive = function () { return lbCount > 0 || Date.now() - lbEnd < LB_GRACE; };
          var sse = img.class("Command.Battle.SpecialSkillCommandEntity");
          var m0 = function (n) { return sse.methods.find(function (x) { return x.name === n && x.parameterCount === 0; }); };
          Interceptor.attach(m0("OnStartForLimitBreak").virtualAddress, { onEnter: function (a) { var k = a[0].toString(); if (!lbLive[k]) { lbLive[k] = 1; lbCount++; } } });
          ["OnFinish", "OnDispose"].forEach(function (n) {
            var m = m0(n); if (!m) return;
            Interceptor.attach(m.virtualAddress, { onEnter: function (a) { var k = a[0].toString(); if (lbLive[k]) { delete lbLive[k]; lbCount--; lbEnd = Date.now(); } } });
          });
          // 10-17 (tester + probe): the number wanted is the limit break's running total at the top left, which is
          // LimitComboPresenter._totalDamageText - not the DamageLabels over the enemies.
          // Every 500 ms while a battle screen exists, that text gets its original scale x limitdmgscale. The presenter is
          // looked up by Unity only when the cached one is gone; its text's scale is read back once to see if the game
          // animates it.
          var LCP = img.class("Command.Battle.LimitComboPresenter"), UOb = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Object");
          var lcp = null, lcpText = null, lcpOrig = null, lcpLogged = false, lcpChecked = false, lastSearch = 0;
          function alive(o) { try { return !!o && !o.isNull() && UOb.method("op_Implicit", 1).invoke(o); } catch (e) { return false; } }
          function sizeTotal() {
            if (!alive(lcp)) {
              lcp = null; lcpText = null;
              if (Date.now() - lastSearch < 5000 && !lbActive()) return;   // no presenter: look again every 5 s, or at once in a limit break
              lastSearch = Date.now();
              var arr = UOb.method("FindObjectsOfType", 1).invoke(LCP.type.object);
              if (!arr.length) return;
              lcp = pin(arr.get(0));
              var tx = lcp.field("_totalDamageText").value; if (tx.isNull()) { lcp = null; return; }
              lcpText = pin(tx.method("get_transform").invoke());
              lcpOrig = lcpText.method("get_localScale").invoke().field("x").value;
              // 10-17 (tester): a long total wrapped its last digit onto a second line - the text box is a fixed width and
              // scaling shrinks the box with the text. One line always: no word wrap, and run past the box (Overflow = 0).
              try {
                tx.method("set_enableWordWrapping", 1).invoke(false);
                var om = tx.tryMethod("set_overflowMode", 1); if (om) om.invoke(0);
                if (!lcpLogged) ilog("limit damage size: total text set to one line (no wrap, overflow)");
              } catch (e) { if (fails++ < 8) ilog("limit damage size: one-line: " + e); }
              if (!lcpLogged) { lcpLogged = true; ilog("limit damage size: total text found (" + nm(lcpText) + " < " + nm(lcpText.method("get_parent").invoke()) + "), scale " + lcpOrig.toFixed(2)); }
            }
            var want = lcpOrig * (patched ? L.limitdmgscale : 1), v = lcpText.method("get_localScale").invoke();
            if (Math.abs(v.field("x").value - want) < 0.001) return;
            v.field("x").value = want; v.field("y").value = want; lcpText.method("set_localScale").invoke(v);
            if (!lcpChecked && Math.abs(want - lcpOrig) > 0.01) {
              lcpChecked = true;
              var t = lcpText;
              setTimeout(function () { I.perform(function () { try { var now = t.method("get_localScale").invoke().field("x").value; ilog("limit damage size: total text x" + L.limitdmgscale + ", 300 ms later scale " + now.toFixed(2) + (Math.abs(now - want) > 0.01 ? " (the game animates it)" : " (kept)")); } catch (e) {} }, "main"); }, 300);
            }
          }
          setInterval(function () {
            if (!rowsSeen) return;   // only once a battle screen exists (Unity lookups crash the game during start-up)
            I.perform(function () { try { sizeTotal(); } catch (e) { lcp = null; if (fails++ < 8) ilog("limit damage size: " + e); } }, "main");
          }, 500);
          ilog("limit damage size: watching " + LCP.type.name + "._totalDamageText");
          // ---- Diagnostic (10-17): scaling DamageLabel's transform is kept but changes nothing on screen, so find what
          // actually draws a limit break's numbers. Dormant unless <game>\ffec-probe-damage.txt exists. Writes
          // [probe] lines: the DamageLabel class, the classes holding the damage-number fields seen in the metadata,
          // every call into them during a limit break (+1.5 s), and the object tree under the first labels shown.
          var probeOn = false; try { File.readAllText(GD + "\\ffec-probe-damage.txt"); probeOn = true; } catch (e) {}
          if (probeOn) setTimeout(function () {
            I.perform(function () {
              try {
                var mgr = img.tryClass("Command.Battle.DamageLabelManager");
                var getters = mgr ? mgr.methods.filter(function (m) { return m.name === "GetDamageLabel"; }) : [];
                if (!getters.length) { ilog("[probe] no Command.Battle.DamageLabelManager.GetDamageLabel"); return; }
                probeDamage(img, mgr, getters, lbActive);
              } catch (e) { ilog("[probe] " + e); }
            });
          }, 3000);
        } catch (e) { ilog("limit damage size NOT installed: " + e); }
        function probeDamage(img, mgr, getters, lbActive) {
          function plog(s) { ilog("[probe] " + s); }
          try {
            var DL = getters[0].returnType.class, hooked = 0, calls = 0, perMethod = {};
            var desc = function (c) { return c.type.name + " : " + (c.parent ? c.parent.type.name : "-") + " | fields " + c.fields.map(function (f) { return f.name + ":" + f.type.name; }).join(", ") + " | methods " + c.methods.map(function (m) { return m.name + "(" + m.parameterCount + ")"; }).join(", "); };
            plog("label class " + desc(DL));
            plog("manager class " + desc(mgr));
            // 10-17 (tester): the number wanted is the limit break's running total at the TOP LEFT of the screen, not the
            // hit numbers on enemies - so look for total-damage / hit-counter displays first.
            var WANT = ["_totalDamageText", "totalDamageLabel", "_hitCounter", "_totalDamage", "beforeTotalDamage", "_limitComboBonusText",
                        "_limitComboBonusTransform", "chainDamageLabels", "_firstDamageLabelRoot", "_hpNumberDamageAnimator"];
            var WANT_M = ["AddTotalDamage", "CountUpHitCount", "SetHitCount", "AddHitCount"];
            var owners = [], t0 = Date.now();
            img.classes.forEach(function (c) {
              try {
                var hit = c.fields.filter(function (f) { return WANT.indexOf(f.name) >= 0; }).map(function (f) { return f.name + ":" + f.type.name; })
                  .concat(c.methods.filter(function (m) { return WANT_M.indexOf(m.name) >= 0; }).map(function (m) { return m.name + "()"; }));
                if (hit.length) { owners.push(c); plog("owner " + c.type.name + ": " + hit.join(", ")); }
              } catch (e) {}
            });
            plog("scanned classes in " + (Date.now() - t0) + " ms; " + owners.length + " owners");
            owners.slice(0, 12).forEach(function (c) { plog("owner detail " + desc(c)); });
            // the first time each owner is used during a limit break, its object tree (if it is a component on screen)
            var treed = {}, Comp = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Component");
            function ownerTree(c, self) {
              if (treed[c.name] || !c.isSubclassOf(Comp, false)) return;
              treed[c.name] = true;
              setTimeout(function () {
                I.perform(function () {
                  try {
                    var t = new I.Object(self).method("get_transform").invoke(), path = [], p = t;
                    for (var d = 0; d < 8 && !p.isNull(); d++) { path.push(p.method("get_gameObject").invoke().method("get_name").invoke().content); p = p.method("get_parent").invoke(); }
                    var out = []; tree(t, 0, out);
                    plog(c.name + " object path " + path.join(" < ") + "\n" + out.join("\n"));
                  } catch (e) { plog(c.name + " tree: " + e); }
                }, "main");
              }, 50);
            }
            [DL, mgr].concat(owners.slice(0, 12)).forEach(function (c) {
              c.methods.forEach(function (m) {
                if (hooked >= 160 || m.virtualAddress.isNull() || m.isGeneric) return;
                var name = c.name + "." + m.name + "(" + m.parameterCount + ")";
                try {
                  Interceptor.attach(m.virtualAddress, { onEnter: function (a) {
                    if (!lbActive() || calls >= 400) return;
                    perMethod[name] = (perMethod[name] || 0) + 1;
                    if (perMethod[name] <= 5) { calls++; plog("LB call " + name + " #" + perMethod[name]); }
                    if (!m.isStatic && c !== DL && c !== mgr) { try { ownerTree(c, a[0]); } catch (e) {} }
                  } });
                  hooked++;
                } catch (e) {}
              });
            });
            plog(hooked + " methods hooked; logging calls during limit breaks");
            var trees = 0;
            function tree(t, depth, out) {
              var v = t.method("get_localScale").invoke(), go = t.method("get_gameObject").invoke();
              out.push(new Array(depth + 1).join("  ") + (go.method("get_name").invoke().content || "?") + " scale " + v.field("x").value.toFixed(2) + (go.method("get_activeSelf").invoke() ? "" : " (inactive)"));
              var n = t.method("get_childCount").invoke();
              if (depth < 3) for (var i = 0; i < Math.min(n, 12); i++) tree(t.method("GetChild", 1).invoke(i), depth + 1, out);
            }
            getters.forEach(function (m) {
              Interceptor.attach(m.virtualAddress, { onLeave: function (r) {
                if (r.isNull() || !lbActive() || trees >= 2) return;
                trees++;
                try {
                  var t = new I.Object(r).method("get_transform").invoke(), path = [], p = t;
                  for (var d = 0; d < 8 && !p.isNull(); d++) { path.push(p.method("get_gameObject").invoke().method("get_name").invoke().content); p = p.method("get_parent").invoke(); }
                  plog("label path " + path.join(" < "));
                  var out = []; tree(t, 0, out); plog("label tree\n" + out.join("\n"));
                } catch (e) { plog("tree: " + e); }
              } });
            });
          } catch (e) { plog("failed: " + e); }
        }
        // ---- Layout probe (10-19): the full-limit glow stays where the limit bar was before the main panel moved up.
        // Dormant unless <game>\ffec-probe-layout.txt exists. Every 2 s in battle: the active objects under the player
        // status canvas (the PlayerStatusPresenter's parent), logged in full once and then as what appeared / went away,
        // with each one's anchored position; plus the PlayerStatusPresenter's fields once. 40 log entries at most.
        var layoutProbe = false; try { File.readAllText(GD + "\\ffec-probe-layout.txt"); layoutProbe = true; } catch (e) {}
        var probeSeen = null, probeLogs = 0, probeFields = false;
        function probeLayout() {
          if (!layoutProbe || !lastPS || probeLogs >= 1) return;
          I.perform(function () {
            try {
              var ps = lastPS; if (ps.isNull()) return;
              if (!probeFields) {
                probeFields = true;
                var f = []; ps.class.fields.forEach(function (x) { if (!x.isStatic) f.push(x.name + ":" + x.type.name); });
                ilog("[layout probe] PlayerStatusPresenter fields: " + f.join(", "));
              }
              var root = ps.method("get_transform").invoke(), top = root.method("get_parent").invoke(); if (top.isNull()) top = root;
              var now = {}, count = 0;
              (function walk(t, path, depth) {
                if (count++ > 1500) return;
                if (!t.method("get_gameObject").invoke().method("get_activeInHierarchy").invoke()) return;
                var pos = ""; try { if (t.class.name === "RectTransform") { var a = v2(t, "get_anchoredPosition"); pos = " (" + a[0].toFixed(0) + "," + a[1].toFixed(0) + ")"; } } catch (e) {}
                now[path] = pos;
                if (depth < 9) for (var i = 0, n = t.method("get_childCount").invoke(); i < n; i++) { var c = t.method("GetChild", 1).invoke(i); walk(c, path + "/" + nm(c), depth + 1); }
              })(top, nm(top), 0);
              if (!probeSeen) {
                probeLogs++; ilog("[layout probe] " + Object.keys(now).length + " active objects; CharacterInfoRoot " + (lastCI ? v2(lastCI, "get_anchoredPosition").map(function (v) { return v.toFixed(0); }).join(",") : "?"));
                Object.keys(now).forEach(function (k) { ilog("[layout probe]   " + k + now[k]); });
              } else {
                var on = Object.keys(now).filter(function (k) { return !(k in probeSeen); }), off = Object.keys(probeSeen).filter(function (k) { return !(k in now); });
                if (on.length || off.length) {
                  probeLogs++; ilog("[layout probe] change: +" + on.length + " -" + off.length);
                  on.slice(0, 60).forEach(function (k) { ilog("[layout probe]   + " + k + now[k]); });
                  off.slice(0, 60).forEach(function (k) { ilog("[layout probe]   - " + k); });
                }
              }
              probeSeen = now;
            } catch (e) { if (probeLogs++ < 40) ilog("[layout probe] " + e); }
          }, "main");
        }
        // 10-19: the limit charged trail, every 250 ms: positions (anchored, local, world) of LimitBreakChargedAnimation and
        // everything under it, and their components (once). Logged when anything changes; 80 lines at most.
        var chargedProbe = { last: "", logs: 0, comps: {} };
        function probeCharged() {
          if (!layoutProbe || !lastCI || chargedProbe.logs >= 80) return;
          I.perform(function () {
            try {
              var root = lastCI.method("get_parent").invoke(), holder = null;
              for (var i = 0, n = root.method("get_childCount").invoke(); i < n; i++) { var c = root.method("GetChild", 1).invoke(i); if (nm(c) === "LimitBreakChargedAnimation") holder = c; }
              if (!holder) return;
              var parts = [];
              (function walk(t, path, depth) {
                var go = t.method("get_gameObject").invoke(), act = go.method("get_activeInHierarchy").invoke();
                var lp = t.method("get_localPosition").invoke(), wp = t.method("get_position").invoke();
                var a = ""; try { if (t.class.name === "RectTransform") { var v = v2(t, "get_anchoredPosition"); a = " a(" + v[0].toFixed(1) + "," + v[1].toFixed(1) + ")"; } } catch (e) {}
                parts.push(path + (act ? "" : " [off]") + a + " l(" + lp.field("x").value.toFixed(1) + "," + lp.field("y").value.toFixed(1) + ") w(" + wp.field("x").value.toFixed(2) + "," + wp.field("y").value.toFixed(2) + ")");
                if (!chargedProbe.comps[path]) {
                  chargedProbe.comps[path] = true;
                  try {
                    var arr = go.method("GetComponents", 1).invoke(I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Component").type.object), names = [];
                    for (var j = 0; j < arr.length; j++) names.push(arr.get(j).class.namespace + "." + arr.get(j).class.name);
                    ilog("[charged probe] components " + path + ": " + names.join(", "));
                  } catch (e) { ilog("[charged probe] components " + path + ": " + e); }
                }
                if (depth < 3) for (var k = 0, m = t.method("get_childCount").invoke(); k < m; k++) { var ch = t.method("GetChild", 1).invoke(k); walk(ch, path + "/" + nm(ch), depth + 1); }
              })(holder, "LBCA", 0);
              var line = parts.join(" | ");
              if (line !== chargedProbe.last) { chargedProbe.last = line; chargedProbe.logs++; ilog("[charged probe] " + line); }
            } catch (e) { if (chargedProbe.logs++ < 80) ilog("[charged probe] " + e); }
          }, "main");
        }
        if (layoutProbe) { ilog("[layout probe] on"); setInterval(probeLayout, 2000); setInterval(probeCharged, 250); }
        // ---- Timer probe (10-20): for a countdown on each buff/debuff icon in its last 9 seconds. Dormant unless
        // <game>\ffec-probe-timers.txt exists. Logs [timer probe] lines: every class whose name looks like a status icon
        // or its data (fields and methods), the icon info objects of the first icon rows laid out (every field's value),
        // each icon's object tree with its components and texts, and then every 2 s the numbers of one icon's info and
        // icon component - to see which field counts the time down. 300 lines at most.
        var timerProbe = false; try { File.readAllText(GD + "\\ffec-probe-timers.txt"); timerProbe = true; } catch (e) {}
        var timerLogs = 0, timerRows = 0, timerSeen = {}, timerWatch = null, timerSamples = 0;
        function tlog(s) { if (timerLogs++ < 300) ilog("[timer probe] " + s); }
        function cdesc(c) {
          var f = [], m = [];
          for (var k = c; k && k.name !== "Object" && k.name !== "MonoBehaviour"; k = k.parent) {
            k.fields.forEach(function (x) { f.push((x.isStatic ? "static " : "") + x.name + ":" + x.type.name); });
            k.methods.forEach(function (x) { m.push(x.name + "(" + x.parameterCount + ")"); });
          }
          return c.type.name + " : " + (c.parent ? c.parent.type.name : "-") + " | fields " + f.join(", ") + " | methods " + m.slice(0, 80).join(", ");
        }
        function fvals(o) {                          // instance field values: numbers, bools, strings; objects by class
          var out = [];
          for (var k = o.class || o.type.class; k && k.name !== "Object" && k.name !== "MonoBehaviour" && k.name !== "ValueType"; k = k.parent) {
            k.fields.forEach(function (x) {
              if (x.isStatic) return;
              try {
                var v = o.field(x.name).value;
                if (v === null || v === undefined) out.push(x.name + "=null");
                else if (typeof v === "number" || typeof v === "boolean") out.push(x.name + "=" + v);
                else if (v.content !== undefined) out.push(x.name + "=\"" + v.content + "\"");
                else if (v.class) out.push(x.name + "=<" + v.class.name + ">");
                else out.push(x.name + "=" + String(v));
              } catch (e) { out.push(x.name + "=?"); }
            });
          }
          return out.join(", ");
        }
        function tree(t, depth, out, path) {
          var go = t.method("get_gameObject").invoke(), comps = [];
          try {
            var arr = go.method("GetComponents", 1).invoke(I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Component").type.object);
            for (var j = 0; j < arr.length; j++) {
              var c = arr.get(j), txt = "";
              try { if (/Text/.test(c.class.name)) txt = " \"" + c.method("get_text").invoke().content + "\""; } catch (e) {}
              comps.push(c.class.name + txt);
            }
          } catch (e) { comps.push("?" + e); }
          out.push(path + (go.method("get_activeSelf").invoke() ? "" : " [off]") + " : " + comps.join(", "));
          if (depth < 5) for (var i = 0, n = t.method("get_childCount").invoke(); i < n; i++) { var ch = t.method("GetChild", 1).invoke(i); tree(ch, depth + 1, out, path + "/" + nm(ch)); }
        }
        function probeTimers(p, list, n) {
          if (timerRows === 0) {                     // once: the classes
            var img = I.domain.assembly("Assembly-CSharp").image, hits = 0;
            img.classes.forEach(function (c) {
              if (hits < 40 && /StatusEffectIcon|StatusIcon|BuffDebuff|StatusEffect(Info|Data|View|Presenter|Model)|StatusChangeIcon|EnemyStatus|TargetStatus|BuffIcon|DebuffIcon/.test(c.name)) {
                hits++; tlog("class " + cdesc(c));
              }
            });
          }
          if (!n || timerRows >= 4) return;
          var key = p.handle.toString(); if (timerSeen[key]) return; timerSeen[key] = true; timerRows++;
          tlog("row " + timerRows + " (" + nm(p.method("get_transform").invoke().method("get_parent").invoke()) + "): " + n + " icons; presenter " + fvals(p));
          for (var i = 0; i < n && i < 4; i++) {
            var info = list.method("get_Item", 1).invoke(i);
            tlog("  info " + i + " <" + (info.class || info.type.class).name + "> " + fvals(info));
            var icon = info.field("statusIcon").value;
            if (icon.isNull()) continue;
            tlog("  icon " + i + " <" + icon.class.name + "> " + fvals(icon));
            if (i === 0 && timerRows === 1) {
              tlog("  icon class " + cdesc(icon.class));
              var out = []; tree(icon.method("get_transform").invoke(), 0, out, nm(icon.method("get_transform").invoke()));
              out.forEach(function (l) { tlog("    " + l); });
              timerWatch = { info: info, icon: icon };
            }
          }
          if (timerWatch && !timerWatch.timer) {     // then the numbers of the first icon, every 2 s
            timerWatch.timer = setInterval(function () {
              if (timerSamples++ >= 25) { clearInterval(timerWatch.timer); return; }
              I.perform(function () {
                try { tlog("watch t+" + (timerSamples * 2) + "s info " + fvals(timerWatch.info) + " | icon " + fvals(timerWatch.icon)); }
                catch (e) { tlog("watch: " + e); clearInterval(timerWatch.timer); }
              }, "main");
            }, 2000);
          }
        }
        if (timerProbe) ilog("[timer probe] on");
        // Live layout: the rows on screen right now, found by Unity (only live objects), laid out again with the new values.
        var UO = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Object"), relayouts = 0, rowsSeen = false;
        function relayoutAll() {
          I.perform(function () {
            try {
              var arr = UO.method("FindObjectsOfType", 1).invoke(P.type.object), n = arr.length;
              for (var i = 0; i < n; i++) { try { fix(arr.get(i)); } catch (e) { if (fails++ < 8) ilog("relayout failed: " + e); } }
              if (relayouts++ < 40) ilog("layout changed: " + layoutSig + " -> " + n + " icon rows re-laid");
            } catch (e) { ilog("relayout: " + e); }
          }, "main");
        }
        // 10-17: a re-lay asks Unity for objects, which crashes the game while it is still starting (access violation
        // at 0x350, then the game closed). So: the values read at start-up are just taken, and a re-lay happens only
        // once the game has laid out an icon row itself (rowsSeen) - i.e. a battle screen exists.
        function tick() {
          applyPatches();
          var sig = JSON.stringify(L);
          if (layoutSig === null) { layoutSig = sig; return; }
          if (sig !== layoutSig) { layoutSig = sig; if (patched && rowsSeen) relayoutAll(); }
        }
        tick();
        setInterval(tick, 1000);
        setInterval(function () { if (patched && rowsSeen) I.perform(function () { try { relabel(); } catch (e) { if (fails++ < 8) ilog("relabel: " + e); } try { relift("by the 150 ms check"); if (mainJob) liftMini(mainJob); } catch (e) { if (fails++ < 8) ilog("relift: " + e); } }, "main"); }, 150);
        // 10-21 (Ed, video): when an enemy first targets the party, the three target labels still showed for one frame at
        // the game's height and then dropped into place - the label is switched on at the game's position, and none of the
        // hooks above runs before that frame is drawn. Unity calls Canvas.SendWillRenderCanvases every frame right before
        // it draws the UI: after it, each label (and the main panel) is checked - one position read - and placed again if
        // the game moved it. So the game's position is never drawn.
        try {
          var CV = I.domain.assembly("UnityEngine.UIModule").image.class("UnityEngine.Canvas"), swr = CV.tryMethod("SendWillRenderCanvases", 0), drawFixes = 0, liveCheck = null;
          if (!swr) ilog("before drawing: Canvas.SendWillRenderCanvases not found - labels are placed by the hooks and the 150 ms check only");
          else {
            Interceptor.attach(swr.virtualAddress, { onEnter: function () {
              if (!patched || !rowsSeen) return;
              try { flushRows(); } catch (e) { if (fails++ < 8) ilog("flush: " + e); }
            }, onLeave: function () {
              if (!patched || !rowsSeen) return;
              var t0 = Date.now();
              if (!UOL) UOL = I.domain.assembly("UnityEngine.CoreModule").image.class("UnityEngine.Object");
              if (!liveCheck) liveCheck = UOL.method("op_Implicit", 1);
              Object.keys(labelJobs).forEach(function (k) {
                var j = labelJobs[k];
                try {
                  if (!liveCheck.invoke(j.t)) { delete labelJobs[k]; return; }
                  var cur = v2(j.t, "get_anchoredPosition"), m = moved[k];
                  if (m && Math.abs(cur[0] - m.wx) < 0.01 && Math.abs(cur[1] - m.wy) < 0.01) return;
                  var dd = j.dxy(); placeLabel(j.t, dd[0], dd[1], j.where);
                  if (drawFixes++ < 6) ilog("before drawing: " + j.where + " was at (" + cur[0].toFixed(1) + "," + cur[1].toFixed(1) + "); placed again");
                } catch (e) { delete labelJobs[k]; }
              });
              try { relift("before drawing"); } catch (e) {}
              pf("draw", t0);
            } });
            drawHooked = true;
            ilog("before drawing: labels and the main panel are checked every frame, icon rows laid out once per frame (Canvas.SendWillRenderCanvases)");
          }
        } catch (e) { ilog("before drawing: not installed: " + e); }
        // 11-04 (lag in and after limit breaks): the [panels] / [layout snap] measurements (10-21) ran for everyone - a walk
        // of the panel tree every 100 ms through a limit break and 4 s after. Now only with ffec-probe-layout.txt or
        // ffec-measure-layout.txt in the game folder, like the other probes.
        if (layoutProbe || measuring) setInterval(function () { if (!rowsSeen) return; try { probePanels(lbCount > 0, lbEnd ? Date.now() - lbEnd : 1e9); snapTick(lbCount > 0); } catch (e) { if (fails++ < 8) ilog("panels: " + e); } }, 100);
        ilog("ready (on=" + patched + ")");
      } catch (e) { ilog("NOT installed: " + e); }
    });
  }
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x138BAC0  Command.Battle.CharacterStatusEffectIconPresenter.<>c__DisplayClass37_0.<Setup>b__15(Int64)
//   0x1381692  inside +0x82 of Command.Battle.CharacterStatusEffectIconPresenter.UpdateIconsActive()
