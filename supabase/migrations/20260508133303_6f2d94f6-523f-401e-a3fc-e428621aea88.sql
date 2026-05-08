-- Tenta aprovar o orçamento
UPDATE mod_crm.mod_crm_quotes 
SET status = 'won', updated_at = NOW() 
WHERE id = 'dd00a07e-57e0-4e1b-96cc-426c5ab12634';

-- Verifica o status final e o lançamento financeiro
DO $$
DECLARE
    v_status TEXT;
    v_trans_id UUID;
BEGIN
    SELECT status INTO v_status FROM mod_crm.mod_crm_quotes WHERE id = 'dd00a07e-57e0-4e1b-96cc-426c5ab12634';
    SELECT id INTO v_trans_id FROM mod_finance.transactions WHERE source_ref = 'quote_id:dd00a07e-57e0-4e1b-96cc-426c5ab12634';
    
    RAISE NOTICE 'Status final: %', v_status;
    RAISE NOTICE 'ID Financeiro: %', v_trans_id;
END $$;
