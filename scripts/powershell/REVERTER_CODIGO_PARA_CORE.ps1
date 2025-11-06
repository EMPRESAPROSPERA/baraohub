# REVERTER CÓDIGO PARA USAR core_*

Write-Host "`n" -ForegroundColor Cyan
Write-Host "  REVERTENDO CÓDIGO PARA USAR TABELAS core_*" -ForegroundColor Cyan
Write-Host "`n" -ForegroundColor Cyan

$arquivos = Get-ChildItem -Path "src" -Include "*.ts","*.tsx" -Recurse | Where-Object { 
  $_.FullName -notlike "*node_modules*" -and 
  $_.FullName -notlike "*migrations.ts" -and
  $_.FullName -notlike "*coreModules.config.ts" -and
  $_.FullName -notlike "*useInstallation.ts"
}

Write-Host "Total de arquivos para processar: $($arquivos.Count)`n" -ForegroundColor Yellow

$count = 0

foreach ($arquivo in $arquivos) {
  $conteudo = Get-Content $arquivo.FullName -Raw -Encoding UTF8
  $original = $conteudo
  
  # Reverter profiles  core_profiles
  $conteudo = $conteudo -replace "from 'profiles'", "from 'core_profiles'"
  $conteudo = $conteudo -replace 'from "profiles"', 'from "core_profiles"'
  $conteudo = $conteudo -replace "\.from\('profiles'\)", ".from('core_profiles')"
  $conteudo = $conteudo -replace '\.from\("profiles"\)', '.from("core_profiles")'
  $conteudo = $conteudo -replace "table_name = 'profiles'", "table_name = 'core_profiles'"
  $conteudo = $conteudo -replace 'table_name = "profiles"', 'table_name = "core_profiles"'
  
  # Reverter settings  core_settings
  $conteudo = $conteudo -replace "from 'settings'", "from 'core_settings'"
  $conteudo = $conteudo -replace 'from "settings"', 'from "core_settings"'
  $conteudo = $conteudo -replace "\.from\('settings'\)", ".from('core_settings')"
  $conteudo = $conteudo -replace '\.from\("settings"\)', '.from("core_settings")'
  
  # Reverter outras tabelas core
  $conteudo = $conteudo -replace "from 'module_access_rules'", "from 'core_module_access_rules'"
  $conteudo = $conteudo -replace 'from "module_access_rules"', 'from "core_module_access_rules"'
  $conteudo = $conteudo -replace "\.from\('module_access_rules'\)", ".from('core_module_access_rules')"
  
  $conteudo = $conteudo -replace "from 'access_levels'", "from 'core_access_levels'"
  $conteudo = $conteudo -replace 'from "access_levels"', 'from "core_access_levels"'
  $conteudo = $conteudo -replace "\.from\('access_levels'\)", ".from('core_access_levels')"
  
  $conteudo = $conteudo -replace "from 'user_roles'", "from 'core_user_roles'"
  $conteudo = $conteudo -replace 'from "user_roles"', 'from "core_user_roles"'
  $conteudo = $conteudo -replace "\.from\('user_roles'\)", ".from('core_user_roles')"
  
  $conteudo = $conteudo -replace "from 'audit_logs'", "from 'core_audit_logs'"
  $conteudo = $conteudo -replace 'from "audit_logs"', 'from "core_audit_logs"'
  $conteudo = $conteudo -replace "\.from\('audit_logs'\)", ".from('core_audit_logs')"
  
  if ($conteudo -ne $original) {
    [System.IO.File]::WriteAllText($arquivo.FullName, $conteudo, [System.Text.UTF8Encoding]::new($false))
    $count++
    Write-Host "  Revertido: $($arquivo.Name)" -ForegroundColor Green
  }
}

Write-Host "`n" -ForegroundColor Cyan
Write-Host "  CONCLUÍDO! $count arquivos revertidos" -ForegroundColor Green
Write-Host "`n" -ForegroundColor Cyan

Write-Host "PRÓXIMOS PASSOS:" -ForegroundColor Yellow
Write-Host "1. Limpe o cache: localStorage.clear(); location.reload();"
Write-Host "2. Faça login com: gabriel@cazula.com.br / sa-Cazula-90"
Write-Host "3. Acesse o sistema normalmente`n"
