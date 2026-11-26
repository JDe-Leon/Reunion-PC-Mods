// ---- ffec-mods-tab (11-05, PC port of Nyx's Android Mods tab, menu_mods.js in Reunion Android 1.7.4 - TEST 2, not
// run on PC yet): a "Mods" tab in the game's own Settings window, its switches the game's own. Each switch writes its
// key to ffec-features.json; core re-reads that file every second and (since 89811a50) installs a feature switched on
// mid-game, so no restart is needed.
// How (Nyx, settings probes 11-03; Command.OutGame.Option): the window's tabs come from the OptionContentType[] handed
// to OptionModalView.SetupOptionView / RefreshOptionView - MODS (100) is added after the game's own when the list has
// Game (the Settings window, not the battle pause menu). Tapping a tab calls OptionModalPresenter.ActivateContentAsync
// with its type: for MODS it is turned into Game, and the Game page's own sections are hidden for one copy per mod of
// its "Auto-convert" section (pfb_out_game_option_section_weapon: title bar, label, description, SwitchButton). Any
// other tab puts the Game page back. A switch's flip is SwitchButton.<Start>b__22_0(bool), hooked.
// PC differences from the phone copy:
//   - x64 Windows: a method returning a struct (UniTask, the ValueTuple of SetupOptionView) takes a hidden return buffer
//     as its FIRST argument, so `this` and the parameters sit one later than on ARM64 (where it goes in x8):
//     SetupOptionView types a[2], ActivateContentAsync this a[1] / type a[3], SendLogAsync content type a[4].
//   - The PC Game page may be OptionMainContentGameSteam; both page classes count. If the weapon section is not on it,
//     the first section with a switch is copied instead (logged).
//   - Rows are core's switches (PC keys and defaults, not the phone's). No restart dialog, no probes. A row with
//     "choice" holds several values: shown with the game's own slider or, for "radio", its radio buttons (see addControl).
//   - Phone "drawoutfit" = matching sword. PC: "drawoutfit" = random sword, "drawmatch" = the outfit's own, both rows here.
//   - The Privacy tab stays (the phone copy hides it).
// 11-06: the switches are reached from the main Menu window, not the Settings tabs. A "Mods" section (a copy of the
// Menu's Missions section) is added at the bottom (11-17), one button per group (GROUPS). A button opens the game's own Settings
// window with only one tab, named after the group, showing that group's rows. Opened the normal way, Settings has no
// Mods tab.
// Off with "modstab": false in ffec-features.json (game start).
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var FF = GD + "\\ffec-features.json", LG = GD + "\\ffec-gadget.log";
  function mlog(s) { try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [mods-tab] " + s + "\n"); f.close(); } catch (e) {} }
  var K32 = null;
  function k32(name, ret, args) { if (!K32) K32 = Process.getModuleByName("kernel32.dll"); return new NativeFunction(K32.getExportByName(name), ret, args); }
  // the file's keys; {} if it does not exist yet; null if it can't be read right now (the launcher swapping it in, a bad file)
  function readFeatOrNull() {
    for (var i = 0; i < 3; i++) {
      try { return JSON.parse(File.readAllText(FF).replace(/^﻿/, "")); } catch (e) {}
      try { var w = Memory.allocUtf16String(FF); if (k32("GetFileAttributesW", "uint", ["pointer"])(w) === 0xFFFFFFFF) return {}; } catch (e) {}
      Thread.sleep(0.02);
    }
    return null;
  }
  function readFeat() { return readFeatOrNull() || {}; }
  if (readFeat().modstab === false) { mlog("off (\"modstab\": false)"); return; }
  var MODS = 100, GAME = 0;
  // def: false = off unless true (core's opt-ins); otherwise on unless false
  var ITEMS = [
    { key: "limitbreaks", title: "Animation Skips", label: "Limit Break skip button",
      desc: "Solo fights: a skip button on your limit breaks. Races to the final hit, shows it and its damage, then ends." },
    { key: "enemyskills", title: "Animation Skips", sub: true, label: "Enemy Skill skip button",
      desc: "Solo fights: a skip button on boss skills. Races to the last hit, shows it and its damage, then ends." },
    { key: "enemy", title: "Animation Skips", sub: true, label: "Boss movie skip button",
      desc: "A skip button on boss skill movies in battle." },
    { key: "battleautoskip", title: "Animation Skips", sub: true, label: "Press skip by itself", def: false,
      desc: "Limit breaks, enemy skills and battle movies skip on their own." },
    { key: "intro", title: "Battle", label: "Auto-skip battle intros", def: false,
      desc: "Solo fights: the boss entrance plays briefly, then skips." },
    { key: "speed", title: "Battle Speed", label: "Limit break speed", choice: steps(1.1, 2.5, 0.1), init: 1.5, fmt: function (v) { return v.toFixed(1) + "x"; },
      desc: "How fast a skipped limit break plays." },
    { key: "turbo", title: "Battle Speed", sub: true, label: "Battle turbo", choice: steps(1, 3, 0.25), init: 1, fmt: function (v) { return v === 1 ? "off" : v + "x"; },
      desc: "Speeds up solo fights, from the next fight." },
    { key: "atbeven", title: "Battle HUD", label: "Improve ATB bar spacing", def: false,
      desc: "Extra ATB segments are as wide as the normal ones. Next game start." },
    { key: "iconrows", title: "Battle HUD", sub: true, label: "Improve buff/debuff icon layout", def: false,
      desc: "Every buff, debuff and status icon at once, in rows. Next game start." },
    { key: "bufftimers", title: "Battle HUD", sub: true, label: "Buff/debuff countdown timers", def: false,
      desc: "Countdown timers on buffs and debuffs. Next game start." },
    { key: "hudmirror", title: "Battle HUD", sub: true, label: "Mirror battle HUD (left/right)", def: false, clears: "hudstationary",
      desc: "Party panels on the right, menu buttons on the left. Turns off Stationary HUD. Next game start." },
    { key: "hudstationary", title: "Battle HUD", sub: true, label: "Stationary HUD", def: false, clears: "hudmirror",
      desc: "Tuning and Limit buttons stay in one place. Turns off Mirror HUD. Next game start." },
    { key: "text", title: "Scenes", label: "Faster story text", def: false,
      desc: "Story text types three times as fast." },
    { key: "storyskip", title: "Scenes", sub: true, label: "Auto-skip story scenes", def: false,
      desc: "Story scenes and battle dialogue skip on their own where the game offers SKIP." },
    { key: "storychoice", title: "Scenes", sub: true, label: "Random story choices", def: false,
      desc: "A story choice window gets one of its choices picked at random." },
    { key: "storyretry", title: "Story Battles", label: "When you lose a story battle", choice: ["ask", "retry", "quit"], init: "ask", fmt: function (v) { return v === "ask" ? "Ask" : v === "retry" ? "Retry" : "Quit"; },
      radio: true, desc: "Next game start." },
    { key: "dungeonspeed", title: "Story Battles", sub: true, label: "Dungeon speed in story dungeons", def: false,
      desc: "The game's Dungeon Movement Speed setting works in story dungeons too. Private server. Next game start." },
    { key: "chapternames", title: "Story Screen", label: "Show chapter names", def: false,
      desc: "Chapter names in the Story chapter list. Next game start." },
    { key: "storyheading", title: "Story Screen", sub: true, label: "Title name as the Story heading", def: false,
      desc: "The Story screen's heading shows the title's name. Next game start." },
    { key: "drawoutfit", title: "Draw Intro Outfit", label: "Random outfit + sword", def: false,
      desc: "Draw intros (except Murasame ones) show Cloud in a random outfit holding a random sword." },
    { key: "drawmatch", title: "Draw Intro Outfit", sub: true, label: "Matching sword for the outfit", def: false,
      desc: "With the random outfit on, Cloud holds the outfit's own sword." },
    { key: "drawcast", title: "Draw Intro Outfit", sub: true, label: "Other characters in the intro", def: false,
      desc: "Other characters star in the draw intro, with their own moves." },
    { key: "introautotap", title: "Draws", label: "Auto-tap when Cloud faces the enemy", def: false,
      desc: "The draw intro's standoff goes on by itself." },
    { key: "drawautotap", title: "Draws", sub: true, label: "Auto-tap the orbs and weapons", def: false,
      desc: "Every \"Tap\" in a draw is tapped for you." },
    { key: "drawskipall", title: "Draws", sub: true, label: "Skip button skips new weapons too", def: false,
      desc: "One press of the draw's skip button skips every card, new weapons included." },
    { key: "drawmovieskip", title: "Draws", sub: true, label: "Skip button on weapon/outfit movies", def: false,
      desc: "New weapon and outfit movies get a skip button." },
    { key: "runbg", title: "Draws", sub: true, label: "Keep playing if you click away", def: false,
      desc: "Draws keep going when the game window loses focus." },
    { key: "stampskip", title: "Stamp Sheet", label: "Skip the chocobo stamp movie", def: false,
      desc: "The stamp sheet movie's skip button skips all of it." },
    { key: "stampfast", title: "Stamp Sheet", sub: true, label: "Faster stamp sheet", def: false,
      desc: "The stamp sheet animation after a draw plays three times as fast." },
    { key: "stampautotap", title: "Stamp Sheet", sub: true, label: "Auto-tap the stamp sheet", def: false,
      desc: "The stamp sheet after a draw closes by itself." },
    { key: "unlockskip", title: "Skips", label: "Skip button on new limit break movies", def: false,
      desc: "The movie for a newly unlocked limit break gets a skip button." },
    { key: "tutorialskip", title: "Skips", sub: true, label: "Close tutorial pop-ups", def: false,
      desc: "Tutorial pop-ups close by themselves. Next game start." },
    { key: "menuspeed", title: "Menu Behaviour", label: "Faster menu animations", def: false,
      desc: "Menu pop-ups and panel slides play twice as fast." },
    { key: "exchangemax", title: "Menu Behaviour", sub: true, label: "Exchange picker goes up to 9,999",
      desc: "The exchange quantity picker goes past 999. Private server. Next game start." },
    { key: "steadytabs", title: "Menu Behaviour", sub: true, label: "Stage cards stay on your tab", def: false,
      desc: "Stage cards stop flipping between Rewards and Battle Effects. Next game start." },
    { key: "shopcols", title: "Menu Behaviour", sub: true, label: "Shop items per row", choice: [3, 4, 5], init: 3, fmt: function (v) { return String(v); },
      radio: true, desc: "Reopen the shop to see it." },
    { key: "logoskip", title: "Start-up", label: "Speed through the start-up logos",
      desc: "Skips the Square Enix x Applibot logos. Next game start." },
    { key: "gcskip", title: "Start-up", sub: true, label: "Faster scene changes",
      desc: "Skips an extra memory clean-up after a scene change. Next game start." },
    { key: "gfxboost", title: "Graphics", label: "Sharper 3D graphics", def: false,
      desc: "Renders the 3D scene at a higher resolution. Next game start." },
    { key: "cursor", title: "Graphics", sub: true, label: "More detailed cursor", def: false,
      desc: "A more detailed mouse cursor. Next game start." }
  ];
  var ITEM = {}; ITEMS.forEach(function (it) { ITEM[it.key] = it; });
  function steps(a, b, d) { var r = []; for (var v = a; v <= b + d / 2; v += d) r.push(Math.round(v * 100) / 100); return r; }
  function choiceOf(j, it) { var v = j[it.key]; return it.choice.indexOf(v) >= 0 ? v : it.init; }
  function rowName(j, it) { return it.choice ? it.label + ": " + it.fmt(choiceOf(j, it)) : it.label; }
  // the Menu window's buttons; each shows the rows whose title is listed
  var GROUPS = [
    { name: "Battle", icon: "img_ui_common_icon_battle_skip", titles: ["Animation Skips", "Battle", "Battle Speed", "Battle HUD"] },
    { name: "Story", icon: "img_ui_common_icon_news", titles: ["Scenes", "Story Battles", "Story Screen"] },
    { name: "Draws", icon: "img_ui_common_icon_gift", titles: ["Draw Intro Outfit", "Draws", "Stamp Sheet"] },
    { name: "Menus", icon: "img_ui_common_icon_home_bg", titles: ["Skips", "Menu Behaviour", "Start-up", "Graphics"] }
  ];
  var YELLOW = "img_ui_common_btn_positive_yellow";   // the buttons' background, so the section stands out
  function inGroup(it, g) { return GROUPS.some(function (x) { return x.name === g && x.titles.indexOf(it.title) >= 0; }); }
  // Never from a failed read (it would wipe every other key), and swapped in whole: core reads this file every second.
  function writeFeat(k, v) {
    var j = readFeatOrNull();
    if (j === null) { mlog("NOT saved " + k + " -> " + v + ": could not read the features file"); return false; }
    if (j[k] === v) return true;
    j[k] = v;
    var tmp = FF + ".tab.tmp";
    try {
      var f = new File(tmp, "w"); f.write(JSON.stringify(j, null, 2)); f.close();
      var a = Memory.allocUtf16String(tmp), b = Memory.allocUtf16String(FF);
      if (!k32("MoveFileExW", "int", ["pointer", "pointer", "uint"])(a, b, 1)) { mlog("NOT saved " + k + ": the swap failed"); return false; }   // 1 = MOVEFILE_REPLACE_EXISTING
      mlog(k + " -> " + v);
      return true;
    } catch (e) { mlog("write: " + e); return false; }
  }
  var I = globalThis.Il2Cpp;
  if (!I) { mlog("NOT installed: no Il2Cpp bridge"); return; }
  I.perform(function () {
    try {
      var ACS = I.domain.assembly("Assembly-CSharp").image, CORE = I.domain.assembly("UnityEngine.CoreModule").image;
      var CT = ACS.class("Command.OutGame.Option.OptionContentType"), V = ACS.class("Command.OutGame.Option.OptionModalView");
      var P = ACS.class("Command.OutGame.Option.OptionModalPresenter"), TAB = ACS.class("Command.OutGame.Option.OptionModalTab");
      var SW = ACS.class("Command.UI.SwitchButton"), UOBJ = CORE.class("UnityEngine.Object");
      var ADAPTER = ACS.tryClass("Command.UI.TextMeshProLocalizeTextAdapter");
      var TMPC = I.domain.assembly("Unity.TextMeshPro").image.class("TMPro.TMP_Text");
      var GPCS = ["Command.OutGame.Option.OptionMainContentGame", "Command.OutGame.Option.OptionMainContentGameSteam"].map(function (n) { return ACS.tryClass(n); }).filter(Boolean);
      var INST = UOBJ.methods.filter(function (m) { return m.name === "Instantiate" && !m.isGeneric && m.parameterCount === 2 && m.parameters[1].type.name === "UnityEngine.Transform"; })[0];
      function nm(o) { return o.method("get_name").invoke().content; }
      function child(t, path) {
        var parts = path.split("/");
        for (var i = 0; i < parts.length && t; i++) {
          var hit = null;
          for (var c = 0, n = t.method("get_childCount").invoke(); c < n && !hit; c++) { var ch = t.method("GetChild", 1).invoke(c); if (nm(ch) === parts[i]) hit = ch; }
          t = hit;
        }
        return t;
      }
      function setText(t, s) { if (!t) return; var tm = t.method("get_gameObject").invoke().method("GetComponent", 1).inflate(TMPC).invoke(); if (!tm.isNull()) tm.method("set_text").invoke(I.string(s)); }
      // pend: the group a Menu button asked for (good for 5 s); win: the group of the Settings window open now
      var pend = null, pendAt = 0, win = null;
      // the Settings window's types array: only MODS when it was opened from the Menu's Mods section, else unchanged
      function withMods(h) {
        var a = new I.Array(h), n = a.length, base = h.add(0x20), has = false;
        for (var i = 0; i < n; i++) { var v = base.add(i * 4).readS32(); if (v === MODS) return null; if (v === GAME) has = true; }
        if (!has) return null;
        var w = pend && Date.now() - pendAt < 5000 ? pend : null; pend = null;
        if (!w) w = win;
        if (!w) return null;
        win = w;
        var vals = [MODS];
        var b = I.array(CT, vals.length), bb = b.handle.add(0x20);
        for (i = 0; i < vals.length; i++) bb.add(i * 4).writeS32(vals[i]);
        return b;
      }
      var keep = [], pres = null, page = null, modsOn = false, want = false, fixes = 0, ours = {}, switches = {}, syncing = false;
      // SetupOptionView returns a ValueTuple (hidden return buffer a[0], this a[1], types a[2]); RefreshOptionView is void (types a[1])
      [["SetupOptionView", 2], ["RefreshOptionView", 1]].forEach(function (x) {
        var mn = x[0], ai = x[1];
        Interceptor.attach(V.method(mn).virtualAddress, { onEnter: function (a) {
          try { var b = withMods(a[ai]); if (b) { keep.push(b); if (keep.length > 8) keep.shift(); a[ai] = b.handle; } } catch (e) { mlog(mn + ": " + e); }
          if (mn === "SetupOptionView") { modsOn = false; want = false; page = null; }
          mlog(mn + " start");
        } });
      });
      // replaced, not attached: the game's own SetText throws on a type it doesn't know
      var tabAddr = TAB.method("SetText").virtualAddress, tabOrig = null;
      tabOrig = new NativeFunction(Interceptor.replaceFast(tabAddr, new NativeCallback(function (self, type, mi) {
        if (type !== MODS) { tabOrig(self, type, mi); return; }
        try { new I.Object(self).field("_text").value.method("set_text").invoke(I.string(win || "Mods")); mlog("tab added: " + win); } catch (e) { mlog("tab text: " + e); }
      }, "void", ["pointer", "int", "pointer"])), "void", ["pointer", "int", "pointer"]);
      var isGamePage = function (k) { return k.name === "OptionMainContentGame" || k.name === "OptionMainContentGameSteam"; };
      Interceptor.attach(V.method("SetupOptionContentView").virtualAddress, { onEnter: function (a) {
        var mc = new I.Object(a[1]); if (isGamePage(mc.class)) { var pg = mc.method("get_transform").invoke(); if (!page || !pg.handle.equals(page.handle)) mlog("game page " + mc.class.name + " " + pg.handle); page = pg;
          try { dropStale(pg); } catch (e) { mlog("stale rows: " + e); } this.gp = true; }
      }, onLeave: function () {
        // swapped as soon as the game has set the page up, before it is drawn (else the game's own page flashes)
        if (this.gp && want) try { show(true); } catch (e) { mlog("show early: " + e); }
      } });
      // SendLogAsync(token, optionType, contentType) returns a UniTask: ret a[0], this a[1], token a[2], optionType a[3], type a[4]
      // Two overloads take 3 arguments; the other one's third is a Dictionary.
      var SLA = P.methods.filter(function (m) { return m.name === "SendLogAsync" && m.parameterCount === 3 && m.parameters[2].type.name.indexOf("OptionContentType") >= 0; })[0];
      if (SLA) Interceptor.attach(SLA.virtualAddress, { onEnter: function (a) { if (a[4].toInt32() === MODS) a[4] = ptr(GAME); } });
      else mlog("SendLogAsync(token, optionType, contentType) not found");
      // ActivateContentAsync(token, type, optionType, parameter): ret a[0], this a[1], token a[2], type a[3]
      Interceptor.attach(P.method("ActivateContentAsync").virtualAddress, { onEnter: function (a) {
        var type = a[3].toInt32(), mods = type === MODS || (win !== null && type === GAME); mlog("activate " + type + (win ? " (" + win + ")" : ""));
        pres = new I.Object(a[1]);
        if (win && !titled) setTimeout(function () { I.perform(function () { try { retitle(); } catch (e) { mlog("title: " + e); } }, "main"); }, 60);
        if (mods) a[3] = ptr(GAME);
        want = mods;
        if (mods || type === GAME) { try { show(mods); } catch (e) { mlog("show: " + (e.stack || e)); } }
        else setTimeout(function () { I.perform(function () { if (!want && pres) try { show(false); } catch (e) { mlog("show: " + e); } }, "main"); }, 400);
      }, onLeave: function () {
        // the page is switched on inside this call (before its first await): swapped here, before it is drawn
        if (want && !modsOn) try { show(true, true); if (modsOn) mlog("swapped at activate"); } catch (e) { mlog("show at activate: " + e); }
      } });
      // and if it was still not there: tried every frame until it is
      setInterval(function () { if (want && !modsOn && pres) I.perform(function () { if (want && !modsOn) try { show(true, true); } catch (e) {} }, "main"); }, 16);
      ["ModalWillCloseAsync", "OnDestroyInternal"].forEach(function (mn) {
        Interceptor.attach(P.method(mn).virtualAddress, { onEnter: function () { if (pres || want) mlog("window closing"); want = false; win = null; titled = false; modsOn = false; pres = null; page = null; ours = {}; switches = {}; } });
      });
      // a tab change hands the view (new tab, previous tab) packed in one register; leaving MODS, the previous tab is
      // reported as Game, the page that was really shown (the game has nothing of its own for MODS: it threw, tabs stuck)
      var chLogs = 0;
      Interceptor.attach(V.method("<SetupOptionView>b__11_0").virtualAddress, { onEnter: function (a) {
        var to = a[1].and(0xffffffff).toInt32(), from = a[1].shr(32).toInt32();
        if (chLogs++ < 6) mlog("tab change " + from + " -> " + to);
        if (from === MODS) a[1] = ptr(GAME).shl(32).or(to);
      } });
      var LC = ACS.class("Command.OutGame.Option.OptionLeftContent"), selLogs = 0;
      Interceptor.attach(LC.method("Select").virtualAddress, { onEnter: function (a) {
        if (want && a[1].toInt32() === GAME) { a[1] = ptr(MODS); if (selLogs++ < 3) mlog("tab highlight -> Mods"); }
      } });
      // sub rows (no title bar, several rows under one heading) and even gaps: Nyx's, unchanged
      var LE = null, subLogs = 0;
      function vy(v) { return v.field("y").value; }
      function rectH(t) { try { return t.method("get_rect").invoke().field("m_Height").value; } catch (e) { return -1; } }
      function subRow(c, t) {
        var title = child(t, "pfb_out_game_option_parts_section_title"), cont = child(t, "pfb_out_game_option_parts_section_content"), swT = child(t, "pfb_out_game_toggle_switch_button");
        if (!title || !cont || !swT) { mlog("sub row: parts missing"); return; }
        if (!LE) LE = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.LayoutElement");
        var RT = CORE.class("UnityEngine.RectTransform");
        var rt = function (x) { return x.method("get_gameObject").invoke().method("GetComponent", 1).inflate(RT).invoke(); };
        var sec = rt(t), cr = rt(cont), sr = rt(swT);
        var cut = -vy(cr.method("get_anchoredPosition").invoke());
        var swOff = vy(sr.method("get_localPosition").invoke()) - vy(cr.method("get_localPosition").invoke());
        var le = c.method("GetComponent", 1).inflate(LE).invoke();
        var h0 = rectH(t), h1 = h0 - cut;
        if (!le.isNull()) { le.method("set_preferredHeight").invoke(h1); try { if (le.method("get_minHeight").invoke() > h1) le.method("set_minHeight").invoke(h1); } catch (e) {} }
        var sd = sec.method("get_sizeDelta").invoke(); sd.field("y").value = vy(sd) - cut; sec.method("set_sizeDelta").invoke(sd);
        title.method("get_gameObject").invoke().method("SetActive", 1).invoke(false);
        var cap = cr.method("get_anchoredPosition").invoke(); cap.field("y").value = vy(cap) + cut; cr.method("set_anchoredPosition").invoke(cap);
        var lp = sr.method("get_localPosition").invoke(); lp.field("y").value = vy(cr.method("get_localPosition").invoke()) + swOff; sr.method("set_localPosition").invoke(lp);
        if (subLogs++ < 3) mlog("sub row: height " + Math.round(h0) + " -> " + Math.round(rectH(t)) + " (cut " + cut + ")");
      }
      var refGap = null, gapLogs = 0;
      function rectWidth(t) { try { return t.method("get_rect").invoke().field("m_Width").value; } catch (e) { return -1; } }
      function rtOf(x) { return x.method("get_gameObject").invoke().method("GetComponent", 1).inflate(CORE.class("UnityEngine.RectTransform")).invoke(); }
      function wTop(t) { var r = rtOf(t), p = r.method("get_position").invoke(), pv = r.method("get_pivot").invoke(), sy = r.method("get_lossyScale").invoke().field("y").value; return vy(p) + (1 - vy(pv)) * rectH(t) * sy; }
      function descBottom(t) {
        var r = rtOf(t), sy = r.method("get_lossyScale").invoke().field("y").value;
        var tm = t.method("get_gameObject").invoke().method("GetComponent", 1).inflate(TMPC).invoke();
        var th = tm.isNull() ? rectH(t) : tm.method("get_preferredHeight").invoke();
        return wTop(t) - th * sy;
      }
      function setSecH(t, h) {
        var sec = rtOf(t), kids = [];
        var top0 = (1 - vy(sec.method("get_pivot").invoke())) * rectH(t);
        for (var c = 0, n = t.method("get_childCount").invoke(); c < n; c++) { var k = t.method("GetChild", 1).invoke(c); kids.push({ k: k, off: vy(k.method("get_localPosition").invoke()) - top0 }); }
        if (!LE) LE = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.LayoutElement");
        var le = t.method("get_gameObject").invoke().method("GetComponent", 1).inflate(LE).invoke();
        if (!le.isNull()) { le.method("set_preferredHeight").invoke(h); try { if (le.method("get_minHeight").invoke() > h) le.method("set_minHeight").invoke(h); } catch (e) {} }
        var sd = sec.method("get_sizeDelta").invoke(); sd.field("y").value = vy(sd) + (h - rectH(t)); sec.method("set_sizeDelta").invoke(sd);
        var top1 = (1 - vy(sec.method("get_pivot").invoke())) * rectH(t);
        kids.forEach(function (x) { var lp = x.k.method("get_localPosition").invoke(); lp.field("y").value = top1 + x.off; x.k.method("set_localPosition").invoke(lp); });
      }
      var DESC = "pfb_out_game_option_parts_section_content/Content/SectionDescription", BAR = "pfb_out_game_option_parts_section_title/BackGround", NAME = "pfb_out_game_option_parts_section_content/Content/pfb_out_game_title_label_b/TitleText";
      function measureRef(pg) {
        if (refGap !== null) return;
        var a = child(pg, "pfb_out_game_option_section_weapon"), b = child(pg, "pfb_out_game_option_section_dialog_display");
        if (!a || !b || !child(a, DESC) || !child(b, BAR)) { refGap = 33; mlog("gaps: game sections not found - 33 used"); return; }
        var sy = rtOf(a).method("get_lossyScale").invoke().field("y").value;
        var g = (descBottom(child(a, DESC)) - wTop(child(b, BAR))) / sy;
        refGap = g >= 10 && g <= 80 ? g : 33;
        mlog("gaps: the game's description-to-next gap is " + Math.round(g) + " units" + (refGap !== g ? " - not laid out, 33 used" : ""));
      }
      function evenGaps(o) {
        if (refGap === null || o.gapsDone) return;
        o.gapsDone = true;
        var ch = [];
        for (var i = 0; i + 1 < o.list.length; i++) {
          var t = o.list[i].go.method("get_transform").invoke(), nx = o.list[i + 1].go.method("get_transform").invoke();
          var d = child(t, DESC), nt = child(nx, o.list[i + 1].it.sub ? NAME : BAR); if (!d || !nt) continue;
          var sy = rtOf(t).method("get_lossyScale").invoke().field("y").value;
          var gap = (descBottom(d) - wTop(nt)) / sy;
          ch.push({ t: t, h: rectH(t) + (refGap - gap) + (o.list[i].it.radio ? 12 : 0), gap: gap,   /* radio buttons hang lower than the text: room below them */ k: o.list[i].it.key });
        }
        if (ch.some(function (x) { return Math.abs(x.gap) > 400; })) { o.gapsDone = false; if (gapLogs++ < 4) mlog("gaps: page not laid out yet - later"); return; }
        ch.forEach(function (x) { setSecH(x.t, x.h); });
        if (gapLogs++ < 2) mlog("gaps: " + ch.map(function (x) { return x.k + " " + Math.round(x.gap) + "->" + Math.round(refGap); }).join(", "));
      }
      // the section to copy: the weapon ("Auto-convert") section, else (PC page different) the first with a switch
      function template(pg) {
        var t = child(pg, "pfb_out_game_option_section_weapon"); if (t) return t;
        for (var c = 0, n = pg.method("get_childCount").invoke(); c < n; c++) {
          var k = pg.method("GetChild", 1).invoke(c);
          if (child(k, "pfb_out_game_toggle_switch_button") && child(k, DESC)) { mlog("no weapon section: copying " + nm(k)); return k; }
        }
        var names = []; for (c = 0; c < n; c++) names.push(nm(pg.method("GetChild", 1).invoke(c)));
        mlog("no section to copy; page has: " + names.join(", "));
        return null;
      }
      // A "choice" row uses the game's own controls in place of the switch: the Brightness slider, or the FPS radio buttons
      // when it says radio (3 values). Copied from the game page; without them it keeps the switch, each tap the next value.
      var NSK = ACS.tryClass("Command.UI.NumericStepper"), TBG = ACS.tryClass("Command.UI.ToggleButtonGroup"), TB = ACS.tryClass("Command.UI.ToggleButton"), steppers = {}, ctlLogs = 0;
      var NULLNONE = Memory.alloc(16);
      var stepperSetup = NSK ? (function () { var m = NSK.methods.filter(function (x) { return x.name === "Setup" && x.parameterCount === 9; })[0]; return m ? { f: new NativeFunction(m.virtualAddress, "void", ["pointer", "int", "int64", "int64", "int64", "int64", "pointer", "int", "int", "int", "pointer"]), mi: m.handle } : null; })() : null;
      function addControl(pg, c, t, swT, it) {
        var src = null, kind = it.radio ? "radio" : "stepper";
        GPCS.forEach(function (k) { if (src || k.name !== "OptionMainContentGameSteam") return; var g = pg.method("get_gameObject").invoke().method("GetComponent", 1).inflate(k).invoke(); if (!g.isNull()) src = g.field(it.radio ? "_frameRateToggleButtonGroup" : "_brightnessNumricStepper").value; });
        if (!src || src.isNull() || (kind === "stepper" && !stepperSetup)) { mlog("no " + kind + " to copy: " + it.key + " keeps its switch"); return null; }
        var srcT = src.method("get_transform").invoke(), sr = rtOf(srcT), w = sr.method("get_rect").invoke().field("m_Width").value, h = rectH(srcT);
        var go = INST.invoke(src.method("get_gameObject").invoke(), t), ct = go.method("get_transform").invoke(), rt = rtOf(ct), sw = rtOf(swT);
        go.method("set_name").invoke(I.string("ffec-ctl"));
        if (ADAPTER) { var ad = go.method("GetComponentsInChildren", 2).invoke(ADAPTER.type.object, true); for (var i = 0; i < ad.length; i++) ad.get(i).method("set_enabled").invoke(false); }
        var row = rectWidth(t), swW = rectWidth(swT), swH = rectH(swT), lp = sw.method("get_localPosition").invoke(), piv = sw.method("get_pivot").invoke(), amin = sw.method("get_anchorMin").invoke(), amax = sw.method("get_anchorMax").invoke();
        var rx = lp.field("x").value + (1 - piv.field("x").value) * swW - (it.radio ? 150 : 0), cy = lp.field("y").value + (0.5 - piv.field("y").value) * swH - (it.radio ? 24 : 0);   // radio buttons sit below the title line
        var cap = it.radio ? 480 : Math.min(w, row * 0.5);
        amin.field("x").value = amax.field("x").value; amin.field("y").value = amax.field("y").value;
        rt.method("set_anchorMin").invoke(amin); rt.method("set_anchorMax").invoke(amin);
        var pp = rt.method("get_pivot").invoke(); pp.field("x").value = 1; pp.field("y").value = 0.5; rt.method("set_pivot").invoke(pp);
        var sd = rt.method("get_sizeDelta").invoke(); sd.field("x").value = cap; sd.field("y").value = h; rt.method("set_sizeDelta").invoke(sd);
        var q = rt.method("get_localPosition").invoke(); q.field("x").value = rx; q.field("y").value = cy; rt.method("set_localPosition").invoke(q);
        if (ctlLogs++ < 4) mlog(it.key + " " + kind + ": source " + Math.round(w) + "x" + Math.round(h) + ", row " + Math.round(row) + ", switch " + Math.round(swW) + "x" + Math.round(swH) + ", placed right edge " + Math.round(rx) + " y " + Math.round(cy));
        // the radio buttons sit evenly across the narrower group (they have no layout group to do it)
        if (it.radio) {
          var tb = go.method("GetComponentsInChildren", 2).invoke(TB.type.object, true), step = (cap - 100) / (tb.length - 1);   // the last one's label ends about at the right edge, under the switches' edge
          for (var b = 0; b < tb.length; b++) {
            var br = rtOf(tb.get(b)), bp = br.method("get_pivot").invoke(), bw = br.method("get_rect").invoke().field("m_Width").value, bh = br.method("get_rect").invoke().field("m_Height").value;
            var mn = br.method("get_anchorMin").invoke(), mxa = br.method("get_anchorMax").invoke();
            if (bw > step && mn.field("x").value === mxa.field("x").value) { var bs = br.method("get_sizeDelta").invoke(); bs.field("x").value = step; br.method("set_sizeDelta").invoke(bs); bw = step; }
            var bl = br.method("get_localPosition").invoke(); bl.field("x").value = -cap + b * step + bp.field("x").value * bw; bl.field("y").value = (bp.field("y").value - 0.5) * bh; br.method("set_localPosition").invoke(bl);
            if (b === 0) mlog(it.key + " radio buttons: " + tb.length + ", each " + Math.round(bw) + "x" + Math.round(bh) + ", step " + Math.round(step));
          }
        }
        // a slider is too tall to fit below the title line, so the line stops short of it, the same gap it leaves before a switch
        var ln = child(t, "pfb_out_game_option_parts_section_content/Content/pfb_out_game_title_label_b/Line");
        if (ln && !it.radio) { var lr = rtOf(ln), om = lr.method("get_offsetMax").invoke(); om.field("x").value = om.field("x").value - (cap - swW); lr.method("set_offsetMax").invoke(om); }
        swT.method("get_gameObject").invoke().method("SetActive", 1).invoke(false);
        return { kind: kind, go: go, comp: go.method("GetComponent", 1).inflate(it.radio ? TBG : NSK).invoke() };
      }
      function stepVal(x) { try { if (x.val && alive(x.go)) { var n = readCtl(x); if (n >= 0 && n < x.it.choice.length) x.val.method("set_text").invoke(I.string(x.it.fmt(x.it.choice[n]))); } } catch (e) { mlog("value: " + e); } }
      // radio buttons are kept one-at-a-time here: the copied group has no list of them to work with
      function setRadio(x, idx) { x.tg.forEach(function (b, i) { var on = i === idx; if (b.method("get_IsOn").invoke() !== on) b.method("SetState", 2).invoke(on, false); }); }
      function readCtl(x) {
        if (x.ctl.kind !== "radio") return Number(x.ctl.comp.method("get_CurrentSelectedCount").invoke().toString());
        for (var i = 0; i < x.tg.length; i++) if (i !== x.last && x.tg[i].method("get_IsOn").invoke()) return i;
        return x.last;
      }
      // set up late: a copy under a hidden row has had no Awake until it shows
      function syncCtl(x, j) {
        var it = x.it, c = x.ctl.comp, idx = Math.max(0, it.choice.indexOf(choiceOf(j, it)));
        if (!x.go.method("get_activeInHierarchy").invoke()) return;
        if (x.ctl.kind === "radio") {
          if (!x.ready) {
            x.ready = true;
            var arr = x.ctl.go.method("GetComponentsInChildren", 2).invoke(TB.type.object, true); x.tg = [];
            for (var i = 0; i < arr.length && i < it.choice.length; i++) {
              var b = arr.get(i); x.tg.push(b);
              if (!b.field("_isSetupCompleted").value) b.method("Setup", 0).invoke();
              var txt = b.method("get_gameObject").invoke().method("GetComponentsInChildren", 2).invoke(TMPC.type.object, true);

              for (var ti = 0; ti < txt.length; ti++) { var t0 = txt.get(ti); t0.method("set_text").invoke(I.string(it.fmt(it.choice[i]))); }

            }
          }
          setRadio(x, idx); x.last = idx;
        } else {
          if (!x.ready) {
            x.ready = true;
            stepperSetup.f(c.handle, 1, int64(it.choice.length - 1), int64(idx), int64(0), int64(1), NULLNONE, 1, 1, 0, stepperSetup.mi);
            x.val = c.field("_selectedCountText").value;
            var mx = c.field("_maxCountText").value, cnt = mx.method("get_transform").invoke().method("get_parent").invoke(), sl = null;   // child() splits on "/"
            for (var ci = 0, cn = cnt.method("get_childCount").invoke(); ci < cn; ci++) { var cc = cnt.method("GetChild", 1).invoke(ci); if (nm(cc) === "/") sl = cc; }
            mx.method("get_gameObject").invoke().method("SetActive", 1).invoke(false);
            if (sl) sl.method("get_gameObject").invoke().method("SetActive", 1).invoke(false);
            steppers[c.handle.toString()] = x;
          } else c.method("SetSelectedCount", 1).invoke(idx);
        }
        x.last = readCtl(x);
        if (x.last !== idx && ctlLogs++ < 8) mlog(it.key + ": control shows " + x.last + ", wanted " + idx);
        stepVal(x);
      }
      if (NSK) Interceptor.attach(NSK.method("RefreshView").virtualAddress, { onEnter: function (a) { this.x = steppers[a[0].toString()]; }, onLeave: function () { if (this.x) stepVal(this.x); } });
      // a change on a control is saved here, four times a second while the window is up
      function pollCtl() {
        Object.keys(ours).forEach(function (k) {
          if (!ours[k].on) return;
          ours[k].list.forEach(function (x) {
            if (!x.ctl || !x.ready || !alive(x.go)) return;
            var n = readCtl(x);
            if (n !== x.last && n >= 0 && n < x.it.choice.length) { x.last = n; writeFeat(x.it.key, x.it.choice[n]); stepVal(x); }
            if (x.tg) setRadio(x, x.last);
          });
        });
      }
      function build(pg) {
        var key = pg.handle.toString() + "|" + win; if (ours[key]) return ours[key];
        var tpl = template(pg); if (!tpl) return null;
        try { measureRef(pg); } catch (e) { mlog("gaps ref: " + e); }
        var list = [];
        ITEMS.filter(function (it) { return !win || inGroup(it, win); }).forEach(function (it) {
          try {
            var c = INST.invoke(tpl.method("get_gameObject").invoke(), pg), t = c.method("get_transform").invoke();
            c.method("set_name").invoke(I.string("ffec-mod-" + it.key));
            if (ADAPTER) { var ad = c.method("GetComponentsInChildren", 2).invoke(ADAPTER.type.object, true); for (var i = 0; i < ad.length; i++) ad.get(i).method("set_enabled").invoke(false); }
            setText(child(t, "pfb_out_game_option_parts_section_title/BackGround/TitleText"), it.title);
            if (it.sub) try { subRow(c, t); } catch (e) { mlog("sub row " + it.key + ": " + e); }
            setText(child(t, NAME), rowName(readFeat(), it));
            setText(child(t, DESC), it.desc);
            var swT = child(t, "pfb_out_game_toggle_switch_button"), sw = swT.method("get_gameObject").invoke().method("GetComponent", 1).inflate(SW).invoke(), ctl = null;
            if (it.choice) try { ctl = addControl(pg, c, t, swT, it); } catch (e) { mlog("control " + it.key + ": " + e); }
            if (ctl) setText(child(t, NAME), it.label); else switches[sw.handle.toString()] = it.key;
            list.push({ go: c, sw: sw, it: it, t: t, ctl: ctl });
          } catch (e) { mlog("row " + it.key + ": " + e); }
        });
        mlog("built " + list.length + " rows");
        return (ours[key] = { list: list, hidden: [] });
      }
      // rows an earlier copy of this script (live reload) left on a page are removed
      function dropStale(pg) {
        var mine = {}, n0 = 0;
        Object.keys(ours).forEach(function (k) { ours[k].list.forEach(function (x) { mine[x.go.handle.toString()] = true; }); });
        for (var c = pg.method("get_childCount").invoke() - 1; c >= 0; c--) {
          var go = pg.method("GetChild", 1).invoke(c).method("get_gameObject").invoke();
          if (nm(go).indexOf("ffec-mod-") !== 0 || mine[go.handle.toString()]) continue;
          go.method("SetActive", 1).invoke(false); go.method("set_name").invoke(I.string("ffec-old")); DESTROY.invoke(go); n0++;
        }
        if (n0) mlog("removed " + n0 + " rows of an earlier load");
      }
      var UOLI = null;
      function alive(o) {
        if (!o || o.isNull()) return false;
        if (!UOLI) UOLI = new NativeFunction(UOBJ.method("op_Implicit", 1).virtualAddress, "bool", ["pointer", "pointer"]);
        return !!UOLI(o.handle, NULL);
      }
      function isOn(j, it) {
        if (it.choice) return choiceOf(j, it) !== it.choice[0];   // a choice row: lit unless at its first value
        if (it.key === "enemyskills" && !("enemyskills" in j)) return j.enemy !== false;   // core: follows "enemy" when unset
        return it.def === false ? j[it.key] === true : j[it.key] !== false;
      }
      function syncSwitches(o) {
        var j = readFeat();
        o.list.forEach(function (x) { if (x.ctl) { try { syncCtl(x, j); } catch (e) { mlog("control " + x.it.key + ": " + e); } return; } if (!x.sw) return; try { x.sw.method("SetState", 2).invoke(isOn(j, x.it), false); if (x.it.choice) setText(child(x.t, NAME), rowName(j, x.it)); } catch (e) { mlog("state: " + e); } });
      }
      function hasGamePage(go) { return GPCS.some(function (k) { return !go.method("GetComponent", 1).inflate(k).invoke().isNull(); }); }
      function livePage() {
        if (!pres || !alive(pres)) return null;
        var view = pres.field("_view").value; if (!alive(view)) return null;
        var lay = view.method("get_CurrentLayoutContent").invoke(); if (!alive(lay)) return null;
        var par = lay.method("get_MainContentParent").invoke(); if (!alive(par)) return null;
        for (var c = 0, n = par.method("get_childCount").invoke(); c < n; c++) {
          var t = par.method("GetChild", 1).invoke(c), go = t.method("get_gameObject").invoke();
          if (go.method("get_activeInHierarchy").invoke() && hasGamePage(go)) return t;
        }
        return null;
      }
      // the scroll view's content made tall enough for every row (Nyx's "fit", unchanged)
      var UIM = null, fitLogs = 0, grown = null, wheel = null, wheelLogs = 0;
      // 11-06: in a Reunion Mods group window the game's mouse wheel pushed the short list up to ~2000 past its end (Elastic
      // movement only clamps drags), and the slow bounce back looked like dead space: there a wheel turn goes at most OVER
      // past an end (owner: a stop dead at the end felt wrong, only the size of the overshoot was the problem)
      var OVER = 80;
      (function () {
        var SRk = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.ScrollRect");
        [SRk, ACS.tryClass("Command.UI.CommandScrollRect")].forEach(function (k) {
          var m = k && k.methods.filter(function (x) { return x.name === "OnScroll" && x.parameterCount === 1 && x.class.handle.equals(k.handle); })[0];
          if (!m) return;
          Interceptor.attach(m.virtualAddress, { onEnter: function (a) { this.s = a[0]; }, onLeave: function () {
            var w = wheel; if (!w || win === null || this.s.toString() !== w.sr) return;
            try {
              if (!alive(w.content)) { wheel = null; return; }
              var ap = w.content.method("get_anchoredPosition").invoke(), y = vy(ap), y2 = Math.min(Math.max(y, -OVER), w.max + OVER);   // a small overshoot is kept, so it still bounces back like the game's other lists
              if (y2 !== y) { ap.field("y").value = y2; w.content.method("set_anchoredPosition").invoke(ap); new I.Object(this.s).method("StopMovement").invoke(); if (wheelLogs++ < 3) mlog("wheel stopped at " + Math.round(y2) + " (was " + Math.round(y) + ")"); }
            } catch (e) { if (wheelLogs++ < 3) mlog("wheel: " + e); }
          } });
        });
      })();
      function fitContent() {
        if (!page || !alive(page)) return;
        try { var oo = ours[page.handle.toString()]; if (oo) { evenGaps(oo); } } catch (e) { mlog("gaps: " + e); }
        if (!UIM) UIM = I.domain.assembly("UnityEngine.UI").image;
        var SR = UIM.class("UnityEngine.UI.ScrollRect"), LR = UIM.class("UnityEngine.UI.LayoutRebuilder");
        var chain = [], content = null;
        for (var t = page; t && !t.isNull() && chain.length < 8; t = t.method("get_parent").invoke()) {
          chain.push(t);
          var s2 = t.method("get_gameObject").invoke().method("GetComponent", 1).inflate(SR).invoke();
          if (!s2.isNull()) { content = s2.method("get_content").invoke(); break; }
        }
        if (!content) { if (fitLogs++ < 3) mlog("fit: no ScrollRect"); return; }
        var fr = LR.method("ForceRebuildLayoutImmediate");
        for (var i = 0; i < chain.length; i++) { try { fr.invoke(chain[i]); } catch (e) {} if (chain[i].handle.equals(content.handle)) break; }
        try { fr.invoke(content); } catch (e) {}
        var need = 0;
        for (var c = 0, n = page.method("get_childCount").invoke(); c < n; c++) {
          var ch = page.method("GetChild", 1).invoke(c);
          if (ch.method("get_gameObject").invoke().method("get_activeSelf").invoke()) need += rectH(ch);
        }
        var have = rectH(content);
        // 11-06: in a Reunion Mods group window the content kept the hidden game page's height (2294 for a few rows),
        // leaving a long empty scroll below them: there it is cut to our rows (never shorter than the visible area)
        if (win !== null && need > 0) {
          var vp = 0; try { vp = rectH(content.method("get_parent").invoke()); } catch (e) {}
          var want2 = Math.max(need + 10, vp);   // 10 below the last row (owner 11-06: 40 was too much)
          if (have > want2 + 1) {
            var sd0 = content.method("get_sizeDelta").invoke(), y0 = sd0.field("y").value;
            if (!grown) grown = { content: content, y: y0 };
            sd0.field("y").value = y0 - (have - want2); content.method("set_sizeDelta").invoke(sd0);
            mlog("fit: content " + Math.round(have) + " -> " + Math.round(rectH(content)) + " (rows " + Math.round(need) + ", view " + Math.round(vp) + ")");
            // starts at the top; the mouse wheel is stopped at the ends (see the OnScroll hook)
            var sr0 = null; try { for (var q = content; q && !q.isNull(); q = q.method("get_parent").invoke()) { var z = q.method("get_gameObject").invoke().method("GetComponent", 1).inflate(SR).invoke(); if (!z.isNull()) { sr0 = z; break; } } } catch (e) {}
            try { if (sr0) sr0.method("StopMovement").invoke(); var ap = content.method("get_anchoredPosition").invoke(); ap.field("y").value = 0; content.method("set_anchoredPosition").invoke(ap); } catch (e) { mlog("top: " + e); }
            wheel = sr0 ? { sr: sr0.handle.toString(), content: content, max: Math.max(0, rectH(content) - vp) } : null;
            return;
          }
        }
        need = Math.max(need, rectH(page));
        if (need > 0 && have < need + 40) {
          var sd = content.method("get_sizeDelta").invoke(), y = sd.field("y").value;
          if (!grown) grown = { content: content, y: y };
          sd.field("y").value = y + (need - have) + 40;
          content.method("set_sizeDelta").invoke(sd);
          mlog("fit: content " + Math.round(have) + " -> " + Math.round(rectH(content)) + " (sections " + Math.round(need) + ")");
        } else if (fitLogs++ < 3) mlog("fit: content " + Math.round(have) + ", sections " + Math.round(need) + " - fits");
      }
      function show(mods, quiet) {
        if (!mods) {
          Object.keys(ours).forEach(function (k) {
            var o = ours[k]; if (!o.on) return; o.on = false;
            o.list.forEach(function (x) { if (alive(x.go)) x.go.method("SetActive", 1).invoke(false); });
            o.hidden.forEach(function (go) { if (alive(go)) go.method("SetActive", 1).invoke(true); });
            o.hidden = [];
          });
          if (grown) { try { if (alive(grown.content)) { var sd = grown.content.method("get_sizeDelta").invoke(); sd.field("y").value = grown.y; grown.content.method("set_sizeDelta").invoke(sd); } } catch (e) {} grown = null; }
          modsOn = false; return;
        }
        var lp = livePage(); if (lp) page = lp;
        if (!page || !alive(page)) { if (!quiet) mlog("no Game page on screen"); return; }
        var o = build(page); if (!o) return;
        var ourSet = {}; o.list.forEach(function (x) { ourSet[x.go.handle.toString()] = true; });
        var n2 = 0;
        for (var c = 0, n = page.method("get_childCount").invoke(); c < n; c++) {
          var go = page.method("GetChild", 1).invoke(c).method("get_gameObject").invoke();
          if (ourSet[go.handle.toString()]) continue;
          if (go.method("get_activeSelf").invoke()) { if (!o.hidden.some(function (h) { return h.handle.equals(go.handle); })) o.hidden.push(go); go.method("SetActive", 1).invoke(false); n2++; }
        }
        o.list.forEach(function (x) { if (!x.go.method("get_activeSelf").invoke()) { x.go.method("SetActive", 1).invoke(true); n2++; } });
        if (!o.gapsDone) try {
          var LRB = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.LayoutRebuilder").method("ForceRebuildLayoutImmediate");
          LRB.invoke(page); evenGaps(o); LRB.invoke(page);
        } catch (e) { mlog("gaps now: " + e); }
        if (!o.on) { syncing = true; try { syncSwitches(o); } finally { syncing = false; } setTimeout(function () { I.perform(function () { syncing = true; try { syncSwitches(o); } catch (e) {} syncing = false; }, "main"); }, 200); }
        if (n2 && (!quiet || fixes++ < 10)) mlog((quiet ? "re-applied (" : "mods page on (") + n2 + " changes)");
        if (n2) setTimeout(function () { I.perform(function () { try { fitContent(); } catch (e) { if (fitLogs++ < 5) mlog("fit: " + e); } }, "main"); }, 120);
        o.on = true;
        modsOn = true;
      }
      // the game may turn the page's sections back on (its in-animation, a fresh page): while Mods is the tab, keep it so
      setInterval(function () { if (want && pres) I.perform(function () { if (!want || !pres) return; try { show(true, true); pollCtl(); } catch (e) { if (fixes++ < 10) mlog("keep: " + e); } }, "main"); }, 250);
      Interceptor.attach(SW.method("<Start>b__22_0").virtualAddress, { onEnter: function (a) {
        var k = switches[a[0].toString()]; if (!k || !modsOn || syncing) return;
        var it = ITEM[k], redo = false;
        if (it.choice) { var ch = it.choice, cur = ch.indexOf(choiceOf(readFeat(), it)); writeFeat(k, ch[(cur + 1) % ch.length]); redo = true; }
        else { var v = (a[1].toInt32() & 1) === 1; writeFeat(k, v); if (v && it.clears) { writeFeat(it.clears, false); redo = true; } }
        // the row's name and any switch this tap changed (a switch can't be set from inside its own tap)
        if (redo) setTimeout(function () { I.perform(function () {
          syncing = true;
          try { Object.keys(ours).forEach(function (q) { if (ours[q].on) syncSwitches(ours[q]); }); } catch (e) { mlog("redo: " + e); }
          syncing = false;
        }, "main"); }, 60);
      } });
      // the window's "Settings" title says the group instead
      var titled = false;
      function retitle() {
        if (titled || !win || !pres || !alive(pres)) return;
        var arr = pres.method("get_gameObject").invoke().method("GetComponentsInChildren", 2).invoke(TMPC.type.object, true);
        for (var i = 0; i < arr.length; i++) {
          var t = arr.get(i), s = t.method("get_text").invoke().content;
          if (s !== "Settings" && s !== "設定") continue;
          if (ADAPTER) { var ad = t.method("get_gameObject").invoke().method("GetComponent", 1).inflate(ADAPTER).invoke(); if (!ad.isNull()) ad.method("set_enabled").invoke(false); }
          t.method("set_text").invoke(I.string("Reunion Mods: " + win)); titled = true; mlog("title -> Reunion Mods: " + win); return;
        }
        mlog("title: no \"Settings\" text found");
      }

      // ---- the Menu window's Mods section
      var MV = ACS.class("Command.OutGame.GlobalMenuModalView"), STB = ACS.class("Command.UI.SingleTapButton"), BTB = ACS.tryClass("Command.OutGame.Home.BadgeTintButton");
      var FOT = UOBJ.methods.filter(function (m) { return m.name === "FindObjectsOfType" && m.parameterCount === 1 && !m.isGeneric && m.parameters[0].type.name === "System.Type"; })[0];
      var DESTROY = UOBJ.methods.filter(function (m) { return m.name === "Destroy" && m.parameterCount === 1; })[0];
      var CONTENT = "pfb_out_game_design_modal/pfb_out_game_layout_base_modal/Layout/ContentArea/pfb_out_game_parts_scroll_view/ScrollView/Viewport/Content";
      var menuBtns = {}, menuLogs = 0, lastTap = 0, menuGroup = null;
      function inKids(go, k) { return go.method("GetComponentsInChildren", 2).invoke(k.type.object, true); }
      function menuView() { var f = FOT.invoke(MV.type.object); return f && f.length ? f.get(0) : null; }
      function gridPrefH(grid) {
        var GL = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.GridLayoutGroup");
        I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.LayoutRebuilder").method("ForceRebuildLayoutImmediate").invoke(grid);
        var g = grid.method("get_gameObject").invoke().method("GetComponent", 1).inflate(GL).invoke();
        return g.isNull() ? -1 : g.method("get_preferredHeight").invoke();
      }
      // the section still says what we set (the Menu's own setup can rewrite a section added too early)
      function menuOk(gt) {
        try {
          var tms = inKids(gt.method("GetChild", 1).invoke(0).method("get_gameObject").invoke(), TMPC);
          if (!tms.length || tms.get(0).method("get_text").invoke().content !== "Reunion Mods") return false;
          var t2 = inKids(gt.method("GetChild", 1).invoke(1).method("get_gameObject").invoke(), TMPC);
          for (var i = 0; i < t2.length; i++) if (t2.get(i).method("get_text").invoke().content === GROUPS[0].name) return true;
          return false;
        } catch (e) { return true; }
      }
      function addMenu(v0) {
        var v = v0 || menuView(); if (!v) return false;
        var content = child(v.method("get_transform").invoke(), CONTENT);
        if (!content) { mlog("menu: no Content"); return true; }
        // a section from an earlier copy of this script (live reload) has dead buttons: it is replaced
        var old = child(content, "ffec-mods-group");
        if (old) {
          if (menuGroup && old.handle.equals(menuGroup.handle) && menuOk(old)) return true;
          var og = old.method("get_gameObject").invoke(); og.method("SetActive", 1).invoke(false); og.method("set_name").invoke(I.string("ffec-mods-group-old")); DESTROY.invoke(og);
          mlog("menu: replaced the section of an earlier load");
        }
        var tpl = child(content, "pfb_out_game_modal_global_menu_group_mission") || content.method("GetChild", 1).invoke(0);
        var h0 = rectH(tpl), p0 = -1; try { p0 = gridPrefH(tpl.method("GetChild", 1).invoke(1)); } catch (e) {}
        var g = INST.invoke(tpl.method("get_gameObject").invoke(), content), gt = g.method("get_transform").invoke();
        g.method("set_name").invoke(I.string("ffec-mods-group")); menuGroup = gt;
        // 11-26: top by default. It only goes LAST when the menu can't scroll AND its rows overflow the viewport
        // (the new-player starter-quest guide locks the scroll): there a section at the top pushes the lower buttons -
        // Wallpaper - below the locked scroll, out of reach (the 11-17 bug). Everywhere else it belongs at the top.
        (function placeSection() {
          gt.method("SetAsFirstSibling").invoke();
          try {
            if (!UIM) UIM = I.domain.assembly("UnityEngine.UI").image;
            var SRk = UIM.class("UnityEngine.UI.ScrollRect");
            var LRi = UIM.class("UnityEngine.UI.LayoutRebuilder").method("ForceRebuildLayoutImmediate");
            var vp = content.method("get_parent").invoke(), sr = null;
            for (var t = content; t && !t.isNull(); t = t.method("get_parent").invoke()) {
              var z = t.method("get_gameObject").invoke().method("GetComponent", 1).inflate(SRk).invoke();
              if (!z.isNull()) { sr = z; break; }
            }
            try { LRi.invoke(content); } catch (e) {}
            var canScroll = sr && !sr.isNull() && sr.method("get_enabled").invoke() && sr.method("get_vertical").invoke();
            var overflow = rectH(content) > rectH(vp) + 1;
            if (overflow && !canScroll) { gt.method("SetAsLastSibling").invoke(); mlog("menu: scroll locked, section last (rows " + Math.round(rectH(content)) + " > view " + Math.round(rectH(vp)) + ")"); }
            else mlog("menu: section at top (overflow=" + overflow + " canScroll=" + canScroll + ")");
          } catch (e) { gt.method("SetAsLastSibling").invoke(); mlog("menu: place guard failed, section last: " + e); }
        })();
        if (ADAPTER) { var ad = inKids(g, ADAPTER); for (var i = 0; i < ad.length; i++) ad.get(i).method("set_enabled").invoke(false); }
        var tms = inKids(gt.method("GetChild", 1).invoke(0).method("get_gameObject").invoke(), TMPC);
        if (tms.length) tms.get(0).method("set_text").invoke(I.string("Reunion Mods"));
        var grid = gt.method("GetChild", 1).invoke(1), tb = null, kids = [];
        for (var c = 0, n = grid.method("get_childCount").invoke(); c < n; c++) {
          var k = grid.method("GetChild", 1).invoke(c); kids.push(k);
          if (!tb && k.method("get_gameObject").invoke().method("get_activeSelf").invoke()) tb = k;
        }
        if (!tb) { mlog("menu: no button to copy"); return true; }
        kids.forEach(function (k) { if (k.handle.equals(tb.handle)) return; var go = k.method("get_gameObject").invoke(); go.method("SetActive", 1).invoke(false); DESTROY.invoke(go); });
        var tbGo = tb.method("get_gameObject").invoke();
        menuBtns = {};
        // our buttons borrow the icons of the Menu's own buttons
        var IMG = null, icons = {}, yellow = null;
        try {
          IMG = I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.Image");
          var all = inKids(content.method("get_gameObject").invoke(), IMG);
          for (var q = 0; q < all.length; q++) {
            var sp = all.get(q).method("get_sprite").invoke();
            if (!sp.isNull() && nm(sp).indexOf("img_ui_common_icon_") === 0) icons[nm(sp)] = sp;
          }
          // the game's own yellow button; not used by the Menu, so looked up among the loaded sprites
          var t0 = Date.now(), allS = CORE.class("UnityEngine.Resources").method("FindObjectsOfTypeAll", 1).invoke(CORE.class("UnityEngine.Sprite").type.object);
          for (q = 0; q < allS.length && !yellow; q++) if (nm(allS.get(q)) === YELLOW) yellow = allS.get(q);
          mlog("menu: yellow button " + (yellow ? "found" : "NOT loaded") + " in " + (Date.now() - t0) + " ms (" + allS.length + " sprites)");
        } catch (e) { mlog("menu: icons: " + e); }
        function styleBtn(bgo, gr) {
          var ims = inKids(bgo, IMG), got = false;
          for (var q = 0; q < ims.length; q++) {
            var im = ims.get(q), sp = im.method("get_sprite").invoke(), on = nm(im.method("get_gameObject").invoke());
            if (sp.isNull()) continue;
            if (on === "Bg") { if (yellow) im.method("set_sprite").invoke(yellow); }
            else if (on === "Icon" && nm(sp) !== "img_ui_common_icon_caution" && icons[gr.icon]) { im.method("set_sprite").invoke(icons[gr.icon]); got = true; }
          }
          if (!got) mlog("menu: no icon for " + gr.name + " (" + gr.icon + ")");
        }
        GROUPS.forEach(function (gr, i) {
          var bgo = i === 0 ? tbGo : INST.invoke(tbGo, grid);
          bgo.method("set_name").invoke(I.string("ffec-mods-" + gr.name));
          if (IMG) try { styleBtn(bgo, gr); } catch (e) { mlog("menu: style " + gr.name + ": " + e); }
          if (BTB) { var bb = inKids(bgo, BTB); for (var j = 0; j < bb.length; j++) try { bb.get(j).method("SetBadgeEnabled").invoke(false, false); } catch (e) {} }
          var bs = inKids(bgo, STB);
          for (j = 0; j < bs.length; j++) {
            var b = bs.get(j); menuBtns[b.handle.toString()] = gr.name;
            var tx = b.field("_text").value;
            if (tx && !tx.isNull()) tx.method("set_text").invoke(I.string(gr.name));
          }
          if (!bs.length) { var t2 = inKids(bgo, TMPC); if (t2.length) t2.get(0).method("set_text").invoke(I.string(gr.name)); }
        });
        // the copied section was as tall as the Missions buttons; made as tall as ours
        var p1 = -1; try { p1 = gridPrefH(grid); } catch (e) {}
        var le = g.method("GetComponent", 1).inflate(I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.LayoutElement")).invoke();
        if (p0 > 0 && p1 > 0) {
          var h1 = h0 - (p0 - p1);
          if (!le.isNull()) { le.method("set_preferredHeight").invoke(h1); if (le.method("get_minHeight").invoke() > h1) le.method("set_minHeight").invoke(h1); }
          var grt = rtOf(gt), sd = grt.method("get_sizeDelta").invoke(); sd.field("y").value = vy(sd) - (p0 - p1); grt.method("set_sizeDelta").invoke(sd);   // the Menu lays sections out by their size
        }
        try { I.domain.assembly("UnityEngine.UI").image.class("UnityEngine.UI.LayoutRebuilder").method("ForceRebuildLayoutImmediate").invoke(content); } catch (e) {}
        mlog("menu: Mods section added (" + GROUPS.length + " buttons; height " + Math.round(h0) + ", grid " + Math.round(p0) + " -> " + Math.round(p1) + ")");
        return true;
      }
      // a Mods button: the group is remembered and the Menu's own Settings button event is raised
      function openGroup(gname) {
        if (Date.now() - lastTap < 700) return; lastTap = Date.now();
        var v = menuView(); if (!v) { mlog("menu: view gone"); return; }
        var infos = v.field("_buttonInfos").value, val = null;
        for (var i = 0; i < infos.length; i++) { var b = infos.get(i), bt = b.field("button").value; if (bt && !bt.isNull() && nm(bt) === "SettingButton") val = b.field("globalMenuButtonType").value; }
        if (val === null) { mlog("menu: no Settings button"); return; }
        pend = gname; pendAt = Date.now();
        v.field("_buttonClickedSubject").value.method("OnNext").invoke(val);
        mlog("menu: " + gname + " opened");
      }
      ["OnPointerClick", "ForceTapSteamUICursor"].forEach(function (mn) {
        Interceptor.attach(STB.method(mn).virtualAddress, { onEnter: function (a) {
          var gname = menuBtns[a[0].toString()]; if (!gname) return;
          setTimeout(function () { I.perform(function () { try { openGroup(gname); } catch (e) { mlog("menu open: " + (e.stack || e)); } }, "main"); }, 0);
        } });
      });
      // the Menu window being set up: the section added before it is drawn. A method returning a struct (UniTask) has
      // `this` in a[1] (hidden return buffer first), else a[0].
      var GMP = ACS.class("Command.OutGame.GlobalMenuModalPresenter");
      // added once the view has set up its own buttons (11-06: adding it at the presenter's Setup was too early, the
      // view then filled the copy in as a second Missions section)
      [[MV, "Setup", false], [GMP, "ModalWillOpen", true]].forEach(function (e3) {
        var mn = e3[1], m = e3[0].tryMethod(mn); if (!m) { mlog("menu: no " + mn); return; }
        var rc = m.returnType.class, ti = rc && rc.isValueType && !rc.isEnum && m.returnType.name.indexOf("System.") !== 0 ? 1 : 0;
        Interceptor.attach(m.virtualAddress, { onEnter: function (a) { this.p = a[ti]; }, onLeave: function () {
          try {
            var o = new I.Object(this.p), v = e3[2] ? o.field("_view").value : o;
            if (v && !v.isNull() && addMenu(v) && menuLogs++ < 3) mlog("menu: section ready at " + mn);
          } catch (e) { if (menuLogs++ < 5) mlog("menu at " + mn + ": " + e); }
        } });
      });
      // fallback: once it is on screen
      Interceptor.attach(GMP.method("ModalDidOpen").virtualAddress, { onEnter: function () {
        var tries = 0;
        var tm = setInterval(function () { I.perform(function () {
          var done = false; try { done = addMenu(); } catch (e) { done = true; mlog("menu: " + (e.stack || e)); }
          if (done || ++tries > 20) clearInterval(tm);
        }, "main"); }, 100);
      } });
      // loaded while the Menu is open (live reload): its section is redone now, not at the next opening
      // 11-07: only on a reload (a process env flag marks the first load); at a cold start it crashed the game (0x350)
      var reloaded = false;
      try {
        var k32 = Process.getModuleByName("kernel32.dll"), envKey = Memory.allocUtf16String("FFEC_MODS_TAB_LOADED");
        var getEnv = new NativeFunction(k32.getExportByName("GetEnvironmentVariableW"), "uint32", ["pointer", "pointer", "uint32"]);
        var setEnv = new NativeFunction(k32.getExportByName("SetEnvironmentVariableW"), "int", ["pointer", "pointer"]);
        reloaded = getEnv(envKey, NULL, 0) > 0;
        setEnv(envKey, Memory.allocUtf16String("1"));
      } catch (e) { mlog("reload check: " + e); }
      if (reloaded) setTimeout(function () { I.perform(function () { try { addMenu(); } catch (e) { mlog("menu now: " + e); } }, "main"); }, 0);
      mlog("ready (" + ITEMS.length + " rows; game page classes " + GPCS.map(function (k) { return k.name; }).join(", ") + ")");
    } catch (e) { mlog("failed: " + (e.stack || e)); }
  });
})();
