-- 1) Functions: pin search_path (bodies are fully schema-qualified)
ALTER FUNCTION mod_stock.fn_perform_inventory_adjustment(uuid, numeric, jsonb, text, uuid) SET search_path = '';
ALTER FUNCTION mod_stock.get_dimensional_balance(uuid, numeric, numeric, numeric) SET search_path = '';

-- 2) mod_finance: drop blanket policies (existing *_hub_isolation policies remain)
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.accounts_payable;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.accounts_receivable;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.cash_entries;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.chart_of_accounts;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.chart_of_accounts_legacy_archive;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.commission_rules;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.commissions;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.cost_centers;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.cost_profiles;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.fixed_expenses;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.invoices_receivable;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.monthly_targets;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.payment_conditions_legacy;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.payment_terms;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.referral_commissions;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.transfers;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.transfers_legacy_20260104132648;

-- transactions: policy trusted user_metadata; transactions_hub_isolation already covers membership
DROP POLICY IF EXISTS "Tenant isolation for transactions" ON mod_finance.transactions;

-- contas: "authenticated only" -> company membership (hub_company_id is text here)
DROP POLICY IF EXISTS "contas_service_role_all" ON mod_finance.contas;
DROP POLICY IF EXISTS "contas_company_members" ON mod_finance.contas;
CREATE POLICY "contas_company_members" ON mod_finance.contas
  FOR ALL TO authenticated
  USING (
    hub_company_id IN (SELECT uc.company_id::text FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  )
  WITH CHECK (
    hub_company_id IN (SELECT uc.company_id::text FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  );

-- global (no company) chart of accounts rows stay readable to company members
DROP POLICY IF EXISTS "chart_of_accounts_global_read" ON mod_finance.chart_of_accounts;
CREATE POLICY "chart_of_accounts_global_read" ON mod_finance.chart_of_accounts
  FOR SELECT TO authenticated
  USING (hub_company_id IS NULL AND EXISTS (SELECT 1 FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())));

-- 3) mod_stock: drop blanket policies (existing *_hub_isolation policies remain)
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON mod_stock._deprecated_standard_dimensions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON mod_stock._deprecated_standard_lengths;
DROP POLICY IF EXISTS "Enable all access for schemas" ON mod_stock.catalog_dimension_schemas;
DROP POLICY IF EXISTS "Enable all access for company users" ON mod_stock.catalog_dimension_standards;
DROP POLICY IF EXISTS "Allow delete access for authenticated users" ON mod_stock.category_allowed_units;
DROP POLICY IF EXISTS "Allow insert access for authenticated users" ON mod_stock.category_allowed_units;
DROP POLICY IF EXISTS "Allow read access for authenticated users" ON mod_stock.category_allowed_units;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_stock.dof_lotes;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON mod_stock.legacy_stock_balances;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON mod_stock.legacy_stock_balances;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON mod_stock.legacy_stock_balances;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON mod_stock.materials;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON mod_stock.materials;
DROP POLICY IF EXISTS "Enable read access for all users" ON mod_stock.materials;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON mod_stock.materials;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON mod_stock.tags;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON mod_stock.tags;
DROP POLICY IF EXISTS "Enable read access for all users" ON mod_stock.tags;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON mod_stock.tags;
DROP POLICY IF EXISTS "Users can delete images in their company" ON mod_stock.product_images;
DROP POLICY IF EXISTS "Users can insert images to their company" ON mod_stock.product_images;
DROP POLICY IF EXISTS "Users can update images in their company" ON mod_stock.product_images;
DROP POLICY IF EXISTS "Users can view images from their company" ON mod_stock.product_images;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_stock.stock_movements;

