# Popular Produtos - 2025-12-20

## Situação Atual

A tabela `mod_estoque_produto` está praticamente vazia (apenas 3 produtos), mas a interface mostra mais de 300 produtos. Isso indica que:

1. **Os produtos estão em cache do React Query** no navegador
2. **Os dados podem estar em outro projeto/ambiente** do Supabase
3. **Os produtos podem ter sido criados antes da migração** de `products` → `mod_estoque_produto` e não foram migrados

## Produtos Inseridos

Atualmente há **3 produtos** na tabela:

1. **ARAME759952** - Arame BRUTO - Recozido
   - Estoque: 12 kg | Mínimo: 9 kg
   - Preço: R$ 16,39 | Custo: R$ 10,20

2. **ARAME760** - Arame
   - Estoque: 10 kg | Mínimo: 5 kg
   - Preço: R$ 15,00 | Custo: R$ 10,00

3. **TESTE001** - Produto Teste (criado anteriormente)

## Soluções Disponíveis

### 1. Importação via Excel

O sistema possui um componente `StockImportExport` que permite:
- **Exportar** produtos existentes para Excel
- **Importar** produtos de uma planilha Excel

**Como usar:**
1. Na interface de produtos, clique no botão "Mais opções" (três pontos)
2. Selecione "Exportar Estoque" para baixar os produtos atuais (se houver)
3. Ou selecione "Baixar Template" para baixar um template vazio
4. Preencha a planilha com os produtos
5. Selecione "Importar Planilha" para fazer o upload

### 2. Migração SQL

Foi criada a migração `20251220000007_populate_mod_estoque_produto_with_existing_data.sql` que popula produtos básicos. Esta migração pode ser expandida para incluir mais produtos.

## Próximos Passos

1. **Verificar se há dados em outro projeto/ambiente**
2. **Exportar produtos do cache** (se possível)
3. **Criar migração completa** com todos os produtos necessários
4. **Ou usar a funcionalidade de importação** via Excel

## Nota

Se os produtos estão aparecendo na interface mas não estão no banco, isso indica que:
- Os dados estão em cache do React Query
- Ou os dados estão em outro projeto/ambiente do Supabase
- Ou há uma view/função que retorna dados de outra fonte

