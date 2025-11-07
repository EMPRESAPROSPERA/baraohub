# Script para remover módulos duplicados da raiz
# Remove módulos que já existem na estrutura hierárquica

$moduleMappings = @{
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
$removedCount = 0

Write-Host "Removendo modulos duplicados da raiz..." -ForegroundColor Cyan
Write-Host ""

foreach ($module in $moduleMappings.Keys) {
    $sourcePath = Join-Path $modulesPath $module
    $targetPath = Join-Path $modulesPath $moduleMappings[$module]
    $targetConfig = Join-Path $targetPath "config/module.config.ts"
    
    if (Test-Path $sourcePath) {
        if (Test-Path $targetPath) {
            if (Test-Path $targetConfig) {
                Write-Host "Removendo duplicata: $module (destino existe: $($moduleMappings[$module]))" -ForegroundColor Yellow
                Remove-Item $sourcePath -Recurse -Force
                $removedCount++
            } else {
                Write-Host "AVISO: Destino existe mas sem config: $($moduleMappings[$module])" -ForegroundColor Yellow
            }
        }
    }
}

Write-Host ""
Write-Host "Modulos removidos: $removedCount" -ForegroundColor Green

