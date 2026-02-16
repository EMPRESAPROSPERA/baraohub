$CurrentDir = Get-Location
$PGPASSWORD = "irKZuWCoW2LzJ6v5"
Write-Host "Iniciando backup do Supabase via Docker..."
Write-Host "Salvando em: $CurrentDir\backup_supabase.sql"

# Executa pg_dump usando imagem oficial do Postgres (alpine para ser leve)
# Mapeia diretório atual para /data para salvar o arquivo
docker run --rm `
  -v "${CurrentDir}:/data" `
  -e PGPASSWORD=$PGPASSWORD `
  postgres:15-alpine `
  pg_dump `
  -h aws-1-sa-east-1.pooler.supabase.com `
  -p 5432 `
  -U postgres.soaajmlthzewgdqlcwuj `
  -d postgres `
  --clean --if-exists --no-owner --no-privileges `
  --schema=public --schema=auth --schema=mod_crm --schema=mod_finance --schema=mod_stock --schema=mod_attendance --schema=mod_marketing --schema=logistics --schema=_finance --schema=storage --schema=mod_rh --schema=mod_supply `
  -f /data/backup_supabase.sql

Write-Host "Backup concluído com sucesso!"
