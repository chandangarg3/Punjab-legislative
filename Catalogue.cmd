@echo off
setlocal DisableDelayedExpansion
title Punjab Legislative - Check Assembly catalogue
set "PL_LIST=%~dp0lookup.csv"
if not "%~1"=="" set "PL_LIST=%~f1"
set "PL_ROOT=%USERPROFILE%\Punjab Legislative"
set "PL_TOOL=%~dp0Download.cmd"
if not exist "%PL_LIST%" (
    echo   Drag the lookup.csv from Inventory onto Catalogue.cmd, or put it next to this file.
    pause
    exit /b 1
)
echo   PUNJAB LEGISLATIVE    /    Catalogue only
echo   Review the IDs and dates below. One metadata request per ID.
type "%PL_LIST%"
echo.
choice /C YN /N /M "  Check these entries on punjabassembly.gov.in? [Y/N] "
if errorlevel 2 exit /b 0
if errorlevel 1 goto run
exit /b 1
:run
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command ^
  "$ErrorActionPreference = 'Stop'; $client = $null; $lock = $null;" ^
  "$base = 'https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/getbook/';" ^
  "$root = $env:PL_ROOT; $culture = [cultureinfo]::InvariantCulture;" ^
  "try {" ^
  "  $jobs = @(Import-Csv -LiteralPath $env:PL_LIST); $seen = @{};" ^
  "  if (!$jobs.Count -or !(Test-Path -LiteralPath $env:PL_TOOL -PathType Leaf)) { throw 'Check the list and keep Download.cmd next to Catalogue.cmd.' };" ^
  "  foreach ($r in $jobs) {" ^
  "    if ($r.ID -cnotmatch '^[1-9][0-9]{0,8}$' -or $seen.ContainsKey($r.ID) -or $r.Assembly -cnotmatch '^([1-9][0-9]?)?$' -or $r.Pages -cnotmatch '^([1-9][0-9]{0,4})?$') { throw 'Invalid or repeated record. Export a new list.' };" ^
  "    $seen[$r.ID] = $true; [void][datetime]::ParseExact($r.Date,'yyyy-MM-dd',$culture);" ^
  "  };" ^
  "  [void][IO.Directory]::CreateDirectory($root);" ^
  "  $lock = [IO.File]::Open((Join-Path $root '.lock'),'OpenOrCreate','ReadWrite','None');" ^
  "  $folder = Join-Path $root ('Lists/Batch-' + [datetime]::Now.ToString('yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,6));" ^
  "  [void][IO.Directory]::CreateDirectory($folder); $out = Join-Path $folder 'records.csv';" ^
  "  Add-Type -AssemblyName System.Net.Http;" ^
  "  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12;" ^
  "  $handler = New-Object System.Net.Http.HttpClientHandler; $handler.AllowAutoRedirect = $false; $handler.UseCookies = $false;" ^
  "  $client = [Net.Http.HttpClient]::new($handler); $client.Timeout = [timespan]::FromSeconds(45); $client.MaxResponseContentBufferSize = 1MB;" ^
  "  $done = 0; Write-Host ('  Saving checked rows in ' + $folder);" ^
  "  foreach ($r in $jobs) {" ^
  "    $id = $r.ID; $date = [datetime]::ParseExact($r.Date,'yyyy-MM-dd',$culture);" ^
  "    if ($done) { Start-Sleep -Seconds 3; }; Write-Host ('  Checking ' + $id + '   ' + $r.Date);" ^
  "    $url = $base + $id; $res = $client.GetAsync($url).GetAwaiter().GetResult();" ^
  "    try {" ^
  "      if ([int]$res.StatusCode -ne 200) { throw ('HTTP ' + [int]$res.StatusCode + ' for ' + $url) };" ^
  "      $bytes = $res.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult();" ^
  "    } finally { $res.Dispose() };" ^
  "    $b = [Text.Encoding]::UTF8.GetString($bytes).TrimStart([char]65279) | ConvertFrom-Json;" ^
  "    if ([string]$b.id -ne $id -or $b.title.Trim() -ne $date.ToString('dd MMMM, yyyy',$culture) -or $b.bookDate -ne $date.ToString('dd-MM-yyyy',$culture) -or [string]$b.year -ne [string]$date.Year) { throw 'Check document ID and catalogue dates.' };" ^
  "    if ($b.assemblyName -notmatch '^([1-9][0-9]?)(st|nd|rd|th) Punjab Legislative Assembly$') { throw 'Unknown Assembly.' };" ^
  "    $term = $Matches[1]; $numbers = @{};" ^
  "    foreach ($v in ([string]$b.bookpages).Split(',')) { $n = $v.Trim(); if ($n -cnotmatch '^[1-9][0-9]*$' -or $numbers.ContainsKey($n)) { throw 'Check the full catalogue page list.' }; $numbers[$n] = $true };" ^
  "    $count = $numbers.Count;" ^
  "    if (!$count -or $count -gt 99999 -or ($r.Assembly -and $r.Assembly -ne $term) -or ($r.Pages -and [int]$r.Pages -ne $count)) { throw 'Catalogue differs from supplied Assembly or page count.' };" ^
  "    [pscustomobject][ordered]@{ID=$id;Date=$r.Date;Assembly=$term;Pages=$count} | Export-Csv -LiteralPath $out -NoTypeInformation -Encoding UTF8 -Append;" ^
  "    $done++;" ^
  "  };" ^
  "  Copy-Item -LiteralPath $env:PL_TOOL -Destination $folder; Write-Host ('  Checked ' + $done + ' entries. Review records.csv before running Download.cmd.');" ^
  "} catch { Write-Host ('  Stopped: ' + $_.Exception.Message) -ForegroundColor Yellow; exit 1 } finally { if ($client) { $client.Dispose() }; if ($lock) { $lock.Dispose() } }"
if errorlevel 1 (
    echo   No automatic retries. Any rows already checked are saved under Lists.
    pause
    exit /b 1
)
start "" "%SystemRoot%\explorer.exe" "%PL_ROOT%\Lists"
pause
