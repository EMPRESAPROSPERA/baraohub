# Script para rodar Frontend Local conectado a um Backend Remoto
param(
    [string]$Url
)

# Garante compatibilidade de caracteres no log do Windows
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Show-Header { param([string]$T) Write-Host "`n=== $T ===" -ForegroundColor Cyan }

$EnvFilePath = "$PSScriptRoot\..\..\.env"

# 1. Tentar obter URL
if ([string]::IsNullOrWhiteSpace($Url)) {
    # Tenta ler do .env se existir uma variavel VITE_REMOTE_API_URL (pode ser util para salvar)
    if (Test-Path $EnvFilePath) {
        # Leitura simples do .env para buscar VITE_REMOTE_API_URL se existir
        $content = Get-Content $EnvFilePath
        foreach ($line in $content) {
            if ($line -match "^VITE_REMOTE_API_URL=(.*)") {
                $Url = $matches[1]
                break
            }
        }
    }
}

# 2. Se ainda nao tem URL, pergunta ao usuario
if ([string]::IsNullOrWhiteSpace($Url)) {
    Show-Header "CONEXAO COM BACKEND REMOTO"
    Write-Host "Este script conecta seu Frontend Local a um Backend Remoto."
    Write-Host "IMPORTANTE: O servidor remoto deve ter 'http://localhost:8080' na variavel FRONTEND_URL para evitar erros de CORS." -ForegroundColor Yellow
    Write-Host ""
    $Url = Read-Host "Digite a URL da API Remota (ex: https://api.baronhub.com/v1)"
}

# Valida URL basica
if ([string]::IsNullOrWhiteSpace($Url)) {
    Write-Host "Nenhuma URL fornecida. Cancelando." -ForegroundColor Red
    exit 1
}

if (-not $Url.EndsWith("/api/v1") -and -not $Url.EndsWith("/api/v1/")) {
    Write-Host "AVISO: A URL nao termina com '/api/v1'. Isso pode causar problemas na rota." -ForegroundColor Yellow
    $Confirm = Read-Host "Deseja reparar a URL automaticamente? (S/N)"
    if ($Confirm -eq 'S' -or $Confirm -eq 's' -or $Confirm -eq '') {
        # Limpa caso o usuário tenha digitado apenas /api final
        if ($Url.EndsWith("/api") -or $Url.EndsWith("/api/")) {
            $Url = $Url.TrimEnd('/') + "/v1"
        } elseif ($Url.EndsWith("/")) {
            $Url = $Url + "api/v1"
        } else {
            $Url = $Url + "/api/v1"
        }
    }
}

# 3. Define a variavel de ambiente para a sessao atual (sobrescreve o .env apenas na memoria)
Show-Header "INICIANDO AMBIENTE HIBRIDO"
Write-Host "Frontend: LOCAL (http://localhost:8080)" -ForegroundColor Green
Write-Host "Backend:  REMOTO ($Url)" -ForegroundColor Magenta
Write-Host ""

$env:VITE_API_URL = $Url

# 4. Validar se a API esta respondendo (Opcional, mas util)
Write-Host "Verificando se o Backend responde em $Url..." -ForegroundColor Gray
try {
    $response = Invoke-WebRequest -Uri $Url -Method Get -TimeoutSec 5 -ErrorAction SilentlyContinue
    Write-Host "Conectado com sucesso!" -ForegroundColor Green
} catch {
    Write-Host "AVISO: Nao foi possivel confirmar a conexao com o backend agora." -ForegroundColor Yellow
    Write-Host "Verifique se o servidor remoto esta ligado e se a sua internet esta operando." -ForegroundColor Gray
}

# 5. Inicia o Frontend
& npm run dev
