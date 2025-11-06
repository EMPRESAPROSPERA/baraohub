# Testar Token do Barao Hub
# Data: 2025-11-04

Write-Host ""
Write-Host "========================================"
Write-Host "TESTE RAPIDO - TOKEN BARAO HUB"
Write-Host "========================================"
Write-Host ""

$token = Read-Host "Cole o novo token do Barao Hub"

Write-Host ""
Write-Host "Testando conectividade..." -ForegroundColor Yellow

try {
    $headers = @{
        "apikey" = $token
        "Authorization" = "Bearer $token"
    }
    
    $response = Invoke-WebRequest -Uri "https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/" -Headers $headers -Method GET -TimeoutSec 10 -ErrorAction Stop
    
    Write-Host ""
    Write-Host "SUCESSO! Token valido!" -ForegroundColor Green
    Write-Host "Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host ""
    Write-Host "Agora cole este token no arquivo mcp.json na linha 26:"
    Write-Host $token -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Caminho: C:\Users\Gabriel Cazula\.cursor\mcp.json"
    Write-Host "Linha 26: `"SUPABASE_ACCESS_TOKEN`": `"$token`""
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "ERRO! Token invalido!" -ForegroundColor Red
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "Verifique se:"
    Write-Host "1. Copiou o token completo (sem espacos)"
    Write-Host "2. Gerou o token no projeto correto"
    Write-Host "3. O token tem as permissoes necessarias"
    Write-Host ""
}


