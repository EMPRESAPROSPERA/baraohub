# Script para Corrigir Configuracao MCP
# Data: 2025-11-04

Write-Host ""
Write-Host "========================================"
Write-Host "ASSISTENTE DE CORRECAO MCP"
Write-Host "========================================"
Write-Host ""

# Caminho do arquivo de configuracao MCP
$mcpConfigPath = "$env:USERPROFILE\.cursor\mcp.json"

Write-Host "Arquivo de configuracao: $mcpConfigPath"
Write-Host ""

# Verificar se o arquivo existe
if (-not (Test-Path $mcpConfigPath)) {
    Write-Host "ERRO: Arquivo mcp.json nao encontrado!" -ForegroundColor Red
    exit 1
}

# Fazer backup do arquivo atual
$backupPath = "$env:USERPROFILE\.cursor\mcp.json.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Copy-Item $mcpConfigPath $backupPath
Write-Host "Backup criado em: $backupPath" -ForegroundColor Green
Write-Host ""

# Menu de opcoes
Write-Host "O que voce deseja fazer?"
Write-Host ""
Write-Host "1. Limpar cache do NPX (Recomendado primeiro)"
Write-Host "2. Testar conexao com Barao Hub"
Write-Host "3. Gerar template de configuracao limpo"
Write-Host "4. Remover projetos inexistentes"
Write-Host "5. Sair"
Write-Host ""

$opcao = Read-Host "Escolha uma opcao (1-5)"

switch ($opcao) {
    "1" {
        Write-Host ""
        Write-Host "Limpando cache do NPX..." -ForegroundColor Yellow
        
        # Limpar cache do npm
        npm cache clean --force 2>&1 | Out-Null
        
        # Limpar cache do npx
        $npxCachePath = "$env:LOCALAPPDATA\npm-cache\_npx"
        if (Test-Path $npxCachePath) {
            Remove-Item -Recurse -Force $npxCachePath
            Write-Host "Cache do NPX limpo com sucesso!" -ForegroundColor Green
        } else {
            Write-Host "Cache do NPX ja estava limpo." -ForegroundColor Green
        }
        
        Write-Host ""
        Write-Host "Proximos passos:"
        Write-Host "1. Reinicie o Cursor"
        Write-Host "2. Tente usar o MCP novamente"
        Write-Host ""
    }
    
    "2" {
        Write-Host ""
        $token = Read-Host "Digite o novo token de acesso para Barao Hub"
        
        if ($token -eq "") {
            Write-Host "Token nao pode ser vazio!" -ForegroundColor Red
            exit 1
        }
        
        Write-Host ""
        Write-Host "Testando conexao..." -ForegroundColor Yellow
        
        try {
            $headers = @{
                "apikey" = $token
                "Authorization" = "Bearer $token"
            }
            
            $response = Invoke-WebRequest -Uri "https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/" -Headers $headers -Method GET -TimeoutSec 10
            Write-Host "SUCESSO! Token valido (Status: $($response.StatusCode))" -ForegroundColor Green
            Write-Host ""
            Write-Host "Deseja atualizar o mcp.json com este token? (S/N)"
            $atualizar = Read-Host
            
            if ($atualizar -eq "S" -or $atualizar -eq "s") {
                $config = Get-Content $mcpConfigPath | ConvertFrom-Json
                $config.mcpServers.'supabase-barao-hub'.env.SUPABASE_ACCESS_TOKEN = $token
                $config | ConvertTo-Json -Depth 10 | Set-Content $mcpConfigPath
                Write-Host "Configuracao atualizada com sucesso!" -ForegroundColor Green
                Write-Host "Reinicie o Cursor para aplicar as mudancas." -ForegroundColor Yellow
            }
        } catch {
            Write-Host "ERRO: Token invalido ou conexao falhou!" -ForegroundColor Red
            Write-Host $_.Exception.Message
        }
        Write-Host ""
    }
    
    "3" {
        Write-Host ""
        Write-Host "Gerando template de configuracao limpo..." -ForegroundColor Yellow
        
        $templatePath = "$env:USERPROFILE\.cursor\mcp-template.json"
        
        $template = @{
            mcpServers = @{
                "supabase-barao-hub" = @{
                    command = "cmd"
                    args = @(
                        "/c",
                        "npx",
                        "-y",
                        "@supabase/mcp-server-supabase@latest",
                        "--project-ref=soaajmlthzewgdqlcwuj"
                    )
                    env = @{
                        SUPABASE_ACCESS_TOKEN = "COLE_SEU_NOVO_TOKEN_AQUI"
                    }
                }
                "supabase-mpConsorcio" = @{
                    command = "cmd"
                    args = @(
                        "/c",
                        "npx",
                        "-y",
                        "@supabase/mcp-server-supabase@latest",
                        "--project-ref=apuamoerskotzllteudx"
                    )
                    env = @{
                        SUPABASE_ACCESS_TOKEN = "COLE_SEU_NOVO_TOKEN_AQUI"
                    }
                }
            }
        }
        
        $template | ConvertTo-Json -Depth 10 | Set-Content $templatePath
        Write-Host "Template criado em: $templatePath" -ForegroundColor Green
        Write-Host ""
        Write-Host "Edite o arquivo e cole os novos tokens, depois:"
        Write-Host "1. Copie o conteudo do template"
        Write-Host "2. Cole em: $mcpConfigPath"
        Write-Host "3. Reinicie o Cursor"
        Write-Host ""
    }
    
    "4" {
        Write-Host ""
        Write-Host "Removendo projetos inexistentes da configuracao..." -ForegroundColor Yellow
        
        $config = Get-Content $mcpConfigPath | ConvertFrom-Json
        
        # Remover projetos que nao existem
        $config.mcpServers.PSObject.Properties.Remove('supabase-connect')
        $config.mcpServers.PSObject.Properties.Remove('supabase-mercadoLivre')
        
        $config | ConvertTo-Json -Depth 10 | Set-Content $mcpConfigPath
        Write-Host "Projetos inexistentes removidos!" -ForegroundColor Green
        Write-Host "Reinicie o Cursor para aplicar as mudancas." -ForegroundColor Yellow
        Write-Host ""
    }
    
    "5" {
        Write-Host "Saindo..." -ForegroundColor Gray
        exit 0
    }
    
    default {
        Write-Host "Opcao invalida!" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "========================================"
Write-Host "Links Uteis:"
Write-Host "========================================"
Write-Host ""
Write-Host "Gerar token Barao Hub:"
Write-Host "https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api"
Write-Host ""
Write-Host "Gerar token MP Consorcio:"
Write-Host "https://supabase.com/dashboard/project/apuamoerskotzllteudx/settings/api"
Write-Host ""


