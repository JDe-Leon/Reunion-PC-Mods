// ---- ffec-carddirect (10-13, owner: "when i click the card, it goes directly here" - like Critical Threats). Cards
// 9971 Escalation, 9972 Escalation Co-op and 9973 Critical Threats Co-op open Square's event screen
// Command.OutGame.Event.EventAreaStoryToCategoryScreenPresenter, which starts on the event page (layout InfoPanel = 1:
// art, "Battles - Select") and shows the boss list only after Select (layout AreaList = 2, same screen).
// v1 set the layout in the parameter's constructor and did nothing: the game sets it back to 1 after that. Frida
// probe 10-13 (cardprobe4 mode 1, owner: "that worked"): writing 2 into the parameter where the screen reads it -
// OnSetupAsync (RVA 0x1ABE070, game 4.0.0; args: return buffer, this, token, parameter) - opens on the list.
// Parameter fields: EventBaseInfo @0x50, EventAreaLayoutType @0x58. Off with "carddirect": false in
// ffec-features.json. Logged to ffec-gadget.log as [escalation-to-bosses].
// v3 (10-13, owner: "the back button there goes to that screen we skipped, not all the way back to the events page";
// cardprobe5, owner: "it went where i wanted it to this time"): Back on a card's list asks the view for the event page
// (View.ChangeLayoutAsync(1), RVA 0x1AD18F0). That is turned into "stay on the list" and the game's own
// ScreenManager.HistoryBack (RVA 0xD7F930) runs on the next frame from Command.Device.Update (RVA 0x17F98B0, main
// thread), the same step as Esc on the event page. The ScreenManager comes from ChangeWindow (RVA 0xD7DED0). Off with
// "cardback": false.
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
  function clog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [escalation-to-bosses] " + s + "\n"); f.close(); } catch (e) {} }
  var on = false, readAt = 0;   // 10-15 (owner): off for everyone; on only with "carddirect": true
  function enabled() {
    var t = Date.now(); if (t - readAt < 2000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).carddirect === true; } catch (e) { on = false; }
    return on;
  }
  var CARDS = { 9971: 1, 9972: 1, 9973: 1 }, AREA_LIST = 2, EVENT_PAGE = 1, logs = 0, fails = 0;
  var cardScreen = false, cardView = NULL, backPending = false, sm = NULL, backOn = true;
  var I = globalThis.Il2Cpp;
  if (!I) { clog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var EV = "Command.OutGame.Event.EventAreaStoryToCategoryScreen", SM = "Command.UI.ScreenManager";
      var par = I.domain.assembly("Assembly-CSharp").image.class(EV + "Parameter");
      var OFF_INFO = par.field("<EventBaseInfo>k__BackingField").offset, OFF_LAYOUT = par.field("<EventAreaLayoutType>k__BackingField").offset;
      var historyBack = new NativeFunction(gameFn(I, SM, "HistoryBack"), "bool", ["pointer", "pointer"]);
      Interceptor.attach(gameFn(I, EV + "Presenter", "OnSetupAsync"), {
        onEnter: function (a) {
          cardScreen = false; cardView = NULL;
          try {
            var p = a[3]; if (p.isNull() || !enabled()) return;
            var info = p.add(OFF_INFO).readPointer(); if (info.isNull()) return;
            var id = Number(new I.Object(info).method("get_EventBaseId").invoke());
            if (!CARDS[id]) return;
            p.add(OFF_LAYOUT).writeS32(AREA_LIST);
            cardScreen = true;
            try { backOn = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).cardback !== false; } catch (e) { backOn = true; }
            if (logs++ < 20) clog("card " + id + ": opens on the boss list");
          } catch (e) { if (fails++ < 5) clog("failed: " + e); }
        }
      });
      Interceptor.attach(gameFn(I, EV + "View", "ChangeLayoutAsync"), {
        onEnter: function (a) {
          try {
            var lay = a[3].toInt32();
            if (lay === AREA_LIST && cardScreen) { cardView = a[1]; cardScreen = false; return; }
            if (lay === EVENT_PAGE && backOn && !cardView.isNull() && a[1].equals(cardView)) {
              a[3] = ptr(AREA_LIST); backPending = true;
            }
          } catch (e) { if (fails++ < 5) clog("layout failed: " + e); }
        }
      });
      Interceptor.attach(gameFn(I, SM, "ChangeWindow", ["System.Type", "Command.UI.IScreenSetupParameter", "System.Boolean", "System.Boolean"]), { onEnter: function (a) { sm = a[0]; } });
      Interceptor.attach(gameFn(I, "Command.Device", "Update"), {
        onEnter: function () {
          if (!backPending) return; backPending = false; cardView = NULL;
          if (sm.isNull()) { clog("back: no ScreenManager seen"); return; }
          try { var ok = historyBack(sm, NULL); if (logs++ < 40) clog("back: to Events (" + ok + ")"); } catch (e) { if (fails++ < 5) clog("back failed: " + e); }
        }
      });
      clog("ready");
    } catch (e) { clog("NOT installed: " + e); }
  });
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x1ABE070  Command.OutGame.Event.EventAreaStoryToCategoryScreenPresenter.OnSetupAsync(CancellationToken, EventAreaStoryToCategoryScreenParameter)
//   0x1AD18F0  Command.OutGame.Event.EventAreaStoryToCategoryScreenView.ChangeLayoutAsync(CancellationToken, EventAreaStoryToCategoryScreenModel+EventAreaLayoutType)
//   0xD7DED0  Command.UI.ScreenManager.ChangeWindow(Type, IScreenSetupParameter, Boolean, Boolean)
//   0xD7F930  Command.UI.ScreenManager.HistoryBack()
//   0x17F98B0  Command.Device.Update()
//   fields  EventAreaStoryToCategoryScreenParameter: +0x50 <EventBaseInfo> (OFF_INFO), +0x58 <EventAreaLayoutType> (OFF_LAYOUT)
