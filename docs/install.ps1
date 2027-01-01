$ErrorActionPreference = "Stop"

$ManifestUrl = "https://beinghonest.here/latest.json"
$AssetName = "honest-1.6.2.Setup.exe"
$SetupUrl = "https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2.Setup.exe"
$TmpExe = Join-Path $env:TEMP "honest-1.6.2.Setup.exe"

Write-Host "Downloading HONEST for Windows..."
Invoke-WebRequest -Uri $SetupUrl -OutFile $TmpExe -UseBasicParsing

$manifest = Invoke-RestMethod -Uri $ManifestUrl
$asset = @($manifest.assets) | Where-Object { $_.name -eq $AssetName } | Select-Object -First 1
if (-not $asset -or -not $asset.sha256 -or $asset.sha256 -notmatch '^[A-Fa-f0-9]{64}$') {
  Remove-Item -Path $TmpExe -Force -ErrorAction SilentlyContinue
  throw "Could not read a SHA-256 hash for $AssetName from $ManifestUrl."
}
$actual = (Get-FileHash -Path $TmpExe -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $asset.sha256.ToLowerInvariant()) {
  Remove-Item -Path $TmpExe -Force -ErrorAction SilentlyContinue
  throw "Downloaded installer failed its integrity check."
}

Write-Host "Installing HONEST..."
Start-Process -FilePath $TmpExe -Wait

Remove-Item -Path $TmpExe -Force -ErrorAction SilentlyContinue
Write-Host "HONEST installed."
