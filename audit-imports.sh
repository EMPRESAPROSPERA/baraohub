#!/bin/bash

echo "🔍 AUDITORIA DE IMPORTS - Arquivos Refatorados"
echo "================================================"
echo ""

# Arquivos refatorados
FILES=(
  "src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule.tsx"
  "src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationState.ts"
  "src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationQueries.ts"
  "src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationMutations.ts"
  "src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationTableColumns.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/QuotationCreateDialog.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/QuotationApprovalDialog.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/QuotationDeleteConfirm.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/QuotationPreviewDialog.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/SearchFiltersBar.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationActions.tsx"
  "src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationTable.tsx"
  "src/modules/comercial/vendas/shared/repositories/SalesRepository.ts"
  "src/modules/comercial/vendas/nicho/madereira/types/quotation.types.ts"
)

for file in "${FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "✓ $file"
    # Procura por possíveis referências não importadas
    if grep -E "^\s*(api\.|axios\.|supabase\.|useQuery|useMutation|useCompanyScope|SalesRepository)" "$file" > /dev/null 2>&1; then
      echo "  ⚠️  Verificando imports..."
      # Se usa 'api.' mas não importa 'api'
      if grep "api\." "$file" > /dev/null && ! grep "import.*api" "$file" > /dev/null; then
        echo "  ❌ ERRO: Usa 'api' mas não importa!"
      fi
      # Se usa 'useQuery' mas não importa de react-query
      if grep "useQuery\|useMutation" "$file" > /dev/null && ! grep "from.*react-query\|from.*@tanstack/react-query" "$file" > /dev/null; then
        echo "  ❌ ERRO: Usa useQuery/useMutation mas não importa!"
      fi
    fi
  else
    echo "✗ $file (NÃO ENCONTRADO)"
  fi
done

echo ""
echo "================================================"
echo "Auditoria concluída!"
