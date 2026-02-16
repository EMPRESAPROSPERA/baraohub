-- Migration: Document Mod Stock Columns
-- Description: Adds descriptive comments to all columns in the mod_stock schema to ensure 100% documentation coverage.

-- 1. Table: catalog_items
COMMENT ON COLUMN mod_stock.catalog_items.id IS 'Identificador único do item do catálogo.';
COMMENT ON COLUMN mod_stock.catalog_items.hub_company_id IS 'Empresa proprietária deste item.';
COMMENT ON COLUMN mod_stock.catalog_items.sku IS 'Código SKU único para controle de estoque.';
COMMENT ON COLUMN mod_stock.catalog_items.name IS 'Nome comercial do produto.';
COMMENT ON COLUMN mod_stock.catalog_items.description IS 'Descrição detalhada do produto.';
COMMENT ON COLUMN mod_stock.catalog_items.is_active IS 'Indica se o item está ativo para uso em vendas e estoque.';
COMMENT ON COLUMN mod_stock.catalog_items.created_at IS 'Data de criação do registro.';
COMMENT ON COLUMN mod_stock.catalog_items.updated_at IS 'Data da última atualização.';
COMMENT ON COLUMN mod_stock.catalog_items.species_id IS 'Referência à espécie de madeira (mod_stock.species_catalog), se aplicável.';
COMMENT ON COLUMN mod_stock.catalog_items.min_stock IS 'Estoque mínimo para alertas de reposição.';
COMMENT ON COLUMN mod_stock.catalog_items.commercial_unit IS 'Unidade de medida comercial (ex: m3, pç, m2).';
COMMENT ON COLUMN mod_stock.catalog_items.purchase_unit IS 'Unidade de medida de compra (ex: m3, pç).';
COMMENT ON COLUMN mod_stock.catalog_items.conversion_factor IS 'Fator de conversão entre unidade de compra e comercial.';
COMMENT ON COLUMN mod_stock.catalog_items.net_weight IS 'Peso líquido (kg).';
COMMENT ON COLUMN mod_stock.catalog_items.gross_weight IS 'Peso bruto (kg).';
COMMENT ON COLUMN mod_stock.catalog_items.supplier_code IS 'Código do produto no fornecedor.';
COMMENT ON COLUMN mod_stock.catalog_items.sale_price IS 'Preço de venda base.';
COMMENT ON COLUMN mod_stock.catalog_items.cost_price IS 'Preço de custo base.';
COMMENT ON COLUMN mod_stock.catalog_items.planing_surcharge_percent IS 'Percentual de acréscimo para benefício (aplainado).';
COMMENT ON COLUMN mod_stock.catalog_items.uom_code IS 'Legacy: Código da unidade de medida.';
COMMENT ON COLUMN mod_stock.catalog_items.height IS 'Legacy: Altura padrão.';
COMMENT ON COLUMN mod_stock.catalog_items.width IS 'Legacy: Largura padrão.';
COMMENT ON COLUMN mod_stock.catalog_items.length IS 'Legacy: Comprimento padrão.';
COMMENT ON COLUMN mod_stock.catalog_items.legacy_specs IS 'Legacy: Especificações JSON antigas.';
COMMENT ON COLUMN mod_stock.catalog_items.legacy_dims IS 'Legacy: Dimensões JSON antigas.';

