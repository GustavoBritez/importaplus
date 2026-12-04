$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$adminProj = Join-Path $root "AdminImportaPlus\AdminImportaPlus\AdminImportaPlus.csproj"
$adminData = Join-Path $root "AdminImportaPlus\Data"
$faviconSrc = Join-Path $root "favicon.ico"
$iconPngSrc = Join-Path $root "icon.png"

$installerDir = Join-Path $root "InstaladorImportaPlus"
$installerProj = Join-Path $installerDir "InstaladorImportaPlus.csproj"
$payloadZip = Join-Path $installerDir "Payload\payload.zip"

$stagingDir = Join-Path $installerDir "obj\staging_payload"
$adminPubDir = Join-Path $installerDir "obj\publish_admin"
$outputDir = Join-Path $root "Entregable"

Write-Host "[1/4] Sincronizando recursos (favicon.ico e icon.png)..." -ForegroundColor Cyan
Copy-Item -Path $faviconSrc -Destination (Join-Path $root "AdminImportaPlus\AdminImportaPlus\favicon.ico") -Force
Copy-Item -Path $faviconSrc -Destination (Join-Path $installerDir "favicon.ico") -Force
Copy-Item -Path $iconPngSrc -Destination (Join-Path $installerDir "icon.png") -Force

Write-Host "[2/4] Publicando AdminImportaPlus (.NET 9 win-x64 self-contained)..." -ForegroundColor Cyan
if (Test-Path $adminPubDir) { Remove-Item -Path $adminPubDir -Recurse -Force }
dotnet publish $adminProj `
    -c Release `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=true `
    -p:DebugType=none `
    -p:DebugSymbols=false `
    -o $adminPubDir

if ($LASTEXITCODE -ne 0) { throw "Error al publicar AdminImportaPlus." }

Write-Host "[3/4] Empaquetando payload.zip embebido..." -ForegroundColor Cyan
if (Test-Path $stagingDir) { Remove-Item -Path $stagingDir -Recurse -Force }
New-Item -ItemType Directory -Path $stagingDir -Force | Out-Null
New-Item -ItemType Directory -Path (Split-Path -Parent $payloadZip) -Force | Out-Null

Copy-Item -Path (Join-Path $adminPubDir "AdminImportaPlus.exe") -Destination $stagingDir -Force
Copy-Item -Path $faviconSrc -Destination (Join-Path $stagingDir "favicon.ico") -Force
if (Test-Path $adminData) {
    Copy-Item -Path $adminData -Destination (Join-Path $stagingDir "Data") -Recurse -Force
}

if (Test-Path $payloadZip) { Remove-Item -Path $payloadZip -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stagingDir, $payloadZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)

Write-Host "[4/4] Publicando instalador/reinstalador en un unico .exe (.NET 9)..." -ForegroundColor Cyan
if (Test-Path $outputDir) { Remove-Item -Path $outputDir -Recurse -Force }
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null

dotnet publish $installerProj `
    -c Release `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=true `
    -p:DebugType=none `
    -p:DebugSymbols=false `
    -o $outputDir

if ($LASTEXITCODE -ne 0) { throw "Error al publicar InstaladorImportaPlus." }

# Limpiar cualquier archivo auxiliar para dejar estrictamente un unico .exe entregable
Get-ChildItem -Path $outputDir -File | Where-Object { $_.Extension -ne ".exe" } | Remove-Item -Force

$finalExe = Join-Path $outputDir "IMPORTA+ 0.1.exe"
if (-not (Test-Path $finalExe)) {
    throw "No se encontro el ejecutable final en $finalExe"
}

$sizeMb = [Math]::Round((Get-Item $finalExe).Length / 1MB, 2)
Write-Host ""
Write-Host "OK: Instalador generado en: $finalExe ($sizeMb MB)" -ForegroundColor Green
