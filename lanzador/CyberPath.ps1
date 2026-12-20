<#
  Lanzador de CyberPath para Windows.
  Abre la plataforma como una aplicación: arranca Docker Desktop, el agente de laboratorios y la web local,
  y abre CyberPath en su propia ventana.

  Uso:  CyberPath.ps1            (iniciar y abrir)
        CyberPath.ps1 -Detener   (cerrar la web, el agente y los laboratorios en marcha)
#>
param([switch]$Detener)

$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = 'CyberPath'
$raiz = Split-Path -Parent $PSScriptRoot
$datos = Join-Path $env:USERPROFILE '.cyberpath'
$logs = Join-Path $datos 'logs'
New-Item -ItemType Directory -Force $logs | Out-Null
$archivoPids = Join-Path $datos 'procesos.txt'
$puertoWeb = 4321
$puertoAgente = 7777
$url = "http://localhost:$puertoWeb/"  # el agente acepta este origen por defecto

function Escribir([string]$texto, [string]$color = 'Gray') { Write-Host "  $texto" -ForegroundColor $color }

function Test-Puerto([int]$puerto) {
  $cliente = New-Object Net.Sockets.TcpClient
  try { $cliente.ConnectAsync('127.0.0.1', $puerto).Wait(400) -and $cliente.Connected } catch { $false } finally { $cliente.Dispose() }
}

function Test-Docker {
  $prev = $ErrorActionPreference; $ErrorActionPreference = 'SilentlyContinue'
  docker info --format '{{.ServerVersion}}' *> $null
  $ok = ($LASTEXITCODE -eq 0); $ErrorActionPreference = $prev; $ok
}

function Iniciar-Oculto([string]$exe, [string[]]$argumentos, [string]$carpeta, [string]$nombre) {
  $p = Start-Process -FilePath $exe -ArgumentList $argumentos -WorkingDirectory $carpeta -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $logs "$nombre.log") -RedirectStandardError (Join-Path $logs "$nombre-error.log")
  Add-Content -Path $archivoPids -Value $p.Id
}

function Abrir-App {
  $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  $chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  $navegador = if ($edge) { $edge } else { $chrome }
  # --app abre una ventana propia, sin pestañas ni barra de direcciones.
  if ($navegador) { Start-Process $navegador "--app=$url" } else { Start-Process $url }
}

# ---------------------------------------------------------------- Detener
if ($Detener) {
  Write-Host ''; Escribir 'Cerrando CyberPath...' 'Cyan'
  if (Test-Path $archivoPids) {
    foreach ($id in Get-Content $archivoPids) {
      if ($id) { & taskkill.exe /PID $id /T /F 2>$null | Out-Null }
    }
    Remove-Item $archivoPids -Force
  }
  if (Test-Docker) {
    $proyectos = docker compose ls -a --format json 2>$null | ConvertFrom-Json | Where-Object { $_.Name -like 'cyberpath-*' }
    foreach ($p in $proyectos) {
      Escribir "Deteniendo laboratorio $($p.Name -replace '^cyberpath-','')"
      docker compose -p $p.Name down --remove-orphans 2>$null | Out-Null
    }
  }
  Escribir 'Listo. CyberPath está cerrado.' 'Green'
  Start-Sleep -Seconds 2
  exit 0
}

# ---------------------------------------------------------------- Iniciar
Write-Host ''
Write-Host '  CyberPath Academy' -ForegroundColor Cyan
Write-Host '  ─────────────────────────────────────' -ForegroundColor DarkGray

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Escribir 'Falta Node.js. Instálalo desde https://nodejs.org (versión 24 o superior) y vuelve a abrir CyberPath.' 'Red'
  Read-Host '  Pulsa Enter para salir'; exit 1
}

# 1. Docker (necesario solo para los laboratorios)
if (Test-Docker) {
  Escribir 'Docker ............ en marcha' 'Green'
} else {
  $docker = @("$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe", "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($docker) {
    Escribir 'Docker ............ arrancando (hasta 3 minutos)' 'Yellow'
    if (-not (Get-Process 'Docker Desktop' -ErrorAction SilentlyContinue)) { Start-Process $docker }
    $limite = (Get-Date).AddMinutes(3)
    while (-not (Test-Docker) -and (Get-Date) -lt $limite) { Start-Sleep -Seconds 3 }
  }
  if (Test-Docker) { Escribir 'Docker ............ en marcha' 'Green' }
  else { Escribir 'Docker ............ no disponible: la web funciona, pero los laboratorios no' 'Yellow' }
}

