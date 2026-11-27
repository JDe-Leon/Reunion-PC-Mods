param([string]$Mode = '')
# Reunion Nyx Mods Patch (was "Reunion Draw Intro Patch" until 2.0) - puts Nyx's mods into FF7EC Reunion's PC mods,
# with their switches in Reunion's in-game Mods menu:
#  - Draw Intro Plus (ffec-draw-intro-plus.js), in place of Reunion's own drawoutfit / drawmatch / drawcast (Draws)
#  - Party Copy / Paste with Reunion team codes (ffec-party-share.js) and the Home music box (ffec-home-music.js) (Menus)
#  - Skip to the final stamp (ffec-stamp-sheet.js, 3.0), in place of Reunion's stampfast (Draws)
#  - Character swap speed (ffec-swap-speed.js, 3.1), Battle > Battle Speed
#  - each mod file is added to the game folder's ffec-mods\ and to ffec-mods.txt (the list Reunion's core loads)
#  - ffec-mods-tab.js (Reunion's Mods menu) gets their rows
#  - ffec-features.json: Reunion's drawoutfit / drawmatch / drawcast are kept off (both mods on the same intro fight), and
#    its stampfast (the stamp sheet's speed, which ffec-stamp-sheet.js sets too)
# Reunion rewrites the game's ffec-mods\ folder every time Play is pressed (and its updater replaces changed files), so
# "Install" also adds a small background task that re-applies the patch within a second of Reunion rewriting those
# files - before the game has started. Nothing in Reunion's own folder is changed. The patch is text-anchored, not a copy
# of Reunion's files, so it carries over to future Reunion mod updates.
$ErrorActionPreference = 'Stop'
$Version = '__VERSION__'
$TaskName = 'Reunion Nyx Mods Patch'
$OldTaskName = 'Reunion Draw Intro Patch'                  # before 2.0: removed on install / remove
$Home2 = Join-Path $env:ProgramData 'ReunionNyxMods'
$LogFile = Join-Path $Home2 'patch.log'
$Utf8 = New-Object System.Text.UTF8Encoding($false)
function B64([string]$s) { return [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($s)) }
$Mods = @(
    @{ name = 'ffec-draw-intro-plus.js'; js = (B64 '__JS_MOD__') },
    @{ name = 'ffec-party-share.js'; js = (B64 '__JS_PARTYSHARE__') },
    @{ name = 'ffec-home-music.js'; js = (B64 '__JS_HOMEMUSIC__') },
    @{ name = 'ffec-coop-host-fix.js'; js = (B64 '__JS_COOPHOST__') },
    @{ name = 'ffec-stamp-sheet.js'; js = (B64 '__JS_STAMPSHEET__') },
    @{ name = 'ffec-swap-speed.js'; js = (B64 '__JS_SWAPSPEED__') }
)
$ModNames = @($Mods | ForEach-Object { $_.name })
# 2.1: small text edits of Reunion's own mod files in the game folder (each undone by Remove). find must be in Reunion's
# file exactly once; the replacement carries a /*nyx:tag*/ marker so it is recognised as ours.
$Edits = @(
    # ATB spacing: Reunion caps the add-on gauge at 3 extra bars (10 total); sub-weapons now give up to 14
    @{ file = 'ffec-atb-spacing.js'; tag = 'atb14'; find = 'var CAP = 3, realMax = {}'; repl = 'var CAP = Infinity /*nyx:atb14*/, realMax = {}' },
    # co-op host (ffec-coop-host-fix.js): the PC's hosted fight stays multi ("coophostsolo": true = Reunion's solo setup),
    # the fix file sees the role / room / fight, the results use its BattleInput builder, SpecialGaugeSync isn't relayed
    @{ file = 'ffec-co-op.js'; tag = 'coophost'; find = 'const BOSS_SOLO = true;'; repl = 'const BOSS_SOLO = (() => { try { return JSON.parse(File.readAllText(GAMEDIR + "\\ffec-features.json").replace(/^\uFEFF/, "")).coophostsolo === true; } catch { return false; } })(); /*nyx:coophost*/' },
    @{ file = 'ffec-co-op.js'; tag = 'coophost-state'; find = 'function alone() { const ms = roomMembers(); return !ms || ms.length <= 1; }'; repl = 'function alone() { const ms = roomMembers(); return !ms || ms.length <= 1; } globalThis.__nyxCoop = { hostFight: () => BOSS_LOCAL && !BOSS_SOLO && iAmBoss && !serverRun && inBossFight, members: roomMembers, proxy: () => lastProxy, bs: () => bsInst }; /*nyx:coophost-state*/' },
    @{ file = 'ffec-co-op.js'; tag = 'coophost-results'; find = 'const json = (score) => String(toBI.invoke(score, 0));'; repl = 'const json = (score) => globalThis.__nyxBattleInput ? globalThis.__nyxBattleInput(score) : String(toBI.invoke(score, 0)); /*nyx:coophost-results*/' },
    # Mods menu steppers (3.1): the copied NumericStepper is set up with digitsCount 1, which caps its top value at 9 (10
    # steps) - Character swap speed has 17, so 2 digits when a row has more than 10; and the description stops short of the
    # stepper (as Reunion already does for the title underline), so its text doesn't run under it
    @{ file = 'ffec-mods-tab.js'; tag = 'stepdigits'; find = 'NULLNONE, 1, 1, 0, stepperSetup.mi);'; repl = 'NULLNONE, 1, it.choice.length > 10 ? 2 : 1 /*nyx:stepdigits*/, 0, stepperSetup.mi);' },
    @{ file = 'ffec-mods-tab.js'; tag = 'stepdesc'; find = 'if (ln && !it.radio) { var lr = rtOf(ln), om = lr.method("get_offsetMax").invoke(); om.field("x").value = om.field("x").value - (cap - swW); lr.method("set_offsetMax").invoke(om); }'; repl = 'if (ln && !it.radio) { var lr = rtOf(ln), om = lr.method("get_offsetMax").invoke(); om.field("x").value = om.field("x").value - (cap - swW); lr.method("set_offsetMax").invoke(om); } if (!it.radio) try { var kd = child(t, DESC); if (kd) { var kr = rtOf(kd), km = kr.method("get_offsetMax").invoke(); km.field("x").value = km.field("x").value - (cap - swW); kr.method("set_offsetMax").invoke(km); } } catch (e) { mlog("stepper desc " + it.key + ": " + e); } /*nyx:stepdesc*/' },
    @{ file = 'ffec-co-op.js'; tag = 'coophost-75'; find = 'const param = e.method("CreateSerializedParameter").invoke();'; repl = 'if (type === 75 && globalThis.__nyxCoop && globalThis.__nyxCoop.hostFight()) return; /*nyx:coophost-75*/ const param = e.method("CreateSerializedParameter").invoke();' }
)
$JsItems = B64 '__JS_ITEMS__'
$JsGroups = B64 '__JS_GROUPS__'
$script:quiet = $false
function Say([string]$s) {
    if (-not $script:quiet) { Write-Host $s }
    try {
        if (-not (Test-Path -LiteralPath $Home2)) { return }
        if ((Test-Path -LiteralPath $LogFile) -and (Get-Item -LiteralPath $LogFile).Length -gt 262144) { Move-Item -LiteralPath $LogFile -Destination "$LogFile.old" -Force }
        [IO.File]::AppendAllText($LogFile, (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + ' ' + $s + "`r`n", $Utf8)
    } catch { }
}

# ---- the game folders: found the same way Reunion's launcher finds its game folder (Get-GameDir) - the copy picked in
# "Play without Steam" (%LOCALAPPDATA%\FF7EC Reunion\steamfree.json "dir"), else Steam's own install (any Steam library).
# Every one of them that has Reunion's mods in it is patched.
function Get-SteamGameDir {
    $steam = $null
    foreach ($p in @((Join-Path ${env:ProgramFiles(x86)} 'Steam'), (Join-Path $env:ProgramFiles 'Steam'))) {
        if ($p -and (Test-Path -LiteralPath (Join-Path $p 'steam.exe'))) { $steam = $p; break }
    }
    if (-not $steam) { try { $steam = ((Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction Stop).SteamPath) -replace '/', '\' } catch { } }
    if (-not $steam) { return $null }
    $libs = @($steam)
    $vdf = Join-Path $steam 'steamapps\libraryfolders.vdf'
    if (Test-Path -LiteralPath $vdf) {
        foreach ($m in [regex]::Matches((Get-Content -LiteralPath $vdf -Raw), '"path"\s*"([^"]+)"')) { $libs += ($m.Groups[1].Value -replace '\\\\', '\') }
    }
    foreach ($lib in $libs) {
        $g = Join-Path $lib 'steamapps\common\FF7EC'
        if (Test-Path -LiteralPath (Join-Path $g 'FF7EC.exe')) { return $g }
    }
    return $null
}
function Get-SteamFreeDirs {
    # the launcher runs as the signed-in user; when this runs as a scheduled task or elevated it may be another profile, so
    # every user profile's steamfree.json is looked at
    $out = @()
    $files = @(Join-Path $env:LOCALAPPDATA 'FF7EC Reunion\steamfree.json')
    try { foreach ($u in @(Get-ChildItem -LiteralPath (Split-Path -Parent $env:USERPROFILE) -Directory -ErrorAction SilentlyContinue)) { $files += (Join-Path $u.FullName 'AppData\Local\FF7EC Reunion\steamfree.json') } } catch { }
    foreach ($f in ($files | Select-Object -Unique)) {
        try {
            if (-not (Test-Path -LiteralPath $f)) { continue }
            $d = [string](([IO.File]::ReadAllText($f)).TrimStart([char]0xFEFF) | ConvertFrom-Json).dir
            if ($d -and (Test-Path -LiteralPath (Join-Path $d 'FF7EC.exe'))) { $out += $d }
        } catch { }
    }
    return $out
}
function Get-GameDirs {
    if ($env:RDIP_TEST_GAMEDIR) { return @($env:RDIP_TEST_GAMEDIR) }      # testing only
    $all =@(Get-SteamFreeDirs) + @(Get-SteamGameDir) | Where-Object { $_ }
    $seen = @{}; $out = @()
    foreach ($d in $all) {
        $k = ([IO.Path]::GetFullPath($d)).TrimEnd('\').ToLowerInvariant()
        if ($seen[$k]) { continue }; $seen[$k] = 1
        $out += ([IO.Path]::GetFullPath($d)).TrimEnd('\')
    }
    return $out
}
function Test-HasReunionMods([string]$g) { return (Test-Path -LiteralPath (Join-Path $g 'ffec-mods\ffec-core.js')) }

# ---- file helpers
function Read-Text([string]$p) { return [IO.File]::ReadAllText($p) }
if (-not ('Rdip.Native' -as [type])) {
    Add-Type -Namespace Rdip -Name Native -MemberDefinition '[DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)] public static extern bool MoveFileEx(string from, string to, int flags);'
}
function Write-TextSafe([string]$p, [string]$s) {
    # via a temp file and one rename (MoveFileEx, replace existing): the file is never missing or half written, even for
    # a moment - the game reads ffec-features.json every second and the mod list / menu file at start (1.2; File.Replace
    # left a gap of a few ms with no file)
    $t = "$p.dip.tmp"
    [IO.File]::WriteAllText($t, $s, $Utf8)
    if (-not [Rdip.Native]::MoveFileEx($t, $p, 1 -bor 2)) {      # REPLACE_EXISTING | COPY_ALLOWED
        $e = [Runtime.InteropServices.Marshal]::GetLastWin32Error(); Remove-Item -LiteralPath $t -Force -ErrorAction SilentlyContinue
        throw "could not write $p (error $e)"
    }
}
function Remove-Blocks([string]$s) {      # our inserted blocks, between /*draw-intro-plus:x*/ and /*/draw-intro-plus:x*/
    return [regex]::Replace($s, '[ \t]*/\*draw-intro-plus:(\w+)\*/[\s\S]*?/\*/draw-intro-plus:\1\*/\r?\n?', '')
}
function Block([string]$name, [string]$js) {
    $js = $js.TrimEnd() -replace "^\s*/\*draw-intro-plus:$name\*/\s*", ''
    return "  /*draw-intro-plus:$name*/ $js /*/draw-intro-plus:$name*/`r`n"
}

# ---- the patch, one game folder. Returns a list of what it changed (empty = already patched).
function Patch-Game([string]$g) {
    $done = @(); $warn = @()
    $gm = Join-Path $g 'ffec-mods'
    if (-not (Test-HasReunionMods $g)) { return @{ done = $done; warn = @("no Reunion mods in $g (press Play in Reunion once first)") } }
    # 1. the mod files
    foreach ($m in $Mods) {
        $mp = Join-Path $gm $m.name
        if (-not (Test-Path -LiteralPath $mp) -or (Read-Text $mp) -ne $m.js) { Write-TextSafe $mp $m.js; $done += "added $($m.name)" }
    }
    # 2. the list Reunion's core loads
    $lt = Join-Path $gm 'ffec-mods.txt'
    if (Test-Path -LiteralPath $lt) {
        $lines = @((Read-Text $lt) -split "`r?`n" | Where-Object { $_.Trim() })
        $add = @($ModNames | Where-Object { $lines -notcontains $_ })
        if ($add.Count) { Write-TextSafe $lt ((($lines + $add) -join "`r`n") + "`r`n"); $done += 'listed in ffec-mods.txt' }
    } else { $warn += 'no ffec-mods.txt yet (Reunion writes it when you press Play)' }
    # 3. Reunion's Mods menu
    $tp = Join-Path $gm 'ffec-mods-tab.js'
    if (Test-Path -LiteralPath $tp) {
        $orig = Read-Text $tp; $s = Remove-Blocks $orig
        $a1 = $s.IndexOf('var ITEM = {};'); $okItems = $a1 -ge 0
        if ($okItems) { $s = $s.Insert($a1, (Block 'items' $JsItems) + '  ') }
        $a2 = $s.IndexOf('function inGroup('); $okGroups = $a2 -ge 0 -and $s.IndexOf('var GROUPS') -ge 0 -and $s.IndexOf('var GROUPS') -lt $a2
        if ($okGroups) { $s = $s.Insert($a2, (Block 'groups' $JsGroups) + '  ') }
        if (-not $okItems) { $warn += "Reunion's Mods menu changed shape (no 'var ITEM = {};') - its menu is left as is; the mods still run on their defaults (all on; draw intro: matching outfit + sword, Cloud)" }
        elseif (-not $okGroups) { $warn += "Reunion's Mods menu has no button groups any more - the rows are added but may not show" }
        if ($s -ne $orig) { Write-TextSafe $tp $s; $done += 'Mods menu rows' }
    } else { $warn += 'no ffec-mods-tab.js (Reunion''s Mods menu) - switches only in ffec-features.json' }
    # 4. edits of Reunion's own mod files
    foreach ($e in $Edits) {
        $ep = Join-Path $gm $e.file
        if (-not (Test-Path -LiteralPath $ep)) { continue }
        $t = Read-Text $ep
        if ($t.Contains($e.repl)) { continue }
        $i = $t.IndexOf($e.find)
        if ($i -lt 0 -or $t.IndexOf($e.find, $i + 1) -ge 0) { $warn += "$($e.file) changed shape - the $($e.tag) fix is not applied"; continue }
        Write-TextSafe $ep $t.Replace($e.find, $e.repl); $done += "$($e.tag) fix"
    }
    # 5. Reunion's own draw intro switches off, and its stamp sheet speed-up (its row is replaced)
    $fp = Join-Path $g 'ffec-features.json'
    if (Test-Path -LiteralPath $fp) {
        $f = Read-Text $fp
        $n = [regex]::Replace($f, '("(?:drawoutfit|drawmatch|drawcast|stampfast)"\s*:\s*)true', '${1}false')
        if ($n -ne $f) { Write-TextSafe $fp $n; $done += "Reunion's drawoutfit/drawmatch/drawcast/stampfast off" }
    }
    return @{ done = $done; warn = $warn }
}
function Unpatch-Game([string]$g) {
    $done = @(); $gm = Join-Path $g 'ffec-mods'
    foreach ($n in $ModNames) {
        $mp = Join-Path $gm $n
        if (Test-Path -LiteralPath $mp) { Remove-Item -LiteralPath $mp -Force; $done += "removed $n" }
    }
    $lt = Join-Path $gm 'ffec-mods.txt'
    if (Test-Path -LiteralPath $lt) {
        $lines = @((Read-Text $lt) -split "`r?`n" | Where-Object { $_.Trim() })
        if (@($lines | Where-Object { $ModNames -contains $_ }).Count) { Write-TextSafe $lt ((@($lines | Where-Object { $ModNames -notcontains $_ }) -join "`r`n") + "`r`n"); $done += 'unlisted' }
    }
    foreach ($e in $Edits) {
        $ep = Join-Path $gm $e.file
        if ((Test-Path -LiteralPath $ep) -and (Read-Text $ep).Contains($e.repl)) { Write-TextSafe $ep (Read-Text $ep).Replace($e.repl, $e.find); $done += "$($e.tag) fix taken out" }
    }
    $tp = Join-Path $gm 'ffec-mods-tab.js'
    if (Test-Path -LiteralPath $tp) { $o = Read-Text $tp; $s = Remove-Blocks $o; if ($s -ne $o) { Write-TextSafe $tp $s; $done += 'Mods menu back to Reunion''s' } }
    return $done
}
function Patch-All {
    $dirs = @(Get-GameDirs)
    if (-not $dirs.Count) { Say "  No FF7EC game folder found (Steam's install, or the copy picked in Reunion's Play without Steam)."; return $false }
    $any = $false
    foreach ($g in $dirs) {
        if (-not (Test-HasReunionMods $g)) { Say "  $g - no Reunion mods here yet (press Play in FF7EC Reunion once), skipped"; continue }
        try {
            $r = Patch-Game $g; $any = $true
            Say ("  $g - " + $(if ($r.done.Count) { $r.done -join ', ' } else { 'already patched' }))
            foreach ($w in $r.warn) { Say "    ! $w" }
        } catch { Say "  ! $g : $($_.Exception.Message)" }
    }
    return $any
}

# ---- background mode: re-applies the patch whenever Reunion rewrites the game's mod files
function Get-Signature([string]$g) {
    $parts = @()
    foreach ($n in (@('ffec-mods\ffec-mods.txt', 'ffec-mods\ffec-mods-tab.js', 'ffec-features.json', 'ffec-mods\ffec-core.js') + @($Edits | ForEach-Object { "ffec-mods\$($_.file)" }) + @($ModNames | ForEach-Object { "ffec-mods\$_" }))) {
        $p = Join-Path $g $n
        try { $i = [IO.FileInfo]$p; if ($i.Exists) { $parts += "$($i.LastWriteTimeUtc.Ticks):$($i.Length)" } else { $parts += '-' } } catch { $parts += '?' }
    }
    return ($parts -join '|')
}
function Start-Watch {
    $script:quiet = $true
    $mtx = New-Object System.Threading.Mutex($false, 'Global\ReunionNyxModsPatch')
    try { if (-not $mtx.WaitOne(0)) { return } } catch [System.Threading.AbandonedMutexException] { }
    Say "watcher $Version started (pid $PID)"
    $sig = @{}; $dirs = @(); $dirsAt = [datetime]::MinValue
    while ($true) {
        try {
            if (((Get-Date) - $dirsAt).TotalSeconds -ge 15) { $dirs = @(Get-GameDirs | Where-Object { Test-HasReunionMods $_ }); $dirsAt = Get-Date }
            foreach ($g in $dirs) {
                $s = Get-Signature $g
                if ($sig[$g] -eq $s) { continue }
                # 1.2: patched at once, no waiting for the files to settle - Reunion starts the game right after it writes the
                # list and the game reads it about a second later (1.1 waited ~0.8 s and lost that race). Mid-copy changes
                # just patch again on the next look.
                $r = $null
                for ($try = 0; $try -lt 5 -and -not $r; $try++) { try { $r = Patch-Game $g } catch { Start-Sleep -Milliseconds 30 } }
                if (-not $r) { continue }
                if ($r.done.Count) {
                    $run = $null; try { $run = @(Get-Process -Name 'FF7EC' -ErrorAction Stop | Sort-Object StartTime)[0] } catch { }
                    Say ("$g - re-applied: " + ($r.done -join ', ') + $(if ($run -and ((Get-Date) - $run.StartTime).TotalSeconds -gt 20) { ' (the game was already running - takes effect next start)' } else { '' }))
                }
                foreach ($w in $r.warn) { Say "$g - ! $w" }
                # the look BEFORE patching: anything written meanwhile (ours or Reunion's) shows as a change next time and
                # is checked again (1.1 took it after, so a list Reunion wrote during the patch went unnoticed)
                $sig[$g] = $s
            }
        } catch { Say "! watcher: $($_.Exception.Message)" }
        Start-Sleep -Milliseconds 50
    }
}

# ---- install / remove
function Test-Admin { return ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) }
function Remove-OldWatcher {     # the pre-2.0 "Reunion Draw Intro Patch" task: its watcher would put back only Draw Intro Plus
    try { Stop-ScheduledTask -TaskName $OldTaskName -ErrorAction SilentlyContinue } catch { }
    try { Unregister-ScheduledTask -TaskName $OldTaskName -Confirm:$false -ErrorAction SilentlyContinue } catch { }
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like '*ReunionDrawIntro*patcher.ps1*-Mode watch*' } | ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force } catch { } }
}
function Install-Watcher {
    Remove-OldWatcher
    New-Item -ItemType Directory -Force -Path $Home2 | Out-Null
    $dst = Join-Path $Home2 'patcher.ps1'
    [IO.File]::WriteAllText($dst, $global:RdipSelf, $Utf8)
    try { Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue } catch { }
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like '*ReunionNyxMods*patcher.ps1*-Mode watch*' } | ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force } catch { } }
    $arg = "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$dst`" -Mode watch"
    $act = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument $arg
    $trg = New-ScheduledTaskTrigger -AtLogOn -User ([Security.Principal.WindowsIdentity]::GetCurrent().Name)
    $set = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -StartWhenAvailable
    $pri = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Highest
    Register-ScheduledTask -TaskName $TaskName -Action $act -Trigger $trg -Settings $set -Principal $pri -Description 'Keeps Nyx''s mods (Draw Intro Plus, Stamp Sheet Skip, Party Copy / Paste, Home music) in FF7EC Reunion''s PC mods after Reunion rewrites them (Reunion Nyx Mods Patch).' -Force | Out-Null
    Start-ScheduledTask -TaskName $TaskName
}
function Remove-Watcher {
    try { Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue } catch { }
    try { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue } catch { }
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like '*ReunionNyxMods*patcher.ps1*-Mode watch*' } | ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force } catch { } }
    Remove-OldWatcher
}
function Show-Status {
    $t = $null; try { $t = Get-ScheduledTask -TaskName $TaskName -ErrorAction Stop } catch { }
    Write-Host ("  Background re-apply: " + $(if ($t) { "installed ($($t.State))" } else { 'not installed' }))
    foreach ($g in @(Get-GameDirs)) {
        $have = @($ModNames | Where-Object { Test-Path -LiteralPath (Join-Path $g "ffec-mods\$_") }); $tp = Join-Path $g 'ffec-mods\ffec-mods-tab.js'
        $st = if (-not (Test-HasReunionMods $g)) { 'no Reunion mods' } elseif ($have.Count -eq $ModNames.Count -and (Test-Path -LiteralPath $tp) -and (Read-Text $tp).Contains('/*draw-intro-plus:items*/')) { 'patched' } elseif ($have.Count) { "partly patched ($($have.Count) of $($ModNames.Count) mods)" } else { 'not patched' }
        Write-Host "  $g : $st"
    }
}

