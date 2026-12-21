@echo off
setlocal DisableDelayedExpansion
title Punjab Legislative - Save Assembly reports
echo.
echo   PUNJAB LEGISLATIVE    /    Local archive
echo   Source: punjabassembly.gov.in
echo.
if not exist "%~dp0records.csv" (
    echo   Extract the entire ZIP first. Keep records.csv next to Download.cmd.
    pause
    exit /b 1
)
set "PL_LIST=%~dp0records.csv"
set "PL_ROOT=%USERPROFILE%\Punjab Legislative"
echo   The only requests are for the entries below.
type "%PL_LIST%"
echo.
choice /C YN /N /M "  Download these permitted records? [Y/N] "
if errorlevel 2 exit /b 0
if errorlevel 1 goto run
exit /b 1
:run
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "$root = $env:PL_ROOT; $base = 'https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/';" ^
  "$log = Join-Path $root 'register.csv'; $stage = $null; $client = $null; $lock = $null;" ^
  "function GetBytes($url, $max) {" ^
  "  $res = $client.GetAsync($url).GetAwaiter().GetResult();" ^
  "  try {" ^
  "    if ([int]$res.StatusCode -ne 200) { throw ('HTTP ' + [int]$res.StatusCode + ' for ' + $url) };" ^
  "    $bytes = $res.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult();" ^
  "    if (!$bytes.Length -or $bytes.Length -gt $max) { throw 'Unexpected download size.' };" ^
  "    return ,$bytes;" ^
  "  } finally { $res.Dispose() };" ^
  "};" ^
  "function Digest($path) {" ^
  "  $sha = [Security.Cryptography.SHA256]::Create(); $stream = [IO.File]::OpenRead($path);" ^
  "  try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') } finally { $stream.Dispose(); $sha.Dispose() };" ^
  "};" ^
  "function AwaitResult($op, $type) {" ^
  "  $method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1;" ^
  "  $task = $method.MakeGenericMethod($type).Invoke($null,@($op)); return $task.GetAwaiter().GetResult();" ^
  "};" ^
  "function PageCount($path) {" ^
  "  Add-Type -AssemblyName System.Runtime.WindowsRuntime;" ^
  "  $fileType = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime];" ^
  "  $pdfType = [Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime];" ^
  "  $file = AwaitResult ($fileType::GetFileFromPathAsync($path)) $fileType;" ^
  "  $doc = AwaitResult ($pdfType::LoadFromFileAsync($file)) $pdfType;" ^
  "  return $doc.PageCount;" ^
  "};" ^
  "try {" ^
  "  $jobs = @(Import-Csv -LiteralPath $env:PL_LIST); $seen = @{};" ^
  "  if (!$jobs.Count) { throw 'No records selected.' };" ^
  "  foreach ($r in $jobs) {" ^
  "    if ($r.ID -cnotmatch '^[1-9][0-9]{0,8}$' -or $r.Assembly -cnotmatch '^[1-9][0-9]?$' -or $r.Pages -cnotmatch '^[1-9][0-9]{0,4}$' -or $seen.ContainsKey($r.ID)) { throw 'Check the record list for missing, invalid or repeated fields.' };" ^
  "    $seen[$r.ID] = $true; [void][datetime]::ParseExact($r.Date,'yyyy-MM-dd',[cultureinfo]::InvariantCulture);" ^
  "  };" ^
  "  [void][IO.Directory]::CreateDirectory($root);" ^
  "  $lock = [IO.File]::Open((Join-Path $root '.lock'),'OpenOrCreate','ReadWrite','None');" ^
  "  Add-Type -AssemblyName System.Net.Http;" ^
  "  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12;" ^
  "  $handler = New-Object System.Net.Http.HttpClientHandler; $handler.AllowAutoRedirect = $false; $handler.UseCookies = $false;" ^
  "  $client = [Net.Http.HttpClient]::new($handler); $client.Timeout = [timespan]::FromMinutes(3); $client.MaxResponseContentBufferSize = 128MB;" ^
  "  foreach ($r in $jobs) {" ^
  "    $id = $r.ID; $date = [datetime]::ParseExact($r.Date,'yyyy-MM-dd',[cultureinfo]::InvariantCulture);" ^
  "    $parent = Join-Path $root ('Assembly ' + $r.Assembly + '/' + $date.Year);" ^
  "    $dir = Join-Path $parent $id; $name = $id + '.pdf'; $url = $base + 'pdf/' + $name;" ^
  "    $old = @(); if (Test-Path -LiteralPath $log) { $old = @(Import-Csv -LiteralPath $log) };" ^
  "    $prior = @($old | Where-Object ID -eq $id);" ^
  "    Write-Host ('  ' + $r.Date + '   Document ' + $id);" ^
  "    if (Test-Path -LiteralPath $dir) {" ^
  "      $entry = Import-Csv -LiteralPath (Join-Path $dir 'receipt.csv');" ^
  "      $hash = Digest (Join-Path $dir $name);" ^
  "      if ($hash -ne $entry.SHA256 -or $entry.ID -ne $id -or $entry.Date -ne $r.Date -or $entry.Pages -ne $r.Pages -or $entry.Assembly -ne $r.Assembly -or $entry.Source -ne $url) { throw 'Saved file or details changed. Check the folder before retrying.' };" ^
  "      Write-Host '  Already saved. Checksum matched. No request sent.';" ^
  "    } else {" ^
  "      if ($prior.Count) { throw 'Previously registered. Check the earlier copy and register first.' };" ^
  "      if ($sent) { Start-Sleep -Seconds 3 }; $sent = $true; Write-Host '  Checking the Assembly catalogue...';" ^
  "      $meta = GetBytes ($base + 'getbook/' + $id) 1MB;" ^
  "      $book = [Text.Encoding]::UTF8.GetString($meta).TrimStart([char]65279) | ConvertFrom-Json;" ^
  "      $title = $date.ToString('dd MMMM, yyyy',[cultureinfo]::InvariantCulture);" ^
  "      if ([string]$book.id -ne $id -or $book.title.Trim() -ne $title -or $book.assemblyName -notmatch ('^' + $r.Assembly + '(st|nd|rd|th) Punjab Legislative Assembly$')) { throw 'Catalogue mismatch. Check the date, assembly and ID.' };" ^
  "      Start-Sleep -Seconds 2; Write-Host '  Downloading PDF...';" ^
  "      $pdf = GetBytes $url 128MB; $ascii = [Text.Encoding]::ASCII;" ^
  "      if ($pdf.Length -lt 128 -or !$ascii.GetString($pdf,0,5).Equals('%%PDF-') -or $ascii.GetString($pdf,$pdf.Length-128,128) -notmatch '%%%%EOF\s*\z') { throw 'Incomplete PDF or unexpected response.' };" ^
  "      [void][IO.Directory]::CreateDirectory($parent);" ^
  "      $stage = Join-Path $parent ('.partial-' + [guid]::NewGuid()); [void][IO.Directory]::CreateDirectory($stage);" ^
  "      $path = Join-Path $stage $name; [IO.File]::WriteAllBytes($path,$pdf);" ^
  "      [IO.File]::WriteAllBytes((Join-Path $stage 'source.json'),$meta);" ^
  "      $pages = PageCount $path; [GC]::Collect(); [GC]::WaitForPendingFinalizers(); if ($pages -ne [int]$r.Pages) { throw ('Unexpected page count: ' + $pages) };" ^
  "      $hash = Digest $path;" ^
  "      if ($old.SHA256 -contains $hash) { throw 'Identical PDF already registered. Check the catalogue.' };" ^
  "      $entry = [pscustomobject][ordered]@{ID=$id;Date=$r.Date;Assembly=$r.Assembly;Pages=$pages;Bytes=$pdf.Length;SHA256=$hash;RetrievedUTC=[datetime]::UtcNow.ToString('o');Source=$url};" ^
  "      $entry | Export-Csv -LiteralPath (Join-Path $stage 'receipt.csv') -Encoding UTF8 -NoTypeInformation;" ^
  "      [IO.Directory]::Move($stage,$dir); $stage = $null;" ^
  "      Write-Host ('  Saved ' + $pages + ' pages to ' + $dir) -ForegroundColor Green;" ^
  "    };" ^
  "    if (!$prior.Count) { $entry | Export-Csv -LiteralPath $log -NoTypeInformation -Append -Encoding UTF8 } elseif ($prior[0].SHA256 -ne $hash) { throw 'Register mismatch.' };" ^
  "  };" ^
  "} catch { Write-Host ('  Stopped: ' + $_.Exception.Message) -ForegroundColor Yellow; exit 1 } finally {" ^
  "  if ($client) { $client.Dispose() }; if ($lock) { $lock.Dispose() };" ^
  "  if ($stage -and [IO.Directory]::Exists($stage)) { [IO.Directory]::Delete($stage,$true) };" ^
  "}"
if errorlevel 1 (
    echo   No automatic retries. Close register.csv if open and check the message above.
    pause
    exit /b 1
)
echo   Done. Opening your local archive.
start "" "%SystemRoot%\explorer.exe" "%PL_ROOT%"
pause
