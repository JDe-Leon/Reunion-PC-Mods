// ---- ffec-lbkeep (10-14): a Limit gauge gain from an ally's skill is not lost when the receiver is mid-action.
// A skill's "Limit gauge +N% [All Allies]" effect (SkillEffectType 26, e.g. Trinity Bolt's first use) runs as a
// SpecialGaugeChangeCommandEntity. Its OnStart (RVA 0x117E600) does not fill the gauge: it calls the receiver's
// SpecialSkillModel.AddReserveChargeRate(float) (0x1275610), a "reserve" that ApplyChargeValue adds to the gauge later.
// The receiver's own actions can throw that reserve away (SpecialSkillModel.ClearReserveChargeRate): when her action
// is ignored (CharacterEntity.OnIgnore) and when her ability / attack / UW lands with every target already dead
// (NormalSkill / SelfAttack / LegendarySkill CommandEntity hit callbacks). So Tifa, mid-swing at a wave Cloud's skill
// just killed, lost Cloud's +100% while idle Aerith kept it (Shinra / Notice me Senpai report, 10-14).
// Fix, while the hosts file points at our server: OnStart's one call (RVA 0x117E8AC) goes to
// SpecialSkillModel.AddChargeRate(float) (0x1275540) instead - same arguments (model, rate, null), straight into the
// gauge. Nothing else changes: the receiver's own pending reserve is applied or cleared exactly as before, and the
// command still applies it when the caster's action ends. 5 bytes (the call's target). Game 4.0.0 bytes are checked
// first; back to the original bytes when the hosts file points at Square. Logged to ffec-gadget.log as [keep-ally-limit].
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
  var LG = GD + "\\ffec-gadget.log";
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [keep-ally-limit] " + s + "\n"); f.close(); } catch (e) {} }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  function ours() {
    try { return File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { return false; }
  }
  function hex(a) { return a.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(" "); }
  function bytes(p, n) { return Array.from(new Uint8Array(p.readByteArray(n))); }
  function same(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function call(from, to) { var r = to.sub(from.add(5)).toInt32(); return [0xe8, r & 0xff, (r >> 8) & 0xff, (r >> 16) & 0xff, (r >>> 24) & 0xff]; }
  // 10-17: the loader runs mods before GameAssembly.dll is loaded, so reading it at load failed on every launch since this
  // mod shipped ("unable to find module 'GameAssembly.dll'", 0 installs). start() now runs once the game's code is up.
  function start() {
    try {
      var SM = "Command.Battle.SpecialSkillModel";
      var SITE = gameFn(I, "Command.Battle.SpecialGaugeChangeCommandEntity", "OnStart").add(0x2AC);
      var RESERVE = gameFn(I, SM, "AddReserveChargeRate", ["System.Single"]), CHARGE = gameFn(I, SM, "AddChargeRate");
      var OLD = call(SITE, RESERVE), NEW = call(SITE, CHARGE);
      // around the call: test rcx,rcx ; je ; xor r8d,r8d ; movaps xmm1,xmm6 | comiss xmm11,xmm6 ; ja
      var BEFORE = [0x10, 0x48, 0x85, 0xc9, 0x0f, 0x84, 0x08, 0x01, 0x00, 0x00, 0x45, 0x33, 0xc0, 0x0f, 0x28, 0xce];
      var AFTER = [0x44, 0x0f, 0x2f, 0xde, 0x0f, 0x87, 0xd7, 0x00, 0x00, 0x00];
      // both callees: same prologue (push rbx ; sub rsp,30h ; ... movaps xmm6,xmm1), then reserve [rbx+190h] / gauge [rbx+188h]
      var HEAD = [0x40, 0x53, 0x48, 0x83, 0xec, 0x30, 0x80, 0x3d];
      var TAIL = [0x00, 0x48, 0x8b, 0xd9, 0x0f, 0x29, 0x74, 0x24, 0x20, 0x0f, 0x28, 0xf1, 0x75, 0x13];
      var R_FIELD = [0x48, 0x8b, 0x83, 0x90, 0x01, 0x00, 0x00], C_FIELD = [0x48, 0x8b, 0x83, 0x88, 0x01, 0x00, 0x00];
      var now = bytes(SITE, 5);
      if (!same(bytes(SITE.sub(16), 16), BEFORE) || !same(bytes(SITE.add(5), 10), AFTER)
          || !same(bytes(RESERVE, 8), HEAD) || !same(bytes(RESERVE.add(12), 14), TAIL) || !same(bytes(RESERVE.add(0x2d), 7), R_FIELD)
          || !same(bytes(CHARGE, 8), HEAD) || !same(bytes(CHARGE.add(12), 14), TAIL) || !same(bytes(CHARGE.add(0x2d), 7), C_FIELD)
          || !(same(now, OLD) || same(now, NEW)))
        throw new Error("unexpected bytes (" + hex(now) + ") - not game 4.0.0, left alone");
      var patched = same(now, NEW);                                   // a live reload of this script can find ours still in
      function put(b) { Memory.patchCode(SITE, b.length, function (c) { c.writeByteArray(b); }); }
      function apply() {
        var want = ours();
        if (want === patched) return;
        put(want ? NEW : OLD);
        patched = want;
        slog(want ? "our server - ally Limit gauge gains go straight into the gauge" : "Square's servers - Limit gauge gains go through the reserve again");
      }
      apply();
      setInterval(apply, 2000);
      slog("ready (our server now: " + patched + ")");
    } catch (e) { slog("NOT installed: " + e); }
  }
  var I = globalThis.Il2Cpp;
  if (I) I.perform(start);
  else slog("NOT installed: no Il2Cpp bridge");
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x117E8AC  inside +0x2AC of Command.Battle.SpecialGaugeChangeCommandEntity.OnStart()
//   0x1275610  Command.Battle.SpecialSkillModel.AddReserveChargeRate(Single)
//   0x1275540  Command.Battle.SpecialSkillModel.AddChargeRate(Single)
