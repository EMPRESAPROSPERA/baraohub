# Script PowerShell para mover modulos - Versao Robocopy
# Usa robocopy que pode funcionar mesmo com arquivos bloqueados

$ErrorActionPreference = "Continue"
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptRoot
$modulesPath = Join-Path $projectRoot "src\modules"

Set-Location $projectRoot

Write-Host ""
Write-Host "=== REORGANIZACAO HIERARQUICA DE MODULOS ===" -ForegroundColor Cyan
Write-Host "Usando robocopy para mover arquivos (pode funcionar mesmo com arquivos bloqueados)" -ForegroundColor Yellow
Write-Host ""

# Funcao para mover usando robocopy
function Move-WithRobocopy {
    param(
        [string]$Source,
        [string]$Destination
    )
    
    if (-not (Test-Path $Source)) {
        Write-Host "  [SKIP] $Source nao existe" -ForegroundColor Yellow
        return $false
    }
    
    if (Test-Path $Destination) {
        Write-Host "  [SKIP] $Destination ja existe" -ForegroundColor Yellow
        return $false
    }
    
    $destParent = Split-Path $Destination -Parent
    if (-not (Test-Path $destParent)) {
        New-Item -ItemType Directory -Path $destParent -Force | Out-Null
    }
    
    Write-Host "  [MOVENDO] $Source -> $Destination" -ForegroundColor Cyan
    
    # Usar robocopy para copiar
    $null = robocopy $Source $Destination /E /MOVE /NFL /NDL /NJH /NJS
    
    if ($LASTEXITCODE -le 1) {
        Write-Host "  [OK] Movido com sucesso" -ForegroundColor Green
        return $true
    } else {
        Write-Host "  [ERRO] Falha ao mover (codigo: $LASTEXITCODE)" -ForegroundColor Red
        return $false
    }
}

Set-Location $modulesPath

Write-Host ""
Write-Host "--- Sistema CRM ---" -ForegroundColor Cyan
Move-WithRobocopy "comercial" "crm\comercial"
Move-WithRobocopy "pos-venda" "crm\pos-venda"

Write-Host ""
Write-Host "--- Sistema ERP ---" -ForegroundColor Cyan
Move-WithRobocopy "financeiro" "erp\financeiro"
Move-WithRobocopy "producao" "erp\producao"
Move-WithRobocopy "estoque" "erp\estoque"
Move-WithRobocopy "logistica" "erp\logistica"
Move-WithRobocopy "fornecedores" "erp\fornecedores"

Write-Host ""
Write-Host "--- Sistema HR ---" -ForegroundColor Cyan
Move-WithRobocopy "rh" "hr\rh"

Write-Host ""
Write-Host "--- Sistema Marketing ---" -ForegroundColor Cyan
if ((Test-Path "marketing") -and -not (Test-Path "marketing\marketing")) {
    New-Item -ItemType Directory -Path "marketing\marketing" -Force | Out-Null
    Get-ChildItem -Path "marketing" -Exclude "marketing" | ForEach-Object {
        Move-WithRobocopy $_.FullName "marketing\marketing\$($_.Name)"
    }
}

Write-Host ""
Write-Host "--- Sistema Gestao ---" -ForegroundColor Cyan
Move-WithRobocopy "gestao-interna" "gestao\gestao-interna"
Move-WithRobocopy "planejamento" "gestao\planejamento"
if ((Test-Path "gestao") -and -not (Test-Path "gestao\gestao")) {
    New-Item -ItemType Directory -Path "gestao\gestao" -Force | Out-Null
    Get-ChildItem -Path "gestao" -Exclude "gestao", "gestao-interna", "planejamento" | ForEach-Object {
        Move-WithRobocopy $_.FullName "gestao\gestao\$($_.Name)"
    }
}

Write-Host ""
Write-Host "--- Sistema Precificacao ---" -ForegroundColor Cyan
if (Test-Path "precificacao") {
    $temp = "precificacao-temp-$(Get-Random)"
    Move-WithRobocopy "precificacao" $temp
    if (Test-Path $temp) {
        New-Item -ItemType Directory -Path "precificacao" -Force | Out-Null
        Move-WithRobocopy $temp "precificacao\precificacao-madeiras"
    }
}
Move-WithRobocopy "precificacao-moveis" "precificacao\precificacao-moveis"

Write-Host ""
Write-Host "--- Sistema Parcerias ---" -ForegroundColor Cyan
Move-WithRobocopy "parceiros" "parcerias\parceiros"
Move-WithRobocopy "indicacoes" "parcerias\indicacoes"

Write-Host ""
Write-Host "--- Sistema Sistema ---" -ForegroundColor Cyan
Move-WithRobocopy "dashboard" "sistema\dashboard"
Move-WithRobocopy "configuracoes" "sistema\configuracoes"
Move-WithRobocopy "integracoes" "sistema\integracoes"
Move-WithRobocopy "relatorios" "sistema\relatorios"
if ((Test-Path "sistema") -and -not (Test-Path "sistema\sistema")) {
    New-Item -ItemType Directory -Path "sistema\sistema" -Force | Out-Null
    Get-ChildItem -Path "sistema" -Exclude "sistema", "dashboard", "configuracoes", "integracoes", "relatorios" | ForEach-Object {
        Move-WithRobocopy $_.FullName "sistema\sistema\$($_.Name)"
    }
}

Write-Host ""
Write-Host "=== REORGANIZACAO CONCLUIDA ===" -ForegroundColor Green
Write-Host ""
Write-Host "Proximos passos:" -ForegroundColor Yellow
Write-Host "1. Execute: node scripts/migrate-module-imports.js" -ForegroundColor White
Write-Host "2. Verifique se todos os modulos foram movidos corretamente" -ForegroundColor White
Write-Host "3. Execute: npm run build para validar" -ForegroundColor White

Set-Location $PSScriptRoot
