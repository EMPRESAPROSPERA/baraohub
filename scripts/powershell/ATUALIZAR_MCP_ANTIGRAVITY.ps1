# Script para Atualizar MCP no Antigravity (Gemini Code Assist)
# Data: 2025-12-04
# Baseado em: https://supabase.com/docs/guides/getting-started/mcp

Write-Host ""
Write-Host "========================================"
Write-Host "ATUALIZACAO MCP - ANTIGRAVITY"
Write-Host "========================================"
Write-Host ""

$mcpConfigPath = "$env:USERPROFILE\.gemini\antigravity\mcp_config.json"

# Verificar se o diretório existe
$mcpDir = Split-Path $mcpConfigPath -Parent
if (-not (Test-Path $mcpDir)) {
    Write-Host "Criando diretorio: $mcpDir" -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $mcpDir -Force | Out-Null
}

# Fazer backup se o arquivo existir
if (Test-Path $mcpConfigPath) {
    $backupPath = "$mcpConfigPath.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    Copy-Item $mcpConfigPath $backupPath
    Write-Host "Backup criado: $backupPath" -ForegroundColor Green
} else {
    Write-Host "Arquivo mcp_config.json nao existe. Sera criado." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "A Supabase mudou a forma de configurar o MCP!"
Write-Host "Agora e muito mais simples - sem tokens manuais!"
Write-Host ""
Write-Host "Escolha uma opcao:"
Write-Host ""
Write-Host "1. Conectar a TODOS os projetos Supabase (Recomendado)"
Write-Host "2. Conectar APENAS ao Barao Hub"
Write-Host "3. Conectar ao Barao Hub e MP Consorcio"
Write-Host "4. Cancelar"
Write-Host ""

$opcao = Read-Host "Escolha (1-4)"

switch ($opcao) {
    "1" {
        Write-Host ""
        Write-Host "Criando configuracao para TODOS os projetos..." -ForegroundColor Yellow
        
        $config = @{
            mcpServers = @{
                supabase = @{
                    url = "https://mcp.supabase.com/mcp"
                }
            }
        }
        
        $config | ConvertTo-Json -Depth 10 | Set-Content $mcpConfigPath -Encoding UTF8
        
        Write-Host "Configuracao criada com sucesso!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Proximos passos:"
        Write-Host "1. Reinicie o VS Code completamente"
        Write-Host "2. O Antigravity vai abrir uma janela no navegador"
        Write-Host "3. Faca login na sua conta Supabase"
        Write-Host "4. Autorize o acesso aos seus projetos"
        Write-Host ""
    }
    
    "2" {
        Write-Host ""
        Write-Host "Criando configuracao APENAS para Barao Hub..." -ForegroundColor Yellow
        
        $config = @{
            mcpServers = @{
                "supabase-barao-hub" = @{
                    url = "https://mcp.supabase.com/mcp?project_ref=soaajmlthzewgdqlcwuj"
                }
            }
        }
        
        $config | ConvertTo-Json -Depth 10 | Set-Content $mcpConfigPath -Encoding UTF8
        
        Write-Host "Configuracao criada com sucesso!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Proximos passos:"
        Write-Host "1. Reinicie o VS Code completamente"
        Write-Host "2. O Antigravity vai abrir uma janela no navegador"
        Write-Host "3. Faca login na sua conta Supabase"
        Write-Host "4. Autorize o acesso ao projeto Barao Hub"
        Write-Host ""
    }
    
    "3" {
        Write-Host ""
        Write-Host "Criando configuracao para Barao Hub e MP Consorcio..." -ForegroundColor Yellow
        
        $config = @{
            mcpServers = @{
                "supabase-barao-hub" = @{
                    url = "https://mcp.supabase.com/mcp?project_ref=soaajmlthzewgdqlcwuj"
                }
                "supabase-mpConsorcio" = @{
                    url = "https://mcp.supabase.com/mcp?project_ref=apuamoerskotzllteudx"
                }
            }
        }
        
        $config | ConvertTo-Json -Depth 10 | Set-Content $mcpConfigPath -Encoding UTF8
        
        Write-Host "Configuracao criada com sucesso!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Proximos passos:"
        Write-Host "1. Reinicie o VS Code completamente"
        Write-Host "2. O Antigravity vai abrir uma janela no navegador"
        Write-Host "3. Faca login na sua conta Supabase"
        Write-Host "4. Autorize o acesso aos projetos"
        Write-Host ""
    }
    
    "4" {
        Write-Host "Cancelado." -ForegroundColor Gray
        exit 0
    }
    
    default {
        Write-Host "Opcao invalida!" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "========================================"
Write-Host "IMPORTANTE - LEIA COM ATENCAO"
Write-Host "========================================"
Write-Host ""
Write-Host "NOVA FORMA DE AUTENTICACAO:" -ForegroundColor Cyan
Write-Host ""
Write-Host "- Sem tokens manuais (PAT como sbp_xxxxx)"
Write-Host "- Autenticacao via OAuth no navegador"
Write-Host "- Muito mais seguro e simples"
Write-Host "- Acesso automatico a todos os projetos"
Write-Host ""
Write-Host "LEMBRE-SE:" -ForegroundColor Yellow
Write-Host "1. Feche COMPLETAMENTE o VS Code"
Write-Host "2. Abra o VS Code novamente"
Write-Host "3. Aguarde a janela do navegador abrir"
Write-Host "4. Faca login e autorize o acesso"
Write-Host ""
Write-Host "Arquivo de configuracao:"
Write-Host "$mcpConfigPath"
Write-Host ""
Write-Host "Documentacao oficial:"
Write-Host "https://supabase.com/docs/guides/getting-started/mcp"
Write-Host ""
