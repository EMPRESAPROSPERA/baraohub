-- ============================================================================
-- MIGRATION: Documentar Funções DOF
-- Data: 02/12/2025
-- Descrição: Adiciona COMMENT ON FUNCTION para as 4 funções do sistema DOF
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. DOCUMENTAR fn_get_next_dof_carga_fifo
-- ============================================================================

COMMENT ON FUNCTION public.fn_get_next_dof_carga_fifo(UUID, NUMERIC, UUID) IS 
'Retorna cargas DOF disponíveis para um produto em ordem FIFO (First In, First Out).
Usado para alocação automática de saídas de estoque.

PARÂMETROS:
  - p_product_id (UUID): ID do produto para o qual buscar cargas disponíveis
  - p_quantity_needed (NUMERIC): Quantidade necessária (informativo, não usado no filtro)
  - p_hub_company_id (UUID): ID da empresa (multi-tenancy)

RETORNA: TABLE com as seguintes colunas:
  - carga_id (UUID): ID da carga disponível
  - remaining_qty (NUMERIC): Quantidade ainda disponível na carga
  - entry_date (DATE): Data de entrada da carga (usado para ordenação FIFO)
  - dof_number (TEXT): Número do DOF vinculado
  - dof_lote_id (UUID): ID do lote DOF
  - color_tag (TEXT): Tag de cor do DOF

LÓGICA:
  1. Busca cargas do produto especificado
  2. Filtra apenas cargas com remaining_quantity > 0
  3. Filtra apenas DOFs com status = ''ativo''
  4. Ordena por entry_date ASC, created_at ASC (mais antiga primeiro - FIFO)

EXEMPLO DE USO:
  SELECT * FROM fn_get_next_dof_carga_fifo(
    ''550e8400-e29b-41d4-a716-446655440000''::UUID,
    100,
    ''660e8400-e29b-41d4-a716-446655440000''::UUID
  );

PERFORMANCE:
  - Usa índice idx_dof_cargas_remaining (partial index WHERE remaining_quantity > 0)
  - Usa índice idx_dof_cargas_entry_date para ordenação FIFO
  - STABLE function - pode ser inlined pelo query planner

AUTOR: Baron Uni Nexus - Sistema DOF
VERSÃO: 1.0
DATA: 02/12/2025';

-- ============================================================================
-- 2. DOCUMENTAR fn_process_dof_saida
-- ============================================================================

COMMENT ON FUNCTION public.fn_process_dof_saida(UUID, NUMERIC, TEXT, DATE, UUID, UUID, TEXT, UUID[], UUID) IS 
'Processa saída de produto com rastreabilidade DOF.
Suporta alocação automática (FIFO) ou manual (cargas específicas).

PARÂMETROS:
  - p_product_id (UUID): ID do produto a ser retirado
  - p_quantity (NUMERIC): Quantidade total a ser retirada
  - p_exit_type (TEXT): Tipo de saída (venda, transferencia, ajuste, perda, producao)
  - p_exit_date (DATE): Data da saída
  - p_hub_company_id (UUID): ID da empresa (multi-tenancy)
  - p_created_by (UUID): ID do usuário que está criando a saída
  - p_notes (TEXT, OPTIONAL): Observações sobre a saída
  - p_manual_carga_ids (UUID[], OPTIONAL): Array de IDs de cargas específicas (alocação manual)
  - p_movement_id (UUID, OPTIONAL): ID da movimentação de estoque relacionada

RETORNA: TABLE com as seguintes colunas:
  - saida_id (UUID): ID da saída criada
  - carga_id (UUID): ID da carga de onde foi retirado
  - quantity_allocated (NUMERIC): Quantidade alocada desta carga

LÓGICA:

1. ALOCAÇÃO MANUAL (se p_manual_carga_ids fornecido):
   - Usa as cargas especificadas no array
   - Ordena por entry_date ASC
   - Aloca até esgotar a quantidade solicitada
   - Marca is_manual_allocation = true

2. ALOCAÇÃO AUTOMÁTICA (FIFO):
   - Chama fn_get_next_dof_carga_fifo() para obter cargas em ordem
   - Aloca da carga mais antiga até esgotar a quantidade
   - Marca is_manual_allocation = false

3. PARA CADA CARGA ALOCADA:
   - Calcula quantity_allocated = LEAST(remaining_quantity, quantidade_restante)
   - Calcula volume_m3 = quantity * dimensions.length * width * thickness
   - Cria registro em mod_erp_stock_dof_saidas
   - Atualiza remaining_quantity da carga (subtrai quantidade alocada)
   - Retorna (saida_id, carga_id, quantity_allocated)

4. VALIDAÇÃO:
   - Se após todas as cargas ainda faltar quantidade, lança EXCEPTION
   - Mensagem: "Quantidade insuficiente em cargas DOF. Faltam X unidades para alocar."

EXEMPLO DE USO (FIFO AUTOMÁTICO):
  SELECT * FROM fn_process_dof_saida(
    p_product_id := ''550e8400-e29b-41d4-a716-446655440000''::UUID,
    p_quantity := 100,
    p_exit_type := ''venda'',
    p_exit_date := ''2025-12-02'',
    p_hub_company_id := ''660e8400-e29b-41d4-a716-446655440000''::UUID,
    p_created_by := ''770e8400-e29b-41d4-a716-446655440000''::UUID,
    p_notes := ''Venda NF 12345''
  );

