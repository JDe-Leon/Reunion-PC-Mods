// ---- ffec-dungeonspeed (09-29, TEST): the game's own Option > Dungeon Movement Speed, in story dungeons too.
// Command.Dungeon.DungeonSystem.EnableChangeMoveSpeed() (RVA 0xFC1920) = !IsStoryDungeon(_DungeonType) &&
// !_ignoreChangeMoveSpeed. The dungeon character's walk (UpdateGravity) and animation speed (ApplyAnimatorSpeed) use the
// option only when that is true, so story, event-story and character-story dungeons (the tutorial too) always walk at
// x1 - Square's own rule. With "dungeonspeed": true in ffec-features.json AND the game pointed at our server, a story
// dungeon answers true while the player has the controls and the game's own ignore flag (set only by map-change
// triggers) is clear; scripted scenes stay x1 (see "scripted scenes" below). Crisis / Score /
// Another / Chocobo dungeons are left to the game. Off by default. Addresses from the il2cpp dump of this build (4.0.0);
// the code bytes are checked before hooking. Logged to ffec-gadget.log.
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
  // a class by name (first assembly that has it), for field offsets
  function gameClass(I, cls) {
    var path = cls.split("/"), k = null;
    I.domain.assemblies.some(function (a) { k = a.image.tryClass(path[0]); return !!k; });
    for (var i = 1; k && i < path.length; i++) { var nn = path[i]; k = k.nestedClasses.filter(function (c) { return c.name === nn; })[0] || null; }
    if (!k) throw new Error("no class " + cls);
    return k;
  }
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function dlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [story-dungeon-speed] " + s + "\n"); f.close(); } catch (e) {} }
  var on = false, readAt = 0;
  function enabled() {
    var t = Date.now(); if (t - readAt < 1000) return on; readAt = t;
    try { on = JSON.parse(File.readAllText(FF).replace(/^\uFEFF/, "")).dungeonspeed === true; } catch (e) { on = false; }
    return on;
  }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  var ours = false, hostsAt = 0;
  function ourServer() {    // same test as the launcher's Get-HostsTarget; re-read at most every 5 s (this runs every frame)
    var t = Date.now(); if (t - hostsAt < 5000) return ours; hostsAt = t;
    try { ours = File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { ours = false; }
    return ours;
  }
  var OFF_TYPE, OFF_IGNORE, OFF_RP_VALUE = 0x10;   // DungeonType, _ignoreChangeMoveSpeed (both read by name at startup), BoolReactiveProperty value
  var SIG = [[0x25, [0x8b, 0x8b, 0xd4, 0x00, 0x00, 0x00, 0x33, 0xd2, 0xe8]], [0x3e, [0x48, 0x8b, 0x83, 0x88, 0x00, 0x00, 0x00]]];
  var NAMES = { "1": "story", "-2": "event story", "-3": "character story" };
  var installed = false;
  function install() {
    if (installed) return; installed = true;
    try {
      var m = Process.getModuleByName("GameAssembly.dll"), DSN = "Command.Dungeon.DungeonSystem", DS = gameClass(I, DSN);
      OFF_TYPE = DS.field("<DungeonType>k__BackingField").offset; OFF_IGNORE = DS.field("_ignoreChangeMoveSpeed").offset;
      var f = gameFn(I, DSN, "EnableChangeMoveSpeed");
      SIG.forEach(function (s) {
        var got = new Uint8Array(f.add(s[0]).readByteArray(s[1].length));
        for (var i = 0; i < s[1].length; i++) if (got[i] !== s[1][i]) throw new Error("EnableChangeMoveSpeed code differs at +0x" + s[0].toString(16) + " - not game 4.0.0");
      });
      var lastType = null, lastAt = 0, lastStoryAt = 0;
      var lastWhy = "", whyLogs = 0;
      var why = function (w) { var k = w.split(", answer")[0]; if (k === lastWhy) return; lastWhy = k; if (whyLogs++ < 400) dlog("story dungeon speed: " + w); };
      // ---- scripted scenes stay at Square's own speed (09-30). With EnableChangeMoveSpeed true, ApplyAnimatorSpeed
      // multiplies EVERY dungeon character's Animator.speed by the option (x1.25 / x1.5 / x1.75). The game never does
      // that in a story dungeon, so story scenes are timed for x1: a script plays an action, pauses, then waits until
      // the character is in that action's opening phase (waitAnimatorStatusUntilTo: current phase == wanted, no
      // timeout). Sped up, a 0.3 s opening (action 251_01) is over before the script's 0.2 s pause ends and the wait
      // never returns: the scene stands still until Skip (story 210128, 09-30). So the option applies only while the
      // player has the controls: InputController.get_CharacterControlEnable() (RVA 0x100F070 = system layer &&
      // script layer; scripts switch the script layer off for a scene). Its last answer is kept, and used only while
      // fresh - the game asks it every frame the controls are live, and whenever a layer changes.
      var CTL_SIG = [0x25, [0x48, 0x8b, 0x8b, 0x88, 0x00, 0x00, 0x00, 0x48, 0x85, 0xc9]];
      var ctl = false, ctlAt = 0, ctlOk = false;
      try {
        var cf = gameFn(I, "Command.Dungeon.InputController", "get_CharacterControlEnable");
        var cg = new Uint8Array(cf.add(CTL_SIG[0]).readByteArray(CTL_SIG[1].length));
        for (var ci = 0; ci < CTL_SIG[1].length; ci++) if (cg[ci] !== CTL_SIG[1][ci]) throw new Error("get_CharacterControlEnable code differs - not game 4.0.0");
        var ctlCalls = 0, ctlLogs = 0;
        Interceptor.attach(cf, { onLeave: function (r) {
          var v = (r.toInt32() & 0xff) !== 0; ctlCalls++;
          if (v !== ctl && lastStoryAt && Date.now() - lastStoryAt < 2000 && ctlLogs++ < 300)   // 10-04 ladder: what the game answers, and how often
            dlog("controls answer " + ctl + " -> " + v + " (" + ctlCalls + " answers since the last change, last one " + (Date.now() - ctlAt) + " ms ago)");
          if (v !== ctl) ctlCalls = 0;
          ctl = v; ctlAt = Date.now();
        } });
        ctlOk = true;
      } catch (e) { dlog("controls check NOT installed (story dungeons stay x1): " + e); }
      Interceptor.attach(f, {
        onEnter: function (a) { this.s = a[0]; },
        onLeave: function (r) {
          var t;
          try { t = this.s.add(OFF_TYPE).readS32(); } catch (e) { return; }
          if (t !== 1 && t !== -2 && t !== -3) return;              // not a story dungeon: the game had its own reason
          lastStoryAt = Date.now();                                  // (runs every frame while walking one: the options tab below uses it)
          if ((r.toInt32() & 0xff) !== 0) return;                  // the game already allows it
          if (!enabled() || !ourServer()) return;
          try {
            var s = this.s;
            var ig = s.add(OFF_IGNORE).readPointer();
            if (ig.isNull() || ig.add(OFF_RP_VALUE).readU8() !== 0) return why("x1: the game's ignore flag is set (map change)");   // a map change is running: stays x1
            if (!ctlOk) return why("x1: no controls check");
            if (!ctl) return why("x1: controls off (scripted scene), answer " + (Date.now() - ctlAt) + " ms old");                              // a scripted scene (or nobody) has the controls
            if (Date.now() - ctlAt > 1000) return why("x1: controls answer stale (" + (Date.now() - ctlAt) + " ms old)");
            why("applied");
            r.replace(ptr(1));
            var now = Date.now();
            if (t !== lastType || now - lastAt > 600000) { lastType = t; lastAt = now; dlog(NAMES[String(t)] + " dungeon: using the Dungeon Movement Speed setting"); }
          } catch (e) { dlog("check failed: " + e); }
        }
      });
      // ---- the Options tab: in a story dungeon the pause menu opens Options as OptionType StoryDungeon (20), or Drama (23)
      // for a dungeon with no battles; their tab lists (OptionModalPresenter._optionDictionary, from the modal prefab) have
      // no Dungeon tab (16) - Crisis / Another / Score dungeons do, and the modal holds the Dungeon page for all of them.
      // OptionModalPresenter.SetupOption(this, optionSet, optionType, parameter) (RVA 0x18742C0): while a story dungeon
      // is running, that optionSet gets a copy of its tab list with Dungeon added (after Battle, else after Sound, else last).
      try {
        var api = function (n, r, a) { return new NativeFunction(m.getExportByName(n), r, a); };
        var objClass = api("il2cpp_object_get_class", "pointer", ["pointer"]), elemClass = api("il2cpp_class_get_element_class", "pointer", ["pointer"]);
        var arrNew = api("il2cpp_array_new", "pointer", ["pointer", "uint64"]), arrLen = api("il2cpp_array_length", "uint32", ["pointer"]);
        var wbar = api("il2cpp_gc_wbarrier_set_field", "void", ["pointer", "pointer", "pointer"]);
        var so = gameFn(I, "Command.OutGame.Option.OptionModalPresenter", "SetupOption"), SO_SIG = [0x80, 0x3d, 0x9e, 0xf4, 0xbb, 0x06, 0x00, 0x49, 0x8b, 0xe9, 0x41, 0x8b, 0xf0, 0x48, 0x8b, 0xda];
        var got = new Uint8Array(so.add(0x14).readByteArray(SO_SIG.length));
        for (var k = 0; k < SO_SIG.length; k++) if (got[k] !== SO_SIG[k]) throw new Error("SetupOption code differs - not game 4.0.0");
        var OFF_TYPES = gameClass(I, "Command.OutGame.Option.OptionModalPresenter/OptionSet").field("optionContentTypes").offset, ARR_DATA = 0x20, TAB_DUNGEON = 16;   // OptionSet.optionContentTypes; il2cpp array elements
        Interceptor.attach(so, { onEnter: function (a) {
          var ot = a[2].toInt32();
          if ((ot !== 20 && ot !== 23) || Date.now() - lastStoryAt > 5000 || !enabled() || !ourServer()) return;
          try {
            var set = a[1]; if (set.isNull()) return;
            var old = set.add(OFF_TYPES).readPointer(); if (old.isNull()) return;
            var n = arrLen(old), types = [];
            for (var i = 0; i < n; i++) types.push(old.add(ARR_DATA + 4 * i).readS32());
            if (types.indexOf(TAB_DUNGEON) >= 0) return;
            var at = types.indexOf(2); if (at < 0) at = types.indexOf(1); at = at < 0 ? types.length : at + 1;
            types.splice(at, 0, TAB_DUNGEON);
            var ec = elemClass(objClass(old)); if (ec.isNull()) return;
            var arr = arrNew(ec, types.length); if (arr.isNull()) return;
            for (var j = 0; j < types.length; j++) arr.add(ARR_DATA + 4 * j).writeS32(types[j]);
            wbar(set, set.add(OFF_TYPES), arr);
            dlog("options (type " + ot + "): tabs " + JSON.stringify(types) + " - Dungeon tab added");
          } catch (e) { dlog("options tab failed: " + e); }
        } });
      } catch (e) { dlog("options tab hook NOT installed: " + e); }
      dlog("ready (on=" + enabled() + ", our server=" + ourServer() + ")");
    } catch (e) { dlog("NOT installed: " + e); }
  }
  var I = globalThis.Il2Cpp;
  if (I) I.perform(install);
  else dlog("NOT installed: no Il2Cpp bridge");
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0xFC1920  Command.Dungeon.DungeonSystem.EnableChangeMoveSpeed()
//   0x100F070  Command.Dungeon.InputController.get_CharacterControlEnable()
//   0x18742C0  Command.OutGame.Option.OptionModalPresenter.SetupOption(OptionModalPresenter+OptionSet, OptionType, OptionModalPresenter+IOptionModalSetupParameter)
//   fields  DungeonSystem: +0xD4 <DungeonType>;  OptionModalPresenter.OptionSet: +0x28 optionContentTypes
