// ---- ffec-fast-downloads (11-01; probe ffec-probe-fastdl.js tested on the owner's PC: max DL=32): more parallel asset downloads. The game builds its downloader with a fixed
// AssetManager+AssetBundleAssetProvider(version, maxDownloadThread, maxLoadThread, enableAssetDatabase): 8 downloads on
// the path a PC takes at login (Player.log "Octo/OctoManager: Setup 3001 with: ... max DL=8"; AssetManager.c:7407),
// 16 on the other (AssetManager.c:1258). Small files at 8 at a time ran ~47 files/s from the CDN (11-01, owner's PC).
// This raises maxDownloadThread to WANT when it is lower; maxLoadThread (loading from disk) is left alone.
// Off with "fastdl": false in ffec-features.json. Logs each change to ffec-gadget.log.
(function () {
  var WANT = 32;
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function glog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [fastdl] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() {
    try { var j = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); return j.fastdl !== false; } catch (e) { return true; }
  }
  Il2Cpp.perform(function () {
    try {
      var img = Il2Cpp.domain.assembly("Assembly-CSharp").image;
      var outer = img.class("Command.AssetManager");
      var k = (outer.nestedClasses || []).find(function (c) { return c.name === "AssetBundleAssetProvider"; });
      if (!k) throw new Error("AssetManager+AssetBundleAssetProvider not found");
      var ctor = k.methods.find(function (m) { return m.name === ".ctor" && m.parameterCount === 4; });
      if (!ctor || ctor.virtualAddress.isNull()) throw new Error(".ctor(int, int, int, bool) not found");
      // x64: args[0] this, [1] version, [2] maxDownloadThread, [3] maxLoadThread, [4] enableAssetDatabase
      Interceptor.attach(ctor.virtualAddress, {
        onEnter: function (args) {
          var dl = args[2].toInt32();
          if (dl < WANT && enabled()) { args[2] = ptr(WANT); glog("downloader built: max downloads " + dl + " -> " + WANT + " (max loads " + args[3].toInt32() + ")"); }
          else glog("downloader built: max downloads " + dl + " (left as is)");
        }
      });
      glog("ready (want " + WANT + ", on=" + enabled() + ")");
    } catch (e) { glog("NOT installed: " + e); }
  });
})();
