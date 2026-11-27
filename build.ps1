# Builds dist\Reunion Nyx Mods Patch.bat (one self-contained file to hand out) from src\.
param([string]$Version = '1.0')
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $here 'src'
function B64File([string]$p, [hashtable]$repl = @{}) {
    $s = [IO.File]::ReadAllText($p)
    foreach ($k in $repl.Keys) { $s = $s.Replace($k, $repl[$k]) }
    return [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($s))
}
$data = ([IO.File]::ReadAllText((Join-Path $src 'drawdata.json'))).Trim()
$mod = B64File (Join-Path $src 'ffec-draw-intro-plus.tpl.js') @{ '__DRAWDATA__' = $data }
$ps = [IO.File]::ReadAllText((Join-Path $src 'patcher.ps1'))
$party = B64File (Join-Path $src 'ffec-party-share.js'); $music = B64File (Join-Path $src 'ffec-home-music.js')
$ps = $ps.Replace('__VERSION__', $Version).Replace('__JS_MOD__', $mod).Replace('__JS_PARTYSHARE__', $party).Replace('__JS_HOMEMUSIC__', $music).Replace('__JS_COOPHOST__', (B64File (Join-Path $src 'ffec-coop-host-fix.js'))).Replace('__JS_STAMPSHEET__', (B64File (Join-Path $src 'ffec-stamp-sheet.js'))).Replace('__JS_SWAPSPEED__', (B64File (Join-Path $src 'ffec-swap-speed.js'))).Replace('__JS_ITEMS__', (B64File (Join-Path $src 'tab-items.js'))).Replace('__JS_GROUPS__', (B64File (Join-Path $src 'tab-groups.js')))
$bat = @'
@echo off
setlocal
title Reunion Nyx Mods Patch
set "RDIP_BAT=%~f0"
set "RDIP_MODE=%~1"
net session >nul 2>&1
if errorlevel 1 (
  echo Asking for administrator rights...
  powershell -NoProfile -Command "if ($env:RDIP_MODE) { Start-Process -FilePath $env:RDIP_BAT -ArgumentList $env:RDIP_MODE -Verb RunAs } else { Start-Process -FilePath $env:RDIP_BAT -Verb RunAs }"
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:RDIP_BAT); $m='<#'+'PS#>'; $global:RdipSelf=$t.Substring($t.IndexOf($m)+$m.Length); & ([ScriptBlock]::Create($global:RdipSelf)) -Mode $env:RDIP_MODE"
if /i "%RDIP_MODE%"=="play" (timeout /t 4 >nul & exit /b)
echo.
pause
exit /b
'@
$out = ($bat -replace "`r?`n", "`r`n") + "`r`n<#PS#>`r`n" + ($ps -replace "`r?`n", "`r`n")
$dist = Join-Path $here 'dist'; New-Item -ItemType Directory -Force -Path $dist | Out-Null
$dst = Join-Path $dist 'Reunion Nyx Mods Patch.bat'
[IO.File]::WriteAllText($dst, $out, (New-Object System.Text.UTF8Encoding($false)))
# the mod file on its own too, for reading / testing
foreach ($x in @(@('ffec-draw-intro-plus.js', $mod), @('ffec-party-share.js', $party), @('ffec-home-music.js', $music), @('ffec-stamp-sheet.js', (B64File (Join-Path $src 'ffec-stamp-sheet.js'))), @('ffec-swap-speed.js', (B64File (Join-Path $src 'ffec-swap-speed.js'))))) {
    [IO.File]::WriteAllText((Join-Path $dist $x[0]), [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($x[1])), (New-Object System.Text.UTF8Encoding($false)))
}
"built $dst ($((Get-Item $dst).Length) bytes)"
