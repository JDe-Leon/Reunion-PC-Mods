// ---- ffec-scoreend (10-14): Dungeon Ranking fights end the Crisis-dungeon way. With scoreboss the boss runs on this PC,
// but DungeonTypeScoreDungeonBehaviour.BattleEndAsync still ends every fight as if Square's battle server had run it:
//   - the party's HP, Limit, ATB, Ultimate Weapon gauge and uses are read back from user_another_dungeon_entry.battle_info
//     (DungeonUtility.GetPartyCharacterSaveParameterList), which only the battle server filled -> they reset every fight;
//   - the reply's battle_input is copied over the fight's own numbers (FromBattleInput) -> 0s on the result screen.
// Crisis dungeons end their fights in the game: DungeonTypeCrisisBehaviour.BattleEndAsync keeps the party's numbers
// (base SavePartyParameters) and sends another/battle/end with the fight's battle_input. Both behaviours share the base
// class and the BattleEndAsync signature, and Crisis's code uses only base fields. So, while the hosts file points at
// our server:
//   1. ScoreDungeon's BattleEndAsync (RVA 0xF317D0) starts with a jmp to Crisis's (0xF2E930), over its 5-byte
//      `mov [rsp+8],rbx`.
//   2. In Crisis's end (state machine RVA 0xF3386C), the fixed DungeonType.Crisis (2) passed as
//      RequestAnotherBattleEndAsync's dungeonType (used only to read the run's score total before / after the fight)
//      becomes the request's own type, parameter.dungeonType: still 2 in a Crisis dungeon, 3 in Dungeon Ranking.
//      `mov dword [rsp+20h],2` -> `mov ecx,[rsi+3Ch] ; mov [rsp+20h],ecx ; nop` (ecx is already stored to [rsp+28h]).
// Same 13 bytes as EC Local's tools/scoreboss.patch_battle_end. Game 4.0.0 bytes are checked first; back to the
// original bytes when the hosts file points at Square. ffec-scorefeed's hooks stop firing (its state machine no
// longer runs): the Crisis end sends the fight's battle_input itself. Logged to ffec-gadget.log as [dungeon-keep-party].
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
  function slog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [dungeon-keep-party] " + s + "\n"); f.close(); } catch (e) {} }
  var HOSTS = (function () { try { var k = Process.getModuleByName("kernel32.dll").path; return k.substring(0, k.lastIndexOf("\\")) + "\\drivers\\etc\\hosts"; } catch (e) { return "C:\\Windows\\System32\\drivers\\etc\\hosts"; } })();
  function ours() {
    try { return File.readAllText(HOSTS).split(/\r?\n/).some(function (l) { return !/^\s*#/.test(l) && l.indexOf("# ec_server") >= 0 && l.indexOf("game-q74z3cyn.app.gl.ffviiec.com") >= 0; }); }
    catch (e) { return false; }
  }
  function hex(a) { return a.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(" "); }
  function bytes(p, n) { return Array.from(new Uint8Array(p.readByteArray(n))); }
  function same(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  // 10-17: the loader runs mods before GameAssembly.dll is loaded, so reading it at load failed on every launch since this
  // mod shipped ("unable to find module 'GameAssembly.dll'", 0 installs). start() now runs once the game's code is up.
  function start() {
    try {
      var DG = "Command.Dungeon.DungeonType";
      var SD = gameFn(I, DG + "ScoreDungeonBehaviour", "BattleEndAsync"), CR = gameFn(I, DG + "CrisisBehaviour", "BattleEndAsync");
      var ARG = gameFn(I, DG + "CrisisBehaviour/<BattleEndAsync>d__12", "MoveNext").add(0x52C);
      var HEAD = [0x48, 0x89, 0x5c, 0x24, 0x08];
      var rel = CR.sub(SD.add(5)).toInt32();
      var JMP = [0xe9, rel & 0xff, (rel >> 8) & 0xff, (rel >> 16) & 0xff, (rel >>> 24) & 0xff];
      var ARG_OLD = [0xc7, 0x44, 0x24, 0x20, 0x02, 0x00, 0x00, 0x00], ARG_NEW = [0x8b, 0x4e, 0x3c, 0x89, 0x4c, 0x24, 0x20, 0x90];
      // the two wrappers: same prologue, ScoreDungeon's frame is 0xd0, Crisis's 0xc0; the argument site's neighbours
      var sdTail = bytes(SD.add(5), 0x1c), crHead = bytes(CR, 0x21), argCtx = bytes(ARG.sub(16), 16).concat(bytes(ARG.add(8), 11));
      var SD_TAIL = [0x48, 0x89, 0x74, 0x24, 0x10, 0x48, 0x89, 0x7c, 0x24, 0x18, 0x4c, 0x89, 0x74, 0x24, 0x20, 0x55, 0x48, 0x8d, 0x6c, 0x24,
                     0xd9, 0x48, 0x81, 0xec, 0xd0, 0x00, 0x00, 0x00];
      var CR_HEAD = HEAD.concat([0x48, 0x89, 0x74, 0x24, 0x10, 0x48, 0x89, 0x7c, 0x24, 0x18, 0x4c, 0x89, 0x74, 0x24, 0x20, 0x55, 0x48, 0x8d, 0x6c, 0x24, 0xd9, 0x48, 0x81, 0xec, 0xc0, 0x00, 0x00, 0x00]);
      var ARG_CTX = [0x8b, 0x4f, 0x40, 0x48, 0xc7, 0x44, 0x24, 0x30, 0x00, 0x00, 0x00, 0x00, 0x89, 0x4c, 0x24, 0x28,
                     0x4c, 0x8b, 0xc8, 0x4c, 0x8b, 0xc6, 0x48, 0x8b, 0xd3, 0x48, 0x8d];
      var sdNow = bytes(SD, 5), argNow = bytes(ARG, 8);
      if (!same(sdTail, SD_TAIL) || !same(crHead, CR_HEAD) || !same(argCtx, ARG_CTX)
          || !(same(sdNow, HEAD) || same(sdNow, JMP)) || !(same(argNow, ARG_OLD) || same(argNow, ARG_NEW)))
        throw new Error("unexpected bytes (" + hex(sdNow) + " / " + hex(argNow) + ") - not game 4.0.0, left alone");
      var patched = same(sdNow, JMP) && same(argNow, ARG_NEW);      // a live reload of this script can find ours still in
      function put(p, b) { Memory.patchCode(p, b.length, function (c) { c.writeByteArray(b); }); }
      function apply() {
        var want = ours();
        if (want === patched) return;
        if (want) { put(ARG, ARG_NEW); put(SD, JMP); } else { put(SD, HEAD); put(ARG, ARG_OLD); }
        patched = want;
        slog(want ? "our server - Dungeon Ranking fights end the Crisis way" : "Square's servers - Dungeon Ranking fights end the battle-server way again");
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
//   0xF317D0  Command.Dungeon.DungeonTypeScoreDungeonBehaviour.BattleEndAsync(CancellationToken, BattleResultType, Int64, StoryModeType, Int32, BattleScoreModel+BattleScore, BattleScoreType)
//   0xF2E930  Command.Dungeon.DungeonTypeCrisisBehaviour.BattleEndAsync(CancellationToken, BattleResultType, Int64, StoryModeType, Int32, BattleScoreModel+BattleScore, BattleScoreType)
//   0xF3386C  inside +0x52C of Command.Dungeon.DungeonTypeCrisisBehaviour.<BattleEndAsync>d__12.MoveNext()
