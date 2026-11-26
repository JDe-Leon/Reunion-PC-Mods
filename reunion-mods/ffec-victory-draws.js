// ---- ffec-vdlist (10-19): a tap in the Victory Draw window's draw list opens the draw that was tapped.
// The list (BoxGachaModalPresenter, one InfiniteScroller) builds only the buttons on screen plus a look-ahead and reuses
// them while scrolling. Each new button object is added once to a ToggleButtonGroup, in creation order, and a tap is
// turned into a draw number by the button object's place in that group (<SetEvent>b__19_2, RVA 0x1A030E0) - not by the
// draw the button is showing now. After a scroll the reused buttons show other draws, so a tap opened the wrong draw and
// the highlight landed elsewhere. With every draw in one group (95 since 10-17), every player saw it.
// Fix, while the hosts file points at our server: when the list asks how many draws there are (its
// IInfiniteScroller.GetNumberOfCells, RVA 0x1A02680, called before it decides which buttons to build) its scroller gets
// a look-ahead of 1,000,000 px on both sides (_lookAheadBefore 0x74 / _lookAheadAfter 0x78) and looping off (_loop
// 0x30). So it builds one button per draw, in draw order, and never reuses one: group place = draw number. Only this
// list's scroller is touched. Game 4.0.0 bytes are checked first. Off with "drawlist": false in ffec-features.json.
// Logged to ffec-gadget.log as [victory-draws].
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
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [victory-draws] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).drawlist !== false; } catch (e) { return true; } }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  function ours() {
    try { return File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { return false; }
  }
  function start(I) {
    try {
      if (!enabled()) { slog("off in ffec-features.json"); return; }
      // the method and the scroller's fields by name; nothing in the game's code is patched, so no byte check is needed
      var FN = gameFn(I, "Command.OutGame.Event.BoxGachaModalPresenter", "Command.UI.IInfiniteScroller.GetNumberOfCells");
      var IS = I.domain.assembly("Assembly-CSharp").image.class("Command.UI.InfiniteScroller");
      var LB = IS.field("_lookAheadBefore").offset, LA = IS.field("_lookAheadAfter").offset, LOOP = IS.field("_loop").offset;
      var live = ours(), said = 0;
      setInterval(function () { var n = ours(); if (n !== live) { live = n; slog(n ? "our server - draw list builds every button" : "Square's servers - draw list left as the game has it"); } }, 2000);
      Interceptor.attach(FN, {
        onEnter: function (a) {
          if (!live) return;
          var sc = a[1];
          if (sc.isNull()) return;
          try {
            if (said < 3) { said++; slog("list opened: look-ahead was " + sc.add(LB).readFloat() + " / " + sc.add(LA).readFloat() + ", loop " + sc.add(LOOP).readU8()); }
            sc.add(LB).writeFloat(1000000); sc.add(LA).writeFloat(1000000); sc.add(LOOP).writeU8(0);
          } catch (e) { slog("write failed: " + e); }
        }
      });
      slog("ready (our server now: " + live + ")");
    } catch (e) { slog("NOT installed: " + e); }
  }
  var I = globalThis.Il2Cpp;
  if (I) I.perform(function () { start(I); });
  else slog("NOT installed: no Il2Cpp bridge");
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x1A02680  Command.OutGame.Event.BoxGachaModalPresenter.Command.UI.IInfiniteScroller.GetNumberOfCells(InfiniteScroller)
//   fields  InfiniteScroller: +0x30 _loop, +0x74 _lookAheadBefore, +0x78 _lookAheadAfter;  BoxGachaModalPresenter: +0xF8 _boxGachaInfos
