# Master Dev Script - Baron Uni Nexus
param(
    [switch]$BackOnly,
    [switch]$FrontOnly
)

# --- FUNÇÕES ---
function Show-Header { param([string]$T) Write-Host "`n=== $T ===" -ForegroundColor Cyan }

# Garante compatibilidade de caracteres no log do Windows
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Show-Header "INICIANDO AMBIENTE DE DESENVOLVIMENTO"

# 1. Setup Env Automatico
& "$ScriptDir\setup-local-env.ps1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "`nERRO FATAL: Falha na configuracao do ambiente." -ForegroundColor Red
    exit 1
}

# 2. Detectar comandos
if ($FrontOnly) {
    Show-Header "Iniciando FRONTEND..."
    & npm run dev
} elseif ($BackOnly) {
    Show-Header "Iniciando BACKEND..."
    Set-Location "backend"
    
    # Executa direto no terminal (comportamento "Bash" que voce mencionou)
    $NestBin = "node_modules/@nestjs/cli/bin/nest.js"
    if (Test-Path $NestBin) {
        node $NestBin start --watch
    } else {
        npm run start:dev
    }
} else {
    Show-Header "INICIANDO FULL STACK (Front + Back)"
    Write-Host "Abrindo terminais separados para logs..." -ForegroundColor Gray
    
    # Inicia o Backend em uma nova janela
    # Usamos o caminho direto para o binário local para evitar que o Node procure na raiz
    $BackendCmd = "Set-Location backend; node node_modules/@nestjs/cli/bin/nest.js start --watch"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "$BackendCmd" -WorkingDirectory (Resolve-Path "$ScriptDir\..\..")
    
    # Inicia o Frontend nesta janela
    & npm run dev
}
