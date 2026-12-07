$ErrorActionPreference = "Stop"

$SetupUrl = "https://github.com/dhairyajangir/honest-releases/releases/download/v1.5.14/honest-1.5.14.Setup.exe"
$TmpExe = Join-Path $env:TEMP "honest-1.5.14.Setup.exe"

Write-Host "Downloading HONEST for Windows..."
Invoke-WebRequest -Uri $SetupUrl -OutFile $TmpExe -UseBasicParsing

Write-Host "Installing HONEST..."
Start-Process -FilePath $TmpExe -Wait

Remove-Item -Path $TmpExe -Force -ErrorAction SilentlyContinue
Write-Host "HONEST installed."
