# Script de Manutenção Automática do Backend NestJS
# Baron Uni Nexus - 2026

param(
    [switch]$CleanOnly
)

function Show-Header { param([string]$T) Write-Host "`n=== $T ===" -ForegroundColor Cyan }

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$BackendDir = Resolve-Path "$PSScriptRoot\..\..\backend"

Show-Header "INICIANDO MANUTENCAO DO BACKEND"

# 1. Matar processos Node persistentes que possam estar segurando portas ou arquivos
Write-Host "Limpando processos Node/Nest pendentes..." -ForegroundColor Gray
Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*barao*" -or $_.Path -like "*nexus*" } | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "Processos limpos." -ForegroundColor Green

if ($CleanOnly) { exit 0 }

# 2. Limpar Cache e Reinstalar Prisma
Show-Header "REGENERANDO CLIENTE PRISMA"
Set-Location $BackendDir

if (Test-Path "node_modules\.prisma") {
    Write-Host "Removendo cache antigo do Prisma..." -ForegroundColor Gray
    Remove-Item -Path "node_modules\.prisma" -Recurse -Force -ErrorAction SilentlyContinue
}

# Tenta gerar o cliente
Write-Host "Gerando novo cliente Prisma (isso resolve erros de EPERM/DLL)..." -ForegroundColor Yellow
npx prisma generate

if ($LASTEXITCODE -ne 0) {
    Write-Host "Erro detectado. Tentando 'npm install' para restaurar binarios..." -ForegroundColor Magenta
    npm install
    npx prisma generate
}

Show-Header "MANUTENCAO CONCLUIDA"
Write-Host "O seu backend local agora deve estar pronto para uso ou edicao." -ForegroundColor Green
Write-Host "Para rodar: ./dev.ps1 -BackOnly" -ForegroundColor Cyan
