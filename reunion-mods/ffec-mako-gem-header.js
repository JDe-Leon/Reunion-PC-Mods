// ---- ffec-mako-gem-header (10-30, owner): Mako Gem Exchange's header shows the open tab's own gems. The master data
// (masterpatch patch_mako_header) gives shop group 235 one hidden event whose display items are the Universal Mako Gem,
// then all 38 Mako Gems, each shown while held; without this mod every tab shows that same list. The header is built in
// ShopMultipleContent.RefreshCurrentShop (GA+0x1B702E0): it takes the first event whose ShopGroupId is the open tab's
// group and keeps the display items for which <>c.<RefreshCurrentShop>b__13_0(IEventDisplayItemInfo) (GA+0x1B86330,
// x.IsDisplay) returns true, inside that same call. Here, while RefreshCurrentShop runs on a tab listed in TABS, that
// predicate answers instead: the Universal and the tab's own gems always (held or not, as the one-gem header did),
// nothing else. Ultimate Weapons (235124) and Gem Swap (235125): the Universal only (owner 10-30). Any other tab: the game's answer.
// The open tab = ShopMultipleContent._shopId (+0x78), the id RefreshCurrentShop hands to ShopWork.GetMasterShopInfo.
// TABS = patch_universal_mako's report "own" (each tab's gems, in its listing order) on main's data. Only while the game
// points at our server. Off with "makoheader": false in ffec-features.json. Logged to ffec-gadget.log as [mako-gem-header].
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
  function mlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [mako-gem-header] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).makoheader !== false; } catch (e) { on = true; }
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
  var UNIVERSAL = 1000013, UW_TAB = 235124, SWAP_TAB = 235125;
  var TABS = {"235001":[1001047,1001054],"235002":[1002036,1002044],"235003":[1003040,1003051],"235004":[1004036,1004044],
    "235005":[1005041,1005045],"235006":[1006032,1006043],"235007":[1007032,1007037],"235008":[1008025,1008029],"235009":[1009025],
    "235020":[1020028,1020041],"235049":[1049027,1049042],"235050":[1050027],"235051":[1051029],"235052":[1052032,1052036],
    "235056":[1056025],"235060":[1060008],"235101":[1000001],"235103":[1000003],"235104":[1000004],"235105":[1000005],
    "235106":[1000006],"235107":[1000007],"235108":[1000008],"235110":[1000009],"235113":[1000010],"235116":[1000011],"235121":[1000012]};
  TABS[UW_TAB] = []; TABS[SWAP_TAB] = [];
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { mlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var SMC = "Command.OutGame.Shop.ShopMultipleContent";
        var refresh = gameFn(I, SMC, "RefreshCurrentShop");
        var pred = gameFn(I, SMC + "/<>c", "<RefreshCurrentShop>b__13_0");
        var SHOP_ID = I.domain.assembly("Assembly-CSharp").image.class(SMC).field("_shopId").offset;
        var cur = [], fails = 0;
        function itemId(x) {      // EventWork.EventDisplayItemStore.ItemId (public; the class behind IEventDisplayItemInfo)
          return Number(new I.Object(x).method("get_ItemId").invoke().toString());
        }
        Interceptor.attach(refresh, {
          onEnter: function (a) { cur.push(a[0]); },
          onLeave: function () { cur.pop(); }
        });
        Interceptor.attach(pred, {
          onEnter: function (a) { this.x = a[1]; },
          onLeave: function (r) {
            if (!cur.length || !enabled() || !ourServer()) return;
            try {
              var own = TABS[cur[cur.length - 1].add(SHOP_ID).readS64().toString()];
              if (!own) return;
              var id = itemId(this.x);
              r.replace(ptr(id === UNIVERSAL || own.indexOf(id) >= 0 ? 1 : 0));
            } catch (e) { if (fails++ < 5) mlog("predicate: " + e); }
          }
        });
        mlog("ready (on=" + enabled() + ", our server=" + ourServer() + ", " + Object.keys(TABS).length + " tabs)");
      } catch (e) { mlog("NOT installed: " + e); }
    });
  }
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x1B702E0  Command.OutGame.Shop.ShopMultipleContent.RefreshCurrentShop(Boolean, Int32, Int32)
//   0x1B86330  Command.OutGame.Shop.ShopMultipleContent.<>c.<RefreshCurrentShop>b__13_0(IEventDisplayItemInfo)
