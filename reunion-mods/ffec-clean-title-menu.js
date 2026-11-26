// ---- ffec-titlemenu (10-03, tester: "remove"): the title screen's Menu loses Inquiries and Official X (dead links to
// Square's support site and X account). SteamTitleMenuModalPresenter.ModalWillOpen (RVA 0x9D29D0) onLeave: the view
// (TitleMenuModalPresenterBase._view) _inquiryButton and _twitterButton get SetActive(false). Any server.
// Off with "titlemenu": false in ffec-features.json. Logged to ffec-gadget.log as [clean-title-menu].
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
  function tlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [clean-title-menu] " + s + "\n"); f.close(); } catch (e) {} }
  function enabled() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, "")).titlemenu !== false; } catch (e) { return true; } }
  var HIDE = ["_inquiryButton", "_twitterButton"], fails = 0, logs = 0;
  function install() {
    var I = globalThis.Il2Cpp;
    if (!I) { tlog("NOT installed: no Il2Cpp bridge"); return; }
    I.perform(function () {
      try {
        Interceptor.attach(gameFn(I, "Command.SteamTitleMenuModalPresenter", "ModalWillOpen"), {
          onEnter: function (a) { this.self = a[0]; },
          onLeave: function () {
            if (this.self.isNull() || !enabled()) return;
            try {
              var p = new I.Object(this.self);
              if (p.class.name !== "SteamTitleMenuModalPresenter") { if (fails++ < 3) tlog("arg is " + p.class.name); return; }
              var v = p.field("_view").value, done = [];
              if (v.isNull()) { if (fails++ < 3) tlog("no _view"); return; }
              HIDE.forEach(function (f) { var b = v.field(f).value; if (b.isNull()) return; b.method("get_gameObject").invoke().method("SetActive", 1).invoke(false); done.push(f); });
              if (logs++ < 3) tlog("menu opened: hid " + done.join(", "));
            } catch (e) { if (fails++ < 8) tlog("hide failed: " + e); }
          }
        });
        tlog("ready");
      } catch (e) { tlog("NOT installed: " + e); }
    });
  }
  install();
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x9D29D0  Command.SteamTitleMenuModalPresenter.ModalWillOpen()
