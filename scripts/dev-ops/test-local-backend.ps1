# Script de Teste Local do Backend
# Objetivo: Validar conexao com banco e startup da aplicacao

Write-Host "Construindo imagem de teste..."
docker build -t prospera-backend-test -f backend/Dockerfile backend/

if ($LASTEXITCODE -ne 0) {
    Write-Host "Erro no Build."
    exit
}

$PSScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
. "$PSScriptRoot\env-defaults.ps1"

$db = $DEFAULT_DATABASE_URL
$url = $DEFAULT_SUPABASE_URL
$key = $DEFAULT_SUPABASE_ANON_KEY
$jwt = $DEFAULT_JWT_SECRET
$front = "http://localhost:5173"

Write-Host "Iniciando Teste. Aguarde os logs..."
Write-Host "Se funcionar voce vera: Nest application successfully started"

docker run --rm -it -e DATABASE_URL=$db -e SUPABASE_URL=$url -e SUPABASE_KEY=$key -e JWT_SECRET=$jwt -e FRONTEND_URL=$front -e PORT=3000 -p 3000:3000 prospera-backend-test
