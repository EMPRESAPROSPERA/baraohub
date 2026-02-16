# validate-architecture.ps1
# Verifica violações de arquitetura no projeto

$ErrorActionPreference = "Stop"

Write-Host "🔍 Iniciando validação de arquitetura..." -ForegroundColor Cyan

$srcPath = Resolve-Path "src"
$corePath = Join-Path $srcPath "core"

if (-not (Test-Path $corePath)) {
    Write-Error "Diretório src/core não encontrado!"
    exit 1
}

# Regra 1: Core não deve depender de Modules
Write-Host "Checking: Core > Modules Dependencies..." -ForegroundColor Yellow

# Verifica importações proibidas (versão simplificada)
$violations = Get-ChildItem -Path $corePath -Recurse -Include "*.ts", "*.tsx" | Select-String -Pattern "@\/modules"

if ($violations) {
    Write-Host "❌ VIOLAÇÃO DETECTADA: O Core não pode importar de Modules!" -ForegroundColor Red
    foreach ($violation in $violations) {
        Write-Host "  File: $($violation.Path)"
        Write-Host "  Line: $($violation.LineNumber): $($violation.Line)"
    }
    exit 1
} else {
    Write-Host "✅ Core Isolation: PASS" -ForegroundColor Green
}

Write-Host "🎉 Arquitetura validada com sucesso!" -ForegroundColor Green
exit 0
