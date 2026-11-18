// ---- ffec-exchangemax (1.6.44, 10-03): the exchange quantity picker goes to 9,999 instead of 999 on our server.
// ShopCheckExchangeModalPresenter.SetupNumericStepper(IShopItemInfo, bool) (RVA 0x1B24F00, il2cpp dump of this build
// 4.0.0): an unlimited listing gets max 999 (`mov ebx,0x3e7` at GA+0x1B24F75), a limited one its remaining stock, and
// the result is then capped at 999 (`mov edx,0x3e7` at GA+0x1B24FC2) before going to the stepper. Both 999s become 9999.
// Limited listings stay bounded by their own remaining stock (Gil 500/500, event stock), so nothing that is limited on
// purpose changes. 10-05: ShopCheckExchangeModalPresenter.Setup (opening the modal) has its own inlined copy of the
// same two 999s (`mov ebp,0x3e7` at GA+0x1B252D1, `mov edx,0x3e7` at GA+0x1B2531E); only SetupNumericStepper was
// patched, so a freshly opened picker still said 999. All four now. 10-06: the stepper still stopped at 999 and read "999 / 999+": both Setup and SetupNumericStepper
// pass digitsCount 3 to NumericStepper.Setup (`mov dword [rsp+0x40],3` at GA+0x1B25020 and GA+0x1B2537C); now 4. Only while the game points at our server; original bytes back otherwise. Off with
// "exchangemax": false in ffec-features.json. Logged to ffec-gadget.log as [exchange-9999].
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function xlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [exchange-9999] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).exchangemax !== false; } catch (e) { on = true; }
    return on;
  }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  var ours = false, hostsAt = 0;
  function ourServer() {    // same test as the launcher's Get-HostsTarget; re-read at most every 5 s
    var t = Date.now(); if (t - hostsAt < 5000) return ours; hostsAt = t;
    try { ours = File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { ours = false; }
    return ours;
  }
  // [rva, opcode bytes before the imm32, old imm, new imm]
  var M999 = [0xE7, 0x03, 0x00, 0x00], M9999 = [0x0F, 0x27, 0x00, 0x00], D3 = [0x03, 0x00, 0x00, 0x00], D4 = [0x04, 0x00, 0x00, 0x00];
  var SITES = [[0x1B24F75, [0xBB], M999, M9999], [0x1B24FC2, [0xBA], M999, M9999],     // SetupNumericStepper: mov ebx / edx, 999
               [0x1B252D1, [0xBD], M999, M9999], [0x1B2531E, [0xBA], M999, M9999],     // Setup: mov ebp / edx, 999
               [0x1B25020, [0xC7, 0x44, 0x24, 0x40], D3, D4], [0x1B2537C, [0xC7, 0x44, 0x24, 0x40], D3, D4]];  // digitsCount 3 -> 4
  var installed = false;
  function install(m) {
    if (installed) return; installed = true;
    try {
      var at = SITES.map(function (s) { return m.base.add(s[0]); });
      var read = function (p, n) { return Array.from(new Uint8Array(p.readByteArray(n))); };
      var eq = function (a, op, imm) { return op.concat(imm).every(function (x, i) { return a[i] === x; }); };
      var patched = null;
      at.forEach(function (p, i) {
        var S = SITES[i], b = read(p, S[1].length + 4), st = eq(b, S[1], S[3]) ? true : eq(b, S[1], S[2]) ? false : null;
        if (st === null) throw new Error("unexpected bytes " + b.map(function (x) { return x.toString(16); }).join(" ") + " - not game 4.0.0, left alone");
        if (patched === null) patched = st; else if (patched !== st) patched = null;
      });
      var apply = function () {
        var want = enabled() && ourServer();
        if (want === patched) return;
        at.forEach(function (p, i) { var S = SITES[i]; Memory.patchCode(p.add(S[1].length), 4, function (code) { code.writeByteArray(want ? S[3] : S[2]); }); });
        patched = want;
        xlog(want ? "on - exchange picker max 9999" : "off - exchange picker max 999 (game default)");
      };
      apply();
      setInterval(apply, 1000);
      xlog("ready (on=" + enabled() + ", our server=" + ourServer() + ")");
    } catch (e) { xlog("NOT installed: " + e); }
  }
  var ga = Process.findModuleByName("GameAssembly.dll");
  if (ga) install(ga);
  else Process.attachModuleObserver({ onAdded: function (m) { if (m.name.toLowerCase() === "gameassembly.dll") install(m); } });
})();
