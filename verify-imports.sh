#!/bin/bash

echo "🔐 VERIFICAÇÃO DE IMPORTS - Procurando padrões suspeitos"
echo "========================================================"
echo ""

# Procurar por uso de SalesRepository sem import
echo "🔍 Arquivos que usam SalesRepository:"
grep -r "SalesRepository\." src/modules/comercial/vendas --include="*.ts" --include="*.tsx" | while read line; do
  file=$(echo "$line" | cut -d: -f1)
  if ! grep -q "import.*SalesRepository" "$file"; then
    echo "❌ ERRO: $file usa SalesRepository mas não importa!"
  else
    echo "✅ OK: $(basename $file)"
  fi
done

echo ""
echo "🔍 Arquivos que usam 'api.':"
grep -r "api\." src/modules/comercial/vendas --include="*.ts" --include="*.tsx" | while read line; do
  file=$(echo "$line" | cut -d: -f1)
  if ! grep -q "import.*api" "$file"; then
    echo "❌ ERRO: $file usa 'api' mas não importa!"
  else
    echo "✅ OK: $(basename $file)"
  fi
done

echo ""
echo "✅ Verificação concluída!"
