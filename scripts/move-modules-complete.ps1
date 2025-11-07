# Script PowerShell para mover módulos
# Reorganização hierárquica: Sistemas → Áreas → Módulos

$ErrorActionPreference = "Stop"

# Mudar para o diretório correto
Set-Location "$PSScriptRoot\..\src\modules"

Write-Host "`n=== REORGANIZAÇÃO DE MÓDULOS ===" -ForegroundColor Cyan
Write-Host "Diretório atual: $(Get-Location)`n" -ForegroundColor Gray

# Criar pastas de sistemas
Write-Host "Criando estrutura de pastas..." -ForegroundColor Yellow
@("crm", "erp", "hr", "marketing", "gestao", "precificacao", "parcerias", "sistema") | ForEach-Object {
    if (-not (Test-Path $_)) {
        New-Item -ItemType Directory -Path $_ -Force | Out-Null
        Write-Host "  ✓ Criada: $_" -ForegroundColor Green
    }
}

Write-Host "`nMovendo módulos..." -ForegroundColor Yellow

# Sistema CRM
if (Test-Path "comercial") {
    try {
        Move-Item -Path "comercial" -Destination "crm/comercial" -Force -ErrorAction Stop
        Write-Host "  ✓ comercial → crm/comercial" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Erro ao mover comercial: $_" -ForegroundColor Red
    }
}
if (Test-Path "pos-venda") {
    try {
        Move-Item -Path "pos-venda" -Destination "crm/pos-venda" -Force -ErrorAction Stop
        Write-Host "  ✓ pos-venda → crm/pos-venda" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Erro ao mover pos-venda: $_" -ForegroundColor Red
    }
}

# Sistema ERP
@("financeiro", "producao", "estoque", "logistica", "fornecedores") | ForEach-Object {
    if (Test-Path $_) {
        try {
            Move-Item -Path $_ -Destination "erp/$_" -Force -ErrorAction Stop
            Write-Host "  ✓ $_ → erp/$_" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover $_ : $_" -ForegroundColor Red
        }
    }
}

# Sistema HR
if (Test-Path "rh") {
    try {
        Move-Item -Path "rh" -Destination "hr/rh" -Force -ErrorAction Stop
        Write-Host "  ✓ rh → hr/rh" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Erro ao mover rh: $_" -ForegroundColor Red
    }
}

# Sistema Marketing
if (Test-Path "marketing") {
    if (-not (Test-Path "marketing/marketing")) {
        try {
            New-Item -ItemType Directory -Path "marketing/marketing" -Force | Out-Null
            Get-ChildItem -Path "marketing" -Exclude "marketing" | ForEach-Object {
                Move-Item -Path $_.FullName -Destination "marketing/marketing/$($_.Name)" -Force -ErrorAction Stop
            }
            Write-Host "  ✓ marketing → marketing/marketing" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover marketing: $_" -ForegroundColor Red
        }
    }
}

# Sistema Gestão
@("gestao-interna", "planejamento") | ForEach-Object {
    if (Test-Path $_) {
        try {
            Move-Item -Path $_ -Destination "gestao/$_" -Force -ErrorAction Stop
            Write-Host "  ✓ $_ → gestao/$_" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover $_ : $_" -ForegroundColor Red
        }
    }
}
if (Test-Path "gestao") {
    if (-not (Test-Path "gestao/gestao")) {
        try {
            New-Item -ItemType Directory -Path "gestao/gestao" -Force | Out-Null
            Get-ChildItem -Path "gestao" -Exclude "gestao", "gestao-interna", "planejamento" | ForEach-Object {
                Move-Item -Path $_.FullName -Destination "gestao/gestao/$($_.Name)" -Force -ErrorAction Stop
            }
            Write-Host "  ✓ gestao → gestao/gestao" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover gestao: $_" -ForegroundColor Red
        }
    }
}

# Sistema Precificação
if (Test-Path "precificacao") {
    try {
        $temp = "precificacao-temp-$(Get-Random)"
        Move-Item -Path "precificacao" -Destination $temp -Force -ErrorAction Stop
        New-Item -ItemType Directory -Path "precificacao" -Force | Out-Null
        Move-Item -Path $temp -Destination "precificacao/precificacao-madeiras" -Force -ErrorAction Stop
        Write-Host "  ✓ precificacao → precificacao/precificacao-madeiras" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Erro ao mover precificacao: $_" -ForegroundColor Red
    }
}
if (Test-Path "precificacao-moveis") {
    try {
        Move-Item -Path "precificacao-moveis" -Destination "precificacao/precificacao-moveis" -Force -ErrorAction Stop
        Write-Host "  ✓ precificacao-moveis → precificacao/precificacao-moveis" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Erro ao mover precificacao-moveis: $_" -ForegroundColor Red
    }
}

# Sistema Parcerias
@("parceiros", "indicacoes") | ForEach-Object {
    if (Test-Path $_) {
        try {
            Move-Item -Path $_ -Destination "parcerias/$_" -Force -ErrorAction Stop
            Write-Host "  ✓ $_ → parcerias/$_" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover $_ : $_" -ForegroundColor Red
        }
    }
}

# Sistema Sistema
@("dashboard", "configuracoes", "integracoes", "relatorios") | ForEach-Object {
    if (Test-Path $_) {
        try {
            Move-Item -Path $_ -Destination "sistema/$_" -Force -ErrorAction Stop
            Write-Host "  ✓ $_ → sistema/$_" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover $_ : $_" -ForegroundColor Red
        }
    }
}
if (Test-Path "sistema") {
    if (-not (Test-Path "sistema/sistema")) {
        try {
            New-Item -ItemType Directory -Path "sistema/sistema" -Force | Out-Null
            Get-ChildItem -Path "sistema" -Exclude "sistema", "dashboard", "configuracoes", "integracoes", "relatorios" | ForEach-Object {
                Move-Item -Path $_.FullName -Destination "sistema/sistema/$($_.Name)" -Force -ErrorAction Stop
            }
            Write-Host "  ✓ sistema → sistema/sistema" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Erro ao mover sistema: $_" -ForegroundColor Red
        }
    }
}

Write-Host "`n=== REORGANIZAÇÃO CONCLUÍDA ===" -ForegroundColor Cyan
Set-Location "$PSScriptRoot\.."
