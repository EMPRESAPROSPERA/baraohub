# deploy.ps1 - Script de Deploy para o Docker Hub
$ErrorActionPreference = "Stop"
$ImageName = "cazzula/prospera-uni-nexus"
$Tag = "latest"

Write-Host "--- Iniciando Deploy para $ImageName ---" -ForegroundColor Green

# 1. Verificar Login
Write-Host "Verificando login no Docker Hub..."
docker system info | Select-String "Username"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Voce nao parece estar logado. Por favor, rode 'docker login' no seu terminal antes." -ForegroundColor Yellow
    # Vou tentar o push mesmo assim, caso o system info falhe por outro motivo
}

# 2. Build
Write-Host "Construindo a imagem Docker (Isso pode demorar)..." -ForegroundColor Cyan
docker build -t "${ImageName}:${Tag}" .

# 3. Push
Write-Host "Enviando imagem para o Docker Hub..." -ForegroundColor Cyan
docker push "${ImageName}:${Tag}"

Write-Host "SUCESSO! A imagem ${ImageName}:${Tag} foi atualizada." -ForegroundColor Green
Write-Host "Agora va no Portainer e atualize a Stack."