# ---- 1.5: start the game straight from its folder (FF7EC.exe), after making sure the patch is in. This skips Reunion's
# Play button, which rewrites the mod folder just before the game starts; the mod loader Reunion put in the game folder
# (version.dll) still loads every mod. Connect with the FF7EC Reunion launcher at least once first (it sets up the
# server connection); Reunion's own mod updates reach the game the next time Play is used.
function Start-TheGame {
    $run = $null; try { $run = @(Get-Process -Name 'FF7EC' -ErrorAction Stop)[0] } catch { }
    if ($run) { Say '  The game is already running - not starting another. Close it first to start it from here.'; return }
    $g = @(Get-GameDirs | Where-Object { Test-Path -LiteralPath (Join-Path $_ 'FF7EC.exe') })[0]
    if (-not $g) { Say '  ! No FF7EC game folder found - start the game from FF7EC Reunion.'; return }
    if (-not (Test-Path -LiteralPath (Join-Path $g 'version.dll'))) { Say "  ! $g has no Reunion mod loader (version.dll): press Play in FF7EC Reunion once first."; return }
    if (Test-HasReunionMods $g) { try { $r = Patch-Game $g; if ($r.done.Count) { Say ("  Patched first: " + ($r.done -join ', ')) } } catch { Say "  ! patch before start: $($_.Exception.Message)" } }
    try {
        Start-Process -FilePath (Join-Path $g 'FF7EC.exe') -WorkingDirectory $g
        Say "  Starting the game: $g\FF7EC.exe"
    } catch { Say "  ! Could not start the game: $($_.Exception.Message)" }
}