-- 2. Table: stock_movements
COMMENT ON COLUMN mod_stock.stock_movements.id IS 'Identificador único da movimentação.';
COMMENT ON COLUMN mod_stock.stock_movements.product_id IS 'Referência ao item do catálogo movimentado.';
COMMENT ON COLUMN mod_stock.stock_movements.hub_company_id IS 'Empresa proprietária da movimentação.';
COMMENT ON COLUMN mod_stock.stock_movements.user_id IS 'Usuário responsável pela movimentação.';
COMMENT ON COLUMN mod_stock.stock_movements.movement_type IS 'Tipo de movimento: ''entrada'' ou ''saida''.';
COMMENT ON COLUMN mod_stock.stock_movements.quantity IS 'Quantidade movimentada.';
COMMENT ON COLUMN mod_stock.stock_movements.reason IS 'Motivo da movimentação (ex: compra, venda, ajuste, dof).';
COMMENT ON COLUMN mod_stock.stock_movements.created_at IS 'Data e hora da movimentação.';
COMMENT ON COLUMN mod_stock.stock_movements.unit_price IS 'Valor unitário na movimentação.';
COMMENT ON COLUMN mod_stock.stock_movements.total_amount IS 'Valor total da movimentação.';
COMMENT ON COLUMN mod_stock.stock_movements.cost_center IS 'Centro de custo associado.';
COMMENT ON COLUMN mod_stock.stock_movements.location IS 'Localização física do estoque.';
COMMENT ON COLUMN mod_stock.stock_movements.dof_carga_id IS 'Link para rastreabilidade DOF (se origem/destino for carga DOF).';
COMMENT ON COLUMN mod_stock.stock_movements.order_reference IS 'Referência externa (Pedido, NF, etc).';
COMMENT ON COLUMN mod_stock.stock_movements.predicted_quantity IS 'Quantidade prevista (em contagens/inventários).';
COMMENT ON COLUMN mod_stock.stock_movements.realized_quantity IS 'Quantidade realizada (em contagens/inventários).';
COMMENT ON COLUMN mod_stock.stock_movements.variance IS 'Diferença entre previsto e realizado.';
COMMENT ON COLUMN mod_stock.stock_movements.scanned_at IS 'Momento do scan (para inventários com coletor).';
COMMENT ON COLUMN mod_stock.stock_movements.length IS 'Comprimento específico da peça movimentada (para rastreio dimensional).';
COMMENT ON COLUMN mod_stock.stock_movements.width IS 'Largura específica da peça movimentada.';
COMMENT ON COLUMN mod_stock.stock_movements.thickness IS 'Espessura específica da peça movimentada.';

-- 3. Table: product_dimension_balances (The Safe)
COMMENT ON COLUMN mod_stock.product_dimension_balances.id IS 'Identificador único do saldo dimensional.';
COMMENT ON COLUMN mod_stock.product_dimension_balances.product_id IS 'Produto associado.';
COMMENT ON COLUMN mod_stock.product_dimension_balances.hub_company_id IS 'Empresa proprietária.';
COMMENT ON COLUMN mod_stock.product_dimension_balances.length IS 'Comprimento da peça (cm ou m).';
COMMENT ON COLUMN mod_stock.product_dimension_balances.width IS 'Largura da peça (cm).';
COMMENT ON COLUMN mod_stock.product_dimension_balances.thickness IS 'Espessura da peça (cm).';
COMMENT ON COLUMN mod_stock.product_dimension_balances.quantity IS 'Saldo atual para esta combinação exata de dimensões.';
COMMENT ON COLUMN mod_stock.product_dimension_balances.created_at IS 'Data de criação do registro de saldo.';
COMMENT ON COLUMN mod_stock.product_dimension_balances.updated_at IS 'Última atualização do saldo.';

-- 4. Table: dof_lotes
COMMENT ON COLUMN mod_stock.dof_lotes.id IS 'Identificador único do lote DOF.';
COMMENT ON COLUMN mod_stock.dof_lotes.hub_company_id IS 'Empresa proprietária.';
COMMENT ON COLUMN mod_stock.dof_lotes.dof_number IS 'Número do documento DOF (oficial).';
COMMENT ON COLUMN mod_stock.dof_lotes.supplier_id IS 'Fornecedor da madeira.';
COMMENT ON COLUMN mod_stock.dof_lotes.color_tag IS 'Cor da etiqueta física para identificação visual no pátio.';
COMMENT ON COLUMN mod_stock.dof_lotes.wood_species IS 'Nome da espécie (descritivo).';
COMMENT ON COLUMN mod_stock.dof_lotes.unit IS 'Unidade de medida do lote (geralmente m3).';
COMMENT ON COLUMN mod_stock.dof_lotes.initial_quantity IS 'Volume total inicial do documento.';
COMMENT ON COLUMN mod_stock.dof_lotes.current_quantity IS 'Volume atual disponível no lote.';
COMMENT ON COLUMN mod_stock.dof_lotes.entry_date IS 'Data de entrada do lote.';
COMMENT ON COLUMN mod_stock.dof_lotes.status IS 'Status do lote (ativo, encerrado, bloqueado).';
COMMENT ON COLUMN mod_stock.dof_lotes.dof_file_url IS 'Links para arquivos do DOF (deprecated, ver dof_files).';
COMMENT ON COLUMN mod_stock.dof_lotes.notes IS 'Observações gerais.';
COMMENT ON COLUMN mod_stock.dof_lotes.created_at IS 'Data de cadastro.';
COMMENT ON COLUMN mod_stock.dof_lotes.created_by IS 'Usuário que criou o lote.';
COMMENT ON COLUMN mod_stock.dof_lotes.updated_at IS 'Última atualização.';

