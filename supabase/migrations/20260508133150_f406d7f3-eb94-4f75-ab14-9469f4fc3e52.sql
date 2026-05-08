-- 1. Corrigir a função especializada da Barão dos Móveis
CREATE OR REPLACE FUNCTION public.create_moveis_finance_from_quote(p_quote_id UUID)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public, mod_crm, mod_finance
AS $function$
DECLARE
    v_quote RECORD;
    v_transaction_id UUID;
BEGIN
    -- Busca detalhes do orçamento
    SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Orçamento não encontrado');
    END IF;

    -- Validação obrigatória de hub_company_id da Barão dos Móveis
    IF v_quote.hub_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RAISE EXCEPTION 'Esta RPC é exclusiva da Barão dos Móveis';
    END IF;

    -- Verificação de idempotência: evita duplicidade
    SELECT id INTO v_transaction_id FROM mod_finance.transactions WHERE source_ref = 'quote_id:' || p_quote_id;
    IF v_transaction_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', true, 'transaction_id', v_transaction_id, 'message', 'Lançamento financeiro já existe');
    END IF;

    -- Inserção no financeiro (hub_unit_id removido pois não existe no orçamento)
    INSERT INTO mod_finance.transactions (
        hub_company_id, 
        hub_unit_id, 
        date, 
        type, 
        amount, 
        source_ref, 
        description, 
        customer_supplier_id, 
        status, 
        created_at, 
        updated_at
    ) VALUES (
        v_quote.hub_company_id, 
        NULL, 
        CURRENT_DATE, 
        'receita', 
        COALESCE(v_quote.amount_net, 0), 
        'quote_id:' || p_quote_id, 
        'Venda - Orçamento #' || v_quote.quote_number, 
        v_quote.customer_id, 
        'pendente', 
        NOW(), 
        NOW()
    ) RETURNING id INTO v_transaction_id;

    RETURN jsonb_build_object('success', true, 'transaction_id', v_transaction_id);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$function$;

-- 2. Corrigir a função genérica de trigger do CRM
CREATE OR REPLACE FUNCTION public.fn_create_finance_from_quote()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public, mod_crm, mod_finance
AS $function$
DECLARE
    v_transaction_id UUID;
BEGIN
    -- Dispara quando status muda para approved, won ou ACCEPTED
    IF (NEW.status IN ('approved', 'won', 'ACCEPTED') AND (OLD.status IS NULL OR OLD.status NOT IN ('approved', 'won', 'ACCEPTED'))) THEN
        
        -- Idempotência: verifica se já existe lançamento para este orçamento
        SELECT id INTO v_transaction_id FROM mod_finance.transactions WHERE source_ref = 'quote_id:' || NEW.id;
        
        IF v_transaction_id IS NULL THEN
            -- NEW.hub_unit_id REMOVIDO pois a coluna não existe em mod_crm_quotes
            INSERT INTO mod_finance.transactions (
                hub_company_id,
                hub_unit_id,
                date,
                type,
                amount,
                source_ref,
                description,
                customer_supplier_id,
                status,
                created_at,
                updated_at
            ) VALUES (
                NEW.hub_company_id,
                NULL, 
                CURRENT_DATE,
                'receita',
                COALESCE(NEW.amount_net, 0),
                'quote_id:' || NEW.id,
                'Venda - Orçamento #' || NEW.quote_number,
                NEW.customer_id,
                'pendente',
                NOW(),
                NOW()
            );
        END IF;
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    -- Garante que o erro financeiro não bloqueie a aprovação do orçamento na UI
    RAISE WARNING 'Erro ao criar financeiro automático: %', SQLERRM;
    RETURN NEW;
END;
$function$;

-- 3. Reforçar a trigger específica da Barão dos Móveis
CREATE OR REPLACE FUNCTION public.fn_moveis_trigger_finance_auto()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public, mod_crm, mod_finance
AS $function$
BEGIN
    -- Exclusivo para Barão dos Móveis
    IF (NEW.status = 'won' AND (OLD.status IS NULL OR OLD.status != 'won')) 
       AND NEW.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        -- Chama a função especializada que já trata idempotência e campos ausentes
        PERFORM public.create_moveis_finance_from_quote(NEW.id);
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Erro no trigger financeiro Móveis: %', SQLERRM;
    RETURN NEW;
END;
$function$;
