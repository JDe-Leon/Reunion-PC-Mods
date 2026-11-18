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
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [victory-draws] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).drawlist !== false; } catch (e) { return true; } }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  function ours() {
    try { return File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { return false; }
  }
  function bytes(p, n) { return Array.from(new Uint8Array(p.readByteArray(n))); }
  function same(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function hex(a) { return a.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(" "); }
  function start() {
    try {
      if (!enabled()) { slog("off in ffec-features.json"); return; }
      var FN = Process.getModuleByName("GameAssembly.dll").base.add(0x1A02680);
      // push rbx ; sub rsp,20h ; cmp byte [..],0 | mov rax,[rbx+0F8h] (_boxGachaInfos) ; test rax,rax ; je ; mov eax,[rax+18h]
      var HEAD = [0x40, 0x53, 0x48, 0x83, 0xec, 0x20, 0x80, 0x3d];
      var BODY = [0x48, 0x8b, 0x83, 0xf8, 0x00, 0x00, 0x00, 0x48, 0x85, 0xc0, 0x74, 0x09, 0x8b, 0x40, 0x18];
      var h = bytes(FN, 8), b = bytes(FN.add(0x25), 15);
      if (!same(h, HEAD) || !same(b, BODY)) throw new Error("unexpected bytes (" + hex(h) + " | " + hex(b) + ") - not game 4.0.0, left alone");
      var live = ours(), said = 0;
      setInterval(function () { var n = ours(); if (n !== live) { live = n; slog(n ? "our server - draw list builds every button" : "Square's servers - draw list left as the game has it"); } }, 2000);
      Interceptor.attach(FN, {
        onEnter: function (a) {
          if (!live) return;
          var sc = a[1];
          if (sc.isNull()) return;
          try {
            if (said < 3) { said++; slog("list opened: look-ahead was " + sc.add(0x74).readFloat() + " / " + sc.add(0x78).readFloat() + ", loop " + sc.add(0x30).readU8()); }
            sc.add(0x74).writeFloat(1000000); sc.add(0x78).writeFloat(1000000); sc.add(0x30).writeU8(0);
          } catch (e) { slog("write failed: " + e); }
        }
      });
      slog("ready (our server now: " + live + ")");
    } catch (e) { slog("NOT installed: " + e); }
  }
  var I = globalThis.Il2Cpp;
  if (I) I.perform(start);
  else { var w = setInterval(function () { if (Process.findModuleByName("GameAssembly.dll")) { clearInterval(w); start(); } }, 250); }
})();
