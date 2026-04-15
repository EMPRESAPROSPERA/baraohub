

# Diagnóstico: Menu de Templates não aparece em Produção

## Situação

O menu de três pontos (⋮) com opções de "Baixar Templates" e "Exportar Estoque" **existe no código** e funciona corretamente no preview. O componente responsável é `StockImportExport.tsx`, renderizado dentro do `ModuleHeader` na página de Estoque (linha 119 de `Estoque.tsx`).

## Causa Raiz

Este é o **mesmo problema de build desatualizado** identificado anteriormente. A produção está rodando uma versão antiga que não contém o componente `StockImportExport` no header do Estoque.

Conforme documentado em `mem://constraints/production/stale-build-discrepancy`:
> O ambiente de produção opera com um build desatualizado (data de referência: 17/03/2026).

## O que NÃO precisa ser feito

- Nenhuma alteração de código é necessária — o componente `StockImportExport` já está implementado e funcional
- Os templates (Madeira COM DOF, Madeira SEM DOF, Material Geral) já existem em `ProductImportTemplates.ts`
- A funcionalidade de importação/exportação já está operacional

## O que precisa ser feito

1. **Republicar o projeto** — Clicar em "Publish" → "Update" no Lovable para gerar um novo build de produção
2. **Limpar cache do navegador** — Após republicar, abrir a produção em aba anônima ou fazer hard refresh (Ctrl+Shift+R)
3. **Se persistir**: O domínio customizado (`app.grupoobarao.com.br`) pode ter cache CDN. Aguardar 5-10 minutos após o publish para propagação completa

## Verificação pós-publicação

Após republicar, confirmar que na aba "Estoque" o botão ⋮ aparece no canto superior direito do header com as opções:
- Baixar Templates (Madeira COM DOF, Madeira SEM DOF, Material Geral)
- Exportar Estoque Atual
- Importar Planilha

