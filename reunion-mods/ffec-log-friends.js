// ---- ffec-friendtrace (10-11, diagnostic): Accept on a received friend request did nothing for a player (Serena): the
// game sent user/search + profile/get, then never opened the confirm window, and wrote nothing to Player.log. This logs,
// as "[log-friends]" lines in ffec-gadget.log (uploaded with the game logs), each step of that Accept flow and any
// exception the game swallows (UniTask's unobserved-exception path and UnityEngine.Debug.LogException): type, message,
// first stack addresses as GameAssembly RVAs. Enter-only hooks on unique addresses. RVAs: il2cpp dump of build 4.0.0
// (GameAssembly md5 1872ac75...). Capped at 60 exception lines per game start. Off with "friendtrace": false.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function flog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [log-friends] " + s + "\n"); f.close(); } catch (e) {} }
  var on = false;   // 10-12: off unless ffec-features.json has "friendtrace": true (the server turns it on per PC)
  try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).friendtrace === true; } catch (e) { on = false; }
  if (!on) return;
  var STEPS = {
    0x19FD8D0: "received-list Accept/Decline handler (FriendContent b__22_3) state",
    0x19FED30: "list handler (FriendContent b__22_7) state",
    0x1A074F0: "confirm window data built (FriendConfirmModel)",
    0x1A06D70: "confirm window Setup",
    0x1A067C0: "confirm window shown, waiting for a button (OnActionAsync)",
    0x1A15B10: "confirm pressed (SetupConfirmResult) state",
    0x0E8F4F0: "friend/approve request starting (RequestFriendApproveAsync)"
  };
  var EXC = { 0x5D0DEA0: "UniTask unobserved exception", 0x60F7DB0: "Debug.LogException" };
  var nexc = 0;
  function str(p) { try { if (p.isNull()) return ""; var n = p.add(0x10).readS32(); if (n <= 0 || n > 4000) return ""; return p.add(0x14).readUtf16String(n); } catch (e) { return "?"; } }
  function exText(ex, base) {
    var k = ex.readPointer(), nm = "?", ns = "";
    try { nm = k.add(0x10).readPointer().readCString(); ns = k.add(0x18).readPointer().readCString(); } catch (e) {}
    var msg = str(ex.add(0x18).readPointer()), ips = [];
    try {
      var a = ex.add(0x80).readPointer();
      if (!a.isNull()) { var n = a.add(0x18).readU64().toNumber(); for (var i = 0; i < Math.min(n, 12); i++) { var ip = a.add(0x20 + 8 * i).readPointer(); ips.push("0x" + ip.sub(base).toString(16)); } }
    } catch (e) {}
    var inner = ""; try { var ie = ex.add(0x28).readPointer(); if (!ie.isNull()) inner = " | inner: " + exText(ie, base); } catch (e) {}
    return (ns ? ns + "." : "") + nm + ": " + msg.replace(/\r?\n/g, " / ") + (ips.length ? " @ " + ips.join(" ") : "") + inner;
  }
  var installed = false;
  function install(m) {
    if (installed) return; installed = true;
    var ok = 0;
    Object.keys(STEPS).forEach(function (k) {
      var rva = parseInt(k), label = STEPS[k];
      try {
        Interceptor.attach(m.base.add(rva), { onEnter: function (a) {
          var s = label;
          if (/state$/.test(label)) { try { s += " " + a[0].readS32(); } catch (e) {} }
          flog(s);
        } }); ok++;
      } catch (e) { flog("hook " + label + " failed: " + e); }
    });
    Object.keys(EXC).forEach(function (k) {
      var rva = parseInt(k), label = EXC[k];
      try {
        Interceptor.attach(m.base.add(rva), { onEnter: function (a) {
          if (nexc >= 60) return;
          try { if (a[0].isNull()) return; nexc++; flog(label + ": " + exText(a[0], m.base)); if (nexc === 60) flog("cap reached: no more exception lines this game start"); }
          catch (e) { flog(label + ": (could not read: " + e + ")"); }
        } }); ok++;
      } catch (e) { flog("hook " + label + " failed: " + e); }
    });
    // 10-11 v2: the first trace showed a NullReferenceException in the Accept handler's step 2 (right after profile/get),
    // caught and rethrown (original site lost). Step 2 reads one static (Il2CppClass* slot GA+0x7FFC508, static fields
    // +0xB8, field +0x8: the object the modal is opened through) and then calls the modal loader (GA+0x3335F50). Log both.
    function staticProbe() {
      try {
        var k = m.base.add(0x7FFC508).readPointer();
        if (k.isNull()) return "class slot not initialised";
        var nm = k.add(0x10).readPointer().readCString(), ns = k.add(0x18).readPointer().readCString();
        var sf = k.add(0xB8).readPointer();
        var v = sf.isNull() ? "static fields not allocated" : (sf.add(8).readPointer().isNull() ? "NULL" : "set");
        return (ns ? ns + "." : "") + nm + " static@0x8 = " + v;
      } catch (e) { return "probe failed: " + e; }
    }
    var armUntil = 0;
    try {
      Interceptor.attach(m.base.add(0x19FD8D0), { onEnter: function (a) {
        try { if (a[0].readS32() === 2) { armUntil = Date.now() + 3000; flog("step 2 probe: " + staticProbe()); } } catch (e) {}
      } }); ok++;
      Interceptor.attach(m.base.add(0x3335F50), { onEnter: function (a) {
        if (Date.now() > armUntil) return;
        flog("modal loader entered (GA+0x3335F50): arg1 " + a[1] + " arg2 " + a[2] + " arg3 " + a[3]);
      } }); ok++;
    } catch (e) { flog("v2 hooks failed: " + e); }
    flog("ready, " + ok + " hooks (v2), GameAssembly base " + m.base);
  }
  var ga = Process.findModuleByName("GameAssembly.dll");
  if (ga) install(ga);
  else Process.attachModuleObserver({ onAdded: function (m) { if (m.name.toLowerCase() === "gameassembly.dll") install(m); } });
})();
