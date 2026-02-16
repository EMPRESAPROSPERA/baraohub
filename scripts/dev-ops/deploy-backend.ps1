<#
.SYNOPSIS
    Deploy Backend - Prospera Nexus API
.DESCRIPTION
    1. Entra na pasta backend
    2. Build Imagem Docker
    3. Versionamento
    4. Push Docker Hub
#>

param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ImageName = "cazzula/prospera-uni-nexus-api"
$VersionFile = "deploy-backend.version"

# --- FUNCTIONS ---
function Show-Header { param([string]$T) Write-Host "`n=== $T ===" -ForegroundColor Cyan }
function Show-Step { param([string]$M) Write-Host " -> $M" -ForegroundColor Yellow }
function Show-Success { param([string]$M) Write-Host " OK! $M" -ForegroundColor Green }
function Show-Error { param([string]$M) Write-Host " FATAL ERROR: $M" -ForegroundColor Red; exit 1 }

# --- PIPELINE ---
Show-Header "DEPLOY BACKEND API"

# 1. Versioning
if (Test-Path $VersionFile) { 
    $currVer = (Get-Content $VersionFile -Raw).Trim() 
} else { 
    $currVer = "0.0.0" 
}

$verObj = $currVer -replace "^v","" -split "\."
[int]$maj=$verObj[0]; [int]$min=$verObj[1]; [int]$pat=$verObj[2]

if ($Version) { 
    $newVer = if($Version.StartsWith("v")){$Version}else{"v$Version"} 
} else {
    switch ($Type) {
        "Patch" { $pat++ }
        "Minor" { $min++; $pat=0 }
        "Major" { $maj++; $min=0; $pat=0 }
    }
    $newVer = "v$maj.$min.$pat"
}

Write-Host "`n    CURRENT VERSION: $currVer" -ForegroundColor Gray
Write-Host "    NEW VERSION:     $newVer`n" -ForegroundColor Magenta

if ($DryRun) { exit 0 }

# 2. Docker Build (Backend Context)
Show-Header "STAGE 1: DOCKER BUILD"
Show-Step "Entering backend folder..."
Push-Location "backend" 

try {
    # Backend Dockerfile handles node build (multi-stage)
    $buildCmd = "docker build --no-cache -t ${ImageName}:${newVer} -t ${ImageName}:latest ."
    Invoke-Expression $buildCmd
    if ($LASTEXITCODE -ne 0) { Show-Error "Docker Build failed." }
} finally {
    Pop-Location
}

# 3. Push
Show-Header "STAGE 2: DOCKER PUSH"
docker push "${ImageName}:${newVer}"
docker push "${ImageName}:latest"
if ($LASTEXITCODE -ne 0) { Show-Error "Docker Push failed." }

# 4. Finish
$newVer | Out-File $VersionFile -Encoding utf8 -NoNewline
Show-Success "Backend API $newVer deployed successfully!"
