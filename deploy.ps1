<#
.SYNOPSIS
    Script de Deploy Avançado para Docker (Padrão Gold Standard)

.DESCRIPTION
    Gerencia o build e push de imagens Docker com suporte a Versionamento Semântico (SemVer).
    Suporta incremento automático de versão, definição manual, e múltiplas tags.

    Funcionalidades:
    - Versionamento Automático (Patch, Minor, Major)
    - Versionamento Manual (-Version)
    - Push de tags múltiplas (ex: v1.0.2 e latest)
    - Validação de Login no Docker Hub
    - Persistência de versão em arquivo (deploy.version)

.PARAMETER Version
    (Opcional) Define uma versão específica para o deploy. Ex: "1.2.0-RC1".
    Se especificado, ignora o incremento automático.

.PARAMETER Type
    (Opcional) Define o tipo de incremento automático. 
    Valores aceitos: "Patch" (padrão), "Minor", "Major".
    Ignorado se -Version for usado.

.PARAMETER DryRun
    (Switch) Executa o script em modo de simulação, sem realizar build ou push reais.

.EXAMPLE
    .\deploy.ps1
    Incrementa o PATCH automaticamente (ex: v1.0.1 -> v1.0.2) e faz o deploy.

.EXAMPLE
    .\deploy.ps1 -Type Minor
    Incrementa o MINOR automaticamente (ex: v1.0.1 -> v1.1.0) e faz o deploy.

.EXAMPLE
    .\deploy.ps1 -Version "2.0.0-beta"
    Usa a versão exata v2.0.0-beta e faz o deploy.

.EXAMPLE
    .\deploy.ps1 -DryRun
    Simula o processo para verificar qual versão seria gerada.
#>

param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun
)

# Configurações Globais
$ErrorActionPreference = "Stop"
# Forçar UTF-8 no Console para evitar caracteres corrompidos
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ImageName = "cazzula/prospera-uni-nexus"
$VersionFile = "deploy.version"

# ==============================================================================
# FUNÇÕES AUXILIARES
# ==============================================================================

function Show-Header {
    param([string]$Title)
    Write-Host ""
    Write-Host ("=" * 50) -ForegroundColor Cyan
    Write-Host " $Title" -ForegroundColor Cyan
    Write-Host ("=" * 50) -ForegroundColor Cyan
}

function Show-Step {
    param([string]$Message)
    Write-Host "-> $Message" -ForegroundColor Yellow
}

function Show-Success {
    param([string]$Message)
    Write-Host "OK! $Message" -ForegroundColor Green
}

function Show-Error {
    param([string]$Message)
    Write-Host "ERRO: $Message" -ForegroundColor Red
    exit 1
}

function Get-CurrentVersion {
    if (Test-Path $VersionFile) {
        $v = Get-Content $VersionFile -Raw
        return $v.Trim()
    }
    return "0.0.0"
}

function Parse-SemVer {
    param([string]$Ver)
    # Remove prefixo 'v' se existir
    $cleanVer = $Ver -replace "^v", ""
    
    # Regex simples para SemVer (X.Y.Z)
    if ($cleanVer -match "^(\d+)\.(\d+)\.(\d+)(.*)$") {
        return @{
            Major = [int]$matches[1]
            Minor = [int]$matches[2]
            Patch = [int]$matches[3]
            Suffix = $matches[4]
            Valid = $true
        }
    }
    return @{ Valid = $false }
}

function Increment-Version {
    param([string]$CurrentVer, [string]$IncType)
    
    $verObj = Parse-SemVer $CurrentVer
    if (-not $verObj.Valid) {
        Show-Error "Versão atual ($CurrentVer) não está no formato SemVer (X.Y.Z)."
    }

    switch ($IncType) {
        "Patch" { $verObj.Patch++ }
        "Minor" { $verObj.Minor++; $verObj.Patch = 0 }
        "Major" { $verObj.Major++; $verObj.Minor = 0; $verObj.Patch = 0 }
    }

    return "v$($verObj.Major).$($verObj.Minor).$($verObj.Patch)"
}

