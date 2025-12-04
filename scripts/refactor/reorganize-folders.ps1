# Fase 5 - Reorganizacao de Pastas (PowerShell)
# Script para Windows que lida melhor com permissoes

$ErrorActionPreference = "Continue"
$rootDir = "D:\github\barao\baron-uni-nexus"

Write-Host "[FASE 5] Iniciando reorganizacao de pastas..." -ForegroundColor Cyan
Write-Host ""

# Mapeamento de movimentacoes
$moves = @(
    @{ From = "src\modules\erp\estoque"; To = "src\modules\erp-lumber\estoque-erp" },
    @{ From = "src\modules\estoque"; To = "src\modules\erp-lumber\estoque" },
    @{ From = "src\modules\erp\producao"; To = "src\modules\erp-lumber\producao" },
    @{ From = "src\modules\erp\fornecedores"; To = "src\modules\erp-lumber\fornecedores" },
    @{ From = "src\modules\erp\logistica"; To = "src\modules\erp-lumber\logistica" },
    @{ From = "src\modules\precificacao"; To = "src\modules\erp-lumber\precificacao" },
    @{ From = "src\modules\hr"; To = "src\modules\erp-lumber\rh" },
    @{ From = "src\modules\crm\comercial\atendimento"; To = "src\modules\atendimento" },
    @{ From = "src\modules\crm\comercial\crm"; To = "src\modules\crm" },
    @{ From = "src\modules\crm\comercial\vendas"; To = "src\modules\vendas" },
    @{ From = "src\modules\crm\comercial\disparo"; To = "src\modules\disparo" },
    @{ From = "src\modules\crm\comercial\indicadores"; To = "src\modules\indicadores" },
    @{ From = "src\modules\crm\pos-venda"; To = "src\modules\pos-venda" },
    @{ From = "src\modules\parcerias\parceiros"; To = "src\modules\parceiros" },
    @{ From = "src\modules\parcerias\indicacoes"; To = "src\modules\indicacoes" },
    @{ From = "src\modules\erp\financeiro"; To = "src\modules\financeiro" },
    @{ From = "src\modules\sistema\configuracoes"; To = "src\modules\configuracoes" },
    @{ From = "src\modules\sistema\integracoes"; To = "src\modules\integracoes" }
)

# 1. Criar pasta erp-lumber
$erpLumberPath = Join-Path $rootDir "src\modules\erp-lumber"
if (-not (Test-Path $erpLumberPath)) {
    New-Item -ItemType Directory -Path $erpLumberPath -Force | Out-Null
    Write-Host "[OK] Criada pasta erp-lumber\" -ForegroundColor Green
} else {
    Write-Host "[INFO] Pasta erp-lumber\ ja existe" -ForegroundColor Yellow
}

# 2. Mover pastas
Write-Host ""
Write-Host "[MOVER] Movendo pastas..." -ForegroundColor Cyan
$movedCount = 0
$skippedCount = 0

foreach ($move in $moves) {
    $fromPath = Join-Path $rootDir $move.From
    $toPath = Join-Path $rootDir $move.To
    
    if (Test-Path $fromPath) {
        # Criar diretorio pai se nao existir
        $toDir = Split-Path $toPath -Parent
        if (-not (Test-Path $toDir)) {
            New-Item -ItemType Directory -Path $toDir -Force | Out-Null
        }
        
        # Verificar se destino ja existe
        if (Test-Path $toPath) {
            Write-Host "  [SKIP] $($move.To) ja existe - pulando" -ForegroundColor Yellow
            $skippedCount++
            continue
        }
        
        # Mover com forca
        try {
            Move-Item -Path $fromPath -Destination $toPath -Force
            Write-Host "  [OK] $($move.From) -> $($move.To)" -ForegroundColor Green
            $movedCount++
        } catch {
            Write-Host "  [ERRO] Ao mover $($move.From): $($_.Exception.Message)" -ForegroundColor Red
            $skippedCount++
        }
    } else {
        Write-Host "  [SKIP] $($move.From) nao encontrado" -ForegroundColor Yellow
        $skippedCount++
    }
}

Write-Host ""
Write-Host "[STATS] Movimentacoes: $movedCount realizadas, $skippedCount puladas" -ForegroundColor Cyan

# 3. Limpar pastas vazias
Write-Host ""
Write-Host "[CLEANUP] Limpando pastas vazias..." -ForegroundColor Cyan

$emptyDirs = @(
    "src\modules\crm\comercial",
    "src\modules\parcerias",
    "src\modules\crm",
    "src\modules\erp"
)

foreach ($dir in $emptyDirs) {
    $fullPath = Join-Path $rootDir $dir
    if (Test-Path $fullPath) {
        $items = Get-ChildItem $fullPath
        if ($items.Count -eq 0) {
            try {
                Remove-Item $fullPath -Force
                Write-Host "  [OK] Removida: $dir" -ForegroundColor Green
            } catch {
                Write-Host "  [WARN] Erro ao remover $dir : $($_.Exception.Message)" -ForegroundColor Yellow
            }
        } else {
            Write-Host "  [SKIP] $dir nao esta vazia ($($items.Count) itens)" -ForegroundColor Yellow
        }
    }
}

Write-Host ""
Write-Host "[CONCLUIDO] Reorganizacao concluida!" -ForegroundColor Green
Write-Host ""
Write-Host "[PROXIMOS PASSOS]" -ForegroundColor Cyan
Write-Host "  1. npx tsc --noEmit"
Write-Host "  2. npm run build"
Write-Host "  3. git add ."
Write-Host "  4. git commit -m 'refactor: reorganize folder structure (Phase 5)'"
Write-Host ""
Write-Host "[INFO] Os imports ja foram atualizados pelo script Node.js anterior (284 arquivos)" -ForegroundColor Yellow
