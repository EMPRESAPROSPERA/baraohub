-- Migration: Document mod_stock Schema
-- Description: Adds SQL comments to describe the function of each table in the stock module.

-- 1. Core Tables (Arquitetura Principal)
COMMENT ON TABLE mod_stock.catalog_items IS 'Catálogo Mestre de Produtos. Centraliza todos os itens (Madeira, Prego, Porta). O campo stock_quantity é o saldo total.';
COMMENT ON TABLE mod_stock.stock_movements IS 'Extrato de Movimentação (Audit Trail). Registra cada entrada, saída ou ajuste. É a verdade imutável do histórico.';
COMMENT ON TABLE mod_stock.product_dimension_balances IS 'Saldo Físico Detalhado. O "Cofre" que guarda o saldo atual separado por dimensões (para madeira) ou agrupado (para insumos).';

-- 2. DOF / Madeira (Controle Fiscal)
COMMENT ON TABLE mod_stock.dof_lotes IS 'Cabeçalho do DOF (Documento de Origem Florestal). Agrupa os itens de uma carga de madeira recebida.';
COMMENT ON TABLE mod_stock.dof_items IS 'Itens do DOF (Recibo). Guarda as dimensões exatas de entrada para fiscalização do IBAMA. Alimenta o estoque.';
COMMENT ON TABLE mod_stock.dof_files IS 'Arquivos Anexos do DOF (PDFs, Imagens da Carga).';
COMMENT ON TABLE mod_stock.species_catalog IS 'Catálogo de Espécies de Madeira (Garapeira, Cambará). Define nomes populares e científicos.';

-- 3. Categorização e Materiais (Estrutura N:N)
COMMENT ON TABLE mod_stock.categories IS 'Árvore de Categorias (Ex: Madeiras -> Brutas -> Vigas). Organiza o catálogo.';
COMMENT ON TABLE mod_stock.catalog_item_categories IS 'Relacionamento Produto <-> Categoria. Um produto pode pertencer a múltiplas categorias (embora raro, o sistema permite).';

COMMENT ON TABLE mod_stock.materials IS 'Definição de Materiais Básicos (Ex: Aço, Madeira, Plástico). Usado para propriedades físicas.';
COMMENT ON TABLE mod_stock.catalog_item_materials IS 'Relacionamento Produto <-> Material. Define a composição do item (Ex: Um martelo pode ser Aço + Madeira).';

COMMENT ON TABLE mod_stock.tags IS 'Etiquetas Flexíveis (Ex: "Seca em Estufa", "Promoção", "Fim de Estoque"). Classificação transversal.';
COMMENT ON TABLE mod_stock.catalog_item_tags IS 'Relacionamento Produto <-> Tag. Permite etiquetar produtos livremente.';

-- 4. Auxiliares
COMMENT ON TABLE mod_stock.catalog_fiscal_data IS 'Dados Fiscais do Produto (NCM, CEST, Origem). Usado para emissão de notas.';
COMMENT ON TABLE mod_stock.catalog_item_units IS 'Conversão de Unidades (Ex: Vendido em m³, mas controlado em Peças).';
