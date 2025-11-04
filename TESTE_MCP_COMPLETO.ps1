# Script de Teste Completo dos Servidores MCP
# Data: 2025-11-04

Write-Host ""
Write-Host "========================================"
Write-Host "TESTE COMPLETO DE SERVIDORES MCP"
Write-Host "========================================"
Write-Host ""

# Funcao para testar um servidor MCP
function Test-MCPServer {
    param(
        [string]$Nome,
        [string]$ProjectRef,
        [string]$AccessToken
    )
    
    Write-Host ""
    Write-Host "--- Testando: $Nome ---"
    Write-Host "Project Ref: $ProjectRef"
    
    # Testar se o npx esta disponivel
    Write-Host ""
    Write-Host "1. Verificando NPX..."
    try {
        $npxVersion = npx --version 2>&1
        Write-Host "   OK NPX disponivel: $npxVersion" -ForegroundColor Green
    } catch {
        Write-Host "   ERRO NPX nao encontrado!" -ForegroundColor Red
        return $false
    }
    
    # Testar conectividade com Supabase
    Write-Host ""
    Write-Host "2. Testando conectividade com Supabase..."
    try {
        $url = "https://$ProjectRef.supabase.co/rest/v1/"
        $headers = @{
            "apikey" = $AccessToken
            "Authorization" = "Bearer $AccessToken"
        }
        
        $response = Invoke-WebRequest -Uri $url -Headers $headers -Method GET -TimeoutSec 10 -ErrorAction Stop
        Write-Host "   OK Conectividade (Status: $($response.StatusCode))" -ForegroundColor Green
        return $true
    } catch {
        Write-Host "   ERRO de conectividade: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Testar cada servidor configurado
$servidores = @(
    @{
        Nome = "supabase-connect"
        ProjectRef = "yrnppwfdzrnllifjfiau"
        Token = "sbp_4da80e97fbfb056169e2d87f8f1831c926259a60"
    },
    @{
        Nome = "supabase-barao-hub"
        ProjectRef = "soaajmlthzewgdqlcwuj"
        Token = "sbp_3fc8a969cb19a551fd9cf416bb9368990ffcc0d1"
    },
    @{
        Nome = "supabase-mpConsorcio"
        ProjectRef = "apuamoerskotzllteudx"
        Token = "sbp_4892be71a8c1ff17158f6ff8dab95d66ab30aadc"
    },
    @{
        Nome = "supabase-mercadoLivre"
        ProjectRef = "edoybkwugcivechwcuhl"
        Token = "sbp_c9123589e40df1155373f375b00add21700590bd"
    }
)

$resultados = @()

foreach ($servidor in $servidores) {
    $resultado = Test-MCPServer -Nome $servidor.Nome -ProjectRef $servidor.ProjectRef -AccessToken $servidor.Token
    $resultados += @{
        Nome = $servidor.Nome
        Sucesso = $resultado
    }
    Start-Sleep -Seconds 1
}

# Resumo Final
Write-Host ""
Write-Host "========================================"
Write-Host "RESUMO DOS TESTES"
Write-Host "========================================"
Write-Host ""

$sucessos = 0
$falhas = 0

foreach ($resultado in $resultados) {
    if ($resultado.Sucesso) {
        Write-Host "OK $($resultado.Nome)" -ForegroundColor Green
        $sucessos++
    } else {
        Write-Host "ERRO $($resultado.Nome)" -ForegroundColor Red
        $falhas++
    }
}

Write-Host ""
Write-Host "----------------------------------------"
Write-Host "Total de Sucessos: $sucessos / $($resultados.Count)"
Write-Host "Total de Falhas: $falhas / $($resultados.Count)"
Write-Host "----------------------------------------"
Write-Host ""

# Teste adicional: Verificar se o pacote MCP esta disponivel
Write-Host ""
Write-Host "========================================"
Write-Host "TESTE ADICIONAL: PACOTE MCP"
Write-Host "========================================"
Write-Host ""

Write-Host "Verificando disponibilidade do pacote @supabase/mcp-server-supabase..."
try {
    $env:SUPABASE_ACCESS_TOKEN = $servidores[1].Token
    Write-Host ""
    Write-Host "Tentando executar o MCP server para Barao Hub..."
    Write-Host "(Este teste pode demorar alguns segundos...)"
    Write-Host ""
    
    # Timeout de 15 segundos
    $job = Start-Job -ScriptBlock {
        $env:SUPABASE_ACCESS_TOKEN = $using:servidores[1].Token
        npx -y @supabase/mcp-server-supabase@latest --project-ref=soaajmlthzewgdqlcwuj 2>&1
    }
    
    $completed = Wait-Job $job -Timeout 15
    
    if ($completed) {
        $output = Receive-Job $job
        Write-Host "Saida do servidor MCP:"
        Write-Host $output
    } else {
        Write-Host "OK Servidor MCP iniciou (timeout de 15s atingido - comportamento esperado)" -ForegroundColor Green
        Stop-Job $job
    }
    
    Remove-Job $job -Force
    
} catch {
    Write-Host "ERRO ao executar o servidor MCP: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================"
Write-Host "DIAGNOSTICO CONCLUIDO"
Write-Host "========================================"
Write-Host ""

# Recomendacoes
if ($falhas -gt 0) {
    Write-Host "RECOMENDACOES:" -ForegroundColor Yellow
    Write-Host "1. Verifique se os tokens de acesso estao validos no Supabase Dashboard"
    Write-Host "2. Confirme se os Project Refs estao corretos"
    Write-Host "3. Verifique sua conexao com a internet"
    Write-Host "4. Tente regenerar os tokens no Supabase"
    Write-Host ""
}
