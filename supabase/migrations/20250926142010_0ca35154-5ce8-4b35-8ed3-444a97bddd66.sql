-- Atualiza políticas RLS para garantir que usuários só vejam dados de sua empresa

-- Exemplo para tabela profiles - garante que usuários só vejam perfis da mesma empresa (exceto admins)
DROP POLICY IF EXISTS "Usuários podem ver seu próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin and admins can view all profiles" ON public.profiles;

CREATE POLICY "Users can view profiles from their company" ON public.profiles
FOR SELECT USING (
  auth.uid() = user_id OR 
  (public.get_current_user_role() = 'superadmin'::user_role) OR 
  (public.get_current_user_role() = 'admin_grupo'::user_role) OR
  (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()))
);

-- Política para customers - só ver clientes da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.customers;
CREATE POLICY "Users can access customers from their company" ON public.customers
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para orders - só ver pedidos da mesma empresa  
DROP POLICY IF EXISTS "Users can access data from their company" ON public.orders;
CREATE POLICY "Users can access orders from their company" ON public.orders
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para products - só ver produtos da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.products;
CREATE POLICY "Users can access products from their company" ON public.products
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para leads - só ver leads da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.leads;
CREATE POLICY "Users can access leads from their company" ON public.leads
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para suppliers - só ver fornecedores da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.suppliers;
CREATE POLICY "Users can access suppliers from their company" ON public.suppliers
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para vehicles - só ver veículos da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.vehicles;
CREATE POLICY "Users can access vehicles from their company" ON public.vehicles
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para sales - só ver vendas da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.sales;
CREATE POLICY "Users can access sales from their company" ON public.sales
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para marketing_campaigns - só ver campanhas da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.marketing_campaigns;
CREATE POLICY "Users can access marketing_campaigns from their company" ON public.marketing_campaigns
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para deliveries - só ver entregas da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.deliveries;
CREATE POLICY "Users can access deliveries from their company" ON public.deliveries
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para production_orders - só ver ordens de produção da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.production_orders;
CREATE POLICY "Users can access production_orders from their company" ON public.production_orders
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para cash_entries - só ver entradas de caixa da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.cash_entries;
CREATE POLICY "Users can access cash_entries from their company" ON public.cash_entries
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para monthly_targets - só ver metas da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.monthly_targets;
CREATE POLICY "Users can access monthly_targets from their company" ON public.monthly_targets
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para purchase_orders - só ver ordens de compra da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.purchase_orders;
CREATE POLICY "Users can access purchase_orders from their company" ON public.purchase_orders
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para quotes - só ver cotações da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.quotes;
CREATE POLICY "Users can access quotes from their company" ON public.quotes
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para customer_interactions - só ver interações da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.customer_interactions;
CREATE POLICY "Users can access customer_interactions from their company" ON public.customer_interactions
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para campaigns - só ver campanhas da mesma empresa
DROP POLICY IF EXISTS "Users can access data from their company" ON public.campaigns;
CREATE POLICY "Users can access campaigns from their company" ON public.campaigns
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para candidates - só ver candidatos da mesma empresa
DROP POLICY IF EXISTS "Users can access candidates from their company" ON public.candidates;
CREATE POLICY "Users can access candidates from their company" ON public.candidates
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para interviews - só ver entrevistas da mesma empresa
DROP POLICY IF EXISTS "Users can access interviews from their company" ON public.interviews;
CREATE POLICY "Users can access interviews from their company" ON public.interviews
FOR ALL USING (
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
);

-- Política para employee_time_tracking - só ver controle de ponto da mesma empresa ou próprio
DROP POLICY IF EXISTS "Users can access their own time tracking" ON public.employee_time_tracking;
CREATE POLICY "Users can access time_tracking from their company or own" ON public.employee_time_tracking
FOR ALL USING (
  user_id = auth.uid() OR 
  company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin_grupo', 'gerente_rh'))
);