-- Reset cirúrgico do orçamento ORC-2026-MO62ZNMV para draft
-- Triggers existentes (trg_auto_gen_os_crm, trg_auto_generate_os_on_crm_quote) só atuam quando status muda para approved/won, não revertem para draft.
UPDATE mod_crm.mod_crm_quotes
   SET status = 'draft',
       order_number = NULL,
       converted_at = NULL,
       updated_at = now()
 WHERE id = '12203393-4fff-4337-af73-c8aa631b12ea';