# Startet die SongSetCentral-Zentrale unter Windows oder spielt eine Sicherung zurück.
# Starts the SongSetCentral server on Windows or restores a backup. It speaks
# German or English, by the language of the system (SSC_LANG=de|en).
#   zentrale.ps1                  starten
#   zentrale.ps1 restore [Name]   Sicherung zurückspielen, während sie nicht läuft
#   zentrale.ps1 backup [Name]    jetzt sichern (und jeder andere Befehl der Zentrale)
$ErrorActionPreference = "Stop"
$language = if ($env:SSC_LANG) { $env:SSC_LANG } else { (Get-UICulture).Name }
$german = $language -like "de*"
function T([string]$de, [string]$en) { if ($german) { $de } else { $en } }
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$data = if ($env:SSC_HOME) { $env:SSC_HOME } else { Join-Path $env:LOCALAPPDATA "SongSetCentral-Zentrale" }
$pbData = Join-Path $data "pb_data"
$port = if ($env:SSC_PORT) { $env:SSC_PORT } else { "8090" }
$program = Join-Path $here "pocketbase.exe"
if (-not (Test-Path $program)) { $program = Join-Path $here "pocketbase" }
New-Item -ItemType Directory -Force $pbData | Out-Null
$env:SSC_KEY_DIR = (Join-Path $data "keys") -replace "\\", "/"
if (-not $env:SSC_TRUSTED_PROXY_HEADER) { $env:SSC_TRUSTED_PROXY_HEADER = "none" }

# Eigene Einstellungen (freiwillig), eine je Zeile: SSC_SMTP_HOST=mail.example.org
$settings = Join-Path $data "settings.env"
if (Test-Path $settings) {
  foreach ($line in Get-Content $settings) {
    if ($line -match '^\s*(SSC_[A-Z_]+)\s*=\s*"?(.*?)"?\s*$') {
      [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2])
    }
  }
}

function Test-Running {
  try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "http://127.0.0.1:$port/api/health" | Out-Null; $true } catch { $false }
}

$flags = @("--dev=false", "--dir=$pbData", "--hooksDir=$(Join-Path $here 'pb_hooks')", "--migrationsDir=$(Join-Path $here 'pb_migrations')")

if ($args.Count -gt 0 -and $args[0] -eq "restore") {
  if (Test-Running) { Write-Host (T "Beende zuerst die Zentrale (ihr Fenster schließen)." "Stop the server first (close its window)."); exit 1 }
  $backups = Join-Path $pbData "backups"
  $list = @(Get-ChildItem $backups -Filter *.zip -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending)
  if ($list.Count -eq 0) { Write-Host (T "In $backups liegt keine Sicherung." "There is no backup in $backups."); exit 1 }
  if ($args.Count -gt 1) {
    $wanted = ([string]$args[1]) -replace '\.zip$', ''
    $file = $list | Where-Object { $_.BaseName -eq $wanted } | Select-Object -First 1
  } else {
    for ($i = 0; $i -lt $list.Count; $i++) { Write-Host ((T "{0,3}  {1:dd.MM.yyyy HH:mm}  {2}" "{0,3}  {1:yyyy-MM-dd HH:mm}  {2}") -f ($i + 1), $list[$i].LastWriteTime, $list[$i].Name) }
    $choice = 0
    if ([int]::TryParse((Read-Host (T "Nummer der Sicherung" "Number of the backup")), [ref]$choice) -and $choice -ge 1 -and $choice -le $list.Count) { $file = $list[$choice - 1] }
  }
  if (-not $file) { Write-Host (T "Diese Sicherung gibt es nicht." "There is no such backup."); exit 1 }
  # Erst auspacken, dann tauschen: Bei einem Fehler bleiben die alten Daten.
  $new = Join-Path $data "restore-new"
  $old = Join-Path $data ("before-restore-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
  if (Test-Path $new) { Remove-Item -Recurse -Force $new }
  Expand-Archive -Path $file.FullName -DestinationPath $new
  if (-not (Test-Path (Join-Path $new "data.db"))) { Write-Host (T "Diese Datei ist keine Sicherung der Zentrale." "This file is not a backup of the server."); exit 1 }
  New-Item -ItemType Directory $old | Out-Null
  Get-ChildItem $pbData -Force | Where-Object { $_.Name -ne "backups" } | Move-Item -Destination $old
  Get-ChildItem $new -Force | Move-Item -Destination $pbData
  Remove-Item -Recurse -Force $new
  Write-Host (T "Zurückgespielt: $($file.Name). Der Stand davor liegt in $old." "Restored: $($file.Name). The state before it is in $old.")
  exit 0
}

if ($args.Count -gt 0) {
  & $program @args @flags
  exit $LASTEXITCODE
}

if (Test-Running) { Write-Host (T "Die Zentrale läuft schon (oder Port $port ist belegt)." "The server is running already (or port $port is taken)."); exit 1 }

# Die Adresse, unter der andere Geräte im selben Netz diesen Computer erreichen.
$ip = "127.0.0.1"
try {
  $found = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1
  if ($found) { $ip = @($found.IPv4Address)[0].IPAddress }
} catch { }
$address = "http://${ip}:$port"

$version = Get-Content (Join-Path $here "VERSION")
Write-Host (T "SongSetCentral-Zentrale ${version}: $address" "SongSetCentral server ${version}: $address")
Write-Host (T "Daten und Sicherungen: $data" "Data and backups: $data")
Write-Host (T "Beenden: dieses Fenster schließen. Fragt Windows nach der Firewall, erlaube private Netzwerke." "To stop it: close this window. If Windows asks about the firewall, allow private networks.")
$opener = Start-Job -ArgumentList $port, $address -ScriptBlock {
  param($port, $address)
  for ($i = 0; $i -lt 120; $i++) {
    try {
      Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "http://127.0.0.1:$port/api/health" | Out-Null
      Start-Process "$address/setup"
      return
    } catch { Start-Sleep -Milliseconds 500 }
  }
}
& $program serve "--http=0.0.0.0:$port" "--hooksWatch=false" "--automigrate=false" "--publicDir=$(Join-Path $here 'pb_public')" @flags
