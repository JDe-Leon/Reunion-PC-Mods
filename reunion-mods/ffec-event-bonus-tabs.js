// ---- ffec-event-bonus-tabs (Reunion, 10-23, owner: "get rid of all those stupid tabs for open events"; tested as
// ffec-probe-bonustabs v1-v3 on the owner's PC: "YES"). Always on, no switch (owner 10-04: a fix, not an option); not in
// the launcher's $modSwitch table, so it always loads. PC only.
// 1) Command.Work.EventWork.GetActiveEventsWithBonus(bool) onLeave returns null (what the game returns when nothing
//    matches; every caller handles it): the Party screens stop listing every open event with bonus gear (37 tabs).
// 2) PartySelectScreenPresenterBase`1.ExistsBattleEventBonus (RVA 0x42A7160) onEnter: a fight on one of Reunion's category
//    cards reports the CARD (9902 Seasonal Quests, 9909 Crossovers, 9904 Story Events...) as its event, which has no bonus
//    gear. The fight's area (ScreenSetupParameter.EventSoloBattleInfo.EventSoloAreaId) is looked up in AREA_EVENT and
//    _battleEventBaseId becomes the real event, so the game adds that one event's tab itself (OnSetupAsync).
// AREA_EVENT is card area -> real event for events with bonus gear, built from stage_copies.json of live stamp8004 and
// tester storymove2 (Downloads/bonustabs/areamap.py, run on the droplet). A card area added later (a new event moved onto
// a card) has no entry: its fights show no tab until the table is rebuilt with that script. Logged as [bonustabs].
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
  // a class by name (first assembly that has it), for field offsets
  function gameClass(I, cls) {
    var path = cls.split("/"), k = null;
    I.domain.assemblies.some(function (a) { k = a.image.tryClass(path[0]); return !!k; });
    for (var i = 1; k && i < path.length; i++) { var nn = path[i]; k = k.nestedClasses.filter(function (c) { return c.name === nn; })[0] || null; }
    if (!k) throw new Error("no class " + cls);
    return k;
  }
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log";
  function blog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [bonustabs] " + s + "\n"); f.close(); } catch (e) {} }
  var I = globalThis.Il2Cpp;
  if (!I) { blog("NOT installed: no Il2Cpp bridge"); return; }
  var calls = 0;
  I.perform(function () {
    try {
      var mth = I.domain.assembly("Command.Domain").image.class("Command.Work.EventWork").method("GetActiveEventsWithBonus", 1);
      // 10-28 (decompile audit): the game has 3 callers. HomeContentParty.<>c.<SetEvent>b__11_0 / b__11_1 (the Home Party
      // button: the list becomes PartySelectScreenSetupParameter.displayEventBonusEventBaseIds, the Party screen's tabs) and
      // WeaponIndexScreenPresenter.SetupWeaponListModels (the Weapon list's event-bonus markers). Only the first two are
      // emptied now, by return address (both lambdas' code, 0x1E8C340-0x1E8C7A0, checked against the bridge first); if the
      // addresses don't match, every caller is emptied as before.
      // the two Home Party button lambdas by name; their code ranges come from Windows' unwind table
      var homeR = [], homeOnly = false;
      try {
        var look = new NativeFunction(Process.getModuleByName("ntdll.dll").getExportByName("RtlLookupFunctionEntry"), "pointer", ["uint64", "pointer", "pointer"]);
        homeR = ["<SetEvent>b__11_0", "<SetEvent>b__11_1"].map(function (n) {
          var fa = gameFn(I, "Command.OutGame.Home.HomeContentParty/<>c", n), ib = Memory.alloc(8), rf = look(uint64(fa.toString()), ib, NULL);
          if (rf.isNull()) throw new Error("no unwind entry for " + n);
          var b = ib.readPointer(), lo = b.add(rf.readU32()), hi = b.add(rf.add(4).readU32());
          if (!lo.equals(fa)) throw new Error(n + " does not start its unwind range");
          return [lo, hi];
        });
        homeOnly = true;
      } catch (e) { blog("Home Party lambdas not found (" + e + ")"); }
      blog(homeOnly ? "bonus list emptied for the Home Party button only (Weapon list keeps its markers)" : "every caller emptied");
      Interceptor.attach(mth.virtualAddress, {
        onLeave: function (ret) {
          if (homeOnly) { var ra = this.returnAddress; if (!homeR.some(function (r) { return ra.compare(r[0]) >= 0 && ra.compare(r[1]) < 0; })) return; }
          var n = -1;
          try { if (!ret.isNull()) n = ret.add(0x18).readS32(); } catch (e) {}   // Il2CppArray max_length @0x18
          ret.replace(ptr(0));
          if (calls++ < 10) blog("event bonus list emptied (game had " + (n < 0 ? "none" : n) + ")");
        }
      });
      blog("ready at " + mth.virtualAddress);
      // v3 (10-23): a fight on one of Reunion's category cards (Seasonal Quests, Crossovers, Story Events...) reports the
      // CARD as its event (9902, 9909...), which has no bonus gear, so even its own tab never showed. The log proved it
      // (Story Events -> 9904, Crossovers -> 9909). PartySelectScreenPresenterBase`1.ExistsBattleEventBonus (RVA 0x42A7160)
      // onEnter: on a card id, the fight's area (ScreenSetupParameter.EventSoloBattleInfo.EventSoloAreaId) is looked up in
      // AREA_EVENT and _battleEventBaseId becomes the real event; the game then adds that event's tab itself. AREA_EVENT =
      // card area -> real event, from stage_copies.json of live stamp8004 + tester storymove2 (0 conflicts), only events
      // with bonus gear. Card area ids keep their ids across builds (players' clears are keyed on them).
      var AREA_EVENT = {"9902001":11004,"9902002":3053,"9902003":3052,"9902004":3050,"9902005":3048,"9902006":3042,"9902007":3041,"9902008":3040,"9902009":3039,"9902010":3038,"9902011":3035,"9902012":3029,"9902013":3028,"9902014":3027,"9902016":3025,"9902017":3020,"9902018":3018,"9902019":3016,"9902020":3015,"9902021":3012,"9902022":3011,"9902023":3004,"9904010":3009,"9904012":3006,"9904013":3004,"9904014":3003,"9909001":11003,"9909002":11002,"9909003":11001,"9909004":3047,"9909005":3037,"9909006":3036,"9909007":3031,"9909008":3030,"9909009":3017,"9909010":3013,"9909011":3003,"9910007":3026,"9910014":3008};
      var seen = 0, pending = null;
      // 10-28 (decompile audit): OnSetupAsync calls ExistsBattleEventBonus, appends _battleEventBaseId to the tab list when it
      // is true, then PartySelect.SetEventBaseIds(list, _battleEventBaseId); later GetRecommendParty / SetRecommendParty read
      // the same field. The real event is kept only for those first steps: back to the card's id at once when the answer is
      // false, else right after SetEventBaseIds (its only caller is that OnSetupAsync). Recommended Party sees the card, as
      // without the mod.
      function restore(p, id, why) { try { new I.Object(p).field("_battleEventBaseId").value = int64(id); if (seen < 40) blog("event id back to card " + id + " (" + why + ")"); } catch (e) { blog("restore failed: " + e); } }
      function fld(o, names) { for (var i = 0; i < names.length; i++) { var f = o.class.tryField(names[i]); if (f) return o.field(names[i]).value; } return null; }
      function call(o, names) { for (var i = 0; i < names.length; i++) { var m = o.class.tryMethod(names[i]); if (m) return m.bind(o).invoke(); } throw new Error("no " + names[0] + " on " + o.class.name); }
      // a method of a generic class: its shared (System.Object) instance holds the code every caller runs
      var EBB = gameClass(I, "Command.OutGame.Party.PartySelectScreenPresenterBase`1").inflate(I.corlib.class("System.Object")).method("ExistsBattleEventBonus").virtualAddress;
      Interceptor.attach(EBB, {
        onEnter: function (a) {
          this.p = a[0];
          if (a[0].isNull()) return;
          try {
            var o = new I.Object(a[0]), id = Number(o.field("_battleEventBaseId").value);
            this.before = id;
            if (id < 9901 || id > 9999) return;
            var prm = fld(o, ["<ScreenSetupParameter>k__BackingField", "_ScreenSetupParameter_k__BackingField"]);
            if (prm === null || prm.isNull()) { if (seen < 20) blog("card " + id + ": no screen parameter yet"); return; }
            var info = fld(prm, ["<EventSoloBattleInfo>k__BackingField", "_EventSoloBattleInfo_k__BackingField"]);
            if (info === null || info.isNull()) { if (seen < 20) blog("card " + id + ": " + prm.class.name + " has no event fight"); return; }
            var area = Number(call(info, ["get_EventSoloAreaId", "Command.Work.IEventSoloBattleInfo.get_EventSoloAreaId"]));
            var ev = AREA_EVENT[String(area)];
            this.area = area;
            if (!ev) return;
            o.field("_battleEventBaseId").value = int64(ev);   // an Int64 field: the bridge writes an Int64
            this.after = ev;
          } catch (e) { if (seen < 20) blog("card lookup failed: " + e); }
        },
        onLeave: function (r) {
          if (this.after) { if (r.toInt32() & 1) pending = { p: this.p, id: this.before }; else restore(this.p, this.before, "no bonus"); }
          if (seen++ >= 20 || this.p.isNull()) return;
          try {
            var o = new I.Object(this.p);
            blog("party screen " + o.class.name + ": event " + this.before + (this.area ? " (card area " + this.area + ")" : "") +
                 (this.after ? " -> real event " + this.after : "") + " -> own-event bonus " + (r.toInt32() & 1 ? "yes" : "no"));
          } catch (e) { blog("party screen log failed: " + e); }
        }
      });
      Interceptor.attach(I.domain.assembly("Assembly-CSharp").image.class("Command.OutGame.Party.PartySelect").method("SetEventBaseIds", 2).virtualAddress, {
        onLeave: function () { if (pending) { var q = pending; pending = null; restore(q.p, q.id, "tab added"); } }
      });
      blog("party-screen hook at " + EBB + ", " + Object.keys(AREA_EVENT).length + " card areas mapped");
    } catch (e) { blog("NOT installed: " + e); }
  });
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x1E8C340  Command.OutGame.Home.HomeContentParty.<>c.<SetEvent>b__11_0(SingleTapButton)
//   0x1E8C7A0  end of the address range that starts just before it in this file (not called)
//   0x1E8C570  Command.OutGame.Home.HomeContentParty.<>c.<SetEvent>b__11_1(SingleTapButton)
//   0x42A7160  Command.OutGame.Party.PartySelectScreenPresenterBase`1[System.Object].ExistsBattleEventBonus()
