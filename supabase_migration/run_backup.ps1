# Script de Backup Supabase (DUMP)

# Configurações
$ProjectRef = "soaajmlthzewgdqlcwuj"
$BackupDir = Join-Path $PSScriptRoot "dumps"

# Criar pasta de dumps se não existir
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir
}

Write-Host "--- Iniciando Backup do Supabase (Projeto: $ProjectRef) ---" -ForegroundColor Cyan

# 1. Login (caso não esteja)
Write-Host "[1/4] Verificando login do Supabase..."
npx supabase login

# 2. Exportar Schema
Write-Host "[2/4] Exportando Schema (Estrutura)..."
npx supabase db dump --project-ref $ProjectRef > (Join-Path $BackupDir "schema.sql")

# 3. Exportar Dados
Write-Host "[3/4] Exportando Dados..."
npx supabase db dump --project-ref $ProjectRef --data-only > (Join-Path $BackupDir "data.sql")

# 4. Exportar Auth
Write-Host "[4/4] Exportando Tabelas de Auth..."
npx supabase db dump --project-ref $ProjectRef --role auth > (Join-Path $BackupDir "auth.sql")

# 5. Backup de Edge Functions
Write-Host "[5/5] Baixando código das Edge Functions..."
$FunctionsDir = Join-Path $BackupDir "functions"
if (!(Test-Path $FunctionsDir)) { New-Item -ItemType Directory -Path $FunctionsDir }

# Lista de funções detectadas na auditoria
$Functions = @("audit-logger", "user-management", "financial-assistant", "marketing-tracker", "n8n-webhook", "resend-employee-credentials", "create-employee-user", "evo-proxy", "n8n-proxy-webhook")

foreach ($fn in $Functions) {
    Write-Host "Baixando: $fn"
    # Nota: Este comando requer que você tenha a pasta local do supabase configurada ou use npx supabase functions download
    npx supabase functions download $fn --project-ref $ProjectRef
}

Write-Host "`nBackup concluído com sucesso!" -ForegroundColor Green
Write-Host "Arquivos salvos em: $BackupDir"