-- 5. Table: dof_items (formerly mod_erp_stock_dof_cargas)
COMMENT ON COLUMN mod_stock.dof_items.id IS 'Identificador único do item do DOF (Carga).';
COMMENT ON COLUMN mod_stock.dof_items.dof_lote_id IS 'Lote DOF ao qual este item pertence.';
COMMENT ON COLUMN mod_stock.dof_items.product_id IS 'Produto do catálogo vinculado a este item.';
COMMENT ON COLUMN mod_stock.dof_items.hub_company_id IS 'Empresa proprietária.';
COMMENT ON COLUMN mod_stock.dof_items.quantity IS 'Quantidade de peças.';
COMMENT ON COLUMN mod_stock.dof_items.volume_m3 IS 'Volume total deste item (m3).';
COMMENT ON COLUMN mod_stock.dof_items.unit_price IS 'Preço unitário no DOF.';
COMMENT ON COLUMN mod_stock.dof_items.total_price IS 'Preço total deste item.';
COMMENT ON COLUMN mod_stock.dof_items.remaining_quantity IS 'Quantidade ainda não consumida deste item.';
COMMENT ON COLUMN mod_stock.dof_items.length IS 'Comprimento das peças deste item.';
COMMENT ON COLUMN mod_stock.dof_items.width IS 'Largura das peças deste item.';
COMMENT ON COLUMN mod_stock.dof_items.thickness IS 'Espessura das peças deste item.';
COMMENT ON COLUMN mod_stock.dof_items.entry_date IS 'Data de entrada (herdada do lote).';
COMMENT ON COLUMN mod_stock.dof_items.created_at IS 'Data de criação.';
COMMENT ON COLUMN mod_stock.dof_items.created_by IS 'Usuário que criou o item.';
COMMENT ON COLUMN mod_stock.dof_items.updated_at IS 'Última atualização.';

-- 6. Table: dof_files
COMMENT ON COLUMN mod_stock.dof_files.id IS 'Identificador único do arquivo.';
COMMENT ON COLUMN mod_stock.dof_files.dof_lote_id IS 'Lote DOF associado.';
COMMENT ON COLUMN mod_stock.dof_files.file_type IS 'Tipo do arquivo (dof, nota_fiscal, romaneio).';
COMMENT ON COLUMN mod_stock.dof_files.file_url IS 'URL de armazenamento do arquivo.';
COMMENT ON COLUMN mod_stock.dof_files.file_name IS 'Nome original do arquivo.';
COMMENT ON COLUMN mod_stock.dof_files.uploaded_at IS 'Data de upload.';
COMMENT ON COLUMN mod_stock.dof_files.uploaded_by IS 'Usuário que fez o upload.';

-- 7. Table: species_catalog
COMMENT ON COLUMN mod_stock.species_catalog.id IS 'Identificador da espécie.';
COMMENT ON COLUMN mod_stock.species_catalog.hub_company_id IS 'Empresa (se privada) ou NULL (se global).';
COMMENT ON COLUMN mod_stock.species_catalog.popular_name IS 'Nome popular da madeira (ex: Peroba, Ipê).';
COMMENT ON COLUMN mod_stock.species_catalog.scientific_name IS 'Nome científico da madeira.';
COMMENT ON COLUMN mod_stock.species_catalog.is_global IS 'Se true, é visível para todas as empresas.';
COMMENT ON COLUMN mod_stock.species_catalog.tipo_origem IS 'Origem (nativa, plantada).';
COMMENT ON COLUMN mod_stock.species_catalog.mostrar_no_dof IS 'Se deve aparecer nas opções de cadastro de DOF.';
COMMENT ON COLUMN mod_stock.species_catalog.trabalhamos_com IS 'Flag de uso frequente pela empresa.';
COMMENT ON COLUMN mod_stock.species_catalog.slug IS 'Identificador amigável para URLs.';
COMMENT ON COLUMN mod_stock.species_catalog.informacoes IS 'Informações técnicas da madeira.';
COMMENT ON COLUMN mod_stock.species_catalog.observacoes IS 'Observações internas.';
COMMENT ON COLUMN mod_stock.species_catalog.created_at IS 'Data de criação.';
COMMENT ON COLUMN mod_stock.species_catalog.updated_at IS 'Última atualização.';

