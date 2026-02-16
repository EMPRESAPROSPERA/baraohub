# scaffold-module.ps1
# Cria a estrutura padrão para um novo módulo
# Uso: .\scaffold-module.ps1 -Sistema crm -Area comercial -Modulo vendas

param (
    [Parameter(Mandatory=$true)] [string]$Sistema,
    [Parameter(Mandatory=$true)] [string]$Area,
    [Parameter(Mandatory=$true)] [string]$Modulo
)

$basePath = Resolve-Path "src/modules"
$modulePath = Join-Path $basePath "$Sistema\$Area\$Modulo"

if (Test-Path $modulePath) {
    Write-Error "O módulo '$modulePath' já existe!"
    exit 1
}

Write-Host "🚀 Criando módulo: $Sistema / $Area / $Modulo" -ForegroundColor Cyan

# Cria estrutura de pastas
$folders = @(
    "config",
    "pages",
    "components\layout",
    "components\business",
    "components\ui",
    "hooks",
    "services",
    "types",
    "utils"
)

foreach ($folder in $folders) {
    $path = Join-Path $modulePath $folder
    New-Item -ItemType Directory -Path $path -Force | Out-Null
    Write-Host "  + Folder: $folder" -ForegroundColor Gray
}

# Cria arquivos base
$files = @{
    "README.md" = "# $Modulo`n`nMódulo de $Area do sistema $Sistema."
    "config\module.config.ts" = "export const moduleConfig = {`n  id: '$Sistema.$Area.$Modulo',`n  name: '$Modulo'`n};"
    "pages\Index.tsx" = "import React from 'react';`n`nexport default function ${Modulo}Index() {`n  return <div>Módulo $Modulo</div>;`n}"
}

foreach ($file in $files.Keys) {
    $path = Join-Path $modulePath $file
    Set-Content -Path $path -Value $files[$file]
    Write-Host "  + File: $file" -ForegroundColor Gray
}

Write-Host "✅ Módulo criado com sucesso em: $modulePath" -ForegroundColor Green
exit 0