if ($Mode -eq 'watch') { Start-Watch; return }
if (-not $global:RdipSelf) { $global:RdipSelf = [IO.File]::ReadAllText($PSCommandPath) }   # the .bat sets it to the script part of itself
Write-Host ''
Write-Host "  Reunion Nyx Mods Patch $Version"
Write-Host '  Nyx''s mods in FF7EC Reunion (PC), with their switches in Reunion''s in-game Mods menu:'
Write-Host '   - Draw Intro Plus (Draws): matching or random outfit + sword, the swordsman (Cloud, Zack, young'
Write-Host '     Sephiroth, Sephiroth, Angeal, Glenn, Matt) and the giant variants, in place of Reunion''s draw intro rows'
Write-Host '   - Draw Intro Plus Outfit + Sword: Matched, Random or Default (each swordsman''s default outfit and sword)'
Write-Host '   - Character swap speed x1-x5 (Battle > Battle Speed): solo fights, the next character acts sooner'
Write-Host '   - Skip to the final stamp (Draws): click while the stamp sheet plays, in place of Reunion''s Faster stamp sheet'
Write-Host '   - Party Copy / Paste with Reunion team codes, and the Home music box (Menus > Menu Behaviour)'
Write-Host '   - Fixes to Reunion''s own mods: the ATB gauge shows all bars (up to 14; Reunion stops at 10); co-op with this PC as host gives the guests their own characters and everyone''s damage'
Write-Host ''
Show-Status
Write-Host ''
if (-not $Mode) {
    Write-Host '  1  Install + play - patch, keep it patched (re-applies after every Reunion update / Play), start the game'
    Write-Host '  2  Play           - make sure the patch is in and start the game'
    Write-Host '  3  Patch once     - patch now only (undone the next time you press Play in Reunion)'
    Write-Host '  4  Remove         - take the patch out and stop re-applying it'
    Write-Host '  5  Quit'
    $c = [string](Read-Host '  Choose')
    $Mode = @{ '1' = 'install'; '2' = 'play'; '3' = 'once'; '4' = 'remove' }[$c.Trim()]
    if (-not $Mode) { return }
}
if (-not (Test-Admin)) { Write-Host '  ! Needs to run as administrator (the game folder and the background task). Run the .bat again and allow it.'; return }
New-Item -ItemType Directory -Force -Path $Home2 | Out-Null
switch ($Mode) {
    'install' {
        Say "install $Version"
        [void](Patch-All)
        Install-Watcher
        Say '  Background re-apply installed (Task Scheduler: "Reunion Nyx Mods Patch", starts at sign-in; the old "Reunion Draw Intro Patch" task is removed).'
        Start-TheGame
        Write-Host ''
        Write-Host '  Done. Next time, start the game with this file (2 Play) or from FF7EC Reunion as usual;'
        Write-Host '  the switches are in the in-game Menu > Mods > Draws and > Menus.'
    }
    'play' { Say "play $Version"; Start-TheGame }
    'once' { Say "patch once $Version"; [void](Patch-All); Write-Host ''; Write-Host '  Done (until the next time Reunion rewrites its mod files).' }
    'remove' {
        Say "remove $Version"
        Remove-Watcher
        foreach ($g in @(Get-GameDirs)) { $d = Unpatch-Game $g; Say ("  $g - " + $(if ($d.Count) { $d -join ', ' } else { 'nothing to remove' })) }
        Write-Host ''
        Write-Host '  Removed. Reunion''s own draw intro switches and Faster stamp sheet stay off; turn them on in the Reunion launcher if you want them back.'
    }
}
