@echo off
echo.
echo ============================================
echo   LIMPANDO CACHE DO VITE
echo ============================================
echo.

echo [1/3] Removendo node_modules/.vite...
rmdir /s /q node_modules\.vite 2>nul
if exist node_modules\.vite (
    echo [AVISO] Nao foi possivel remover node_modules\.vite - pode estar em uso
) else (
    echo [OK] node_modules\.vite removido
)

echo.
echo [2/3] Removendo .vite...
rmdir /s /q .vite 2>nul
if exist .vite (
    echo [AVISO] Nao foi possivel remover .vite - pode estar em uso
) else (
    echo [OK] .vite removido
)

echo.
echo [3/3] Removendo dist...
rmdir /s /q dist 2>nul
if exist dist (
    echo [AVISO] Nao foi possivel remover dist - pode estar em uso
) else (
    echo [OK] dist removido
)

echo.
echo ============================================
echo   CACHE LIMPO COM SUCESSO!
echo ============================================
echo.
echo Agora execute: npm run dev
echo.
pause


