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
  // [method of ShopCheckExchangeModalPresenter, offset inside it], opcode, old immediate, new immediate
  var EX = "Command.OutGame.Shop.ShopCheckExchangeModalPresenter";
  var SITES = [[["SetupNumericStepper", 0x75], [0xBB], M999, M9999], [["SetupNumericStepper", 0xC2], [0xBA], M999, M9999],   // mov ebx / edx, 999
               [["Setup", 0x231], [0xBD], M999, M9999], [["Setup", 0x27E], [0xBA], M999, M9999],                             // mov ebp / edx, 999
               [["SetupNumericStepper", 0x120], [0xC7, 0x44, 0x24, 0x40], D3, D4], [["Setup", 0x2DC], [0xC7, 0x44, 0x24, 0x40], D3, D4]];  // digitsCount 3 -> 4
  var installed = false;
  function install() {
    if (installed) return; installed = true;
    try {
      var at = SITES.map(function (s) { return gameFn(I, EX, s[0][0]).add(s[0][1]); });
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
  var I = globalThis.Il2Cpp;
  if (I) I.perform(install);
  else xlog("NOT installed: no Il2Cpp bridge");
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x1B24F75  inside +0x75 of Command.OutGame.Shop.ShopCheckExchangeModalPresenter.SetupNumericStepper(IShopItemInfo, Boolean)
//   0x1B24FC2  inside +0xC2 of Command.OutGame.Shop.ShopCheckExchangeModalPresenter.SetupNumericStepper(IShopItemInfo, Boolean)
//   0x1B252D1  inside +0x231 of Command.OutGame.Shop.ShopCheckExchangeModalPresenter.Setup(ShopProductParameter)
//   0x1B2531E  inside +0x27E of Command.OutGame.Shop.ShopCheckExchangeModalPresenter.Setup(ShopProductParameter)
//   0x1B25020  inside +0x120 of Command.OutGame.Shop.ShopCheckExchangeModalPresenter.SetupNumericStepper(IShopItemInfo, Boolean)
//   0x1B2537C  inside +0x2DC of Command.OutGame.Shop.ShopCheckExchangeModalPresenter.Setup(ShopProductParameter)