# 2. Dependencias (solo la primera vez)
if (-not (Test-Path (Join-Path $raiz 'node_modules'))) {
  Escribir 'Instalando dependencias (solo la primera vez)...' 'Yellow'
  Push-Location $raiz; npm ci --no-audit --no-fund | Out-Null; Pop-Location
}

# 3. Agente de laboratorios
if (Test-Puerto $puertoAgente) {
  Escribir 'Agente ............ en marcha' 'Green'
} else {
  Iniciar-Oculto 'node' @('src/main.ts') (Join-Path $raiz 'apps\lab-agent') 'agente'
  $limite = (Get-Date).AddSeconds(20)
  while (-not (Test-Puerto $puertoAgente) -and (Get-Date) -lt $limite) { Start-Sleep -Milliseconds 500 }
  if (Test-Puerto $puertoAgente) { Escribir 'Agente ............ en marcha' 'Green' }
  else { Escribir "Agente ............ no arrancó (ver $logs\agente-error.log)" 'Red' }
}

# 4. Web: se recompila solo si el proyecto cambió desde la última compilación
$web = Join-Path $raiz 'apps\web'
if (Test-Puerto $puertoWeb) {
  Escribir 'Web ............... en marcha' 'Green'
} else {
  Push-Location $raiz
  $version = (git rev-parse HEAD 2>$null) + (git status --porcelain 2>$null | Out-String)
  Pop-Location
  $sello = Join-Path $datos 'compilacion.txt'
  $anterior = if (Test-Path $sello) { Get-Content $sello -Raw } else { '' }
  if (-not (Test-Path (Join-Path $web 'dist\index.html')) -or $anterior -ne $version) {
    Escribir 'Web ............... preparando la versión actual (1-2 minutos)' 'Yellow'
    Push-Location $web
    npm run build *> (Join-Path $logs 'compilacion.log')
    $ok = ($LASTEXITCODE -eq 0)
    Pop-Location
    if ($ok) { Set-Content -Path $sello -Value $version -NoNewline }
    else { Escribir "La compilación falló (ver $logs\compilacion.log)" 'Red'; Read-Host '  Pulsa Enter para salir'; exit 1 }
  }
  # Con workspaces, astro puede estar en apps/web o en la raíz del monorepo.
  $astro = @((Join-Path $web 'node_modules\astro\bin\astro.mjs'), (Join-Path $raiz 'node_modules\astro\bin\astro.mjs')) |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  Iniciar-Oculto 'node' @("`"$astro`"", 'preview', '--host', '127.0.0.1', '--port', "$puertoWeb") $web 'web'
  $limite = (Get-Date).AddSeconds(60)
  while (-not (Test-Puerto $puertoWeb) -and (Get-Date) -lt $limite) { Start-Sleep -Milliseconds 500 }
  if (Test-Puerto $puertoWeb) { Escribir 'Web ............... en marcha' 'Green' }
  else { Escribir "La web no arrancó (ver $logs\web-error.log)" 'Red'; Read-Host '  Pulsa Enter para salir'; exit 1 }
}

# 5. Emparejamiento: la primera vez se copia el token al portapapeles
$token = Join-Path $datos 'agent-token'
$avisado = Join-Path $datos 'token-mostrado'
if ((Test-Path $token) -and -not (Test-Path $avisado)) {
  Get-Content $token -Raw | Set-Clipboard
  New-Item -ItemType File $avisado | Out-Null
  Write-Host ''
  Escribir 'Primera vez: el token del agente está copiado en el portapapeles.' 'Cyan'
  Escribir 'En una sala con laboratorio, pégalo (Ctrl+V) cuando la plataforma lo pida.' 'Cyan'
  Start-Sleep -Seconds 6
}

Abrir-App
Write-Host ''
Escribir 'CyberPath está abierto. Puedes cerrar esta ventana.' 'Green'
Escribir 'Para apagarlo todo usa el acceso directo «Cerrar CyberPath».' 'DarkGray'
Start-Sleep -Seconds 4
