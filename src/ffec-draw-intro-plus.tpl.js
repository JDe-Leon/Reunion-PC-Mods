// ---- ffec-draw-intro-plus (PC port of Nyx's Android draw intro mod, 11-10). Added to Reunion by the
// "Reunion Draw Intro Patch" batch file; replaces core's drawoutfit / drawmatch / drawcast (the patcher keeps those off).
//  * Who: Cloud, Zack, young Sephiroth, Sephiroth (Original), Angeal, Glenn, Matt - every one switched on in the Mods
//    menu (Draws) is in the pool, one picked at random per intro (none on: Cloud). They play Cloud's own intro moves.
//  * Outfit + Sword (3.0, as the Android/iOS "Outfit + Sword" row): "drawoutfitsel" = "pair" (a random outfit with its
//    own sword), "mix" (a random outfit, any of that character's swords) or "off" (Default: the character's default
//    outfit and sword; Cloud then gets the game's own intro). Without that key, the 2.x switches are read: "drawmix" true
//    = mix, "drawpair" false = Default, else pair.
//  * Murasame draws (the game's own costume check already says "wear the costume") are left alone when Cloud is picked;
//    another swordsman replaces them too.
//  * Face fix for the non-Cloud swordsmen: face bones keep the character's own rest offsets under Cloud's animation.
//  * Hair fix (always on), non-Cloud swordsmen: the spring managers get "cancel move" (body travel
//    kept out of hair/coat momentum; Cloud's intro settings copied, else hips at drawhaircancel 0.8), and hair bones
//    (phy_hair*) are kept softly within drawhairdeg (default 20) degrees of the outfit's rest shape.
//  * Coat fix (always on), every swapped-in model: springs at full rate, collider radii x drawcoatpad
//    (default 1.2) so coats clip through legs less.
//  * Hair springs rest at the outfit's own angles, not the Cloud pose they start in (2.2), and hair bones without a
//    Spring that Cloud's animation turns (Zack 20016's bang roots) are held at the outfit's own rest (2.3).
//  * Testing: "drawforce": "<character>:<outfit>" in ffec-features.json picks that combination every time.
//  * The giant: Iron Giant, Astral Iron Giant or Unyielding Giant at random (no switch).
// The "wear the costume?" check in GachaCutsceneMainBase.Setup (call ; cmp eax,1 ; jne) is found by scanning Setup's
// x64 code, so a game update that moves it does not need a new fixed address.
// Logged to ffec-gadget.log as [draw-intro+].
(function () {
  // loaded once: from Reunion's mod list, or by the patched Mods menu file if the list was written without it
  if (globalThis.__ffecDrawIntroPlus) return;
  globalThis.__ffecDrawIntroPlus = true;
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function wlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [draw-intro+] " + s + "\n"); f.close(); } catch (e) {} }
  // per character id: pairs [costume id, its weapon id], swords [every weapon id of the character] (from the master data)
  var DATA = __DRAWDATA__;
  var WHO = [["drawch_cloud", 1, "Cloud", true], ["drawch_zack", 20, "Zack", false], ["drawch_ysephiroth", 49, "young Sephiroth", false], ["drawch_sephiroth", 60, "Sephiroth", false], ["drawch_angeal", 56, "Angeal", false], ["drawch_glenn", 50, "Glenn", false], ["drawch_matt", 51, "Matt", false]];
  var readAt = 0, cfg = { mode: "pair", who: [1], his: false }, hisSaid = false, own = false, pickMode = "pair";
  function conf() {
    var t = Date.now(); if (t - readAt < 1000) return cfg; readAt = t;
    var j = {}; try { j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); } catch (e) { return cfg; }
    var who = WHO.filter(function (w) { return w[3] ? j[w[0]] !== false : j[w[0]] === true; }).map(function (w) { return w[1]; });
    // Reunion's own draw intro switches on = its hooks run too; ours stands down rather than fight over the same intro
    var his = j.drawoutfit === true || j.drawcast === true;
    if (his && !hisSaid) { hisSaid = true; wlog("Reunion's own draw intro switch (drawoutfit/drawcast) is on - this mod stands down while it is"); }
    if (!his) hisSaid = false;
    var sel = ["pair", "mix", "off"].indexOf(j.drawoutfitsel) >= 0 ? j.drawoutfitsel : j.drawmix === true ? "mix" : j.drawpair !== false ? "pair" : "off";
    var md = sel === "off" ? "base" : sel;
    // Default with only Cloud picked = the game's own intro, nothing loaded
    if (md === "base" && (!who.length || (who.length === 1 && who[0] === 1)) && typeof j.drawforce !== "string") md = null;
    cfg = { mode: his ? null : md, who: who.length ? who : [1], his: his, force: typeof j.drawforce === "string" ? j.drawforce : "" };
    return cfg;
  }
  var nameOfChar = function (id) { var w = WHO.filter(function (x) { return x[1] === id; })[0]; return w ? w[2] : "ch" + id; };
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { wlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var img = I.domain.assembly("Assembly-CSharp").image;
        var core = I.domain.assembly("UnityEngine.CoreModule").image;
        var p3 = function (n) { return ("00" + n).slice(-3); };
        var Base = img.class("Command.OutGame.Gacha.GachaCutsceneMainBase");
        var Setup = Base.method("Setup", 1);
        // the "wear the costume?" check: call [draw info] ; cmp eax,1 ; jne. Every such spot in Setup is collected; the one
        // Reunion's core uses on game 4.0.0 (GameAssembly+0x917F10) wins if it is among them, else the first.
        var ga = Process.getModuleByName("GameAssembly.dll").base, KNOWN = ga.add(0x917F10);
        var cands = [], a = Setup.virtualAddress, prev = null;
        for (var i = 0; i < 4000; i++) {
          var ins;
          try { ins = Instruction.parse(a); } catch (e) { break; }
          if (ins.mnemonic === "int3") break;
          if (prev && prev.mnemonic === "call" && ins.mnemonic === "cmp" && /^eax, 1$/.test(ins.opStr)) {
            try { if (Instruction.parse(ins.next).mnemonic === "jne") cands.push(a); } catch (e) {}
          }
          prev = ins; a = ins.next;
        }
        if (!cands.length) throw new Error("costume check not found in Setup");
        var chk = cands.filter(function (c) { return c.equals(KNOWN); })[0] || cands[0];
        wlog("costume check at GameAssembly+0x" + chk.sub(ga).toString(16) + " (Setup+0x" + chk.sub(Setup.virtualAddress).toString(16) + "; " + cands.length + " candidate(s))");
        var APM = img.class("Command.Data.AssetPathManager");
        var charPath = APM.method("GetCharacter3DAssetPath", 2), weapPath = APM.method("GetWeapon3DAssetPath", 2);
        var loadGeneric = img.class("Command.AssetManager").methods.filter(function (m) { return m.name === "LoadAssetAsync" && m.parameterCount === 2; })[0];
        var subGeneric = I.domain.assembly("UniRx").image.class("UniRx.ObservableExtensions").methods.filter(function (m) { return m.name === "Subscribe" && m.parameterCount === 2 && m.parameters[1].type.name.indexOf("System.Action") === 0; })[0];
        var Action1 = I.corlib.class("System.Action`1");
        var instantiate = core.class("UnityEngine.Object").methods.filter(function (m) { return m.name === "Instantiate" && m.parameterCount === 3 && m.parameters[1].type.name === "UnityEngine.Transform" && m.parameters[2].type.name === "System.Boolean"; })[0];
        var CAD = img.class("Command.Data.CharacterAssetData"), WAD = img.class("Command.Data.WeaponAssetData");
        // the game's arrays are copied into a plain list (they have no forEach)
        var compsOf = function (o, t) { var arr = o.method("GetComponentsInChildren", 2).overload("System.Type", "System.Boolean").bind(o).invoke(t, true), out = []; for (var i = 0; i < arr.length; i++) out.push(arr.get(i)); return out; };
        var nameOf = function (t) { return t.method("get_gameObject").invoke().method("get_name").invoke().content || ""; };
        var findDeep = function (t, pred) {
          var n = t.method("get_childCount").invoke();
          for (var i = 0; i < n; i++) { var c = t.method("GetChild").invoke(i); if (pred(nameOf(c))) return c; var d = findDeep(c, pred); if (d) return d; }
          return null;
        };
        var namesDeep = function (t, out) { var n = t.method("get_childCount").invoke(); for (var i = 0; i < n; i++) { var c = t.method("GetChild").invoke(i); out[nameOf(c)] = 1; namesDeep(c, out); } return out; };
        // ---- face fix: the intro's animation is generic - it puts Cloud's bone positions on bones of the same name, so
        // another face gets its face bones where Cloud's are. Each frame (Canvas.SendWillRenderCanvases, right before
        // drawing) every face bone the animation moved gets the difference between the character's own rest position and
        // Cloud's; the animation's own motion is kept. Always on for every swordsman but Cloud.
        var UOBJ = core.class("UnityEngine.Object"), OPI = new NativeFunction(UOBJ.method("op_Implicit", 1).virtualAddress, "bool", ["pointer", "pointer"]);
        var alive = function (o) { try { return !!o && !o.isNull() && !!OPI(o.handle, NULL); } catch (e) { return false; } };
        var eyes = [], eyeGen = -1, eyeFrames = 0, eyeLogs = 0;
        var v3 = function (v) { return [v.field("x").value, v.field("y").value, v.field("z").value]; };
        var findAll = function (t, pred, out) { var n = t.method("get_childCount").invoke(); for (var i = 0; i < n; i++) { var c = t.method("GetChild").invoke(i); if (pred(nameOf(c))) out.push(c); findAll(c, pred, out); } return out; };
        var setupEyes = function (model, origT) {
          eyes = []; eyeGen = gen; eyeFrames = 0;
          if (who === 1) return;
          var head = findDeep(model, function (n) { return /^(c_)?head$/i.test(n) || /^head/i.test(n) || /_head$/i.test(n); });
          if (!head) { if (eyeLogs++ < 8) wlog("face fix: no head bone"); return; }
          // 11-18 (tester: Zack "Tropical Beach", bare feet squashed "like shoes too small"): Cloud's animation puts Cloud's
          // POSITIONS on every bone it drives, not just the face - legs, feet, toes, spine, arms, hands (103 bones on Zack).
          // So the fix covers the whole body; Zack's foot is 3-4 cm longer and his shin ~6 cm, both were squeezed to Cloud's.
          // Same change as the Android and iOS mods (tester: "much better" / "looks good").
          var cmap = {}; (function walk(t) { var n = t.method("get_childCount").invoke(); for (var i = 0; i < n; i++) { var c = t.method("GetChild").invoke(i), cn = nameOf(c); if (!(cn in cmap)) cmap[cn] = c; walk(c); } })(origT);
          var bones = findAll(model, function (n) { return !/^phy_|\(Clone\)|^pfb_/i.test(n); }, []);
          bones.forEach(function (b) {
            var nm = nameOf(b), cb = cmap[nm]; if (!cb) return;
            var own = v3(b.method("get_localPosition").invoke()), cl = v3(cb.method("get_localPosition").invoke());
            var d = [own[0] - cl[0], own[1] - cl[1], own[2] - cl[2]];
            if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1e-6) return;
            eyes.push({ t: b, d: d, own: own, last: null, nm: nm, moved: 0 });
          });
          if (eyeLogs++ < 8) wlog("position fix: " + bones.length + " bones, " + eyes.length + " differ from Cloud's");
        };
        // ---- hair fix (11-10, tester: Zack's hair goes all over the place in the swings): the hair and coat bones (phy_*)
        // are the game's spring-bone physics (Spring / SpringManager). In the intro's fast moves and at its camera cuts (the
        // character jumps to a new spot) long chains whip far out. Each frame, after the physics has written them, a bone
        // more than drawhairdeg (default 20) degrees off its own rest pose is pulled back: past the limit only a quarter of
        // the extra swing is kept (a soft limit, no hard stop). On a jump of the hips of more than 0.5 units in one frame the
        // springs are reset when the spring classes have a reset method. Always on. Not for
        // Cloud. Logged: the spring classes once, then per intro how many bones and how far they swung.
        var hair = [], hairGen = -1, hairFrames = 0, hairLogs = 0, hairMax = 0, hairHits = 0, hairHip = null, hairLastHip = null, hairResets = [], hairJumps = 0, hairAnim = [];
        var TRK = core.class("UnityEngine.Transform");
        var qGetM = TRK.tryMethod("get_localRotation_Injected", 1), qSetM = TRK.tryMethod("set_localRotation_Injected", 1);
        var qGet = qGetM ? new NativeFunction(qGetM.virtualAddress, "void", ["pointer", "pointer", "pointer"]) : null;
        var qSet = qSetM ? new NativeFunction(qSetM.virtualAddress, "void", ["pointer", "pointer", "pointer"]) : null;
        var qBuf = Memory.alloc(16);
        var readQ = function (t) {
          if (qGet) { qGet(t.handle, qBuf, NULL); return [qBuf.readFloat(), qBuf.add(4).readFloat(), qBuf.add(8).readFloat(), qBuf.add(12).readFloat()]; }
          var q = t.method("get_localRotation").invoke(); return [q.field("x").value, q.field("y").value, q.field("z").value, q.field("w").value];
        };
        var writeQ = function (t, q) {
          if (qSet) { qBuf.writeFloat(q[0]); qBuf.add(4).writeFloat(q[1]); qBuf.add(8).writeFloat(q[2]); qBuf.add(12).writeFloat(q[3]); qSet(t.handle, qBuf, NULL); return; }
          var v = t.method("get_localRotation").invoke(); v.field("x").value = q[0]; v.field("y").value = q[1]; v.field("z").value = q[2]; v.field("w").value = q[3]; t.method("set_localRotation").invoke(v);
        };
        var qAng = function (x, y) { var d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2] + x[3] * y[3]; return 2 * Math.acos(Math.min(1, Math.abs(d))); };
        var qMul = function (a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; };
        var hairCfg = function () { var j = {}; try { j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); } catch (e) {} var d = Number(j.drawhairdeg); return { on: true, deg: d > 1 && d < 90 ? d : 20 }; };
        // the spring classes, looked up by name in every assembly (once)
        var springK = null;
        var springKinds = function () {
          if (springK) return springK;
          springK = [];
          try {
            I.domain.assemblies.forEach(function (asm) {
              try { asm.image.classes.forEach(function (k) { if (/^Spring(Manager|Bone)?$/.test(k.name)) springK.push(k); }); } catch (e) {}
            });
            springK.forEach(function (k) {
              wlog("hair: class " + (k.namespace ? k.namespace + "." : "") + k.name + " - fields " + k.fields.filter(function (f) { return !f.isStatic; }).map(function (f) { return f.name; }).join(", ") +
                "; methods " + k.methods.map(function (m) { return m.name + "/" + m.parameterCount; }).join(", "));
            });
          } catch (e) { wlog("! hair: spring classes: " + e); }
          return springK;
        };
        // 1.3: SpringBone.SpringManager's "cancel move" (_cancelMoveTransform + _cancelMoveRate) takes that transform's
        // travel out of the springs' momentum, so running / jumping / camera-cut jumps don't fling hair and coats. Cloud's
        // intro model's manager is read first: its settings are copied to the swordsman's (the transform matched by name);
        // if Cloud's has none, the swordsman's hips at rate drawhaircancel (default 0.8). Both managers logged.
        var smInfo = function (m) {
          var f = function (n) { try { return m.field(n).value; } catch (e) { return undefined; } };
          var ct = f("_cancelMoveTransform"), cn = "none";
          try { if (ct && !ct.isNull()) cn = nameOf(ct); } catch (e) {}
          var num = function (v) { return typeof v === "number" ? +v.toFixed(3) : v; };
          return { ct: ct, cn: cn, rate: num(f("_cancelMoveRate")), blend: num(f("_blendRate")), ts: num(f("_timeScale")), skip: f("_skipFrameCount") };
        };
        var setupCancelMove = function (model, origT) {
          var SM = springKinds().filter(function (k) { return k.name === "SpringManager"; })[0];
          if (!SM) { if (hairLogs < 8) wlog("hair: no SpringManager class - cancel move skipped"); return; }
          var mine = compsOf(model, SM.type.object), clouds = [];
          try { clouds = compsOf(origT, SM.type.object); } catch (e) {}
          var ci = clouds.length ? smInfo(clouds[0]) : null;
          var j = {}; try { j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); } catch (e) {}
          var defRate = Number(j.drawhaircancel); if (!(defRate >= 0 && defRate <= 1)) defRate = 0.8;
          mine.forEach(function (m, i) {
            var before = smInfo(m), tr = null, rate = defRate, src = "";
            if (ci && ci.cn !== "none") {
              tr = findDeep(model, function (n) { return n === ci.cn; }) || hairHip; rate = typeof ci.rate === "number" && ci.rate > 0 ? ci.rate : defRate; src = "Cloud's";
            } else { tr = hairHip; src = "hips"; }
            if (j.drawhaircancel === 0 || !tr) { if (hairLogs < 8) wlog("hair: manager " + i + " left as is (" + JSON.stringify(before, ["cn", "rate", "blend", "ts", "skip"]) + ")"); return; }
            if (before.cn !== "none" && before.rate > 0) { if (hairLogs < 8) wlog("hair: manager " + i + " already cancels " + before.cn + " at " + before.rate + " - left as is"); return; }
            try { m.method("set_CancelMoveTransform").invoke(tr); } catch (e) { m.field("_cancelMoveTransform").value = tr; }
            try { m.method("set_CancelMoveRate").invoke(rate); } catch (e) { m.field("_cancelMoveRate").value = rate; }
            try { m.field("_prevCancelMovePos").value = tr.method("get_position").invoke(); } catch (e) {}
            if (hairLogs < 8) wlog("hair: manager " + i + " cancel move " + nameOf(tr) + " at " + rate + " (" + src + "; was " + JSON.stringify(before, ["cn", "rate", "blend", "ts", "skip"]) + ")");
          });
          if (hairLogs < 8) wlog("hair: Cloud's intro manager " + (ci ? JSON.stringify(ci, ["cn", "rate", "blend", "ts", "skip"]) : "not found") + "; swordsman has " + mine.length);
        };
        // 1.4 (tester: Zack's leg poked through his coat, outfit 20005): the coat is spring bones kept off the body by the
        // springs' colliders (Spring._colliders). On the swapped-in model: the managers run every frame on every spring
        // (_skipFrameCount 0, _onlyImportantSpringBone false), and each collider's radius fields are scaled by drawcoatpad
        // (default 1.2; 1 = no change) so the coat is pushed off the legs a little earlier. Always on. Only this intro's own copy of the model is touched. Logged: the collider class once, then per intro.
        var coatLogs = 0;
        var setupCoat = function (model) {
          var j = {}; try { j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); } catch (e) {}
          var pad = Number(j.drawcoatpad); if (!(pad >= 1 && pad <= 2)) pad = 1.2;
          var kinds = springKinds();
          var SM = kinds.filter(function (k) { return k.name === "SpringManager"; })[0], SP = kinds.filter(function (k) { return k.name === "Spring"; })[0];
          var q = [];
          if (SM) compsOf(model, SM.type.object).forEach(function (m) {
            try { var s = m.field("_skipFrameCount").value; if (s) { m.field("_skipFrameCount").value = 0; q.push("skip " + s + "->0"); } } catch (e) {}
            try { if (m.field("_onlyImportantSpringBone").value === true) { m.field("_onlyImportantSpringBone").value = false; q.push("all springs on"); } } catch (e) {}
          });
          if (!SP) { if (coatLogs++ < 8) wlog("coat: no Spring class"); return; }
          var springs = compsOf(model, SP.type.object), seen = {}, cols = [], none = 0, structs = 0;
          springs.forEach(function (s) {
            var a; try { a = s.field("_colliders").value; } catch (e) { return; }
            if (!a || a.isNull() || !a.length) { none++; return; }
            for (var i = 0; i < a.length; i++) {
              var c = a.get(i);
              if (!c || (c.isNull && c.isNull())) continue;
              if (!(c instanceof I.Object)) { structs++; continue; }
              var key = c.handle.toString(); if (!seen[key]) { seen[key] = 1; cols.push(c); }
            }
          });
          if (cols.length && !setupCoat.said) {
            setupCoat.said = true;
            var k = cols[0].class, fl = [];
            for (var kk = k; kk && fl.length < 40; kk = kk.parent) { if (/^(Object|Component|Behaviour|MonoBehaviour)$/.test(kk.name)) break; kk.fields.forEach(function (f) { if (!f.isStatic) fl.push(f.name + ":" + f.type.name.replace(/^System\.|^UnityEngine\./, "")); }); }
            wlog("coat: collider class " + (k.namespace ? k.namespace + "." : "") + k.name + " - " + fl.join(", "));
          }
          var scaled = 0, eg = [];
          if (pad !== 1) cols.forEach(function (c) {
            for (var kk = c.class; kk; kk = kk.parent) {
              if (/^(Object|Component|Behaviour|MonoBehaviour)$/.test(kk.name)) break;
              kk.fields.forEach(function (f) {
                if (f.isStatic || !/radius/i.test(f.name) || f.type.name !== "System.Single") return;
                try { var v = c.field(f.name).value; if (!(v > 0)) return; c.field(f.name).value = v * pad; scaled++; if (eg.length < 4) eg.push(nameOf(c.method("get_transform").invoke()) + " " + f.name + " " + v.toFixed(3)); } catch (e) {}
              });
            }
          });
          if (coatLogs++ < 8) wlog("coat: " + springs.length + " springs (" + none + " without colliders), " + cols.length + " colliders" + (structs ? ", " + structs + " struct entries left alone" : "") + "; radius x" + pad + " on " + scaled + " field(s)" + (eg.length ? " e.g. " + eg.join(", ") : "") + (q.length ? "; managers: " + q.join(", ") : "; managers already full rate"));
        };
        var setupHair = function (model, origT) {
          hair = []; hairGen = gen; hairFrames = 0; hairMax = 0; hairHits = 0; hairJumps = 0; hairResets = []; hairLastHip = null; hairTick.cfg = null; hairAnim = []; hairHold = [];
          var hc = hairCfg(); if (!hc.on) return;
          // 1.3 (tester: young Sephiroth 49010 had a necklace up in his hair): only hair bones (phy_hair*) get the limit -
          // accessories and coats hang under gravity far from their rest pose, and the limit held them up
          findAll(model, function (n) { return /^phy_hair/i.test(n); }, []).forEach(function (b) { hair.push({ t: b, rest: readQ(b), nm: nameOf(b) }); });
          // 11-10 (tester: only some outfits): hair bones named like one of Cloud's get the intro's Cloud animation (if it
          // keys his hair) - logged per outfit, to tell that apart from plain spring swing
          try {
            var cn = namesDeep(origT, {}), shared = hair.filter(function (h) { return cn[h.nm]; }).map(function (h) { return h.nm; });
            // 2.2 (tester: Zack 20016's bangs swept to the side): each Spring keeps the rotation its bone had when it
            // started (_defaultLocalRotation) as the rest it springs back to. In the intro it starts after Cloud's
            // animation has put Cloud's angles on the bones of his names, so the bangs (phy_hair01_*, 140 deg apart
            // on Zack 20016) rest at Cloud's angle, pointing aside. Each hair bone's Spring is noted here; for the first
            // frame its rest is put back to the outfit's own (read here, before the animation has run) when it differs.
            var SPK = springKinds().filter(function (k) { return k.name === "Spring"; })[0], dlr = SPK && SPK.tryField("_defaultLocalRotation");
            if (dlr && !dlr.isStatic) {
              var byNm = {}; hair.forEach(function (h) { byNm[h.nm] = h; });
              compsOf(model, SPK.type.object).forEach(function (c) { try { var h = byNm[nameOf(c.method("get_transform").invoke())]; if (h) h.spr = c.handle.add(dlr.offset); } catch (e) {} });
            } else if (hairLogs < 8) wlog("hair: no Spring._defaultLocalRotation - rest fix skipped");
            // 2.3 (tester log, Zack 20016: "far from their own rest: phy_hair01_01 142 deg (no Spring), phy_hair01_02 127 deg
            // (no Spring)"): the bang roots are plain bones, no Spring - Cloud's animation sets them to Cloud's bang angle
            // every frame. Hair bones without a Spring that share a name with Cloud's are held at the outfit's own rest:
            // right before the springs run (SpringManager.ManualUpdate, which LateUpdate calls), so the strands hanging off them
            // swing from the right angle, and again before drawing.
            hairHold = hair.filter(function (h) { return !h.spr && cn[h.nm]; }); hairHoldMax = 0;
            if (hairHold.length) hookHold();
            if (hairLogs < 8) wlog("hair: " + hairHold.length + " hair bone(s) without a Spring, held at the outfit's own rest" + (hairHold.length ? " (" + hairHold.map(function (h) { return h.nm; }).slice(0, 10).join(", ") + ")" : ""));
            if (hairLogs < 8) wlog("hair: outfit " + outfit + " - " + shared.length + " of " + hair.length + " phy_ bones share a name with Cloud's" + (shared.length ? " (" + shared.slice(0, 10).join(", ") + (shared.length > 10 ? ", ..." : "") + ")" : ""));
          } catch (e) {}
          hairHip = findDeep(model, function (n) { return /^(c_)?hip$/i.test(n) || /^hips?$/i.test(n) || /^pelvis$/i.test(n); });
          // a reset on the spring components, for the camera cuts
          springKinds().forEach(function (k) {
            var rm = k.methods.filter(function (m) { return !m.isStatic && m.parameterCount === 0 && /reset|init/i.test(m.name) && !/^\./.test(m.name); });
            if (!rm.length) return;
            var pick = rm.filter(function (m) { return /reset/i.test(m.name); })[0] || rm[0];
            try { compsOf(model, k.type.object).forEach(function (c) { hairResets.push({ c: c, m: pick }); }); } catch (e) {}
          });
          try { setupCancelMove(model, origT); } catch (e) { wlog("! hair: cancel move: " + e); }
          if (hairLogs++ < 8) wlog("hair: " + hair.length + " phy_hair bones, limit " + hc.deg + " deg, hips " + (hairHip ? nameOf(hairHip) : "not found") + ", " + hairResets.length + " spring component(s) with a reset" + (hairResets.length ? " (" + hairResets[0].m.class.name + "." + hairResets[0].m.name + ")" : "") + (qGet && qSet ? "" : " (slow path)"));
        };
        var hairHold = [], hairHoldMax = 0, holdHooked = false;
        var holdApply = function () {
          for (var i = 0; i < hairHold.length; i++) {
            var h = hairHold[i]; if (!alive(h.t)) { hairHold = []; return; }
            var q = readQ(h.t), ang = qAng(q, h.rest);
            if (ang < 0.5 * Math.PI / 180) continue;
            if (ang > hairHoldMax) hairHoldMax = ang;
            writeQ(h.t, h.rest);
          }
        };
        var hookHold = function () {
          if (holdHooked) return; holdHooked = true;
          var SM = springKinds().filter(function (k) { return k.name === "SpringManager"; })[0], n = 0;
          if (SM) // ManualUpdate only: LateUpdate is a tiny stub that tail-calls it (iOS: mov w1,#1 ; b ManualUpdate, 8 bytes - too
          // short to hook safely), so this one hook covers both
          [["ManualUpdate", 1]].forEach(function (d) {
            var m = SM.tryMethod(d[0], d[1]); if (!m) return;
            try { Interceptor.attach(m.virtualAddress, { onEnter: function () { if (hairHold.length && hairGen === gen) try { holdApply(); } catch (e) { hairHold = []; } } }); n++; } catch (e) { wlog("! hair hold hook " + d[0] + ": " + e); }
          });
          wlog("hair hold: " + (n ? "before the springs run (" + n + " SpringManager hook(s))" : "no SpringManager hook - before drawing only"));
        };
        var hairTick = function () {
          if (hairGen !== gen) { hair = []; return; }
          hairFrames++;
          if (!hairTick.cfg || hairFrames % 60 === 0) hairTick.cfg = hairCfg();
          if (!hairTick.cfg.on) return;
          var L = hairTick.cfg.deg * Math.PI / 180;
          if (hairHold.length) { holdApply(); if (hairFrames === 90 && hairLogs < 8) wlog("hair: 1.5 s in, the held bone(s) had been turned up to " + (hairHoldMax * 180 / Math.PI).toFixed(0) + " deg off their own rest (0 = the animation left them alone)"); }
          {
            for (var a = 0; a < hair.length; a++) {
              var ha = hair[a]; if (!ha.spr) continue;
              var p0 = ha.spr, dq = [p0.readFloat(), p0.add(4).readFloat(), p0.add(8).readFloat(), p0.add(12).readFloat()];
              if (qAng(dq, ha.rest) < 0.5 * Math.PI / 180) continue;
              if (!ha.fixed) ha.fixed = hairAnim.push(ha.nm + " " + (qAng(dq, ha.rest) * 180 / Math.PI).toFixed(0));
              p0.writeFloat(ha.rest[0]); p0.add(4).writeFloat(ha.rest[1]); p0.add(8).writeFloat(ha.rest[2]); p0.add(12).writeFloat(ha.rest[3]);
            }
            if ((hairFrames === 30 || hairFrames === 300) && hairLogs++ < 8) wlog("hair: " + hair.filter(function (h) { return h.spr; }).length + " hair springs; rest put back to the outfit's own on " + hairAnim.length + (hairAnim.length ? " (" + hairAnim.slice(0, 12).join(" deg, ") + " deg)" : ""));
          }
          // a hair bone held far from its own rest (seen once on Zack 20016: bangs 140 deg off, the same every frame) is named,
          // with whether it has a Spring - should the rest fix above ever not be enough
          if (hairFrames === 90 && hairLogs < 8) try {
            var stuck = hair.filter(function (h) { return qAng(readQ(h.t), h.rest) > 60 * Math.PI / 180; }).map(function (h) { return h.nm + " " + (qAng(readQ(h.t), h.rest) * 180 / Math.PI).toFixed(0) + " deg" + (h.spr ? "" : " (no Spring)"); });
            if (stuck.length) wlog("hair: 1.5 s in, far from their own rest: " + stuck.slice(0, 8).join(", "));
          } catch (e) {}
          // camera cut: the hips jump -> reset the springs
          if (hairHip && hairResets.length) try {
            var p = v3(hairHip.method("get_position").invoke());
            if (hairLastHip) {
              var dx = p[0] - hairLastHip[0], dy = p[1] - hairLastHip[1], dz = p[2] - hairLastHip[2];
              if (dx * dx + dy * dy + dz * dz > 0.25) { hairJumps++; hairResets.forEach(function (r) { try { if (alive(r.c)) r.m.bind(r.c).invoke(); } catch (e) {} }); }
            }
            hairLastHip = p;
          } catch (e) {}
          for (var i = 0; i < hair.length; i++) {
            var h = hair[i];
            if (!alive(h.t)) { hair = []; return; }
            var q = readQ(h.t), r = h.rest;
            var d = qMul([-r[0], -r[1], -r[2], r[3]], q);
            if (d[3] < 0) d = [-d[0], -d[1], -d[2], -d[3]];
            var ang = 2 * Math.acos(Math.min(1, d[3]));
            if (ang > hairMax) hairMax = ang;
            if (ang <= L) continue;
            hairHits++;
            var tgt = L + (ang - L) * 0.25, s = Math.sin(ang / 2);
            if (s < 1e-6) continue;
            var k = Math.sin(tgt / 2) / s;
            writeQ(h.t, qMul(r, [d[0] * k, d[1] * k, d[2] * k, Math.cos(tgt / 2)]));
          }
          if (hairFrames === 300 && hairLogs++ < 8) wlog("hair: 5 s in - widest swing " + (hairMax * 180 / Math.PI).toFixed(0) + " deg, " + hairHits + " bone-frames pulled back, " + hairJumps + " camera-cut reset(s)");
        };
        try {
          var swr = I.domain.assembly("UnityEngine.UIModule").image.class("UnityEngine.Canvas").tryMethod("SendWillRenderCanvases", 0);
          if (!swr) throw new Error("Canvas.SendWillRenderCanvases not found");
          Interceptor.attach(swr.virtualAddress, { onEnter: function () {
            if (hair.length) try { hairTick(); } catch (err) { hair = []; wlog("! hair fix: " + err); }
            if (!eyes.length) return;
            if (eyeGen !== gen) { eyes = []; return; }
            try {
              eyeFrames++;
              for (var i = 0; i < eyes.length; i++) {
                var e = eyes[i];
                if (!alive(e.t)) { eyes = []; return; }
                var lp = e.t.method("get_localPosition").invoke(), c = v3(lp);
                // only a bone the animation wrote this frame gets the offset (one still at last frame's value, or never
                // moved and still at its own rest position, is left alone - else unanimated bones sink in)
                var ref = e.last || e.own;
                if (Math.abs(c[0] - ref[0]) + Math.abs(c[1] - ref[1]) + Math.abs(c[2] - ref[2]) < 1e-7) continue;
                if (e.last) e.moved++;
                var n = [c[0] + e.d[0], c[1] + e.d[1], c[2] + e.d[2]];
                lp.field("x").value = n[0]; lp.field("y").value = n[1]; lp.field("z").value = n[2];
                e.t.method("set_localPosition").invoke(lp); e.last = n;
              }
              if (eyeFrames === 120 && eyeLogs++ < 8) wlog("face fix: 2 s in, corrected " + eyes.filter(function (e) { return e.moved; }).length + ", left alone " + eyes.filter(function (e) { return !e.moved; }).length);
            } catch (err) { eyes = []; wlog("! face fix: " + err); }
          } });
        } catch (e) { wlog("! face fix hook: " + e); }
        // ---- the giant. A variant's model is its enemy 3D asset data's prefab (data/enemy/3d/dat_asset_enemy<id>.asset);
        // it has the intro Iron Giant's skeleton, so the timeline's Iron Giant animation track is bound to the new model's
        // Animator (and any track on the old object to the new one), and the old giant's meshes are hidden.
        var FOE = { 2509001: "Iron Giant", 2509002: "Astral Iron Giant", 2509003: "Unyielding Giant" };
        var foe = 0, foePre = {}, foeK = null;
        try { foeK = img.class("Command.Data.EnemyAssetData"); } catch (e) { wlog("! giant: no EnemyAssetData - " + e); }
        var loadEnemy = function (id) {
          var my = gen;
          var cb = I.delegate(Action1.inflate(foeK), function (d) {
            if (my !== gen) return;
            try { if (d.isNull()) { wlog("giant " + id + " - asset data NULL"); return; } foePre[id] = d.field("prefab").value.method("get_gameObject").invoke(); }
            catch (e) { wlog("! giant load " + id + ": " + e); }
          });
          keep.push(cb);
          subGeneric.inflate(foeK).invoke(loadGeneric.inflate(foeK).invoke(I.string("data/enemy/3d/dat_asset_enemy" + id + ".asset"), false), cb);
        };
        var loadFoe = function () {
          foePre = {};
          if (!foeK) { foe = 0; return; }
          foe = [2509001, 2509002, 2509003][Math.floor(Math.random() * 3)];
          if (foe === 2509001) return;          // the intro's own
          loadEnemy(foe);
        };
        var hideMeshes = function (t) {
          var off = 0;
          ["UnityEngine.SkinnedMeshRenderer", "UnityEngine.MeshRenderer"].forEach(function (k) { try { compsOf(t, core.class(k).type.object).forEach(function (r) { r.method("set_enabled").invoke(false); off++; }); } catch (e) {} });
          return off;
        };
        var swapFoe = function (me) {
          if (!foe || foe === 2509001) return;
          var pre = foePre[foe];
          if (!pre || pre.isNull()) { wlog("giant: " + FOE[foe] + " not loaded in time - Iron Giant kept"); return; }
          // the intro's Iron Giant: the Animator a timeline track drives, named pfb_mo509_*_cutscene
          var dirs = [];
          try { dirs.push(me.field("_playableDirector").value); } catch (e) {}
          try { var PD = I.domain.assembly("UnityEngine.DirectorModule").image.class("UnityEngine.Playables.PlayableDirector"); compsOf(me.method("get_transform").invoke().method("get_root").invoke(), PD.type.object).forEach(function (d) { if (!dirs.some(function (x) { return x.handle.equals(d.handle); })) dirs.push(d); }); } catch (e) {}
          var aT = I.domain.assembly("UnityEngine.AnimationModule").image.class("UnityEngine.Animator").type.object;
          var oldAn = null, old = null;
          dirs.forEach(function (d) { if (oldAn) return; try { var pa = d.method("get_playableAsset").invoke(); for (var t = 0, n = pa.method("get_outputTrackCount").invoke(); t < n && !oldAn; t++) { var b = d.method("GetGenericBinding").invoke(pa.method("GetOutputTrack").invoke(t)); if (b.isNull()) continue; try { var nm = b.method("get_gameObject").invoke().method("get_name").invoke().content || ""; if (/^pfb_mo509_\d+_cutscene/.test(nm) && b.class.name === "Animator") { oldAn = b; old = b.method("get_transform").invoke(); } } catch (e) {} } } catch (e) {} });
          if (!old) { wlog("giant: no Iron Giant in the intro (" + dirs.length + " timelines looked at)"); return; }
          var off = hideMeshes(old);
          var go = instantiate.invoke(pre, old.method("get_parent").invoke(), false), nt = go.method("get_transform").invoke();
          nt.method("set_localPosition").invoke(old.method("get_localPosition").invoke());
          nt.method("set_localRotation").invoke(old.method("get_localRotation").invoke());
          nt.method("set_localScale").invoke(old.method("get_localScale").invoke());
          var newAn = compsOf(nt, aT)[0];
          if (!newAn) { wlog("giant: " + FOE[foe] + " has no Animator"); return; }
          try { newAn.method("set_runtimeAnimatorController").invoke(NULL); } catch (e) {}
          try { newAn.method("set_applyRootMotion").invoke(false); } catch (e) {}
          compsOf(nt, aT).forEach(function (x) { x.method("set_cullingMode").invoke(0); });
          try { compsOf(nt, core.class("UnityEngine.SkinnedMeshRenderer").type.object).forEach(function (r) { r.method("set_updateWhenOffscreen").invoke(true); }); } catch (e) {}
          var oldGo = old.method("get_gameObject").invoke(), moved = [];
          dirs.forEach(function (d, di) {
            try {
              var pa = d.method("get_playableAsset").invoke(), hit = false;
              for (var t = 0, n = pa.method("get_outputTrackCount").invoke(); t < n; t++) {
                var tr = pa.method("GetOutputTrack").invoke(t), b = d.method("GetGenericBinding").invoke(tr); if (b.isNull()) continue;
                if (b.handle.equals(oldAn.handle)) { d.method("SetGenericBinding").invoke(tr, newAn); moved.push(di + ":" + t + " animator"); hit = true; }
                else if (b.handle.equals(oldGo.handle)) { d.method("SetGenericBinding").invoke(tr, go); moved.push(di + ":" + t + " object"); hit = true; }
              }
              if (hit) try { if (d.method("get_playableGraph").invoke().method("IsValid").invoke()) { d.method("RebuildGraph").invoke(); moved.push("graph rebuilt"); } } catch (e) { moved.push("graph? " + e); }
            } catch (e) { moved.push("! " + e); }
          });
          wlog("giant: " + FOE[foe] + " in place of the Iron Giant - tracks " + moved.join(", ") + "; " + off + " meshes hidden");
        };
        // ---- the swordsman
        var keep = [], gen = 0, who = 1, outfit = 0, weapon = 0, prefab = null, wprefab = null, pend = null, pathLogs = 0;
        var loadPrefab = function (k, p, what, done) {
          var my = gen;
          var cb = I.delegate(Action1.inflate(k), function (d) {
            if (my !== gen) return;
            try { if (d.isNull()) { wlog(what + " - asset data NULL"); return; } done(d.field("prefab").value.method("get_gameObject").invoke()); }
            catch (e) { wlog("! " + what + ": " + e); }
          });
          keep.push(cb);
          subGeneric.inflate(k).invoke(loadGeneric.inflate(k).invoke(I.string(p), false), cb);
        };
        // a weapon's model path: "we" + character + model number in it (the call's arguments tried both ways)
        var weaponPathFor = function (ch, wid) {
          var tag = "we" + p3(ch) + p3(wid % 1000);
          var x = weapPath.invoke(ch, wid).content || ""; if (x.indexOf(tag) >= 0) return x;
          var y = weapPath.invoke(ch, wid % 1000).content || ""; if (y.indexOf(tag) >= 0) return y;
          if (pathLogs++ < 6) wlog("no path with " + tag + " (got " + JSON.stringify(x) + " / " + JSON.stringify(y) + ")");
          return "";
        };
        Interceptor.attach(img.class("Command.OutGame.Gacha.GachaSceneBehaviour").method("OnBeginLoad").virtualAddress, { onEnter: function () {
          gen++; keep = []; prefab = null; wprefab = null; pend = null; eyes = []; hair = [];
          try { loadFoe(); } catch (e) { wlog("! giant: " + e); }
          own = false;
          var c = conf(); if (!c.mode) return;
          pickMode = c.mode;
          who = c.who[Math.floor(Math.random() * c.who.length)];
          var d = DATA[who], pr = c.mode === "base" ? d.pairs[0] : d.pairs[Math.floor(Math.random() * d.pairs.length)];
          if (c.mode === "base" && who === 1 && !c.force) { own = true; wlog("next intro: Cloud in his default outfit - the game's own"); return; }
          // testing: "drawforce": "<character>:<outfit>" (e.g. "49:49010") picks that character and outfit every time
          if (c.force) {
            var fm = /^(\d+):(\d+)$/.exec(c.force), fd = fm && DATA[+fm[1]], fp = fd && fd.pairs.filter(function (x) { return x[0] === +fm[2]; })[0];
            if (fp) { who = +fm[1]; d = fd; pr = fp; wlog("drawforce " + c.force); } else wlog("drawforce " + JSON.stringify(c.force) + " - no such character:outfit, ignored");
          }
          outfit = pr[0]; weapon = c.mode === "mix" ? d.swords[Math.floor(Math.random() * d.swords.length)] : pr[1];
          try {
            var cp = charPath.invoke(who, outfit).content || "";
            wlog("draw: " + nameOfChar(who) + " outfit " + outfit + " path " + JSON.stringify(cp));
            loadPrefab(CAD, cp, "outfit " + outfit, function (go) { prefab = go; });
            var wp = weaponPathFor(who, weapon);
            if (wp) loadPrefab(WAD, wp, "sword " + weapon, function (go) { wprefab = go; });
          } catch (e) { wlog("! load: " + e); }
        } });
        Interceptor.attach(chk, function () {
          var p = pend; pend = null;
          if (!p) return;
          var wear = (this.context.rax.toInt32() & 0xff) === 1;
          // the game's own costume draw (Murasame) is only left alone when Cloud is the one picked
          if (wear && who === 1) { wlog("Murasame draw - Cloud picked, left alone"); return; }
          if (wear) wlog("Murasame draw - " + nameOfChar(who) + " in place of it");
          try { p.me.field("_characterWearObject").value = prefab; this.context.rax = ptr(1); p.go = true; }
          catch (e) { wlog("! swap: " + e); }
        });
        // the giant, on its own: done after Setup whether or not the swordsman was swapped
        Interceptor.attach(Setup.virtualAddress, {
          onEnter: function (args) { this.me = foe && foe !== 2509001 ? new I.Object(args[0]) : null; },
          onLeave: function () { if (this.me) try { swapFoe(this.me); } catch (e) { wlog("! giant swap: " + (e.stack || e)); } }
        });
        var probeLogs = 0;
        Interceptor.attach(Setup.virtualAddress, {
          onEnter: function (args) {
            this.go = false;
            if (!conf().mode || own) return;
            if (!prefab || prefab.isNull() || !wprefab || wprefab.isNull()) { wlog("outfit/sword not loaded in time - this intro left as is"); return; }
            this.me = new I.Object(args[0]);
            this.orig = this.me.field("_characterObject").value;
            pend = this;
          },
          onLeave: function () {
            pend = null;
            if (!this.go) return;
            try {
              var origT = this.orig.method("get_transform").invoke();
              var sword = findDeep(origT, function (n) { return n.indexOf("pfb_we") === 0; });
              var tag = "pfb_ch" + p3(who);
              var model = findDeep(this.me.field("_offsetSpace").value, function (n) { return /\(Clone\)$/.test(n) && n.indexOf(tag) === 0; });
              if (!model) { wlog(nameOfChar(who) + " outfit " + outfit + " on, model not found"); return; }
              if (who !== 1 && probeLogs++ < 8) try {
                var cn = namesDeep(origT, {}), mn = namesDeep(model, {}), shared = 0, total = 0;
                for (var k in cn) { if (/^pfb_|\(Clone\)/.test(k)) continue; total++; if (mn[k]) shared++; }
                wlog("fit " + nameOfChar(who) + ": " + shared + "/" + total + " of Cloud's bones by name");
              } catch (e) { wlog("! fit: " + e); }
              if (who !== 1) try { setupEyes(model, origT); } catch (e) { wlog("! face fix setup: " + e); }
              if (who !== 1) try { setupHair(model, origT); } catch (e) { wlog("! hair fix setup: " + e); }
              try { setupCoat(model); } catch (e) { wlog("! coat fix setup: " + e); }
              try {
                var aT = I.domain.assembly("UnityEngine.AnimationModule").image.class("UnityEngine.Animator").type.object;
                compsOf(model, aT).forEach(function (x) { x.method("set_cullingMode").invoke(0); });
              } catch (e) { wlog("! animator: " + e); }
              try { compsOf(model, core.class("UnityEngine.SkinnedMeshRenderer").type.object).forEach(function (r) { r.method("set_updateWhenOffscreen").invoke(true); }); } catch (e) { wlog("! meshes: " + e); }
              if (!sword) { wlog(nameOfChar(who) + " outfit " + outfit + " on, no sword on the scene's Cloud"); return; }
              var parentName = nameOf(sword.method("get_parent").invoke());
              var bone = findDeep(model, function (n) { return n === parentName; });
              if (!bone) { wlog(nameOfChar(who) + " outfit " + outfit + " on, no " + parentName + " bone for the sword"); return; }
              var nt = instantiate.invoke(wprefab, bone, false).method("get_transform").invoke();
              nt.method("set_localPosition").invoke(sword.method("get_localPosition").invoke());
              nt.method("set_localRotation").invoke(sword.method("get_localRotation").invoke());
              nt.method("set_localScale").invoke(sword.method("get_localScale").invoke());
              sword.method("get_gameObject").invoke().method("SetActive").invoke(false);
              wlog(nameOfChar(who) + " in outfit " + outfit + " with sword " + weapon + (pickMode === "mix" ? " (random)" : pickMode === "base" ? " (default)" : " (its own)"));
            } catch (e) { wlog("! " + e); }
          }
        });
        wlog("ready (" + WHO.map(function (w) { return w[2] + " " + DATA[w[1]].pairs.length; }).join(", ") + " outfits; Murasame draws kept only for Cloud; giant variants on)");
      } catch (e) { wlog("NOT installed: " + (e.stack || e)); }
    });
  }
  install();
})();
