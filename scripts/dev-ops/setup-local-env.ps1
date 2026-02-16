# Script para configurar arquivos .env automaticamente
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. "$ScriptDir\env-defaults.ps1"

# Garante compatibilidade de caracteres no log do Windows
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Setup-EnvFile {
    param([string]$Path, [string]$Content)
    if (!(Test-Path $Path)) {
        Write-Host "Criando $Path..." -ForegroundColor Yellow
        $Content | Out-File $Path -Force
    } else {
        Write-Host "$Path ja existe. Pulando." -ForegroundColor Gray
    }
}

$CurrentRoot = Resolve-Path "$PSScriptRoot\..\.."
. "$PSScriptRoot\env-defaults.ps1"

# 1. Root .env (Frontend)
$rootEnv = @"
VITE_SUPABASE_URL=$DEFAULT_SUPABASE_URL
VITE_SUPABASE_ANON_KEY=$DEFAULT_SUPABASE_ANON_KEY
VITE_CORE_DEBUG=true
"@
Setup-EnvFile -Path "$CurrentRoot\.env" -Content $rootEnv

# 2. Backend .env
$backendEnv = @"
PORT=3000
NODE_ENV="development"
FRONTEND_URL="$DEFAULT_FRONTEND_URL"
JWT_SECRET="$DEFAULT_JWT_SECRET"
DATABASE_URL="$DEFAULT_DATABASE_URL"
"@
Setup-EnvFile -Path "$CurrentRoot\backend\.env" -Content $backendEnv

# 3. Backend Dependencies Check
$backendPath = Join-Path $CurrentRoot.Path "backend"
$nestBin = Join-Path $backendPath "node_modules\@nestjs\cli\bin\nest.js"

if (!(Test-Path $nestBin)) {
    Write-Host "Nest CLI nao encontrado em: $nestBin" -ForegroundColor Yellow
    Write-Host "Instalando dependencias..." -ForegroundColor Yellow
    Push-Location $backendPath
    try {
        & npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERRO: Falha ao instalar dependencias do backend." -ForegroundColor Red
            exit 1
        }
        Write-Host "Gerando cliente Prisma..." -ForegroundColor Yellow
        & npx prisma generate
    } finally {
        Pop-Location
    }
}

Write-Host "Configuracao de ambiente concluida!" -ForegroundColor Green
exit 0
