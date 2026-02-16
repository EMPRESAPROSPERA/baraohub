<#
.SYNOPSIS
    Deploy Frontend - Prospera Nexus
.DESCRIPTION
    1. Limpa dist
    2. Build Local (Vite)
    3. Build Imagem Docker
    4. Versionamento
    5. Push Docker Hub
#>

param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ImageName = "cazzula/prospera-uni-nexus"
$VersionFile = "deploy-frontend.version"

# --- FUNCTIONS ---
function Show-Header { param([string]$T) Write-Host "`n=== $T ===" -ForegroundColor Cyan }
function Show-Step { param([string]$M) Write-Host " -> $M" -ForegroundColor Yellow }
function Show-Success { param([string]$M) Write-Host " OK! $M" -ForegroundColor Green }
function Show-Error { param([string]$M) Write-Host " FATAL ERROR: $M" -ForegroundColor Red; exit 1 }

# --- PIPELINE ---
Show-Header "DEPLOY FRONTEND"

# 1. Versioning
if (Test-Path $VersionFile) { 
    $currVer = (Get-Content $VersionFile -Raw).Trim() 
} else { 
    $currVer = "0.0.0" 
}

$cleanVer = $currVer -replace "^v","" -replace "[-+].*$",""
$verObj = $cleanVer -split "\."

if ($Version) { 
    $newVer = if($Version.StartsWith("v")){$Version}else{"v$Version"} 
} else {
    [int]$maj = if ($verObj.Count -gt 0) { $verObj[0] } else { 0 }
    [int]$min = if ($verObj.Count -gt 1) { $verObj[1] } else { 0 }
    [int]$pat = if ($verObj.Count -gt 2) { $verObj[2] } else { 0 }
    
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

# 2. Build App
Show-Header "STAGE 1: BUILD REACT"
if (Test-Path "dist") { Remove-Item -Recurse -Force "dist" | Out-Null }

# Run npm directly without cmd /c to avoid batch termination prompts
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { Show-Error "Build failed." }

if (!(Test-Path "dist/index.html")) {
    Show-Error "Critical Error: 'dist' folder is empty after build."
}

# 3. Docker Build
Show-Header "STAGE 2: DOCKER BUILD"
$buildCmd = "docker build --no-cache -t ${ImageName}:${newVer} -t ${ImageName}:latest ."
Invoke-Expression $buildCmd
if ($LASTEXITCODE -ne 0) { Show-Error "Docker Build failed." }

# 4. Push
Show-Header "STAGE 3: DOCKER PUSH"
docker push "${ImageName}:${newVer}"
docker push "${ImageName}:latest"
if ($LASTEXITCODE -ne 0) { Show-Error "Docker Push failed." }

# 5. Finish
$newVer | Out-File $VersionFile -Encoding utf8 -NoNewline
Show-Success "Frontend $newVer deployed successfully!"