-- global (no company) deprecated standards stay readable to company members
DROP POLICY IF EXISTS "deprecated_standard_dimensions_global_read" ON mod_stock._deprecated_standard_dimensions;
CREATE POLICY "deprecated_standard_dimensions_global_read" ON mod_stock._deprecated_standard_dimensions
  FOR SELECT TO authenticated
  USING (hub_company_id IS NULL AND EXISTS (SELECT 1 FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "deprecated_standard_lengths_global_read" ON mod_stock._deprecated_standard_lengths;
CREATE POLICY "deprecated_standard_lengths_global_read" ON mod_stock._deprecated_standard_lengths
  FOR SELECT TO authenticated
  USING (hub_company_id IS NULL AND EXISTS (SELECT 1 FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())));

-- catalog_item_materials: read scoped to company
DROP POLICY IF EXISTS "catalog_item_materials_authenticated_read" ON mod_stock.catalog_item_materials;
CREATE POLICY "catalog_item_materials_authenticated_read" ON mod_stock.catalog_item_materials
  FOR SELECT TO authenticated
  USING (
    hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  );

-- catalog_fiscal_data: follows the company of its catalog item (same id)
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON mod_stock.catalog_fiscal_data;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON mod_stock.catalog_fiscal_data;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON mod_stock.catalog_fiscal_data;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON mod_stock.catalog_fiscal_data;
DROP POLICY IF EXISTS "catalog_fiscal_data_company_members" ON mod_stock.catalog_fiscal_data;
CREATE POLICY "catalog_fiscal_data_company_members" ON mod_stock.catalog_fiscal_data
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM mod_stock.catalog_items ci WHERE ci.id = catalog_fiscal_data.id
            AND ci.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM mod_stock.catalog_items ci WHERE ci.id = catalog_fiscal_data.id
            AND ci.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  );

-- dof_files: follows the company of its DOF lot
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_stock.dof_files;
DROP POLICY IF EXISTS "dof_files_company_members" ON mod_stock.dof_files;
CREATE POLICY "dof_files_company_members" ON mod_stock.dof_files
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM mod_stock.dof_lotes l WHERE l.id = dof_files.dof_lote_id
            AND l.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM mod_stock.dof_lotes l WHERE l.id = dof_files.dof_lote_id
            AND l.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  );

-- product_variation_lengths: follows the company of its variation / product
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON mod_stock.product_variation_lengths;
DROP POLICY IF EXISTS "product_variation_lengths_company_members" ON mod_stock.product_variation_lengths;
CREATE POLICY "product_variation_lengths_company_members" ON mod_stock.product_variation_lengths
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM mod_stock.product_variations pv WHERE pv.id = product_variation_lengths.variation_id
            AND pv.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM mod_stock.catalog_items ci WHERE ci.id = product_variation_lengths.product_id
            AND ci.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM mod_stock.product_variations pv WHERE pv.id = product_variation_lengths.variation_id
            AND pv.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM mod_stock.catalog_items ci WHERE ci.id = product_variation_lengths.product_id
            AND ci.hub_company_id IN (SELECT uc.company_id FROM core.core_user_companies uc WHERE uc.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.role::text IN ('superadmin','admin'))
  );

-- 4) Storage: bind writes to the file owner
ALTER POLICY "dof_documents_owner_update" ON storage.objects
  WITH CHECK (bucket_id = 'dof-documents' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
ALTER POLICY "hr_docs_owner_or_admin_update" ON storage.objects
  WITH CHECK (bucket_id = 'hr-employee-documents' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
ALTER POLICY "quotations_update_company" ON storage.objects
  WITH CHECK (bucket_id = 'quotations' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
ALTER POLICY "product_images_owner_update" ON storage.objects
  WITH CHECK (bucket_id = 'product-images' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
ALTER POLICY "wa_media_owner_update" ON storage.objects
  WITH CHECK (bucket_id = 'whatsapp-media' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
ALTER POLICY "wa_outbox_owner_update" ON storage.objects
  WITH CHECK (bucket_id = 'whatsapp_outbox' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));

-- marketing-creatives
DROP POLICY IF EXISTS "Users can delete their marketing creatives" ON storage.objects;
CREATE POLICY "Users can delete their marketing creatives" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'marketing-creatives' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
DROP POLICY IF EXISTS "Users can update their marketing creatives" ON storage.objects;
CREATE POLICY "Users can update their marketing creatives" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'marketing-creatives' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'marketing-creatives' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));
DROP POLICY IF EXISTS "Usuários autenticados podem fazer upload de criativos" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload marketing creatives for their company" ON storage.objects;
CREATE POLICY "Users can upload marketing creatives for their company" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'marketing-creatives' AND owner = (SELECT auth.uid()));

-- delivery-photos
DROP POLICY IF EXISTS "Authenticated users can upload delivery photos" ON storage.objects;
CREATE POLICY "Authenticated users can upload delivery photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'delivery-photos' AND owner = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users can update their delivery photos" ON storage.objects;
CREATE POLICY "Users can update their delivery photos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'delivery-photos' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'delivery-photos' AND (owner = (SELECT auth.uid()) OR public.core_is_admin_or_superadmin()));