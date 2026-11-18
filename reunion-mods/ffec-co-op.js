// ffec-coop.js — Reunion mod: co-op between players (2026-10-12). Built from ffec-boss2.ts (the frida test script).
// Only does anything in a co-op room. The player who opened the room is the boss: the fight runs on that game's own
// engine and every move goes through our battle server to the others; a guest's own actions go to the boss's fight.
// Also: the battle-server certificate check is skipped (our server, not Square's), each player's own fight-ready
// character is sent to the server, the room card / in-fight names are filled in, and only the boss sets turbo.
// In a room whose fight the hub runs (server-run co-op, hub marker 9100) nobody is boss: every game follows the hub.
// Option "coop" in ffec-features.json: on unless false. Log lines "[co-op]" in ffec-gadget.log.
const force = false;
const GAMEDIR = (() => { try {
    const p = Process.mainModule.path;
    return p.substring(0, p.lastIndexOf("\\"));
}
catch {
    return ".";
} })();
const LOGF = GAMEDIR + "\\ffec-gadget.log";
const ts = () => new Date().toISOString().substr(11, 12);
const log = (s) => { try {
    const f = new File(LOGF, "a");
    f.write(`${ts()} [co-op] ${s}\n`);
    f.close();
}
catch { } };
const str = (o, f) => { try {
    return String(o.field(f).value);
}
catch {
    return "?";
} };
const coopOff = (() => { try {
    return JSON.parse(File.readAllText(GAMEDIR + "\\ffec-features.json").replace(/^\uFEFF/, "")).coop === false;
}
catch {
    return false;
} })();
function hookAll(k, pick, h) {
    const ms = k.methods.filter(pick);
    if (!ms.length)
        log(`! nothing matched in ${k.name}`);
    for (const m of ms)
        Interceptor.attach(m.virtualAddress, h);
}
function shallow(o) {
    const parts = [];
    let k = o.class;
    while (k && k.fullName !== "System.Object") {
        for (const f of k.fields) {
            if (f.isStatic)
                continue;
            try {
                const v = o.field(f.name).value;
                parts.push(`${f.name.replace(/^<(.+)>k__BackingField$/, "$1")}=${v instanceof Il2Cpp.Object ? (v.handle.isNull() ? "null" : v.class.name) : String(v)}`);
            }
            catch { }
        }
        k = k.parent;
    }
    return `${o.class.name}{${parts.join(", ")}}`;
}
// Battle-server TLS: same 2 bytes as coop-patch.ps1 (BattleServerProxy.CreateInstance, VA 0x18127B933:
// xor edx,edx -> mov dl,1 => YetAnotherHttpHandler.SkipCertificateVerification = true), in memory only.
function skipBattleCert() {
    if (coopOff)
        return false; // true = patched just now (first attach this game session)
    const at = Process.getModuleByName("GameAssembly.dll").base.add(0x127B933);
    const b = new Uint8Array(at.readByteArray(2));
    if (b[0] === 0xB2 && b[1] === 0x01) {
        log(`battle cert check already skipped @ ${at}`);
        return false;
    }
    if (b[0] !== 0x33 || b[1] !== 0xD2) {
        log(`! battle cert patch NOT applied: bytes at ${at} are ${b[0].toString(16)} ${b[1].toString(16)}, expected 33 d2`);
        return false;
    }
    Memory.patchCode(at, 2, c => { c.writeByteArray([0xB2, 0x01]); });
    log(`battle cert check skipped @ ${at} (33 d2 -> b2 01, memory only)`);
    return true;
}
if (coopOff)
    log("off (coop: false)");
