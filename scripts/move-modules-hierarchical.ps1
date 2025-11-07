# Script de Reorganização Hierárquica de Módulos
# Move módulos da raiz para estrutura hierárquica: Sistema → Área → Módulo

$ErrorActionPreference = "Stop"

# Mapeamento: módulo na raiz → destino hierárquico
$moduleMappings = @{
    "comercial" = "crm/comercial"
    "pos-venda" = "crm/pos-venda"
    "financeiro" = "erp/financeiro"
    "producao" = "erp/producao"
    "estoque" = "erp/estoque"
    "logistica" = "erp/logistica"
    "fornecedores" = "erp/fornecedores"
    "rh" = "hr/rh"
    "gestao-interna" = "gestao/gestao-interna"
    "planejamento" = "gestao/planejamento"
    "precificacao-moveis" = "precificacao/precificacao-moveis"
    "parceiros" = "parcerias/parceiros"
    "indicacoes" = "parcerias/indicacoes"
    "dashboard" = "sistema/dashboard"
    "configuracoes" = "sistema/configuracoes"
    "integracoes" = "sistema/integracoes"
    "relatorios" = "sistema/relatorios"
}

$modulesPath = "src/modules"
$movedCount = 0
$skippedCount = 0
$errors = @()

Write-Host "Iniciando reorganizacao hierarquica de modulos..." -ForegroundColor Cyan
Write-Host ""

foreach ($module in $moduleMappings.Keys) {
    $sourcePath = Join-Path $modulesPath $module
    $targetPath = Join-Path $modulesPath $moduleMappings[$module]
    $targetDir = Split-Path $targetPath -Parent
    
    Write-Host "Processando: $module -> $($moduleMappings[$module])" -ForegroundColor Yellow
    
    # Verificar se origem existe
    if (-not (Test-Path $sourcePath)) {
        Write-Host "  AVISO: Origem nao encontrada: $sourcePath" -ForegroundColor Yellow
        $skippedCount++
        continue
    }
    
    # Verificar se destino já existe
    if (Test-Path $targetPath) {
        Write-Host "  AVISO: Destino ja existe: $targetPath" -ForegroundColor Yellow
        Write-Host "  Verificando se sao identicos..." -ForegroundColor Gray
        
        # Comparar conteúdo básico (config files)
        $sourceConfig = Join-Path $sourcePath "config/module.config.ts"
        $targetConfig = Join-Path $targetPath "config/module.config.ts"
        
        if ((Test-Path $sourceConfig) -and (Test-Path $targetConfig)) {
            $sourceContent = Get-Content $sourceConfig -Raw
            $targetContent = Get-Content $targetConfig -Raw
            
            # Verificar se target já tem imports atualizados
            if ($targetContent -match '@/modules/' + [regex]::Escape($moduleMappings[$module])) {
                Write-Host "  OK: Destino ja esta atualizado, removendo origem..." -ForegroundColor Green
                Remove-Item $sourcePath -Recurse -Force
                $movedCount++
            } else {
                Write-Host "  AVISO: Destino existe mas pode estar desatualizado. Pulando..." -ForegroundColor Yellow
                $skippedCount++
            }
        } else {
            Write-Host "  AVISO: Nao foi possivel comparar. Pulando..." -ForegroundColor Yellow
            $skippedCount++
        }
        continue
    }
    
    # Criar diretório pai se não existir
    if (-not (Test-Path $targetDir)) {
        Write-Host "  Criando diretorio: $targetDir" -ForegroundColor Gray
        New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
    }
    
    # Tentar usar git mv para preservar histórico
    $gitAvailable = $false
    try {
        $gitPath = Get-Command git -ErrorAction SilentlyContinue
        if ($gitPath) {
            $gitAvailable = $true
        }
    } catch {
        $gitAvailable = $false
    }
    
    if ($gitAvailable) {
        Write-Host "  Usando git mv para preservar historico..." -ForegroundColor Gray
        Push-Location $modulesPath
        $gitResult = git mv $module $moduleMappings[$module] 2>&1
        Pop-Location
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  OK: Movido com git mv" -ForegroundColor Green
            $movedCount++
        } else {
            Write-Host "  Git mv falhou, tentando mover normalmente..." -ForegroundColor Yellow
            try {
                Move-Item -Path $sourcePath -Destination $targetPath -Force
                Write-Host "  OK: Movido com sucesso" -ForegroundColor Green
                $movedCount++
            } catch {
                Write-Host "  ERRO ao mover: $_" -ForegroundColor Red
                $errors += "Erro ao mover $module : $_"
            }
        }
    } else {
        Write-Host "  Movendo normalmente (git nao disponivel)..." -ForegroundColor Gray
        try {
            Move-Item -Path $sourcePath -Destination $targetPath -Force
            Write-Host "  OK: Movido com sucesso" -ForegroundColor Green
            $movedCount++
        } catch {
            Write-Host "  ERRO ao mover: $_" -ForegroundColor Red
            $errors += "Erro ao mover $module : $_"
        }
    }
    
    Write-Host ""
}

Write-Host ""
Write-Host "Resumo:" -ForegroundColor Cyan
Write-Host "  Modulos movidos: $movedCount" -ForegroundColor Green
Write-Host "  Modulos pulados: $skippedCount" -ForegroundColor Yellow

if ($errors.Count -gt 0) {
    Write-Host "  Erros: $($errors.Count)" -ForegroundColor Red
    foreach ($error in $errors) {
        Write-Host "    - $error" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Reorganizacao concluida!" -ForegroundColor Green
Write-Host ""
Write-Host "Proximos passos:" -ForegroundColor Cyan
Write-Host "  1. Execute o script de migracao de imports: node scripts/migrate-module-imports.js" -ForegroundColor Gray
Write-Host "  2. Atualize src/modules/index.ts com os novos paths" -ForegroundColor Gray
Write-Host "  3. Execute npm run build para validar" -ForegroundColor Gray

