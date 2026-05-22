## Sprint 1 — SQL final corrigido v3 (sem executar)

Ajustes aplicados nesta revisão (somente os dois pontos solicitados):
1. Promoção do item passa a usar `COALESCE(v_item_status, '')` na verificação.
2. Contagem de itens pendentes passa a usar `COALESCE(status, '')` na verificação.

Tudo o mais permanece **idêntico** à versão anterior (sem `finished_at`, bloqueando `finalizado`, idempotente, tenant guard, sem tocar em `approve_moveis_quality`, views, triggers, logística, Madeiras, financeiro, PDF, frontend).

### SQL final proposto

```sql
CREATE OR REPLACE FUNCTION public.complete_moveis_order_step(
    p_step_id uuid,
    p_responsible_name text DEFAULT NULL,
    p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_production', 'mod_crm', 'mod_finance', 'mod_logistics'
AS $function$
DECLARE
    v_order_id        UUID;
    v_item_id         UUID;
    v_hub_id          UUID;
    v_order_status    TEXT;
    v_item_status     TEXT;
    v_archived        BOOLEAN;
    v_already_done    BOOLEAN;
    v_pending_steps   INT;
    v_pending_items   INT;
    v_promoted_item   BOOLEAN := false;
    v_promoted_order  BOOLEAN := false;
BEGIN
    -- 1. Localizar OS, item e tenant a partir da etapa
    SELECT os.production_order_id,
           os.order_item_id,
           os.hub_company_id,
           os.is_completed
      INTO v_order_id, v_item_id, v_hub_id, v_already_done
    FROM mod_production.order_steps os
    WHERE os.id = p_step_id;

    IF v_order_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Etapa não encontrada');
    END IF;

    -- 2. Tenant guard (somente Móveis)
    IF v_hub_id IS DISTINCT FROM 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    -- 3. Bloquear OS arquivada / cancelada / concluída / finalizado
    SELECT status, is_archived
      INTO v_order_status, v_archived
    FROM mod_production.orders
    WHERE id = v_order_id;

    IF v_archived OR v_order_status IN ('cancelada', 'concluida', 'finalizado') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'OS arquivada, cancelada, concluída ou finalizada'
        );
    END IF;

    -- 4. Concluir etapa (idempotente)
    IF NOT COALESCE(v_already_done, false) THEN
        UPDATE mod_production.order_steps
           SET is_completed         = true,
               completed_at         = NOW(),
               completed_by         = auth.uid(),
               executor_observation = COALESCE(p_note, executor_observation),
               updated_at           = NOW()
         WHERE id = p_step_id;
    END IF;

    -- 5. Promover item para 'qualidade' quando todas as etapas dele estão concluídas
    IF v_item_id IS NOT NULL THEN
        SELECT COUNT(*) INTO v_pending_steps
        FROM mod_production.order_steps
        WHERE order_item_id = v_item_id
          AND COALESCE(is_completed, false) = false;

        SELECT status INTO v_item_status
        FROM mod_production.order_items
        WHERE id = v_item_id;

        IF v_pending_steps = 0
           AND COALESCE(v_item_status, '') NOT IN ('qualidade', 'concluido', 'cancelado') THEN
            UPDATE mod_production.order_items
               SET status     = 'qualidade',
                   updated_at = NOW()
             WHERE id = v_item_id;
            v_promoted_item := true;
        END IF;
    END IF;

    -- 6. Promover OS para 'quality_check' quando todos os itens estão prontos
    SELECT COUNT(*) INTO v_pending_items
    FROM mod_production.order_items
    WHERE production_order_id = v_order_id
      AND COALESCE(status, '') NOT IN ('qualidade', 'concluido', 'cancelado');

    IF v_pending_items = 0
       AND v_order_status NOT IN (
           'quality_check', 'finalizado', 'concluida', 'cancelada'
       ) THEN
        UPDATE mod_production.orders
           SET status     = 'quality_check',
               updated_at = NOW()
         WHERE id = v_order_id;
        v_promoted_order := true;
        v_order_status   := 'quality_check';
    END IF;

    RETURN jsonb_build_object(
        'success',             true,
        'production_order_id', v_order_id,
        'order_item_id',       v_item_id,
        'status_atual',        v_order_status,
        'item_promoted',       v_promoted_item,
        'order_promoted',      v_promoted_order
    );
END;
$function$;
```

### Garantias mantidas
- Sem `finished_at`.
- Bloqueio inclui `finalizado`.
- `COALESCE(..., '')` aplicado nas duas verificações de status de item.
- Idempotente; não chama `approve_moveis_quality`; não cria entrega/pedido.
- Não toca em views, triggers, logística, Madeiras, financeiro, PDF, frontend.

### Rollback
Reaplicar a definição original (capturada na auditoria) via `CREATE OR REPLACE FUNCTION`. Itens promovidos a `qualidade` e OS promovidas a `quality_check` durante a janela precisariam ser revertidos manualmente.

Aguardando autorização explícita para gerar a migration.