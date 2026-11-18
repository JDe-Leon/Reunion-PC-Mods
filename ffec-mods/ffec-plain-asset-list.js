// ---- ffec-plain-asset-list (11-14): the asset list downloaded twice on the first start after every publish.
// Octo saves its asset list (octo\pdb\3001\<app>\octocacheevai) through SecureFile.Save (RVA 0x574A5C0): with a key
// set (_crypt, +0x18) it writes mode 1 (AES + MD5), without one mode 0 (the plain list). Its own reader then fails on
// the mode-1 copy it just wrote ("Bad PKCS7 padding. Invalid length 0" in the setup after /api/check) and fetches the
// whole list again (16.5 MB, 6.9 MB gzipped). It reads mode 0 fine - Reunion's launcher already turns the saved copy
// into mode 0 before each start (Sync-OctoCache), but that only helps the start after. Fix: for that one file only,
// the key is held back for the length of Save, so the game itself writes mode 0. Every other secure file is untouched.
// Any server (the launcher sets a mode-0 copy aside before a start on Square's). On unless "plainlist": false in ffec-features.json.
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function flog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [plain-asset-list] " + s + "\n"); f.close(); } catch (e) {} }
  var on = true, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).plainlist !== false; } catch (e) { on = true; }
    return on;
  }
  var RVA_SAVE = 0x574A5C0, OFF_PATH = 0x10, OFF_CRYPT = 0x18, LIST = /[\\\/]octocacheevai$/i;
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { flog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        var ga = Process.getModuleByName("GameAssembly.dll");
        var C = I.domain.assembly("Octo").image.class("Octo.Data.SecureFile"), save = C.method("Save", 1);
        // refuse on any other game build: the method must be where 4.0.0 has it, and the two fields where we write
        if (!save.virtualAddress.equals(ga.base.add(RVA_SAVE))) { flog("NOT installed: SecureFile.Save at " + save.virtualAddress.sub(ga.base) + ", expected 0x574a5c0 - not game 4.0.0"); return; }
        var fp = C.tryField("<Path>k__BackingField") || C.tryField("_Path_k__BackingField"), fc = C.tryField("_crypt");
        if (!fp || !fc || fc.offset !== OFF_CRYPT || fp.offset !== OFF_PATH) { flog("NOT installed: SecureFile field offsets moved"); return; }
        var n = 0;
        Interceptor.attach(save.virtualAddress, {
          onEnter: function (a) {
            this.held = null;
            try {
              if (!enabled() || a[1].isNull()) return;
              var sp = a[0].add(OFF_PATH).readPointer(); if (sp.isNull()) return;
              var path = new I.String(sp).content || "";
              if (!LIST.test(path)) return;
              var k = a[0].add(OFF_CRYPT).readPointer(); if (k.isNull()) return;
              this.self = a[0]; this.held = k; this.len = a[1].add(0x18).readU32();
              a[0].add(OFF_CRYPT).writePointer(NULL);          // Save sees no key: mode 0, the plain list
            } catch (e) { flog("! onEnter: " + e); }
          },
          onLeave: function (r) {
            if (!this.held) return;
            try { this.self.add(OFF_CRYPT).writePointer(this.held); } catch (e) { flog("! could not put the key back: " + e); }
            if (n++ < 5) flog("saved the asset list plain (" + this.len + " B" + (r.isNull() ? "" : ", game reported an error") + ")");
          }
        });
        flog("ready (on=" + enabled() + ")");
      } catch (e) { flog("NOT installed: " + e); }
    });
  }
  install();
})();
