UPDATE mod_crm.mod_crm_quotes
   SET status = 'draft',
       order_number = NULL,
       converted_at = NULL,
       updated_at = now()
 WHERE id = '12203393-4fff-4337-af73-c8aa631b12ea';