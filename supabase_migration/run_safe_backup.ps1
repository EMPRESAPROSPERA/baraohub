# Script de Backup Seguro Supabase (DB URL)

# Configurações do Projeto
$ProjectRef = "soaajmlthzewgdqlcwuj"
$DbPassword = "U5kwSlXq2ls1kCQ2"
$BackupDir = Join-Path $PSScriptRoot "dumps"
$DbHost = "db.${ProjectRef}.supabase.co"
$DbUrl = "postgresql://postgres.${ProjectRef}:${DbPassword}@${DbHost}:5432/postgres"

# Criar pasta de dumps se não existir
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir
}

Write-Host "--- Iniciando Backup Profundo do Supabase (Auditado) ---" -ForegroundColor Cyan

# 1. Exportar Schema (Estrutura)
Write-Host "[1/2] Exportando Schema (Estrutura)..."
npx supabase db dump --db-url $DbUrl -f (Join-Path $BackupDir "schema.sql")

# 2. Exportar Dados (Linhas das Tabelas)
Write-Host "[2/2] Exportando Dados (40k+ linhas)..."
npx supabase db dump --db-url $DbUrl --data-only -f (Join-Path $BackupDir "data.sql")

Write-Host "`nBackup concluído!" -ForegroundColor Green
Write-Host "Verificando tamanhos dos arquivos..."
Get-ChildItem $BackupDir | Select-Object Name, @{Name="Size(MB)";Expression={$_.Length / 1MB}}