-- 8. Legacy Table: legacy_stock_balances
COMMENT ON TABLE mod_stock.legacy_stock_balances IS 'Tabela depreciada. Armazena saldos antigos que não consideram dimensões variáveis.';
COMMENT ON COLUMN mod_stock.legacy_stock_balances.id IS 'Identificador legado.';
COMMENT ON COLUMN mod_stock.legacy_stock_balances.hub_company_id IS 'Empresa proprietária.';
COMMENT ON COLUMN mod_stock.legacy_stock_balances.product_id IS 'Produto legado.';
COMMENT ON COLUMN mod_stock.legacy_stock_balances.quantity IS 'Saldo total simplificado legado.';
COMMENT ON COLUMN mod_stock.legacy_stock_balances.location_id IS 'Localização legal.';
COMMENT ON COLUMN mod_stock.legacy_stock_balances.updated_at IS 'Data da última atualização legada.';

-- 9. Table: catalog_fiscal_data
COMMENT ON COLUMN mod_stock.catalog_fiscal_data.id IS 'Identificador do registro fiscal.';
COMMENT ON COLUMN mod_stock.catalog_fiscal_data.ncm IS 'Código NCM do produto.';
COMMENT ON COLUMN mod_stock.catalog_fiscal_data.dof_required IS 'Se o produto exige DOF.';
COMMENT ON COLUMN mod_stock.catalog_fiscal_data.dof_type IS 'Tipo de DOF associado.';
COMMENT ON COLUMN mod_stock.catalog_fiscal_data.ibama_code IS 'Código IBAMA do produto.';
COMMENT ON COLUMN mod_stock.catalog_fiscal_data.origin_code IS 'Código de origem da mercadoria.';

-- 10. Auxiliary Tables
COMMENT ON COLUMN mod_stock.categories.id IS 'Identificador da categoria.';
COMMENT ON COLUMN mod_stock.categories.name IS 'Nome da categoria.';
COMMENT ON COLUMN mod_stock.categories.description IS 'Descrição da categoria.';
COMMENT ON COLUMN mod_stock.categories.is_active IS 'Status da categoria.';
COMMENT ON COLUMN mod_stock.categories.parent_id IS 'Categoria pai (para hierarquia).';
COMMENT ON COLUMN mod_stock.categories.slug IS 'Slug para URL.';

COMMENT ON COLUMN mod_stock.materials.id IS 'Identificador do material.';
COMMENT ON COLUMN mod_stock.materials.name IS 'Nome do material construtivo.';

COMMENT ON COLUMN mod_stock.tags.id IS 'Identificador da tag.';
COMMENT ON COLUMN mod_stock.tags.name IS 'Nome da tag.';
COMMENT ON COLUMN mod_stock.tags.color IS 'Cor hex da tag.';

-- 11. Relations
COMMENT ON COLUMN mod_stock.catalog_item_categories.catalog_item_id IS 'Ref ao produto.';
COMMENT ON COLUMN mod_stock.catalog_item_categories.category_id IS 'Ref à categoria.';

COMMENT ON COLUMN mod_stock.catalog_item_materials.catalog_item_id IS 'Ref ao produto.';
COMMENT ON COLUMN mod_stock.catalog_item_materials.material_id IS 'Ref ao material.';

COMMENT ON COLUMN mod_stock.catalog_item_tags.catalog_item_id IS 'Ref ao produto.';
COMMENT ON COLUMN mod_stock.catalog_item_tags.tag_id IS 'Ref à tag.';

COMMENT ON COLUMN mod_stock.catalog_item_units.catalog_item_id IS 'Ref ao produto.';
COMMENT ON COLUMN mod_stock.catalog_item_units.uom_code IS 'Ref à unidade de medida extra.';