else
    Il2Cpp.perform(() => {
        const freshPatch = skipBattleCert();
        const img = Il2Cpp.domain.assembly("Assembly-CSharp").image;
        const bs = img.class("Command.Battle.BattleSystem");
        // ---- roles (10-12): whoever opened the room (first in RoomMembers) is the boss and the only one who sets turbo.
        let coopFight = false; // 10-12: turbo follows the boss only in a co-op fight; a guest's role outlived the room and kept forcing it in solo fights (Ed)
        let iAmBoss = true, bsInst = NULL;
        // 2026-10-26 server-run co-op: the hub sends this game (it sent its own room card) the marker command 9100 in a room
        // whose fight the HUB runs (BattleHub.ServerRunMarker, before RoomStatus Ready). Then nobody is boss: the game keeps
        // usesBattleServer on and follows the hub like a phone does. Cleared when the game joins another room (a rejoin to the
        // same room session keeps it: the hub sends the marker only before Ready) and at RoomStatus End.
        let serverRun = false;
        const SERVER_RUN_MARKER = 9100;
        let joinSession = "", serverRunSession = "";
        function roomMembers() {
            if (!lastProxy)
                return null;
            const ms = lastProxy.field("_roomMembers").value.method("get_Value").invoke();
            return ms && !ms.handle.isNull() ? ms : null;
        }
        function amBoss() {
            try {
                const ms = roomMembers();
                if (!ms || ms.length === 0) {
                    log("role: no room members seen yet, acting as boss");
                    return true;
                }
                const me = String(lastProxy.method("get_BattleUserId").invoke());
                return str(ms.get(0), "battleUserId") === me;
            }
            catch (x) {
                log(`! role: ${x}; acting as boss`);
                return true;
            }
        }
        function alone() { const ms = roomMembers(); return !ms || ms.length <= 1; }
        const cm = img.class("Command.Battle.CommandManager");
        const rx = img.class("Command.Battle.BattleHubReceiver");
        const px = img.class("Command.Battle.BattleServerProxy");
        const sv = (p) => { try {
            return p.isNull() ? "null" : JSON.stringify(new Il2Cpp.String(p).content);
        }
        catch {
            return "?";
        } };
        // Lobby path: when the proxy is made (the cert flag is set there), where it dials, and what fails.
        hookAll(px, m => m.name === "CreateInstance", { onEnter() { log("=== BattleServerProxy.CreateInstance (cert flag is set here)"); } });
        hookAll(px, m => m.name === "CheckBattleServerAreaAsync", { onEnter() { log("proxy CheckBattleServerAreaAsync"); } });
        hookAll(px, m => m.name === "JoinRoomAsync", { onEnter(a) { joinSession = sv(a[5]); if (joinSession !== serverRunSession) serverRun = false; log(`proxy JoinRoomAsync host=${sv(a[3])} port=${a[4].toInt32()} session=${sv(a[5])} auth=${a[6].toInt32()}`); /* 10-28: a[0] UniTask return, a[1] this, a[2] token */ } });
        hookAll(px, m => m.name === "CreateSslCredentials", { onEnter() { log("proxy CreateSslCredentials (pinned Square cert)"); } });
        hookAll(px, m => m.name === "InvokeBattleServerException", { onEnter(a) { try {
                const e = new Il2Cpp.Object(a[1]);
                log(`proxy InvokeBattleServerException ${e.class.name} ${shallow(e)}`);
            }
            catch (x) {
                log(`proxy InvokeBattleServerException <err ${x}>`);
            } } });
        const ex = px.nested("BattleServerException");
        hookAll(ex, m => m.name === ".ctor" && m.parameterCount === 2, { onEnter(a) {
                let inner = "null";
                try {
                    if (!a[2].isNull()) {
                        const i = new Il2Cpp.Object(a[2]);
                        inner = `${i.class.fullName}: ${sv(i.field("_message").value.handle)}`;
                    }
                }
                catch (x) {
                    inner = `<err ${x}>`;
                }
                log(`!! BattleServerException(${new Il2Cpp.Object(a[0]).class.name}) msg=${sv(a[1])} inner=${inner}`);
            } });
        hookAll(ex, m => m.name === ".ctor" && m.parameterCount === 1, { onEnter(a) { log(`!! BattleServerException(${new Il2Cpp.Object(a[0]).class.name}) msg=${sv(a[1])}`); } });
        hookAll(bs, m => m.name === "Setup" && m.parameterCount > 3 && m.parameters[0].name === "withLogic", { onEnter(a) {
                const was = `withLogic=${a[1].toInt32() & 1} isMulti=${a[2].toInt32() & 1} usesBattleServer=${a[3].toInt32() & 1}`;
                if (force)
                    a[1] = ptr(1);
                const multi = (a[2].toInt32() & 1) === 1, ubs = (a[3].toInt32() & 1) === 1;
                bsInst = a[0];
                if (BOSS_LOCAL && iAmBoss && !serverRun && multi && ubs) {
                    a[1] = ptr(1);
                    a[3] = ptr(0);
                    if (BOSS_SOLO)
                        a[2] = ptr(0);
                }
                log(`=== BattleSystem.Setup ${was}${force ? "  -> withLogic=1 (forced)" : ""}${BOSS_LOCAL && iAmBoss && !serverRun && multi && ubs ? "  -> BOSS: withLogic=1 usesBattleServer=0 (fight runs here)" : ""}`);
            } });
        // BOSS: the battle scene keeps its own copy of the flags in the static BattleSceneBehaviour.NextSetupParameter
        // (isMulti 0x40, usesBattleServer 0x42; offsets from the solo mod, game 4.0.0). Left on, the scene waits for the
        // battle server to start the fight ("Connecting"). OnBeginExecute (RVA 0x14901F0) reads it at every battle start.
        const nsp = img.class("Command.Battle.BattleSceneBehaviour").field("NextSetupParameter");
        Interceptor.attach(Process.getModuleByName("GameAssembly.dll").base.add(0x14901F0), { onEnter() {
                try {
                    const o = nsp.value;
                    if (o === null || o.handle.isNull()) {
                        log("scene: no NextSetupParameter");
                        return;
                    }
                    const pp = o.handle, multi = pp.add(0x40).readU8(), ubs = pp.add(0x42).readU8();
                    // scene keeps isMulti=1: 19:06 with isMulti=0 here the scene took the solo route and never reached Setup
                    coopFight = multi === 1;
                    if (multi === 1) {
                        iAmBoss = amBoss();
                        log(serverRun ? "=== co-op role: none (server-run room: the hub runs the fight, this game follows it)"
                            : `=== co-op role: ${iAmBoss ? "BOSS (opened the room: the fight runs here, turbo is yours)" : "GUEST (the boss runs the fight; turbo follows the boss)"}`);
                    }
                    if (BOSS_LOCAL && iAmBoss && !serverRun && multi === 1 && ubs === 1) {
                        pp.add(0x42).writeU8(0);
                        bossFightStart();
                        log("=== scene NextSetupParameter isMulti=1 usesBattleServer=1 -> BOSS: usesBattleServer=0 (scene stays multi)");
                    }
                    else
                        log(`=== scene NextSetupParameter isMulti=${multi} usesBattleServer=${ubs}`);
                }
                catch (x) {
                    log(`! scene param: ${x}`);
                }
            } });
        hookAll(bs, m => m.name === "SetupLogic", { onEnter(a) {
                const multi = (a[1].toInt32() & 1) === 1, ubs = (a[2].toInt32() & 1) === 1;
                if (BOSS_LOCAL && iAmBoss && !serverRun && multi && ubs) {
                    a[2] = ptr(0);
                    if (BOSS_SOLO)
                        a[1] = ptr(0);
                }
                log(`=== BattleSystem.SetupLogic isMulti=${multi ? 1 : 0} usesBattleServer=${ubs ? 1 : 0}${BOSS_LOCAL && iAmBoss && !serverRun && multi && ubs ? "  -> BOSS: usesBattleServer=0" : ""}`);
            } });
        // BOSS: in a battle-server fight the game keeps its own engine off and waits for the server. Turn it on.
        const BOSS_LOCAL = true; // boss runs the co-op fight on its own engine: usesBattleServer=0
        const BOSS_SOLO = true; // ...and isMulti=0 (19:04: with isMulti=1 it froze after the first vote, waiting on room members)
        // Relay check (10-12): the boss sends every engine command up; the hub passes them to the other players, and to the
        // boss itself when it is alone in the room. On the boss those echoes are counted and dropped (its engine already
        // ran them); "relay: sent N, echoed back M" at BattleEnd shows whether a guest would get the whole fight.
        let fromHub = 0, relaySent = 0, relayBack = 0, relayFail = 0, guestIn = 0, bossCmds = 0;
        let guestKeep = null;
        const relayBackTypes = new Map();
        let emptyReqs = null;
        hookAll(rx, m => m.name.endsWith("OnAddCommands"), { onEnter(a) {
                try {
                    let arr = new Il2Cpp.Array(a[1]);
                    // the hub's server-run marker: remember it and take it out before the game sees it (it is not a game command)
                    {
                        const keep = [];
                        let marker = false;
                        for (let i = 0; i < arr.length; i++) {
                            const r = arr.get(i);
                            if (r.handle.add(0x10).readS32() === SERVER_RUN_MARKER) marker = true; else keep.push(r);
                        }
                        if (marker) {
                            if (!serverRun) log("server-run room (hub marker 9100): no boss; this game follows the hub");
                            serverRun = true;
                            serverRunSession = joinSession;
                            inBossFight = false;                              // a relay fight that never ended must not eat the hub's commands
                            arr = Il2Cpp.array(reqCls, keep);
                            a[1] = arr.handle;
                            guestKeep = arr;                                  // keep a reference for the call (GC)
                            if (keep.length === 0) return;
                        }
                    }
                    fromHub++;
                    const t = [];
                    for (let i = 0; i < arr.length; i++)
                        t.push(str(arr.get(i), "commandEntityType"));
                    if (BOSS_LOCAL && iAmBoss && inBossFight) {
                        if (alone()) { // the hub echoes to a boss that is alone: already ran
                            relayBack += arr.length;
                            for (const x of t)
                                relayBackTypes.set(x, (relayBackTypes.get(x) || 0) + 1);
                            // 10-30 (audit): a fresh empty array each time - one kept across calls had no GC handle, so the
                            // collector could free it and the game then walked garbage as AddCommandRequest[]
                            a[1] = Il2Cpp.array(reqCls, 0).handle;
                            return;
                        }
                        guestIn += arr.length; // a guest's input: let the game feed it to this engine
                        log(`guest input -> boss engine [${arr.length}] ${t.join(",")}`);
                        return;
                    }
                    if (!iAmBoss) { // guest: pull out the boss's turbo setting
                        const keep = [];
                        for (let i = 0; i < arr.length; i++) {
                            const r = arr.get(i);
                            const ty = r.handle.add(0x10).readS32();
                            if (ty >= SPEED_BASE && ty < SPEED_BASE + 10)
                                applySpeed(ty - SPEED_BASE);
                            else
                                keep.push(r);
                        }
                        if (keep.length !== arr.length) {
                            guestKeep = Il2Cpp.array(reqCls, keep);
                            a[1] = guestKeep.handle;
                        }
                        bossCmds += keep.length;
                    }
                    if (arr.length)
                        log(`HUB OnAddCommands #${fromHub} [${arr.length}] ${t.join(",")}`);
                }
                catch (e) {
                    log(`HUB OnAddCommands <err ${e}>`);
                }
            } });
        // Boss -> hub: an engine command as Command.Battle.AddCommandRequest {[0] commandEntityType, [1] serializedParameter},
        // sent with the game's own IBattleHub.AddDebugCommand (our hub treats it as the boss's fight output).
        const reqCls = img.class("Command.Battle.AddCommandRequest");
        const cetCls = findClass("Command.Battle.CommandEntityType"); // lives in Command.Domain.dll (dump: Types 17371-24945)
        const cetByName = new Map();
        for (const f of cetCls.fields)
            if (f.isStatic && f.name !== "value__") {
                try {
                    const v = f.value;
                    const n = typeof v === "number" ? v : Number(v.field("value__").value);
                    if (!isNaN(n))
                        cetByName.set(f.name, n);
                }
                catch { }
            }
        log(`relay: ${cetByName.size} command types known (BattleEnd=${cetByName.get("BattleEnd")})`);
        function entityType(e) {
            const n = e.class.name.replace(/CommandEntity$/, "");
            const v = cetByName.get(n);
            if (v !== undefined)
                return v;
            const r = e.method("get_CommandEntityType").invoke();
            const x = typeof r === "number" ? r : Number(r.field("value__").value);
            if (isNaN(x))
                throw new Error(`type of ${e.class.name} unreadable`);
            return x;
        }
        let inBossFight = false;
        function bossFightStart() { invLogged = 0; inBossFight = true; relaySent = relayBack = relayFail = guestIn = 0; relayBackTypes.clear(); lastSpeedSent = -1; }
        // ---- turbo (10-12): only the boss changes speed; it goes to the guests as a marker command (type 9000+index,
        // no parameter) on the relay, and the guest's script applies it and takes it out before the game sees it.
        const SPEED_BASE = 9000;
        let lastSpeedSent = -1, bossSpeed = 0, applyingSpeed = false;
        function speedIndex() {
            if (bsInst.isNull())
                return -1;
            try {
                return Number(new Il2Cpp.Object(bsInst).field("_currentBattleSpeedIndex").value.method("get_Value").invoke());
            }
            catch {
                return -1;
            }
        }
        function sendSpeed(i) {
            try {
                if (serverRun || !bossHub || i < 0 || i === lastSpeedSent)
                    return;
                const req = reqCls.new();
                req.handle.add(0x10).writeS32(SPEED_BASE + i); // serializedParameter stays null
                bossHub.method("AddDebugCommand").invoke(req);
                lastSpeedSent = i;
                log(`turbo -> guests: speed index ${i}`);
            }
            catch (x) {
                log(`! turbo send: ${x}`);
            }
        }
        function applySpeed(i) {
            bossSpeed = i;
            if (bsInst.isNull()) {
                log(`turbo from boss: ${i} (no battle yet)`);
                return;
            }
            try {
                applyingSpeed = true;
                const o = new Il2Cpp.Object(bsInst);
                o.method("SetCurrentBattleSpeedIndex").invoke(i);
                o.method("ApplyBattleSpeedIndex").invoke();
                log(`turbo from boss: speed index ${i}`);
            }
            catch (x) {
                log(`! turbo apply: ${x}`);
            }
            finally {
                applyingSpeed = false;
            }
        }
        hookAll(bs, m => m.name === "ApplyBattleSpeedIndex", { onEnter(a) { bsInst = a[0]; }, onLeave() {
                if (applyingSpeed || !coopFight || serverRun)
                    return;
                if (iAmBoss) {
                    if (inBossFight)
                        sendSpeed(speedIndex());
                    return;
                }
                const now = speedIndex(); // a guest pressed turbo: put it back to the boss's
                if (now >= 0 && now !== bossSpeed)
                    Il2Cpp.mainThread.schedule(() => applySpeed(bossSpeed));
            } });
        let endAtInvoke = null;
        function sendToHub(e, what, type, quiet = false) {
            try {
                if (!bossHub) {
                    log(`! ${what}: no hub client captured (attach before making the room)`);
                    return;
                }
                const param = e.method("CreateSerializedParameter").invoke();
                if (!param || param.handle.isNull()) {
                    log(`! ${what}: CreateSerializedParameter gave null`);
                    return;
                }
                const req = reqCls.new();
                req.handle.add(0x10).writeS32(type); // commandEntityType (AddCommandRequest field @0x10)
                req.handle.add(0x18).writePointer(param.handle); // serializedParameter (@0x18)
                bossHub.method("AddDebugCommand").invoke(req);
                relaySent++;
                if (!quiet)
                    log(`BOSS -> hub: ${what} (type ${type}) via AddDebugCommand`);
            }
            catch (x) {
                relayFail++;
                log(`! ${what} -> hub failed: ${x}`);
            }
        }
        hookAll(cm, m => m.name === "Add" && m.parameterCount === 2, { onEnter(a) {
                if (!inBossFight)
                    return;
                try {
                    const e = new Il2Cpp.Object(a[1]);
                    if (BOSS_LOCAL && inBossFight) {
                        if (e.class.name === "BattleEndCommandEntity") {
                            let rt = "Win";
                            try {
                                rt = str(e.method("CreateSerializedParameter").invoke(), "battleResultType");
                            }
                            catch { }
                            sendResults(rt); // the numbers go first: the room closes 1 s after BattleEnd
                            // BattleEnd goes out when the engine invokes it (set up, with its execute number): sent from here it had
                            // executeNumber -1 and the guest's engine never ran it (Ed guest 22:18: WaveEndVoteFinish ran, BattleEnd never,
                            // black "Connecting"). Fallback if no Invoke within 2 s.
                            endAtInvoke = e.handle;
                            setTimeout(() => { if (endAtInvoke && endAtInvoke.equals(e.handle)) {
                                endAtInvoke = null;
                                log("! BattleEnd: no Invoke within 2 s - sending the unset one");
                                // 10-30 (audit): game code runs on the Unity main thread, not on this timer's thread
                                Il2Cpp.perform(() => { try { sendToHub(e, "BattleEnd", 6); } catch (x) { log("! BattleEnd fallback: " + x); } }, "main");
                            } }, 2000);
                            const bt = [...relayBackTypes].map(([k, v]) => `${k}x${v}`).join(" ");
                            log(`relay: sent ${relaySent}, echoed back ${relayBack} so far, ${relayFail} failed (${bt})`);
                            setTimeout(() => { log(`relay final: sent ${relaySent}, echoed back ${relayBack}, ${relayFail} failed, guest inputs ${guestIn}`); inBossFight = false; }, 3000);
                        } // every other command goes out when it is invoked (CommandEntity.Invoke hook below)
                    }
                }
                catch (x) {
                    log(`! relay: ${x}`);
                }
            } });
        // 10-12 21:04: sent at Add, skills went out with activeSkillCommandResult=null and executeNumber=-1; Square's
        // server sent them set up (result + execute number filled). Zane's game got all 31 and never started its fight.
        // So the relay sends each command when the boss's engine invokes it (after Setup). BattleEnd too (its numbers go at Add).
        let invLogged = 0;
        hookAll(img.class("Command.Battle.CommandEntity"), m => m.name === "Invoke" && m.parameterCount === 0, { onEnter(a) {
                if (!iAmBoss && lastRoomStatus === "Battle") { // guest: when its own engine reaches the wave/battle end
                    try {
                        const n = new Il2Cpp.Object(a[0]).class.name;
                        if (n === "WaveEndVoteFinishCommandEntity" || n === "BattleEndCommandEntity")
                            log(`guest engine ran ${n}`);
                    }
                    catch { }
                    return;
                }
                if (!(BOSS_LOCAL && iAmBoss && inBossFight))
                    return;
                try {
                    const e = new Il2Cpp.Object(a[0]);
                    if (e.class.name === "BattleEndCommandEntity") {
                        if (!endAtInvoke)
                            return;
                        endAtInvoke = null;
                        sendToHub(e, "BattleEnd", 6, true);
                        log(`BOSS -> hub: BattleEnd at invoke, exec#=${str(e, "<ExecuteNumber>k__BackingField")}`);
                        return;
                    }
                    let ty = -1;
                    try {
                        ty = entityType(e);
                    }
                    catch (x) {
                        log(`! relay: no type for ${e.class.name}: ${x}`);
                    }
                    if (ty < 0)
                        return;
                    if (invLogged < 4) {
                        invLogged++;
                        try {
                            log(`relay at invoke: ${e.class.name} exec#=${str(e, "<ExecuteNumber>k__BackingField")} param=${shallow(e.method("CreateSerializedParameter").invoke())}`.slice(0, 600));
                        }
                        catch { }
                    }
                    sendToHub(e, e.class.name, ty, true);
                }
                catch (x) {
                    log(`! relay at invoke: ${x}`);
                }
            } });
        // ---- step 2: characters. Square's server filled both from its database; ours has no stat engine. ----
        // (a) Room card: when the game tells the hub its party, send that party's character with the game's own
        //     IBattleHub.OverwriteRoomCharacter (our hub stores it and puts it in RoomMembers for everyone).
        const hubCls = img.class("Command.Battle.BattleHubClient");
        const wm = img.class("Command.Work.WorkManager");
        function myCard(pid) {
            const store = wm.method("get_Party").invoke().method("GetPartyInfo").invoke(int64(pid));
            const toInfo = store.class.methods.find(m => m.name.endsWith("ToInfo") && m.parameterCount === 0);
            if (!toInfo)
                return null;
            const arr = store.method(toInfo.name).invoke().field("partyCharacterInfos").value;
            for (let i = 0; i < arr.length; i++) {
                const c = arr.get(i);
                if (c && !c.handle.isNull())
                    return c;
            }
            return null;
        }
        // ---- fighter channel (10-12): this PC builds its own fight-ready character and sends it to the hub, which hands
        // every player's to everyone as PartyEquipSettingInfoList (what Square's server sent). A card that went through the
        // hub loses passives, role and special-skill numbers, so nobody else can rebuild it correctly.
        // Sent as UpdateDebugInfo's method id with a PartyEquipSettingInfo body, through MagicOnion's generic writer.
        const UPDATE_DEBUG_INFO_ID = -1267541849; // FNV1A32("UpdateDebugInfo"), checked with MagicOnion.Shared's own
        let fighterWriter = null;
        function findClass(full) {
            for (const a of Il2Cpp.domain.assemblies) {
                const c = a.image.tryClass(full);
                if (c)
                    return c;
            }
            return null;
        }
        function sendFighter(hub, pid) {
            let at = "card";
            try {
                const card = myCard(pid);
                if (!card) {
                    log(`! fighter: party ${pid} has no character`);
                    return;
                }
                at = "CreateBattleCharacterInfo";
                const bci = wm.method("get_Battle").invoke().method("CreateBattleCharacterInfo").invoke(card);
                at = "battle user id";
                const uid = px.method("get_Instance").invoke().method("get_BattleUserId").invoke();
                at = "PartyEquipSettingInfo";
                const info = pesInfoCls.new();
                info.field("battleUserId").value = uid;
                info.field("battleCharacterInfoList").value = Il2Cpp.array(bci.class, [bci]);
                if (!fighterWriter) {
                    at = "find WriteMessageWithResponseAsync";
                    let k = hub.class, g = null;
                    while (k && !g) {
                        g = k.tryMethod("WriteMessageWithResponseAsync", 2);
                        k = k.parent;
                    }
                    if (!g) {
                        log("! fighter: no WriteMessageWithResponseAsync on the hub client");
                        return;
                    }
                    at = "MessagePack.Nil";
                    const nil = findClass("MessagePack.Nil");
                    if (!nil) {
                        log("! fighter: MessagePack.Nil not found");
                        return;
                    }
                    at = "inflate";
                    fighterWriter = g.inflate(pesInfoCls, nil);
                }
                at = "send";
                fighterWriter.bind(hub).invoke(UPDATE_DEBUG_INFO_ID, info);
                log(`fighter sent: battle user ${uid}, character ${str(bci, "characterId")}`);
            }
            catch (x) {
                log(`! fighter failed at [${at}]: ${x}`);
            }
        }
        hookAll(hubCls, m => m.name === "ConnectSession" && m.parameterCount === 2, { onEnter(a) { bossHub = new Il2Cpp.Object(a[0]); } });
        // ---- fight numbers (10-12): at BattleEnd the boss sends its score model as BattleInput JSON (whole party + each
        // player's characters) through the same writer as the fighter, as a JSON string; the hub writes each player's
        // coop/results/<session>.json, which the REST battle end reads (Total Damage, Battle Report, contribution).
        let resultsWriter = null;
        function getter(o, name) {
            let k = o.class;
            while (k) {
                const m = k.methods.find(x => x.parameterCount === 0 && (x.name === name || x.name.endsWith("." + name)));
                if (m)
                    return m.bind(o).invoke();
                k = k.parent;
            }
            throw new Error(`no ${name} on ${o.class.name}`);
        }
        function sendResults(result) {
            let at = "start";
            try {
                if (!bossHub || bsInst.isNull()) {
                    log("! numbers: no hub client / battle");
                    return;
                }
                at = "score model";
                const sm = new Il2Cpp.Object(bsInst).field("<BattleScoreModel>k__BackingField").value;
                at = "ToBattleInput";
                let toBI = null;
                for (const a of Il2Cpp.domain.assemblies) {
                    const c = a.image.tryClass("Command.Battle.Extensions");
                    const m = c ? c.tryMethod("ToBattleInput", 2) : null;
                    if (m) {
                        toBI = m;
                        break;
                    }
                }
                if (!toBI) {
                    log("! numbers: Extensions.ToBattleInput not found");
                    return;
                }
                const json = (score) => String(toBI.invoke(score, 0));
                at = "score model null";
                if (!sm || sm.isNull()) {
                    log("! numbers: BattleScoreModel is null");
                    return;
                }
                at = "party total";
                const total = sm.method("CreateTotalBattleScore", 0).invoke();
                at = "party input";
                const party = json(total);
                at = "characters";
                const want = new Set();
                const ms = roomMembers();
                if (ms)
                    for (let i = 0; i < ms.length; i++)
                        want.add(str(ms.get(i), "battleUserId"));
                const byUser = new Map();
                const list = sm.field("_characterManager").value.method("GetCharacters", 1).invoke(false);
                const n = list.method("get_Count").invoke();
                for (let i = 0; i < n; i++) {
                    const c = list.method("get_Item").invoke(i);
                    const bu = String(getter(c, "get_BattleUserId"));
                    if (!want.has(bu))
                        continue;
                    const u = Number(getter(c, "get_UniqueId"));
                    byUser.set(bu, [...(byUser.get(bu) || []), u]);
                }
                at = "per player";
                const one = sm.class.methods.find(m => m.name === "CreateTotalBattleScore" && m.parameterCount === 1 && m.parameters[0].type.name === "System.Int32[]");
                if (!one) {
                    log("! numbers: CreateTotalBattleScore(int[]) not found");
                    return;
                }
                const parts = [];
                for (const [bu, ids] of byUser) {
                    at = `player ${bu} total (ids ${ids.join(",")})`;
                    const t = one.bind(sm).invoke(Il2Cpp.array(Il2Cpp.corlib.class("System.Int32"), ids));
                    at = `player ${bu} input`;
                    parts.push(`${JSON.stringify(bu)}:${json(t)}`);
                }
                const payload = `{"coopResult":${JSON.stringify(result)},"party":${party},"players":{${parts.join(",")}}}`;
                at = "send";
                if (!resultsWriter) {
                    let k = bossHub.class, g = null;
                    while (k && !g) {
                        g = k.tryMethod("WriteMessageWithResponseAsync", 2);
                        k = k.parent;
                    }
                    const nil = findClass("MessagePack.Nil");
                    if (!g || !nil) {
                        log("! numbers: no writer");
                        return;
                    }
                    resultsWriter = g.inflate(Il2Cpp.corlib.class("System.String"), nil);
                }
                resultsWriter.bind(bossHub).invoke(UPDATE_DEBUG_INFO_ID, Il2Cpp.string(payload));
                log(`numbers -> hub: ${result}, ${byUser.size} player(s), ${payload.length} chars: ${payload.slice(0, 300)}`);
            }
            catch (x) {
                log(`! numbers failed at [${at}]: ${x}`);
            }
        }
        hookAll(hubCls, m => m.name === "UpdateParty" && m.parameterCount === 1, {
            onEnter(a) { this.hub = a[0]; this.pid = a[1].toUInt32(); bossHub = new Il2Cpp.Object(a[0]); },
            onLeave() {
                const hub = new Il2Cpp.Object(this.hub), pid = this.pid;
                Il2Cpp.mainThread.schedule(() => {
                    try {
                        // GetPartyInfo gives the internal PartyStore; its explicit IPartyInfo.ToInfo() gives Command.Work.PartyInfo.
                        const store = wm.method("get_Party").invoke().method("GetPartyInfo").invoke(int64(pid));
                        const toInfo = store.class.methods.find(m => m.name.endsWith("ToInfo") && m.parameterCount === 0);
                        if (!toInfo) {
                            log(`! party ${pid}: ${store.class.name} has no ToInfo()`);
                            return;
                        }
                        const pi = store.method(toInfo.name).invoke();
                        const arr = pi.field("partyCharacterInfos").value;
                        let pci = null;
                        for (let i = 0; i < arr.length && !pci; i++) {
                            const c = arr.get(i);
                            if (c && !c.handle.isNull())
                                pci = c;
                        }
                        if (!pci) {
                            log(`! party ${pid}: no character in partyCharacterInfos[${arr.length}]`);
                            return;
                        }
                        hub.method("OverwriteRoomCharacter").invoke(pci);
                        myPartyId = pid;
                        sendFighter(hub, pid);
                        log(`room card sent: party ${pid} character ${str(pci, "characterId")} combatPower ${str(pci, "combatPower")} (of ${arr.length} slots)`);
                    }
                    catch (x) {
                        log(`! room card failed: ${x}`);
                    }
                });
            }
        });
        // (b) Fight-ready characters: the hub sends PartyEquipSettingInfoList empty. Build one entry per room member
        //     from that member's room card with the game's own BattleWork.CreateBattleCharacterInfo, and store it
        //     where the game reads it (BattleServerProxy._partySettingInfo).
        const pesInfoCls = img.class("Command.Battle.PartyEquipSettingInfo");
        const pesParCls = img.class("Command.Battle.PartyEquipSettingParameter");
        let filling = false, step = "";
        let bossHub = null; // this PC's hub client (BattleHubClient), captured at UpdateParty
        let myPartyId = 0; // party this PC put in the room; its card is rebuilt on demand
        // ---- hub-card diagnosis (10-12): the game crashes building a BattleCharacterInfo from a card that came
        // through the hub, not from the same card built locally. Diff the two, and catch the crash with a backtrace.
        const GA = Process.getModuleByName("GameAssembly.dll");
        let diagDone = true, inCreate = false; // card diff/test done 10-12 (neutral + copy both build); off to keep logs short
        function fieldMap(o) {
            const r = new Map();
            let k = o.class;
            while (k && k.fullName !== "System.Object") {
                for (const f of k.fields) {
                    if (f.isStatic)
                        continue;
                    try {
                        const v = o.field(f.name).value;
                        r.set(f.name, v instanceof Il2Cpp.Object ? (v.handle.isNull() ? "null" : "obj") : (v === null || v === undefined ? "null" : (v instanceof NativePointer ? (v.isNull() ? "null" : "ptr") : "val")));
                    }
                    catch {
                        r.set(f.name, "?");
                    }
                }
                k = k.parent;
            }
            return r;
        }
        function diffCards(local, hub, path, depth) {
            const a = fieldMap(local), b = fieldMap(hub);
            const miss = [];
            for (const [n, v] of a)
                if (v !== "null" && b.get(n) === "null")
                    miss.push(n);
            log(`DIFF ${path} (${local.class.name}): set locally but empty in hub copy: [${miss.join(", ") || "none"}]`);
            if (depth > 0)
                for (const [n, v] of a) {
                    if (v !== "obj" || b.get(n) !== "obj")
                        continue;
                    try {
                        const x = local.field(n).value, y = hub.field(n).value;
                        if (x.class.name.endsWith("[]") || x.class.name.startsWith("Dictionary") || x.class.name.startsWith("List"))
                            continue;
                        diffCards(x, y, `${path}.${n}`, depth - 1);
                    }
                    catch { }
                }
        }
        // Value-by-value comparison of two built characters (numbers/strings/bools; nested objects to depth 3).
        function valDiff(a, b, path, depth, out) {
            let k = a.class;
            while (k && k.fullName !== "System.Object" && out.length < 40) {
                for (const f of k.fields) {
                    if (f.isStatic || out.length >= 40)
                        continue;
                    let x, y;
                    try {
                        x = a.field(f.name).value;
                        y = b.field(f.name).value;
                    }
                    catch {
                        continue;
                    }
                    if (x instanceof Il2Cpp.Object || y instanceof Il2Cpp.Object) {
                        const xn = !(x instanceof Il2Cpp.Object) || x.handle.isNull(), yn = !(y instanceof Il2Cpp.Object) || y.handle.isNull();
                        if (xn !== yn) {
                            out.push(`${path}.${f.name}: ${xn ? "null" : "set"} vs ${yn ? "null" : "set"}`);
                            continue;
                        }
                        if (!xn && depth > 0) {
                            if (x.class.name.endsWith("[]")) {
                                const xa = x, ya = y;
                                try {
                                    const lx = new Il2Cpp.Array(x.handle).length, ly = new Il2Cpp.Array(y.handle).length;
                                    if (lx !== ly)
                                        out.push(`${path}.${f.name}: length ${lx} vs ${ly}`);
                                }
                                catch { }
                            }
                            else
                                valDiff(x, y, `${path}.${f.name}`, depth - 1, out);
                        }
                        continue;
                    }
                    const sx = String(x), sy = String(y);
                    if (sx !== sy)
                        out.push(`${path}.${f.name}: ${sx} vs ${sy}`);
                }
                k = k.parent;
            }
        }
        // Fill every reference the hub copy lacks, at any depth, using this PC's own card as the shape template.
        // mode "neutral": a fresh empty object/array/string of the same type (what a guest's card gets on the boss);
        // mode "copy": this PC's own objects (only valid for this PC's own character; used as the reference test).
        // Every pointer written is recorded so resetCard can put the card back to the wire state.
        let patched = [];
        const isNullRef = (v) => v === null || v === undefined || (v instanceof NativePointer ? v.isNull() : (v.handle instanceof NativePointer && v.handle.isNull()));
        function blank(l) {
            if (l instanceof Il2Cpp.Array)
                return Il2Cpp.array(l.elementType.class, 0);
            if (l instanceof Il2Cpp.String)
                return Il2Cpp.string("");
            if (l instanceof Il2Cpp.Object) {
                try {
                    return l.class.new();
                }
                catch {
                    return l.class.alloc();
                }
            }
            return null;
        }
        function fillCard(hub, local, mode, path, depth, charId, out) {
            let k = hub.class;
            while (k && k.fullName !== "System.Object") {
                for (const f of k.fields) {
                    if (f.isStatic || f.type.class.isValueType)
                        continue;
                    let h, l;
                    try {
                        h = hub.field(f.name).value;
                        l = local.field(f.name).value;
                    }
                    catch {
                        continue;
                    }
                    if (isNullRef(l))
                        continue; // nothing to copy the shape from
                    if (isNullRef(h)) {
                        const nv = mode === "copy" ? l : blank(l);
                        if (nv === null)
                            continue;
                        if (mode !== "copy" && nv instanceof Il2Cpp.Object) {
                            try {
                                nv.field("characterId").value = charId;
                            }
                            catch { }
                            if (depth > 0)
                                fillCard(nv, l, mode, `${path}.${f.name}`, depth - 1, charId, out);
                        }
                        hub.field(f.name).value = nv;
                        patched.push(hub.handle.add(f.offset));
                        out.push(`${path}.${f.name}`);
                        continue;
                    }
                    if (depth <= 0)
                        continue;
                    if (h instanceof Il2Cpp.Array && l instanceof Il2Cpp.Array) {
                        if (h.elementType.class.isValueType)
                            continue;
                        const n = Math.min(h.length, l.length);
                        for (let i = 0; i < n; i++) {
                            const x = h.get(i), y = l.get(i);
                            if (x instanceof Il2Cpp.Object && y instanceof Il2Cpp.Object && !isNullRef(x) && !isNullRef(y))
                                fillCard(x, y, mode, `${path}.${f.name}[${i}]`, depth - 1, charId, out);
                        }
                    }
                    else if (h instanceof Il2Cpp.Object && l instanceof Il2Cpp.Object)
                        fillCard(h, l, mode, `${path}.${f.name}`, depth - 1, charId, out);
                }
                k = k.parent;
            }
        }
        function resetCard() { for (const p of patched)
            p.writePointer(NULL); patched = []; }
        function patchCard(hub, local, mode) {
            const out = [];
            if (!local)
                return out;
            fillCard(hub, local, mode, "card", 5, hub.field("characterId").value, out);
            return out;
        }
        function ensureFilled(proxy, why) {
            if (filling)
                return;
            filling = true;
            try {
                step = "room members";
                const members = proxy.field("_roomMembers").value.method("get_Value").invoke();
                if (!members || members.handle.isNull() || members.length === 0)
                    return;
                step = "party setting";
                const ps = proxy.field("_partySettingInfo").value;
                const cur = ps.method("get_Value").invoke();
                const have = new Map(); // fighters the players' own games sent
                if (cur && !cur.handle.isNull()) {
                    const l = cur.field("partyEquipSettingInfoList").value;
                    if (l && !l.handle.isNull())
                        for (let j = 0; j < l.length; j++) {
                            const e = l.get(j);
                            if (e && !e.handle.isNull())
                                have.set(str(e, "battleUserId"), e);
                        }
                    if (have.size >= members.length)
                        return; // already has everyone
                }
                else
                    return; // nothing received yet: not time
                step = "BattleWork";
                const bw = wm.method("get_Battle").invoke();
                const infos = Il2Cpp.array(pesInfoCls, members.length);
                const made = [];
                for (let i = 0; i < members.length; i++) {
                    const m = members.get(i);
                    const sent = have.get(str(m, "battleUserId"));
                    if (sent) {
                        infos.set(i, sent);
                        made.push(`${str(m, "battleUserId")}:own`);
                        continue;
                    }
                    // 10-12: in the lobby (Prepare) every player's own fighter is still on its way; rebuilding one from the room card
                    // then only failed and logged "fill failed" in every log. Build a missing one once the room is Ready.
                    if (lastRoomStatus !== "Ready" && lastRoomStatus !== "Battle")
                        return;
                    step = `member ${i} card`;
                    const hubPci = m.field("partyCharacterInfo").value;
                    const mine = str(m, "battleUserId") === String(proxy.method("get_BattleUserId").invoke());
                    const local = mine && myPartyId ? myCard(myPartyId) : null;
                    const pci = local || hubPci;
                    if (!local && pci && !pci.handle.isNull() && myPartyId) { // a guest's card: fill its wire gaps with empty values
                        const filled = patchCard(pci, myCard(myPartyId), "neutral");
                        patched = [];
                        if (filled.length)
                            log(`hub card ${str(m, "battleUserId")}: filled ${filled.length} empty field(s)`);
                    }
                    if (!pci || pci.handle.isNull()) {
                        log(`! fill (${why}): member ${str(m, "battleUserId")} has no room card yet`);
                        return;
                    }
                    step = `member ${i} CreateBattleCharacterInfo (${local ? "local card, rebuilt" : "hub card"})`;
                    if (!diagDone && hubPci && !hubPci.handle.isNull() && mine && myPartyId) {
                        diagDone = true;
                        const loc = myCard(myPartyId);
                        if (loc) {
                            try {
                                diffCards(loc, hubPci, "card", 2);
                            }
                            catch (x) {
                                log(`! diff failed: ${x}`);
                            }
                            try { // A neutral / B copy: build from the patched hub card and compare with the local build
                                const ref = bw.method("CreateBattleCharacterInfo").invoke(loc);
                                for (const mode of ["neutral", "copy"]) {
                                    const hc = hubPci;
                                    resetCard(); // test on the hub card itself, cleared back to the wire state
                                    const filled = patchCard(hc, myCard(myPartyId), mode);
                                    log(`CARD TEST ${mode}: filled ${filled.length}: ${filled.join(", ")}`);
                                    let got = null;
                                    try {
                                        got = bw.method("CreateBattleCharacterInfo").invoke(hc);
                                    }
                                    catch (x) {
                                        log(`CARD TEST ${mode}: still throws: ${x}`);
                                        continue;
                                    }
                                    const d = [];
                                    valDiff(ref, got, "bci", 3, d);
                                    log(`CARD TEST ${mode}: built OK; ${d.length} difference(s) vs local${d.length ? ": " + d.join(" ; ") : ""}`);
                                }
                                resetCard();
                            }
                            catch (x) {
                                log(`! card test failed: ${x}`);
                            }
                        }
                    }
                    inCreate = true;
                    let bci;
                    try {
                        bci = bw.method("CreateBattleCharacterInfo").invoke(pci);
                    }
                    finally {
                        inCreate = false;
                    }
                    step = `member ${i} PartyEquipSettingInfo`;
                    const info = pesInfoCls.new();
                    info.field("battleUserId").value = m.field("battleUserId").value;
                    step = `member ${i} character array (${bci.class.fullName})`;
                    info.field("battleCharacterInfoList").value = Il2Cpp.array(bci.class, [bci]);
                    infos.set(i, info);
                    made.push(`${str(m, "battleUserId")}:char ${str(pci, "characterId")}`);
                }
                step = "PartyEquipSettingParameter";
                const par = pesParCls.new();
                par.field("partyEquipSettingInfoList").value = infos;
                step = "set_Value";
                ps.method("set_Value").invoke(par);
                log(`fight characters filled (${why}): ${made.join(", ")}`);
            }
            catch (x) {
                log(`! fill (${why}) failed at [${step}]: ${x}`);
            }
            finally {
                filling = false;
            }
        }
        let lastRoomStatus = "";
        hookAll(px, m => m.name === "ReceivedPropertiesChange", { onEnter(a) { this.p = a[0]; }, onLeave() {
                const proxy = new Il2Cpp.Object(this.p);
                lastProxy = proxy;
                try { // the room status as the game sees it (End = 4 is what the hub sends after BattleEnd)
                    const v = String(proxy.field("_roomStatus").value.method("get_Value").invoke());
                    if (v !== lastRoomStatus) {
                        log(`game sees RoomStatus ${lastRoomStatus || "?"} -> ${v}`);
                        lastRoomStatus = v;
                        if (v === "End" && serverRun) {
                            serverRun = false;
                            serverRunSession = "";
                            log("server-run room ended");
                        }
                        if (!iAmBoss && v === "End")
                            log(`guest: played ${bossCmds} commands from the boss this fight`);
                        if (!iAmBoss && v === "Ready")
                            bossCmds = 0;
                    }
                }
                catch (x) {
                    log(`! room status read: ${x}`);
                }
                ensureFilled(proxy, "properties");
            } });
        // In-fight player name: in boss mode UserModel.Setup(id, name, ...) gets a default ("ユーザー1"). Use the room
        // member's name for that battle user id (the room card already shows it right).
        let lastProxy = null;
        hookAll(img.class("Command.Battle.UserModel"), m => m.name === "Setup" && m.parameterCount === 4, { onEnter(a) {
                try {
                    const id = a[1].toString(10), given = a[2].isNull() ? "" : new Il2Cpp.String(a[2]).content;
                    const px2 = lastProxy;
                    let real = "";
                    if (px2) {
                        const ms = px2.field("_roomMembers").value.method("get_Value").invoke();
                        if (ms && !ms.handle.isNull())
                            for (let i = 0; i < ms.length; i++) {
                                const m = ms.get(i);
                                if (String(m.field("battleUserId").value) === id) {
                                    const n = m.field("userName").value;
                                    real = n && !n.handle.isNull() ? n.content || "" : "";
                                }
                            }
                    }
                    if (real && real !== given) {
                        a[2] = Il2Cpp.string(real).handle;
                        log(`in-fight name for ${id}: "${given}" -> "${real}"`);
                    }
                    else
                        log(`in-fight name for ${id}: "${given}" (room name: "${real || "none"}")`);
                }
                catch (x) {
                    log(`! in-fight name: ${x}`);
                }
            } });
        // In-fight name bar (2026-10-12, Fareed guest of Ed: both bars said "Wren"). PlayerNamePresenter.Setup(owner, ..)
        // fills the bar from somewhere other than UserModel's name; after it runs, any of its two texts that shows a room
        // member's name other than the owner's is set to the owner's room name.
        const tmpText = (t, set) => {
            let k = t.class;
            while (k) {
                const m = k.methods.find(x => x.name === (set === undefined ? "get_text" : "set_text") && x.parameterCount === (set === undefined ? 0 : 1));
                if (m) {
                    if (set === undefined) {
                        const r = m.bind(t).invoke();
                        return r && !r.handle.isNull() ? r.content || "" : "";
                    }
                    m.bind(t).invoke(Il2Cpp.string(set));
                    return set;
                }
                k = k.parent;
            }
            throw new Error(`no text on ${t.class.name}`);
        };
        const pnp = findClass("Command.Battle.PlayerNamePresenter");
        if (!pnp)
            log("! PlayerNamePresenter not found");
        else
            hookAll(pnp, m => m.name === "Setup" && m.parameterCount === 3, {
                onEnter(a) { this.self = a[0]; this.owner = a[1]; },
                onLeave() {
                    try {
                        if (lastRoomStatus !== "Ready" && lastRoomStatus !== "Battle")
                            return;
                        const ms = roomMembers();
                        if (!ms || this.owner.isNull())
                            return;
                        const id = String(getter(new Il2Cpp.Object(this.owner), "get_BattleUserId"));
                        const names = new Map();
                        for (let i = 0; i < ms.length; i++) {
                            const m = ms.get(i);
                            const n = m.field("userName").value;
                            names.set(String(m.field("battleUserId").value), n && !n.handle.isNull() ? n.content || "" : "");
                        }
                        const real = names.get(id) || "";
                        if (!real)
                            return;
                        const others = new Set([...names.values()].filter(n => n && n !== real));
                        const self = new Il2Cpp.Object(this.self);
                        for (const f of ["_userNameText", "_playerNameText"]) {
                            const t = self.field(f).value;
                            if (!t || t.handle.isNull())
                                continue;
                            const shown = tmpText(t);
                            if (others.has(shown)) {
                                tmpText(t, real);
                                log(`name bar for ${id}: ${f} "${shown}" -> "${real}"`);
                            }
                            else
                                log(`name bar for ${id}: ${f} "${shown}" (room name "${real}")`);
                        }
                    }
                    catch (x) {
                        log(`! name bar: ${x}`);
                    }
                }
            });
        hookAll(px, m => m.name.startsWith("GetBattleCharacterInfo"), { onEnter(a) { ensureFilled(new Il2Cpp.Object(a[0]), "read"); } });
        // The proxy (and its TLS setting) is made once, early. If it already exists, make it again now that the
        // cert check is patched, on the game's main thread. Do this at the home screen, not inside a room.
        const before = px.method("get_Instance").invoke();
        // 10-12 20:36: with the bytes already patched, the existing proxy still checked the cert (UnknownIssuer), so
        // the proxy is re-created on every attach, not only on the first one.
        if (before == null || before.handle.isNull())
            log("proxy: no instance yet; the patched CreateInstance will make it");
        else
            Il2Cpp.mainThread.schedule(() => {
                try {
                    px.method("set_Instance").invoke(NULL); // CreateInstance returns early while an instance exists
                    px.method("CreateInstance").invoke();
                    const after = px.method("get_Instance").invoke();
                    log(`proxy re-created: ${before.handle} -> ${after.handle}${after.handle.equals(before.handle) ? "  (SAME object: re-create did nothing)" : ""}`);
                }
                catch (x) {
                    log(`! proxy re-create failed: ${x}`);
                }
            });
        // ---- guest: requests nobody answers (10-13). A guest's own action (skill, UW, attack) waits in
        // CommandManager.SendingEntities until the fight sends it back; while it waits the game greys out that character's
        // buttons. Square's server answered every request; the boss's engine silently drops one it cannot run (Wren
        // double-tapped Evilbane: requests 6 and 7, only 6 came back, every button stayed grey for the rest of the fight).
        // A request still waiting after STUCK_MS is released with the game's own RemoveSendingCommandEntity.
        // Not in a server-run room: the hub answers there as Square did, and a phone has no such release either.
        const STUCK_MS = 1000;   // owner 10-13: 4 s was too long; an early release is harmless (a late answer still plays)
        const sentSeen = new Map();
        let stuckFreed = 0, sendingSeen = false;
        setInterval(() => {
          if (iAmBoss || serverRun || lastRoomStatus !== "Battle") { if (sentSeen.size) sentSeen.clear(); sendingSeen = false; return; }
          Il2Cpp.mainThread.schedule(() => {
            try {
              const mgr = cm.method("get_Instance").invoke();
              if (!mgr || mgr.handle.isNull()) return;
              const col = mgr.method("get_SendingEntities").invoke();
              const n = Number(col.method("get_Count").invoke());
              if (n > 0 && !sendingSeen) { sendingSeen = true; log(`guest: requests waiting for the fight seen (${n})`); }
              const now = Date.now(), live = new Set(), stale = [];
              for (let i = 0; i < n; i++) {
                const e = col.method("get_Item", 1).invoke(i);
                if (!e || e.handle.isNull()) continue;
                const k = e.handle.toString(); live.add(k);
                const t0 = sentSeen.get(k);
                if (t0 === undefined) sentSeen.set(k, now); else if (now - t0 >= STUCK_MS) stale.push(e);
              }
              for (const k of [...sentSeen.keys()]) if (!live.has(k)) sentSeen.delete(k);
              for (const e of stale) {
                const ri = e.method("get_RequestIndex").invoke();
                mgr.method("RemoveSendingCommandEntity").invoke(e.method("get_CommandEntityType").invoke(), e.method("get_BattleUserId").invoke(), ri);
                sentSeen.delete(e.handle.toString()); stuckFreed++;
                log(`guest: request ${ri} (${e.class.name}) unanswered for ${STUCK_MS} ms - released, buttons back (#${stuckFreed})`);
              }
            } catch (x) { log(`! stuck requests: ${x}`); }
          });
        }, 250);
        log("ready");
    });
