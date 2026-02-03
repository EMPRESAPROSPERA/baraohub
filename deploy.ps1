<#
.SYNOPSIS
    Pipeline de Deploy Gold Standard - Prospera Nexus
.DESCRIPTION
    Gerencia o ciclo de vida completo do deploy:
    1. Limpeza de artefatos antigos
    2. Build Local (Vite) com validação de erro
    3. Construção da Imagem Docker (baseada no build local)
    4. Versionamento Semântico (SemVer)
    5. Push para Docker Hub
#>

param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
# Garante compatibilidade de caracteres no log
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ImageName = "cazzula/prospera-uni-nexus"
$VersionFile = "deploy.version"

# --- FUNÇÕES VISUAIS ---
function Show-Header { param([string]$T) Write-Host "`n=== $T ===" -ForegroundColor Cyan }
function Show-Step { param([string]$M) Write-Host " -> $M" -ForegroundColor Yellow }
function Show-Success { param([string]$M) Write-Host " OK! $M" -ForegroundColor Green }
function Show-Error { param([string]$M) Write-Host " ERRO FATAL: $M" -ForegroundColor Red; exit 1 }

# --- CORE DO PIPELINE ---

Show-Header "INICIANDO PIPELINE DE DEPLOY (GOLD STANDARD)"

# 1. Validação de Pré-requisitos
if (!(Get-Command docker -ErrorAction SilentlyContinue)) { Show-Error "Docker não encontrado." }
if (!(Get-Command npm -ErrorAction SilentlyContinue)) { Show-Error "NPM não encontrado." }

# 2. Versionamento (Sua lógica original mantida)
if (Test-Path $VersionFile) { 
    $currVer = (Get-Content $VersionFile -Raw).Trim() 
} else { 
    # Fallback de segurança (Não precisa mudar isso)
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

Write-Host "`n    VERSÃO ATUAL: $currVer" -ForegroundColor Gray
Write-Host "    NOVA VERSÃO:  $newVer`n" -ForegroundColor Magenta

if ($DryRun) { Write-Host "Modo DryRun. Nenhuma alteração feita." -ForegroundColor Gray; exit 0 }

# ==============================================================================
# STAGE 1: BUILD DETERMINÍSTICO (A proteção que faltava)
# ==============================================================================
Show-Header "STAGE 1: BUILD DA APLICAÇÃO"

Show-Step "Limpando pasta /dist antiga..."
if (Test-Path "dist") { Remove-Item -Recurse -Force "dist" | Out-Null }

Show-Step "Executando 'npm run build'..."
# Isso garante que suas correções entrem na versão nova
cmd /c "npm run build"

if ($LASTEXITCODE -ne 0) {
    Show-Error "O Build do Vite falhou. Corrija o código antes de subir."
}

if (!(Test-Path "dist/index.html")) {
    Show-Error "Erro crítico: A pasta 'dist' está vazia após o build."
}

Show-Success "Código compilado e validado."

# ==============================================================================
# STAGE 2: EMPACOTAMENTO DOCKER
# ==============================================================================
Show-Header "STAGE 2: CRIANDO IMAGEM DOCKER"

Show-Step "Empacotando versão $newVer..."
# --no-cache obriga o Docker a pegar os arquivos novos que acabamos de gerar
$buildCmd = "docker build --no-cache -t ${ImageName}:${newVer} -t ${ImageName}:latest ."
Invoke-Expression $buildCmd

if ($LASTEXITCODE -ne 0) { Show-Error "Falha ao construir imagem Docker." }
Show-Success "Imagem criada com sucesso."

# ==============================================================================
# STAGE 3: UPLOAD
# ==============================================================================
Show-Header "STAGE 3: UPLOAD PARA NUVEM"

Show-Step "Enviando $newVer..."
docker push "${ImageName}:${newVer}"
if ($LASTEXITCODE -ne 0) { Show-Error "Falha no upload." }

Show-Step "Enviando latest..."
docker push "${ImageName}:latest"
if ($LASTEXITCODE -ne 0) { Show-Error "Falha no upload." }

# ==============================================================================
# FINALIZAÇÃO
# ==============================================================================
$newVer | Out-File $VersionFile -Encoding utf8 -NoNewline

Show-Header "SUCESSO ABSOLUTO 🚀"
Write-Host " 1. Imagem $newVer enviada para o Docker Hub."
Write-Host " 2. Agora atualize o Stack no Portainer para a tag: $newVer" -ForegroundColor Green
Write-Host ""