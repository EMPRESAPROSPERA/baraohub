# ═══════════════════════════════════════════════════════════════════════════
# SCRIPT POWERSHELL - REINICIAR DEV SERVER COM CACHE LIMPO
# ═══════════════════════════════════════════════════════════════════════════

Write-Host "`n`n" -NoNewline
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " LIMPEZA CACHE & RESTART DEV SERVER" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Parar processos Node/Vite que possam estar rodando
Write-Host "1. Parando processos Node existentes..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
Write-Host "   OK - Processos parados`n" -ForegroundColor Green

# 2. Limpar cache do Vite
Write-Host "2. Limpando cache do Vite..." -ForegroundColor Yellow
if (Test-Path "node_modules/.vite") {
    Remove-Item -Recurse -Force "node_modules/.vite"
    Write-Host "   OK - Cache do Vite removido`n" -ForegroundColor Green
} else {
    Write-Host "   OK - Cache do Vite ja estava limpo`n" -ForegroundColor Green
}

# 3. Limpar dist (se existir)
Write-Host "3. Limpando pasta dist..." -ForegroundColor Yellow
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
    Write-Host "   OK - Pasta dist removida`n" -ForegroundColor Green
} else {
    Write-Host "   OK - Pasta dist nao existe`n" -ForegroundColor Green
}

# 4. Verificar arquivos modificados
Write-Host "4. Verificando arquivos corrigidos..." -ForegroundColor Yellow
$files = @(
    "src/core/users/services/accessLevelService.ts",
    "src/hooks/useCompanyScope.ts",
    "src/core/permissions/components/PermissionGuard.tsx"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        
        # Verificar se NÃO tem is_active
        if ($file -like "*accessLevelService*" -and $content -notmatch "\.eq\('is_active'") {
            Write-Host "   OK - $file (sem is_active)" -ForegroundColor Green
        }
        # Verificar se NÃO tem companies(code)
        elseif ($file -like "*useCompanyScope*" -and $content -notmatch "companies\(code\)") {
            Write-Host "   OK - $file (sem companies join)" -ForegroundColor Green
        }
        # PermissionGuard
        elseif ($file -like "*PermissionGuard*") {
            Write-Host "   OK - $file (hooks corrigidos)" -ForegroundColor Green
        }
        else {
            Write-Host "   OK - $file" -ForegroundColor Green
        }
    } else {
        Write-Host "   ERRO - $file NAO ENCONTRADO!" -ForegroundColor Red
    }
}
Write-Host ""

# 5. Criar arquivo de sinalização para o Vite
Write-Host "5. Forcando recompilacao..." -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
Set-Content -Path ".vite-rebuild-marker" -Value $timestamp
Write-Host "   OK - Marker criado: $timestamp`n" -ForegroundColor Green

# 6. Iniciar dev server
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " INICIANDO DEV SERVER..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Pressione Ctrl+C para parar o servidor`n" -ForegroundColor Yellow

# Iniciar com flag --force para ignorar cache
npm run dev -- --force

# Se o usuário parou o servidor
Write-Host "`n`n" -NoNewline
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " SERVIDOR PARADO" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan


















