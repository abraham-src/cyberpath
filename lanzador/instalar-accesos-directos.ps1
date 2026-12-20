# Crea los accesos directos «CyberPath» y «Cerrar CyberPath» en el escritorio y en el menú Inicio.
# Ejecútalo una sola vez:  powershell -ExecutionPolicy Bypass -File lanzador\instalar-accesos-directos.ps1
$lanzador = Join-Path $PSScriptRoot 'CyberPath.ps1'
$icono = Join-Path $PSScriptRoot 'cyberpath.ico'
$shell = New-Object -ComObject WScript.Shell
$destinos = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'CyberPath'))

foreach ($carpeta in $destinos) {
  New-Item -ItemType Directory -Force $carpeta | Out-Null
  foreach ($a in @(
      @{ Nombre = 'CyberPath'; Args = ''; Desc = 'Abrir CyberPath Academy' },
      @{ Nombre = 'Cerrar CyberPath'; Args = ' -Detener'; Desc = 'Cerrar CyberPath y sus laboratorios' })) {
    $acceso = $shell.CreateShortcut((Join-Path $carpeta "$($a.Nombre).lnk"))
    $acceso.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
    $acceso.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$lanzador`"$($a.Args)"
    $acceso.WorkingDirectory = Split-Path -Parent $PSScriptRoot
    $acceso.IconLocation = $icono
    $acceso.Description = $a.Desc
    $acceso.Save()
  }
}
Write-Host 'Accesos directos creados en el escritorio y en el menú Inicio (carpeta CyberPath).' -ForegroundColor Green
