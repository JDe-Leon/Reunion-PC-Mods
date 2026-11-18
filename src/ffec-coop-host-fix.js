// ---- ffec-coop-host-fix (PC port of Nyx's Android/iOS co-op host fixes, 11-18; added to Reunion by the "Reunion Nyx Mods Patch").
// When this PC opens a co-op room it is the boss: Reunion's ffec-co-op.js runs the fight on this PC's engine. Two problems:
//  1. The guests' characters were the PC's: the fight was set up solo (isMulti=0, BOSS_SOLO), so the guests had no user
//     in the fight and their characters were made for the PC's battle user id. The guests could not control them.
//  2. Damage wasn't reported: the results went through the game's ToBattleInput, which can never run (the game ships a
//     stripped Google.Protobuf: its descriptors fail to start up, on PC and phone alike).
// Fixed here, as on Android (max_damage.js section 10) and iOS (ffec-coopfight-logic.js B3-B7):
//  - the fight stays multi (the patch turns ffec-co-op.js's BOSS_SOLO off; "coophostsolo": true puts it back);
//  - SetupUserModels runs the multi path (every room member gets a user): with usesBattleServer read as 1 and the
//    battle server proxy lent to the fight while it runs (Reunion's "with isMulti=1 it froze after the first vote,
//    waiting on room members" was the missing users);
//  - CharacterManager.CreatePlayer makes each character for the player who brought it (the room's fighter list), and
//    the fighters' Int64 user fields are set to their owner;
//  - the results' BattleInput JSON is built from the score's own fields (globalThis.__nyxBattleInput, which the
//    patched ffec-co-op.js uses), so each player's numbers reach the server;
//  - at room status End the fight's battle-server flag and proxy go back on, and the results screen's Retry button
//    stays tappable (the countdown greys it out at once on a host);
//  - SpecialGaugeSync (type 75) is not relayed (the patched ffec-co-op.js asks hostFight()): it made a guest drop a limit
//    combo's animation;
//  - a guest's stance change is no longer dropped by the host (section 9), and a guest whose intro starts after the
//    skip vote closed still skips it (section 8, which works with this PC as a guest).
// Needs the patch's edits to ffec-co-op.js (globalThis.__nyxCoop); without them it logs that and does nothing.
// ON unless "coophost": false in ffec-features.json. Logged as [co-op host] in ffec-gadget.log.
(function () {
  if (globalThis.__nyxCoopHost) return;
  globalThis.__nyxCoopHost = true;
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function feat(k, def) { try { var v = JSON.parse(File.readAllText(FF).replace(/^﻿/, ""))[k]; return v === undefined ? def : v === true; } catch (e) { return def; } }
  function isOn() { return feat("coophost", true); }
  function wlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [co-op host] " + s + "\n"); f.close(); } catch (e) {} }

  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { wlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var C = function () { return globalThis.__nyxCoop || null; };
        var hostFight = function () { try { return isOn() && !!C() && C().hostFight(); } catch (e) { return false; } };
        var img = I.domain.assembly("Assembly-CSharp").image;
        var BSk = img.class("Command.Battle.BattleSystem"), CHk = img.class("Command.Battle.CharacterManager"), PXk = img.class("Command.Battle.BattleServerProxy");
        var gaMod = Process.getModuleByName("GameAssembly.dll");

        // ---- helpers (as on Android)
        var findM = function (k, name, n) { for (; k; k = k.parent) { var m = k.methods.filter(function (x) { return x.name === name && x.parameterCount === n; })[0]; if (m) return m; } return null; };
        var findF = function (k, name) { for (; k; k = k.parent) { var f = k.fields.filter(function (x) { return x.name === name; })[0]; if (f) return f; } return null; };
        var getter = function (o, name) {
          for (var k = o.class; k; k = k.parent) {
            var m = k.methods.filter(function (x) { return x.parameterCount === 0 && (x.name === name || x.name.slice(-name.length - 1) === "." + name); })[0];
            if (m) return m.bind(o).invoke();
          }
          throw new Error("no " + name + " on " + o.class.name);
        };
        var rInvF = null;
        var excText = function (e) {
          try { var o = new I.Object(e), t = rInvoke(findM(o.class, "ToString", 0), e, []); return o.class.name + ": " + (t.isNull() ? "?" : new I.String(t).content).substr(0, 1500); }
          catch (x) { return "exception (unreadable: " + x + ")"; }
        };
        // game calls that may throw go through il2cpp_runtime_invoke, which hands the managed exception back
        var rInvoke = function (m, objPtr, argPtrs) {
          if (!rInvF) rInvF = new NativeFunction(gaMod.findExportByName("il2cpp_runtime_invoke"), "pointer", ["pointer", "pointer", "pointer", "pointer"]);
          var exc = Memory.alloc(Process.pointerSize); exc.writePointer(NULL);
          var argv = NULL;
          if (argPtrs.length) { argv = Memory.alloc(Process.pointerSize * argPtrs.length); argPtrs.forEach(function (p, i) { argv.add(Process.pointerSize * i).writePointer(p); }); }
          var r = rInvF(m.handle, objPtr, argv, exc), e = exc.readPointer();
          if (!e.isNull()) throw new Error("game threw " + excText(e));
          return r;
        };
        var proxyNow = function () {
          try { var p = PXk.method("get_Instance").invoke(); if (p && !p.handle.isNull()) return p; } catch (e) {}
          try { var q = C() && C().proxy(); if (q && !q.handle.isNull()) return q; } catch (e) {}
          return null;
        };
        var i64s = function (v) { return String(v); };
        var members = function () { try { return C() ? C().members() : null; } catch (e) { return null; } };
        var uidOf = function (m) { try { return i64s(m.field("battleUserId").value); } catch (e) { return "?"; } };
        var roomName = function (uid) {
          try { var ms = members(); for (var i = 0; ms && i < ms.length; i++) if (uidOf(ms.get(i)) === uid) { var nv = ms.get(i).field("userName").value; return nv && nv.content !== undefined ? String(nv.content) : String(nv).replace(/^"|"$/g, ""); } } catch (e) {}
          return "";
        };

        // ---- 1. who brought which character (the room's fighter list), at every fight start; host: fighters' user fields
        var ownerSeq = [], charOwner = {}, wasHost = false;
        var buildOwners = function () {
          ownerSeq = []; charOwner = {};
          var px = proxyNow(); if (!px) { wlog("! fighters: no battle server proxy"); return; }
          var l = px.field("_partySettingInfo").value.method("get_Value").invoke().field("partyEquipSettingInfoList").value;
          if (!l || l.handle.isNull()) { wlog("! fighters: no fighter list"); return; }
          var cidSeen = {}, out = [];
          for (var i = 0; i < l.length; i++) {
            var e = l.get(i), u = e.field("battleUserId").value, us = i64s(u), cl = e.field("battleCharacterInfoList").value, ids = [];
            for (var j = 0; cl && !cl.handle.isNull() && j < cl.length; j++) {
              var b = cl.get(j), cid = "?";
              try { cid = String(getter(b, "get_CharacterId")); } catch (x) { try { cid = String(b.field("characterId").value); } catch (x2) {} }
              ids.push(cid);
              cidSeen[cid] = (cidSeen[cid] || 0) + 1; charOwner[cid] = us; ownerSeq.push({ uid: us, cid: cid, used: false });
              for (var k = b.class; k; k = k.parent) k.fields.forEach(function (f) {
                if (f.isStatic || f.type.name !== "System.Int64" || !/user/i.test(f.name)) return;
                var p = b.handle.add(f.offset), old = p.readS64();
                if (old.toString() === us) return;
                p.writeS64(int64(us));
                wlog("character " + cid + " " + f.name + " " + old.toString() + " -> " + us);
              });
            }
            out.push(us + " (" + roomName(us) + "): " + ids.join(","));
          }
          Object.keys(cidSeen).forEach(function (c) { if (cidSeen[c] > 1) delete charOwner[c]; });   // same character on both sides
          wlog("fighters in the room: " + out.join(" | "));
        };
        // after Reunion's own OnBeginExecute hook (it decides the role and starts the boss fight in onEnter)
        Interceptor.attach(gaMod.base.add(0x14901F0), { onLeave: function () {
          try {
            wasHost = hostFight();
            if (wasHost) { wlog("fight starts, this PC hosts it"); buildOwners(); }
          } catch (e) { wlog("! fight start: " + e); }
        } });

        // ---- 2. every room member gets a user in the host's fight (SetupUserModels' multi path)
        var ubsF = null;
        for (var bk = BSk; bk && !ubsF; bk = bk.parent) ubsF = bk.fields.filter(function (f) { return !f.isStatic && /usesbattleserver/i.test(f.name) && f.type.name === "System.Boolean"; })[0] || null;
        var pxF = findF(BSk, "<BattleServerProxy>k__BackingField");
        wlog("usesBattleServer field " + (ubsF ? ubsF.name + " @0x" + ubsF.offset.toString(16) : "NOT FOUND") + ", proxy field " + (pxF ? "@0x" + pxF.offset.toString(16) : "NOT FOUND"));
        var logUsers = function (bsP, how) {
          try {
            var list = new I.Object(bsP).method("get_UserModels").invoke(), n = Number(list.method("get_Count").invoke()), ids = [];
            for (var i = 0; i < n; i++) { try { ids.push(i64s(getter(list.method("get_Item").invoke(i), "get_Id"))); } catch (x) { ids.push("?"); } }
            wlog("fight users (" + how + "): " + ids.join(", "));
          } catch (x) { wlog("! fight users: " + x); }
        };
        BSk.methods.filter(function (m) { return m.name === "SetupUserModels" && m.parameterCount === 3; }).forEach(function (m) {
          var orig = new NativeFunction(m.virtualAddress, "void", ["pointer", "pointer", "pointer", "pointer", "pointer"]);
          Interceptor.replace(m.virtualAddress, new NativeCallback(function (self, tac, cm, chm, mi) {
            if (!hostFight() || !ubsF) { orig(self, tac, cm, chm, mi); return; }
            var p = self.add(ubsF.offset), was = p.readU8();
            var pxP = pxF ? self.add(pxF.offset) : null, pxWas = pxP ? pxP.readPointer() : NULL, lent = false;
            if (pxP && pxWas.isNull()) { var pn = proxyNow(); if (pn) { pxP.writePointer(pn.handle); lent = true; } }
            p.writeU8(1);
            try { rInvoke(m, self, [tac, cm, chm]); p.writeU8(was); if (pxP) pxP.writePointer(pxWas); logUsers(self, "multi path" + (lent ? ", proxy lent" : "")); return; }
            catch (e) { p.writeU8(was); if (pxP) pxP.writePointer(pxWas); wlog("! multi users failed, solo path instead: " + String(e).slice(0, 2500)); }
            orig(self, tac, cm, chm, mi);
            logUsers(self, "solo path");
          }, "void", ["pointer", "pointer", "pointer", "pointer", "pointer"]));
          wlog("SetupUserModels replaced");
        });

        // ---- 3. each character made for the player who brought it
        CHk.methods.filter(function (m) { return m.name === "CreatePlayer" && m.parameterCount === 17; }).forEach(function (m) {
          Interceptor.attach(m.virtualAddress, { onEnter: function (a) {
            if (!hostFight()) return;
            try {
              var info = new I.Object(a[5]), cid = String(info.field("characterId").value), uniq = a[10].toInt32(), slot = ownerSeq[uniq - 1], how = "slot " + uniq;
              if (!slot || slot.used || slot.cid !== cid) { slot = ownerSeq.filter(function (o) { return !o.used && o.cid === cid; })[0]; how = "first free " + cid; }
              if (slot) slot.used = true;
              var want = slot ? slot.uid : charOwner[cid], cur = int64(a[1].toString(10)).toString();   // battle user ids are positive
              if (!want || int64(want).toString() === cur) { wlog("CreatePlayer character " + cid + " unique " + uniq + " stays " + cur + " (" + how + ")"); return; }
              a[1] = ptr("0x" + uint64(want).toString(16));
              wlog("character " + cid + " (unique " + uniq + ") made for " + want + " (" + roomName(want) + ") instead of " + cur + " (" + how + ")");
            } catch (e) { wlog("! CreatePlayer owner: " + e); }
          } });
          wlog("CreatePlayer hooked");
        });

        // ---- 4. results: the score as BattleInput JSON, from its own fields (ToBattleInput can't run)
        var BI_NAMES = ["totalDamage", "totalHpHeal", "totalStatusConditionHealCount", "weakElementHitCount", "notesBreakCount",
          "maxBlowDamage", "limitBreakCount", "limitComboCount", "totalAtbCost", "totalBattleMsec", "totalTakenDamage", "deathCount",
          "tacticsSwitchingCount", "tacticsLevelMaxCount", "buffSuccessCount", "buffOffsetCount", "debuffSuccessCount",
          "debuffOffsetCount", "statusConditionSuccessCount", "phaseBreakCount", "criticalHitCount", "totalTakenEnemyDamage"];
        var CR_NAMES = ["characterId", "specialSkillCount", "maxBlowDamage", "totalDamage", "overaccelCount"];
        var ALIAS = { maxblowdamage: ["maxdamageonskill"], weakelementhitcount: ["weakskillhitcount"], notesbreakcount: ["breaknotescount"],
                      totalatbcost: ["consumeatbcost"], specialskillcount: ["limitbreakcount"] };
        var norm = function (n) { return n.replace(/^<|>k__BackingField$/g, "").replace(/^_+/, "").toLowerCase(); };
        var fieldsOf = function (h) {
          var o = new I.Object(h), out = {};
          for (var k = o.class; k; k = k.parent) k.fields.forEach(function (f) { if (!f.isStatic) { var key = norm(f.name); if (!(key in out)) out[key] = f; } });
          return out;
        };
        var numAt = function (h, f) {
          var p = h.add(f.offset), t = f.type.name;
          if (t === "System.Int32" || f.type.class.isEnum) return p.readS32();
          if (t === "System.Int64") return Number(p.readS64());
          if (t === "System.UInt32") return p.readU32();
          if (t === "System.Single") return Math.round(p.readFloat());
          if (t === "System.Double") return Math.round(p.readDouble());
          if (t === "System.Int16") return p.readS16();
          if (t === "System.Boolean") return p.readU8() ? 1 : 0;
          return null;
        };
        var itemsOf = function (ptrV) {
          if (ptrV.isNull()) return [];
          var o = new I.Object(ptrV), out = [], n, arr, i;
          if (o.class.name.indexOf("List`1") === 0) {
            arr = o.field("_items").value; n = Number(o.field("_size").value);
            for (i = 0; i < n; i++) { var e = arr.get(i); if (e && !e.handle.isNull()) out.push(e.handle); }
          } else if (/\[\]$/.test(o.class.name)) {
            arr = new I.Array(ptrV);
            for (i = 0; i < arr.length; i++) { var e2 = arr.get(i); if (e2 && e2.handle && !e2.handle.isNull()) out.push(e2.handle); }
          }
          return out;
        };
        var described = {};
        var describe = function (h, label) {
          var o = new I.Object(h), key = o.class.name;
          if (described[key]) return; described[key] = true;
          var fs = fieldsOf(h), parts = Object.keys(fs).map(function (k) { var f = fs[k], v = null; try { v = numAt(h, f); } catch (e) {} return f.name + ":" + f.type.name.replace(/^System\./, "") + (v === null ? "" : "=" + v); });
          wlog("numbers " + label + " " + key + " fields: " + parts.join(", ").slice(0, 1500));
        };
        var objJson = function (h, names) {
          var fs = fieldsOf(h), out = {};
          names.forEach(function (nmJ) {
            var key = nmJ.toLowerCase(), f = fs[key];
            if (!f && ALIAS[key]) for (var i = 0; i < ALIAS[key].length && !f; i++) f = fs[ALIAS[key][i]];
            if (f) { var v = numAt(h, f); if (v !== null && v !== 0) out[nmJ] = v; }
          });
          if (!out.totalBattleMsec && fs.elapsedbattletime) { var sec = h.add(fs.elapsedbattletime.offset).readFloat(); if (sec > 0) out.totalBattleMsec = Math.round(sec * 1000); }
          return out;
        };
        globalThis.__nyxBattleInput = function (score) {
          var h = score && score.handle ? score.handle : score;
          if (!h || h.isNull()) return "null";
          describe(h, "score");
          var out = objJson(h, BI_NAMES), fs = fieldsOf(h);
          Object.keys(fs).some(function (k) {
            var f = fs[k]; if (f.type.name.indexOf("CharacterResultInfo") < 0) return false;
            var items = []; try { items = itemsOf(h.add(f.offset).readPointer()); } catch (e) { return false; }
            if (!items.length || !("characterid" in fieldsOf(items[0]))) return false;
            describe(items[0], "character");
            out.characterResults = items.map(function (it) { return objJson(it, CR_NAMES); });
            return true;
          });
          return JSON.stringify(out);
        };

        // ---- 5. Retry after a hosted fight: battle-server flag and proxy back on at End; the Retry button stays tappable
        var lastStatus = "";
        PXk.methods.filter(function (m) { return m.name === "ReceivedPropertiesChange"; }).forEach(function (m) {
          Interceptor.attach(m.virtualAddress, { onEnter: function (a) { this.p = a[0]; }, onLeave: function () {
            try {
              var v = String(new I.Object(this.p).field("_roomStatus").value.method("get_Value").invoke());
              if (v === lastStatus) return;
              lastStatus = v;
              if (v !== "End" || !wasHost || !isOn() || !feat("coopretry", true)) return;
              var bs = C() ? C().bs() : NULL;
              if (!bs || bs.isNull()) return;
              if (ubsF) bs.add(ubsF.offset).writeU8(1);
              if (pxF && bs.add(pxF.offset).readPointer().isNull()) { var pn = proxyNow(); if (pn) bs.add(pxF.offset).writePointer(pn.handle); }
              wlog("fight over - battle-server flag and link back on for the results screen (retry)");
            } catch (e) { wlog("! results retry: " + e); }
          } });
        });
        var RV = null;
        img.classes.some(function (k) { if (k.name === "BattleResultModalBaseView") { RV = k; return true; } return false; });
        if (!RV) wlog("! no BattleResultModalBaseView (Retry button left as the game sets it)");
        else {
          var shownAt = 0;
          RV.methods.filter(function (m) { return m.name === "SetActivePlayAgainButton" || m.name === "SetEnabledPlayAgainButton"; }).forEach(function (m) {
            Interceptor.attach(m.virtualAddress, { onEnter: function (a) {
              if (m.name === "SetActivePlayAgainButton" && (a[1].toInt32() & 1)) shownAt = Date.now();
              if (m.name !== "SetEnabledPlayAgainButton" || !wasHost || (a[1].toInt32() & 1) || Date.now() - shownAt >= 3000 || !isOn() || !feat("coopretry", true)) return;
              var ms = members();
              if (ms && ms.length > 1) { a[1] = ptr(1); wlog("Retry button kept on (the countdown greyed it at once; " + ms.length + " players still in the room)"); }
            } });
          });
        }

        // ---- 6. log: each guest action the host's fight runs (11-18: "couldn't control the guest" - did its actions run?)
        var nGuestRun = 0, buM = null, riM = null, hostUid = "";
        Interceptor.attach(gaMod.base.add(0x14901F0), { onEnter: function () { nGuestRun = 0; hostUid = ""; } });
        img.class("Command.Battle.CommandEntity").methods.filter(function (m) { return m.name === "Invoke" && m.parameterCount === 0; }).forEach(function (m) {
          Interceptor.attach(m.virtualAddress, { onEnter: function (a) {
            if (nGuestRun >= 80 || !wasHost) return;
            try {
              var e = new I.Object(a[0]);
              if (!buM) buM = findM(e.class, "get_BattleUserId", 0);
              if (!riM) riM = findM(e.class, "get_RequestIndex", 0);
              var bu = i64s(buM.bind(e).invoke());
              if (!hostUid) { var ms = members(); hostUid = ms && ms.length ? uidOf(ms.get(0)) : "?"; }
              if (bu === hostUid || bu === "0" || bu === "-1") return;
              nGuestRun++;
              wlog("runs GUEST " + bu + " (" + roomName(bu) + ") " + e.class.name + ", request " + riM.bind(e).invoke() + (nGuestRun === 80 ? " (no more of these this fight)" : ""));
            } catch (x) { nGuestRun = 80; wlog("! guest run log: " + x); }
          } });
        });

        // ---- 7. no speed button on the host (11-18: it sat on top of the co-op chat button). A server-run co-op fight has
        // none; the host's fight, with its battle server off, got one. HUD.SetupAsync's state machine (a struct: MoveNext
        // gets the unboxed data) has its canChangeBattleSpeed cleared before its first step. "coophostspeed": true keeps it.
        (function () {
          var SM = null;
          img.classes.some(function (k) {
            if (!/^<SetupAsync>d__/.test(k.name) || !k.declaringClass || k.declaringClass.name !== "HUD") return false;
            if (!k.fields.some(function (f) { return f.name === "canChangeBattleSpeed"; })) return false;
            SM = k; return true;
          });
          if (!SM) { wlog("! no HUD.SetupAsync state machine (speed button left as the game sets it)"); return; }
          var stF = findF(SM, "<>1__state"), ccF = findF(SM, "canChangeBattleSpeed"), mn = findM(SM, "MoveNext", 0);
          if (!stF || !ccF || !mn) { wlog("! HUD.SetupAsync state machine: fields/MoveNext not found"); return; }
          var hdr = SM.isValueType ? 0x10 : 0, stO = stF.offset - hdr, ccO = ccF.offset - hdr;
          wlog("speed button: " + SM.name + " state @0x" + stO.toString(16) + ", canChangeBattleSpeed @0x" + ccO.toString(16));
          Interceptor.attach(mn.virtualAddress, { onEnter: function (a) {
            try {
              if (!hostFight() || feat("coophostspeed", false)) return;
              var p = a[0];
              if (p.add(stO).readS32() !== -1 || p.add(ccO).readU8() === 0) return;
              p.add(ccO).writeU8(0);
              wlog("speed button hidden (this PC hosts the co-op fight)");
            } catch (e) { wlog("! speed button: " + e); }
          } });
        })();

        // ---- 7b. the host's co-op fight runs at 1x (11-18). The host's ATB filled twice as fast as the guest's: the host's
        // fight is a local one, so BattleSystem.ApplyBattleSpeedIndex applied the player's saved battle speed (x2) to the
        // Event time layer, while a server-run co-op fight (every guest) runs at 1x. In a hosted co-op fight the game's own
        // BattleSystem.ResetEventTime puts it back to 1x right after. The saved setting is not changed (solo fights keep
        // it). "coophostspeed": true keeps the host's speed. Same on Android and iOS (B14).
        (function () {
          var BS = img.class("Command.Battle.BattleSystem");
          var ap = findM(BS, "ApplyBattleSpeedIndex", 0), rs = findM(BS, "ResetEventTime", 0);
          if (!ap || !rs) { wlog("! host 1x speed not installed (ApplyBattleSpeedIndex " + !!ap + ", ResetEventTime " + !!rs + ")"); return; }
          var reset = new NativeFunction(rs.virtualAddress, "void", ["pointer", "pointer"]), nLog = 0;
          Interceptor.attach(ap.virtualAddress, {
            onEnter: function (a) { this.bs = a[0]; },
            onLeave: function () {
              try {
                if (!hostFight() || feat("coophostspeed", false)) return;
                reset(this.bs, rs.handle);
                if (nLog++ < 6) wlog("battle speed kept at 1x (this PC hosts the co-op fight)");
              } catch (e) { wlog("! host 1x speed: " + e); }
            }
          });
          wlog("host 1x speed installed");
        })();

        // ---- 8. a guest that loads late still skips the intro (11-18). The intro-skip vote closes on the first player's skip
        // and the game then deletes it. A guest whose intro starts after that (it loaded slower than the host) waits for a
        // vote that no longer exists: it played the whole intro and its own skip did nothing. Here the finished vote is
        // remembered; when this game's intro starts (or its skip is tapped) after it, the vote is made and finished again
        // locally, so the intro skips. Only this game's screen changes; the fight waits for everyone at the wave start
        // anyway. "coopskiplate": false turns this off.
        (function () {
          var VMk = img.class("Command.Battle.VoteModel"), CSk = img.class("Command.Battle.CutsceneSkipperPresenter");
          var vS = findM(VMk, "OnVoteStart", 3), vF = findM(VMk, "OnVoteFinish", 3), beg = findM(CSk, "Begin", 0);
          var tap = CSk.methods.filter(function (m) { return /^<Awake>b__\d+_1$/.test(m.name) && m.parameterCount === 1; })[0];
          if (!vS || !vF || !beg) { wlog("! late-guest skip not installed (OnVoteStart " + !!vS + ", OnVoteFinish " + !!vF + ", Begin " + !!beg + ")"); return; }
          var SKIP = 4;   // VoteType.WaveEnterCutsceneSkip
          var fStart = new NativeFunction(vS.virtualAddress, "void", ["pointer", "int", "int64", "int", "pointer"]);
          var fFinish = new NativeFunction(vF.virtualAddress, "void", ["pointer", "int", "int64", "int64", "pointer"]);
          var done = null, replaying = false, open = false;   // done: {vm, key, result, at, used}; open: intro skip button up
          var endM = findM(CSk, "End", 0);
          // the vote alone didn't end the intro (11-18 test): the intro cutscene is also stopped, as the skip does
          var CMk = null; try { CMk = img.class("Command.Cutscene.CutsceneManager"); } catch (e) {}
          var cmStop = CMk ? findM(CMk, "Stop", 0) : null, cmInst = null;
          if (CMk) CMk.methods.filter(function (m) { return m.name === "PlayAsync" || m.name === "PlayHoldAsync"; }).forEach(function (m) {
            Interceptor.attach(m.virtualAddress, { onEnter: function (a) { cmInst = a[0]; } });
          });
          var fStop = cmStop ? new NativeFunction(cmStop.virtualAddress, "void", ["pointer", "pointer"]) : null;
          Interceptor.attach(gaMod.base.add(0x14901F0), { onEnter: function () { done = null; open = false; } });
          if (endM) Interceptor.attach(endM.virtualAddress, { onEnter: function () { open = false; } });
          Interceptor.attach(vF.virtualAddress, { onEnter: function (a) {
            if (replaying || a[1].toInt32() !== SKIP) return;
            done = { vm: a[0], key: int64(a[2].toString()), result: int64(a[3].toString()), at: Date.now(), used: false, tapped: false };
            // the vote closed while this game's intro was already up (the host's skip came in during it): if the game
            // hasn't ended the intro itself 700 ms later, skip it here (before, this case needed a tap)
            if (open && endM) { var d0 = done; setTimeout(function () { if (open && done === d0) replay("vote closed during this game's intro"); }, 700); }
          } });
          var replay = function (why) {
            if (!done || done.used || Date.now() - done.at > 60000 || !feat("coopskiplate", true)) return;
            var ms = members(); if (!ms || ms.length < 2) return;
            done.used = true;
            var d = done;
            I.mainThread.schedule(function () {
              replaying = true;
              try { fStart(d.vm, SKIP, d.key, 0, vS.handle); fFinish(d.vm, SKIP, d.key, d.result, vF.handle); if (fStop && cmInst) fStop(cmInst, cmStop.handle); wlog(("intro skipped here too (" + why + ": the skip vote had closed " + (Date.now() - d.at) + " ms earlier, before this game's intro began)") + (fStop && cmInst ? ", intro cutscene stopped" : ", ! no cutscene to stop")); }
              catch (e) { wlog("! late-guest skip: " + e); }
              replaying = false;
            });
          };
          // intro starts after the vote closed: skip a moment later (the intro's own listener is set up by then)
          Interceptor.attach(beg.virtualAddress, { onEnter: function () {
            open = true;
            if (!done || done.used) return;
            setTimeout(function () { replay("intro began late"); }, 700);
          } });
          // a skip tap while no vote is open (the fallback if the intro listener came later than that)
          if (tap) Interceptor.attach(tap.virtualAddress, { onLeave: function () { if (done && done.used && !done.tapped) { done.tapped = true; done.used = false; } replay("skip tapped late"); } });
          wlog("late-guest skip installed (tap handler " + (tap ? tap.name : "not found") + ")");
        })();

        // ---- 9. guests can change stance (11-18: "the guest can't switch stances regardless of who hosts"). The stance
        // command's check (TacticsCommandEntity.CheckCancel) drops it unless its character is the *current* control
        // character, and "current" means this game's own player: on the host a guest's character never is, so every guest
        // stance change was dropped. While the host checks a guest's stance command, that question is answered for the
        // guest (its game only sends it for the character it controls); the other checks (stance gauge ready, character
        // alive) stay the game's. "coopstance": false turns this off.
        (function () {
          var TCk = img.class("Command.Battle.TacticsCommandEntity"), cc = findM(TCk, "CheckCancel", 0);
          var buF = findF(TCk, "<BattleUserId>k__BackingField");
          var ctl = [];
          img.classes.forEach(function (k) {
            if (k.name !== "Character" && k.name !== "PlainCharacter") return;
            var m = k.methods.filter(function (x) { return x.name === "get_IsCurrentControlCharacter" && x.parameterCount === 0; })[0];
            if (m) ctl.push(m);
          });
          var TMk = img.class("Command.Battle.TacticsModel"), can = findM(TMk, "CanChangeTactics", 0);
          if (!cc || !buF || !ctl.length) { wlog("! guest stance fix not installed (CheckCancel " + !!cc + ", user field " + !!buF + ", control checks " + ctl.length + ")"); return; }
          var cur = null, nLog = 0;
          Interceptor.attach(gaMod.base.add(0x14901F0), { onEnter: function () { nLog = 0; } });
          Interceptor.attach(cc.virtualAddress, {
            onEnter: function (a) {
              cur = null;
              if (!wasHost || !feat("coopstance", true)) return;
              var bu = a[0].add(buF.offset).readS64().toString(), ms = members(), host = ms && ms.length ? uidOf(ms.get(0)) : "";
              if (!host || bu === host || bu === "0" || bu === "-1") return;
              cur = { bu: bu, ctl: null, can: null };
            },
            onLeave: function (r) {
              var c = cur; cur = null;
              if (!c || nLog >= 30) return;
              nLog++;
              wlog("guest stance change from " + c.bu + " (" + roomName(c.bu) + "): " + ((r.toInt32() & 1) ? "still refused" : "allowed") +
                " (control check " + (c.ctl === null ? "not asked" : c.ctl ? "answered yes for the guest" : "yes") + ", stance gauge ready " + (c.can === null ? "?" : c.can) + ")");
            }
          });
          ctl.forEach(function (m) {
            Interceptor.attach(m.virtualAddress, { onLeave: function (r) {
              if (!cur) return;
              if (r.toInt32() & 1) { if (cur.ctl === null) cur.ctl = false; return; }
              r.replace(ptr(1)); cur.ctl = true;
            } });
          });
          if (can) Interceptor.attach(can.virtualAddress, { onLeave: function (r) { if (cur) cur.can = !!(r.toInt32() & 1); } });
          wlog("guest stance fix installed (" + ctl.map(function (m) { return m.class.name; }).join(", ") + ")");
        })();

        wlog("ready (on=" + isOn() + ", ffec-co-op.js patched: " + (!!C()) + ")");
      } catch (e) { wlog("NOT installed: " + (e.stack || e)); }
    });
  }
  install();
})();
