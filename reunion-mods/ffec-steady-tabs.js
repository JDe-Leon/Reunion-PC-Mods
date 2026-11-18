// ---- ffec-steady-tabs (10-27, owner: "pull more stuff of Ed's into reunion", then "ship it"; after Ed's Reawakened-P
// 1.72.1 ffec-steady-tabs.js, MANUAL s37, rebuilt for our client). Stage cards on the event screens flip between their
// "Rewards" and "Battle Effects" panels by themselves every 5 s until a tab is tapped; with this they stay put. Switch
// "steadytabs" (General > Menus, "Stage cards stay on the tab you picked"), off by default; off = not loaded. PC only.
// Why not Ed's hooks: in Ed's client the saved tab is a Nullable<EventAreaListCellDisplayType> and "no value" means flip.
// In ours (decompile 5-tools/ecdecompiled) OutGameSaveParameter.GetEventAreaListCellDisplayType returns the plain enum
// (GetValueOrDefault: Normal = Rewards when nothing is saved), so Ed's Nullable rewrites would misread every tap and stop
// nothing. Our flip is a timer: EventAreaScreenPresenterBase`1 / EventAreaStoryToCategoryScreenPresenter
// .StartModelUpdateTimerAsync waits _cellDisplayAutoChangeSec (5.0, set in .ctor), then selects
// _nextEventAreaListCellDisplayType, and that change re-arms the timer; a tap cancels it without re-arming
// (EventAreaScreenPresenterBase.c, _SetEvent_b__42_16 and <StartModelUpdateTimerAsync>d__59.MoveNext).
// How: on entry to StartModelUpdateTimerAsync the presenter's _cellDisplayAutoChangeSec becomes 1e7 s (~115 days; the
// delay is UniTask.Delay(TimeSpan.FromSeconds(float)), no int overflow), so the first wait never ends; leaving the screen
// cancels it as before. Taps and the game's own per-event saved tab are untouched. The presenter is found among the first
// two arguments (hidden UniTask return pointer and this) by its class pointer, never by dereferencing an unknown object.
// The shared generic code is found through a concrete subclass's parent, not by address. Logged as [steadytabs].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log";
  var logs = 0;
  function slog(s) { if (logs++ > 100) return; try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [steadytabs] " + s + "\n"); f.close(); } catch (e) {} }
  var WAIT = 1e7;
  var I = globalThis.Il2Cpp;
  if (!I) { slog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var img = I.domain.assembly("Assembly-CSharp").image;
      var off = {};                                     // class handle -> offset of _cellDisplayAutoChangeSec
      var addrs = {};                                   // StartModelUpdateTimerAsync code addresses to hook
      var note = function (c) {
        var f = c.tryField("_cellDisplayAutoChangeSec");
        if (f) off[c.handle.toString()] = f.offset;
      };
      img.classes.forEach(function (c) {
        try {
          var p = c.parent;
          if (!p || p.name.indexOf("EventAreaScreenPresenterBase`1") !== 0) return;
          note(c); note(p);
          var m = p.tryMethod("StartModelUpdateTimerAsync", 1);
          if (m && !m.virtualAddress.isNull()) addrs[m.virtualAddress.toString()] = p.name;
        } catch (e) {}
      });
      var story = img.class("Command.OutGame.Event.EventAreaStoryToCategoryScreenPresenter");
      note(story);
      var sm = story.method("StartModelUpdateTimerAsync", 1);
      if (!sm.virtualAddress.isNull()) addrs[sm.virtualAddress.toString()] = story.name;
      var stopped = 0;
      Object.keys(addrs).forEach(function (a) {
        Interceptor.attach(ptr(a), {
          onEnter: function (args) {
            for (var i = 0; i < 2; i++) {
              try {
                var o = args[i];
                if (o.isNull()) continue;
                var k = off[o.readPointer().toString()];
                if (k === undefined) continue;
                o.add(k).writeFloat(WAIT);
                if (stopped++ < 5) slog("card flipping stopped (" + addrs[a] + ", arg " + i + ")");
                return;
              } catch (e) {}
            }
          }
        });
      });
      slog("ready: " + Object.keys(addrs).length + " timer method(s), " + Object.keys(off).length + " presenter class(es)");
    } catch (e) { slog("NOT installed: " + e); }
  });
})();
