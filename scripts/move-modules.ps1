# Script PowerShell para mover módulos
# Reorganização hierárquica: Sistemas → Áreas → Módulos

$ErrorActionPreference = "Stop"

Set-Location "src/modules"

Write-Host "Criando estrutura de pastas de sistemas..." -ForegroundColor Cyan

# Criar pastas de sistemas se não existirem
@("crm", "erp", "hr", "marketing", "gestao", "precificacao", "parcerias", "sistema") | ForEach-Object {
    if (-not (Test-Path $_)) {
        New-Item -ItemType Directory -Path $_ | Out-Null
        Write-Host "  Criada pasta: $_" -ForegroundColor Green
    }
}

Write-Host "`nMovendo módulos..." -ForegroundColor Cyan

# Sistema CRM
if (Test-Path "comercial") {
    git mv comercial crm/comercial
    Write-Host "  Movido: comercial → crm/comercial" -ForegroundColor Green
}
if (Test-Path "pos-venda") {
    git mv pos-venda crm/pos-venda
    Write-Host "  Movido: pos-venda → crm/pos-venda" -ForegroundColor Green
}

# Sistema ERP
@("financeiro", "producao", "estoque", "logistica", "fornecedores") | ForEach-Object {
    if (Test-Path $_) {
        git mv $_ "erp/$_"
        Write-Host "  Movido: $_ → erp/$_" -ForegroundColor Green
    }
}

# Sistema HR
if (Test-Path "rh") {
    git mv rh hr/rh
    Write-Host "  Movido: rh → hr/rh" -ForegroundColor Green
}

# Sistema Marketing
if (Test-Path "marketing") {
    if (-not (Test-Path "marketing/marketing")) {
        New-Item -ItemType Directory -Path "marketing/marketing" | Out-Null
        Get-ChildItem -Path "marketing" -Exclude "marketing" | ForEach-Object {
            git mv $_.FullName "marketing/marketing/$($_.Name)"
        }
        Write-Host "  Movido: marketing → marketing/marketing" -ForegroundColor Green
    }
}

# Sistema Gestão
if (Test-Path "gestao-interna") {
    git mv gestao-interna gestao/gestao-interna
    Write-Host "  Movido: gestao-interna → gestao/gestao-interna" -ForegroundColor Green
}
if (Test-Path "planejamento") {
    git mv planejamento gestao/planejamento
    Write-Host "  Movido: planejamento → gestao/planejamento" -ForegroundColor Green
}
if (Test-Path "gestao") {
    if (-not (Test-Path "gestao/gestao")) {
        New-Item -ItemType Directory -Path "gestao/gestao" | Out-Null
        Get-ChildItem -Path "gestao" -Exclude "gestao", "gestao-interna", "planejamento" | ForEach-Object {
            git mv $_.FullName "gestao/gestao/$($_.Name)"
        }
        Write-Host "  Movido: gestao → gestao/gestao" -ForegroundColor Green
    }
}

# Sistema Precificação
if (Test-Path "precificacao") {
    git mv precificacao precificacao/precificacao-madeiras
    Write-Host "  Movido: precificacao → precificacao/precificacao-madeiras" -ForegroundColor Green
}
if (Test-Path "precificacao-moveis") {
    git mv precificacao-moveis precificacao/precificacao-moveis
    Write-Host "  Movido: precificacao-moveis → precificacao/precificacao-moveis" -ForegroundColor Green
}

# Sistema Parcerias
if (Test-Path "parceiros") {
    git mv parceiros parcerias/parceiros
    Write-Host "  Movido: parceiros → parcerias/parceiros" -ForegroundColor Green
}
if (Test-Path "indicacoes") {
    git mv indicacoes parcerias/indicacoes
    Write-Host "  Movido: indicacoes → parcerias/indicacoes" -ForegroundColor Green
}

# Sistema Sistema
@("dashboard", "configuracoes", "integracoes", "relatorios") | ForEach-Object {
    if (Test-Path $_) {
        git mv $_ "sistema/$_"
        Write-Host "  Movido: $_ → sistema/$_" -ForegroundColor Green
    }
}
if (Test-Path "sistema") {
    if (-not (Test-Path "sistema/sistema")) {
        New-Item -ItemType Directory -Path "sistema/sistema" | Out-Null
        Get-ChildItem -Path "sistema" -Exclude "sistema", "dashboard", "configuracoes", "integracoes", "relatorios" | ForEach-Object {
            git mv $_.FullName "sistema/sistema/$($_.Name)"
        }
        Write-Host "  Movido: sistema → sistema/sistema" -ForegroundColor Green
    }
}

Write-Host "`nReorganização concluída!" -ForegroundColor Green
Set-Location "../.."