EXEMPLO DE USO (ALOCAÇÃO MANUAL):
  SELECT * FROM fn_process_dof_saida(
    p_product_id := ''550e8400-e29b-41d4-a716-446655440000''::UUID,
    p_quantity := 50,
    p_exit_type := ''transferencia'',
    p_exit_date := ''2025-12-02'',
    p_hub_company_id := ''660e8400-e29b-41d4-a716-446655440000''::UUID,
    p_created_by := ''770e8400-e29b-41d4-a716-446655440000''::UUID,
    p_notes := ''Transferência para obra X'',
    p_manual_carga_ids := ARRAY[
      ''880e8400-e29b-41d4-a716-446655440000''::UUID,
      ''990e8400-e29b-41d4-a716-446655440000''::UUID
    ]::UUID[]
  );

TRANSAÇÃO:
  - Esta função NÃO inicia transação
  - Deve ser chamada dentro de um bloco BEGIN/COMMIT
  - Em caso de erro, toda a transação é revertida

PERFORMANCE:
  - Usa índices otimizados para buscar cargas
  - UPDATE em remaining_quantity é atômico
  - LOOP eficiente para múltiplas cargas

AUTOR: Baron Uni Nexus - Sistema DOF
VERSÃO: 1.0
DATA: 02/12/2025';

-- ============================================================================
-- 3. DOCUMENTAR validate_dof_for_native_wood
-- ============================================================================

COMMENT ON FUNCTION public.validate_dof_for_native_wood() IS 
'Trigger function que valida se produtos de madeira nativa têm DOF vinculado.
Executado BEFORE INSERT OR UPDATE em mod_estoque_produto.

LÓGICA:
  1. Verifica se produto tem madeira_id vinculado
  2. Busca tipo_origem da madeira em mod_estoque_produto_madeira
  3. Se tipo_origem = ''nativa'' e dof_lote_id IS NULL:
     - Emite WARNING (não bloqueia operação)
     - Mensagem: "Produtos de madeira nativa (tipo_origem=nativa) requerem vinculação com DOF (dof_lote_id)"
  4. Retorna NEW para permitir operação continuar

IMPORTANTE:
  - Mudou de EXCEPTION para WARNING para permitir cadastro sem DOF inicialmente
  - DOF pode ser vinculado posteriormente quando houver entrada de estoque
  - Compliance será validado no momento da entrada de estoque (cargas)

QUANDO É EXECUTADO:
  - INSERT em mod_estoque_produto (novo produto)
  - UPDATE em mod_estoque_produto (mudança de madeira ou DOF)

EXEMPLO DE WARNING EMITIDO:
  WARNING:  Produtos de madeira nativa (tipo_origem=nativa) requerem vinculação com DOF (dof_lote_id)
  CONTEXT:  PL/pgSQL function validate_dof_for_native_wood() line XX at RAISE

AUTOR: Baron Uni Nexus - Sistema DOF
VERSÃO: 1.1 (mudou de EXCEPTION para WARNING)
DATA: 02/12/2025';

-- ============================================================================
-- 4. DOCUMENTAR log_dof_changes
-- ============================================================================

COMMENT ON FUNCTION public.log_dof_changes() IS 
'Trigger function que registra auditoria de mudanças em lotes DOF.
Executado AFTER INSERT, UPDATE, DELETE em mod_erp_stock_dof_lotes.

LÓGICA:
  1. Captura OLD e NEW values do registro
  2. Determina tipo de operação (INSERT, UPDATE, DELETE)
  3. Registra em audit_logs com:
     - table_name: ''mod_erp_stock_dof_lotes''
     - operation: ''INSERT'', ''UPDATE'' ou ''DELETE''
     - record_id: ID do lote DOF
     - old_values: JSON do registro anterior (UPDATE/DELETE)
     - new_values: JSON do registro novo (INSERT/UPDATE)
     - changed_by: auth.uid() (usuário que fez a mudança)
     - changed_at: now() (timestamp da mudança)
     - hub_company_id: ID da empresa

EXEMPLO DE REGISTRO GERADO (UPDATE):
  {
    "table_name": "mod_erp_stock_dof_lotes",
    "operation": "UPDATE",
    "record_id": "550e8400-e29b-41d4-a716-446655440000",
    "old_values": {
      "status": "ativo",
      "current_quantity": 100
    },
    "new_values": {
      "status": "ativo",
      "current_quantity": 80
    },
    "changed_by": "770e8400-e29b-41d4-a716-446655440000",
    "changed_at": "2025-12-02T15:30:00Z",
    "hub_company_id": "660e8400-e29b-41d4-a716-446655440000"
  }

QUANDO É EXECUTADO:
  - INSERT em mod_erp_stock_dof_lotes (novo DOF criado)
  - UPDATE em mod_erp_stock_dof_lotes (DOF modificado)
  - DELETE em mod_erp_stock_dof_lotes (DOF removido)

COMPLIANCE:
  - Mantém histórico completo de todas as mudanças em DOFs
  - Permite rastreabilidade de quem mudou o quê e quando
  - Essencial para auditoria e conformidade regulatória

AUTOR: Baron Uni Nexus - Sistema DOF
VERSÃO: 1.0
DATA: 02/12/2025';

COMMIT;