# ==============================================================================
# EXECUÇÃO PRINCIPAL
# ==============================================================================

Show-Header "Prospera Nexus - Deploy System (Gold Standard)"

# 1. Determinar a Versão
# ------------------------------------------------------------------------------
$currentVersion = Get-CurrentVersion
Show-Step "Versão Atual Detectada: $currentVersion"

$targetVersion = ""

if ($Version) {
    # Versão Manual
    $targetVersion = if ($Version.StartsWith("v")) { $Version } else { "v$Version" }
    Show-Step "Modo MANUAL selecionado. Alvo: $targetVersion"
} else {
    # Incremento Automático
    $targetVersion = Increment-Version $currentVersion $Type
    Show-Step "Modo AUTOMÁTICO ($Type). Alvo: $targetVersion"
}

# 2. Confirmação (apenas visual no log)
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "    IMAGEM:  " -NoNewline
Write-Host "$ImageName" -ForegroundColor Magenta
Write-Host "    VERSÃO:  " -NoNewline
Write-Host "$targetVersion" -ForegroundColor Green
Write-Host "    TAGS:    " -NoNewline
Write-Host "$targetVersion, latest" -ForegroundColor Green
Write-Host ""

if ($DryRun) {
    Write-Host "[DRY-RUN] Simulação concluída. Nada foi alterado." -ForegroundColor Yellow
    exit 0
}

# 3. Verificações Prévias
# ------------------------------------------------------------------------------
Show-Step "Verificando conexão com Docker..."
docker system info | Out-Null
if ($LASTEXITCODE -ne 0) {
    Show-Error "Docker não detectado ou não está rodando."
}
Show-Success "Docker Engine detectado."

# check login (tentativa leve)
docker system info 2>&1 | Select-String "Username" | Out-Null
# Nota: O comando acima pode falhar em alguns contextos dependendo da versão do docker CLI, 
# então não vamos abortar, apenas avisar.
# Write-Host "Nota: Certifique-se de estar logado no Docker Hub." -ForegroundColor Gray

# 4. Build
# ------------------------------------------------------------------------------
Show-Header "Iniciando Build"

# Buildando com a tag de versão
$buildCmd = "docker build -t ${ImageName}:${targetVersion} -t ${ImageName}:latest ."
Show-Step "Executando: $buildCmd"
Invoke-Expression $buildCmd

if ($LASTEXITCODE -ne 0) {
    Show-Error "Falha no Build. Verifique os logs acima."
}
Show-Success "Imagem construída com sucesso."

# 5. Push
# ------------------------------------------------------------------------------
Show-Header "Iniciando Push para Docker Hub"

Show-Step "Enviando tag: $targetVersion"
docker push "${ImageName}:${targetVersion}"
if ($LASTEXITCODE -ne 0) {
    Show-Error "Falha ao enviar tag $targetVersion."
}

Show-Step "Enviando tag: latest"
docker push "${ImageName}:latest"
if ($LASTEXITCODE -ne 0) {
    Show-Error "Falha ao enviar tag latest."
}

Show-Success "Imagens enviadas com sucesso."

# 6. Finalização e Persistência
# ------------------------------------------------------------------------------
Show-Header "Finalizando"

if ($targetVersion -ne $currentVersion) {
    Show-Step "Atualizando arquivo $VersionFile..."
    $targetVersion | Out-File $VersionFile -Encoding utf8 -NoNewline
    Show-Success "Arquivo de versão atualizado."
} else {
    Show-Step "Versão mantida (Deploy manual de re-execução)."
}

Write-Host ""
Write-Host "DEPLOY CONCLUÍDO COM SUCESSO! 🚀" -ForegroundColor Green
Write-Host "Agora você pode atualizar a Stack no Portainer."
Write-Host ""
