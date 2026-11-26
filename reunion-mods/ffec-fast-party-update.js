// ---- ffec-skillmemo (10-03): the party recalculation after server responses (PartyWork.OnUserDataUpdateInternal,
// GA+0x20D0690) took 180-540 ms; probe 10-03: it asks SkillWork.GetOverAccelSkillLevel(row) ~130-250x for 16 rows and
// GetSpecialSkillLevel(row) as often for 43 rows. While (and only while) a recalculation runs, each answer is remembered
// per (SkillWork, row) and reused; a new recalculation starts empty. 10-28 (decompile audit): the window was 2 s from the
// recalculation's start, but the patched calls sit in PartyCharacterStore.GetUserOverAccelSkillInfo / GetUserSpecialSkillInfo,
// which party and skill screens call too, so a screen opened in those 2 s could read a cached (old) level. Now the window is
// open only between OnUserDataUpdateInternal's entry and exit (a plain void method on the main thread, so nothing else runs
// inside it; depth-counted). The 2 s cap stays as a backstop for an exit the game skips by throwing, and the next entry
// resets a window left open that way.
// The two game calls (GA+0x20D80A5 / +0x20D82B5) go to small x64 wrappers REGISTERED with Windows (RtlAddFunctionTable)
// so a game error can unwind through them; all writable memory is Frida-allocated (CModule static data is not writable -
// the 10-03 21:11 / 21:17 crashes). Frida test ffec-skillmemo3-test 10-03: no crash, 1611 reused / 407 computed over 15
// recalculations. Wrapper + C passed 8 native checks. Bytes checked first; nothing changes if they differ. Any server.
// Off with "skillmemo": false in ffec-features.json (next game start).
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
  var TAG = "skillmemo";
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function L(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [" + TAG + "] " + s + "\n"); f.close(); } catch (e) {} }
  function off() { try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, ""))[TAG] === false; } catch (e) { return false; } }
  function sameB(p, hex) { var b = new Uint8Array(p.readByteArray(hex.length / 2)); for (var i = 0; i < b.length; i++) if (b[i] !== parseInt(hex.substr(i * 2, 2), 16)) return false; return true; }
  function fill(tpl, marks) { var b = [], i, k; for (i = 0; i < tpl.length; i += 2) b.push(parseInt(tpl.substr(i, 2), 16));
    marks.forEach(function (m) { var at = tpl.indexOf(m[0] + m[0] + m[0] + m[0] + m[0] + m[0] + m[0] + m[0]) / 2, v = BigInt(m[1].toString()); for (k = 0; k < 8; k++) b[at + k] = Number((v >> BigInt(8 * k)) & BigInt(255)); });
    return b; }
  function register(page, ranges, unwindAt, tabAt) {   // RUNTIME_FUNCTION entries so Windows can unwind through the wrappers
    var nt = Process.getModuleByName("ntdll.dll"), tab = page.add(tabAt);
    ranges.forEach(function (r, i) { tab.add(i * 12).writeU32(r[0]); tab.add(i * 12 + 4).writeU32(r[1]); tab.add(i * 12 + 8).writeU32(unwindAt); });
    var add = new NativeFunction(nt.getExportByName("RtlAddFunctionTable"), "uint8", ["pointer", "uint32", "uint64"]);
    var look = new NativeFunction(nt.getExportByName("RtlLookupFunctionEntry"), "pointer", ["uint64", "pointer", "pointer"]);
    var del = new NativeFunction(nt.getExportByName("RtlDeleteFunctionTable"), "uint8", ["pointer"]);
    if (!add(tab, ranges.length, uint64(page.toString()))) return false;
    if (look(uint64(page.add(ranges[0][0] + 0x10).toString()), Memory.alloc(8), NULL).isNull()) { del(tab); return false; }
    // on unload (hot reload) the page is freed: drop its unwind entries too (the core puts the call sites back)
    if (globalThis.ffecOnUnload) globalThis.ffecOnUnload(function () { del(tab); });
    return true; }

  var TPL = "534883ec3048894c244048895424484c8944245048b81111111111111111ffd04885c078064883c4305bc3488b4c2440488b5424484c8b44245048b82222222222222222ffd089c3488b4c2440488b5424484189c048b83333333333333333ffd089d84883c4305bc3", UNWIND = [0x01, 0x05, 0x02, 0x00, 0x05, 0x52, 0x01, 0x30], C = "/* skillmemo3 cache. All writable memory is Frida-allocated (extern). Called only from the wrapper, never throws.\n   st: 0 gen, 1 hits, 2 misses, 3 window start (qpc), 4 window cap ticks, 5 stores dropped (table full), 6 depth */\n#ifndef ABI\n#define ABI\n#endif\n#define N 8192\nextern gint64 st[]; extern void * kS[]; extern void * kR[]; extern gint64 kG[]; extern gint64 kV[];\nextern int qpc (gint64 * t);\nstatic int live (void) { gint64 now; if (st[0] == 0 || st[6] <= 0) return 0; qpc (&now); return now - st[3] < st[4]; }\nstatic unsigned int slot0 (void * row) { return (unsigned int) ((((guint64) row) >> 4) ^ (((guint64) row) >> 16)) & (N - 1); }\nstatic gint64 look (int w, void * self, void * row) {\n  if (row == 0 || !live ()) return -1;\n  unsigned int h = slot0 (row); int p;\n  for (p = 0; p < 32; p++) { unsigned int s = w * N + ((h + p) & (N - 1));\n    if (kG[s] != st[0]) break;\n    if (kR[s] == row && kS[s] == self) { st[1]++; return kV[s]; } }\n  st[2]++; return -1;\n}\nstatic void keep (int w, void * self, void * row, int v) {\n  if (row == 0 || !live ()) return;\n  unsigned int h = slot0 (row); int p;\n  for (p = 0; p < 32; p++) { unsigned int s = w * N + ((h + p) & (N - 1));\n    if (kG[s] != st[0]) { kG[s] = st[0]; kR[s] = row; kS[s] = self; kV[s] = (gint64) (unsigned int) v; return; }\n    if (kR[s] == row && kS[s] == self) return; }\n  st[5]++;\n}\nABI gint64 lookOA (void * self, void * row) { return look (0, self, row); }\nABI gint64 lookSP (void * self, void * row) { return look (1, self, row); }\nABI void keepOA (void * self, void * row, int v) { keep (0, self, row, v); }\nABI void keepSP (void * self, void * row, int v) { keep (1, self, row, v); }\nvoid window (GumInvocationContext * ic) { gint64 now; qpc (&now); if (st[6] > 0 && now - st[3] >= st[4]) st[6] = 0; if (st[6]++ == 0) { st[0]++; st[3] = now; } }\nvoid unwindow (GumInvocationContext * ic) { if (st[6] > 0) st[6]--; }\n";
  function start() {
    try {
      if (off()) { L("off (skillmemo: false)"); return; }
      var k32 = Process.getModuleByName("kernel32.dll");
      var SKW = "Command.Work.SkillWork", PCS = "Command.Work.PartyWork/PartyCharacterStore";
      var OA = gameFn(I, SKW, "GetOverAccelSkillLevel", ["Command.DB.SkillOveraccel"]), SP = gameFn(I, SKW, "GetSpecialSkillLevel", ["Command.DB.SkillSpecial"]);
      var PW = gameFn(I, "Command.Work.PartyWork", "OnUserDataUpdateInternal");
      var sites = [[gameFn(I, PCS, "GetUserOverAccelSkillInfo").add(0x195), OA], [gameFn(I, PCS, "GetUserSpecialSkillInfo").add(0x1A5), SP]];
      for (var i = 0; i < 2; i++) { var c = sites[i][0]; if (c.readU8() !== 0xE8 || !c.add(5).add(c.add(1).readS32()).equals(sites[i][1])) { L("NOT installed: call site " + (i ? "GetUserSpecialSkillInfo" : "GetUserOverAccelSkillInfo") + " is not 4.0.0"); return; } }
      if (!sameB(OA, "48895c2408") || !sameB(SP, "48895c2408") || !sameB(PW, "48894c2408")) { L("NOT installed: game code is not 4.0.0"); return; }
      var N = 8192, st = Memory.alloc(64), kS = Memory.alloc(2 * N * 8), kR = Memory.alloc(2 * N * 8), kG = Memory.alloc(2 * N * 8), kV = Memory.alloc(2 * N * 8);
      var fq = Memory.alloc(8); new NativeFunction(k32.getExportByName("QueryPerformanceFrequency"), "int", ["pointer"])(fq);
      st.add(32).writeS64(fq.readS64().toNumber() * 2); st.add(48).writeS64(0);
      var cm = new CModule("#include <gum/guminterceptor.h>\n" + C, { st: st, kS: kS, kR: kR, kG: kG, kV: kV, qpc: k32.getExportByName("QueryPerformanceCounter") });
      var page = Memory.alloc(Process.pageSize, { near: sites[0][0], maxDistance: 0x7ff00000 });
      Memory.protect(page, Process.pageSize, "rwx");
      var wOA = fill(TPL, [["11", cm.lookOA], ["22", OA], ["33", cm.keepOA]]), wSP = fill(TPL, [["11", cm.lookSP], ["22", SP], ["33", cm.keepSP]]);
      page.writeByteArray(wOA); page.add(0x80).writeByteArray(wSP); page.add(0x100).writeByteArray(UNWIND);
      if (!register(page, [[0, wOA.length], [0x80, 0x80 + wSP.length]], 0x100, 0x110)) { L("NOT installed: Windows refused the unwind data"); return; }
      Interceptor.attach(PW, { onEnter: cm.window, onLeave: cm.unwindow });
      sites.forEach(function (s, i) { Memory.patchCode(s[0].add(1), 4, function (p) { p.writeS32(page.add(i * 0x80).sub(s[0].add(5)).toInt32()); }); });
      globalThis.__ffecSkillmemo = [cm, page, st, kS, kR, kG, kV];
      var last = -1;
      setInterval(function () { var r = function (i) { return st.add(i * 8).readS64().toNumber(); }; if (r(0) === last) return; last = r(0);
        L("recalculations " + r(0) + ": skill levels reused " + r(1) + ", computed " + r(2) + (r(5) ? ", " + r(5) + " not cached" : "")); }, 60000);
      L("ready");
    } catch (e) { L("NOT installed: " + e); }
  }
  var I = globalThis.Il2Cpp;
  if (I) I.perform(start);
  else L("NOT installed: no Il2Cpp bridge");
})();
// ---- the 4.0.0 PC addresses this mod used to hard-code; it now finds them by name at startup. Reference only.
//   0x2106750  [Command.Domain] Command.Work.SkillWork.GetOverAccelSkillLevel(SkillOveraccel)
//   0x210F4A0  [Command.Domain] Command.Work.SkillWork.GetSpecialSkillLevel(SkillSpecial)
//   0x20D0690  [Command.Domain] Command.Work.PartyWork.OnUserDataUpdateInternal(Tables)
//   0x20D80A5  inside +0x195 of [Command.Domain] Command.Work.PartyWork.PartyCharacterStore.GetUserOverAccelSkillInfo(Int64, Int32)
//   0x20D82B5  inside +0x1A5 of [Command.Domain] Command.Work.PartyWork.PartyCharacterStore.GetUserSpecialSkillInfo(Int64, Int32)
//   0x20D8000  only "allocate near here", not called
