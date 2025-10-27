# Script DEFINITIVO para corrigir TODOS os imports

Write-Host "Corrigindo imports em /src/core/..." -ForegroundColor Cyan

$fixed = 0
$total = 0

Get-ChildItem "src\core" -Include "*.ts","*.tsx" -Recurse | ForEach-Object {
    $total++
    $file = $_.FullName
    $content = Get-Content $file -Raw -Encoding UTF8
    $original = $content
    
    # SYSTEMS
    $content = $content -replace "@/core/database/", "@/core/systems/database/"
    $content = $content -replace "@/core/module-loader/", "@/core/systems/module-loader/"
    $content = $content -replace "@/core/bootstrap/", "@/core/systems/bootstrap/"
    $content = $content -replace "@/core/auth/", "@/core/systems/auth/"
    $content = $content -replace "@/core/routing/", "@/core/systems/routing/"
    $content = $content -replace "@/core/permissions/", "@/core/systems/permissions/"
    $content = $content -replace "@/core/database-config/", "@/core/systems/database-config/"
    
    # MODULES
    $content = $content -replace "@/core/users/", "@/core/modules/users/"
    $content = $content -replace "@/core/debug-control/", "@/core/modules/debug-control/"
    $content = $content -replace "@/core/settings-system/", "@/core/modules/settings-system/"
    $content = $content -replace "@/core/page-system/", "@/core/modules/page-system/"
    $content = $content -replace "@/core/kanban/", "@/core/modules/kanban/"
    $content = $content -replace "@/core/company-management/", "@/core/modules/company-management/"
    $content = $content -replace "@/core/installation/", "@/core/modules/installation/"
    $content = $content -replace "@/core/documentation/", "@/core/modules/documentation/"
    
    if ($content -ne $original) {
        [System.IO.File]::WriteAllText($file, $content, [System.Text.Encoding]::UTF8)
        $fixed++
    }
}

Write-Host "Total arquivos: $total"
Write-Host "Arquivos atualizados: $fixed" -ForegroundColor Green

