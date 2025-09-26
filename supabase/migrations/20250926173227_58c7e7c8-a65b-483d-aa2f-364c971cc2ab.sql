-- Create security definer function to check admin roles
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('superadmin', 'admin_grupo')
    AND status = 'approved'
  );
$$;

-- Add admin policies for suppliers
CREATE POLICY "Admins can access all suppliers" 
ON public.suppliers 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for supplier_products
CREATE POLICY "Admins can access all supplier products" 
ON public.supplier_products 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for purchase_orders
CREATE POLICY "Admins can access all purchase orders" 
ON public.purchase_orders 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for products
CREATE POLICY "Admins can access all products" 
ON public.products 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for orders
CREATE POLICY "Admins can access all orders" 
ON public.orders 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for customers
CREATE POLICY "Admins can access all customers" 
ON public.customers 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for deliveries
CREATE POLICY "Admins can access all deliveries" 
ON public.deliveries 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for stock_movements
CREATE POLICY "Admins can access all stock movements" 
ON public.stock_movements 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for marketing_campaigns
CREATE POLICY "Admins can access all marketing campaigns" 
ON public.marketing_campaigns 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for leads
CREATE POLICY "Admins can access all leads" 
ON public.leads 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for sales
CREATE POLICY "Admins can access all sales" 
ON public.sales 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for candidates
CREATE POLICY "Admins can access all candidates" 
ON public.candidates 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for interviews
CREATE POLICY "Admins can access all interviews" 
ON public.interviews 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for interview_answers
CREATE POLICY "Admins can access all interview answers" 
ON public.interview_answers 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for employee_time_tracking
CREATE POLICY "Admins can access all time tracking" 
ON public.employee_time_tracking 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for production_orders
CREATE POLICY "Admins can access all production orders" 
ON public.production_orders 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for vehicles
CREATE POLICY "Admins can access all vehicles" 
ON public.vehicles 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for cash_entries
CREATE POLICY "Admins can access all cash entries" 
ON public.cash_entries 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for ap_bills
CREATE POLICY "Admins can access all ap bills" 
ON public.ap_bills 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for ar_invoices
CREATE POLICY "Admins can access all ar invoices" 
ON public.ar_invoices 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for commissions
CREATE POLICY "Admins can access all commissions" 
ON public.commissions 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for quotes
CREATE POLICY "Admins can access all quotes" 
ON public.quotes 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for order_items
CREATE POLICY "Admins can access all order items" 
ON public.order_items 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for customer_interactions
CREATE POLICY "Admins can access all customer interactions" 
ON public.customer_interactions 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for monthly_targets
CREATE POLICY "Admins can access all monthly targets" 
ON public.monthly_targets 
FOR ALL 
USING (public.is_admin_user());

-- Add admin policies for ad_metrics
CREATE POLICY "Admins can access all ad metrics" 
ON public.ad_metrics 
FOR ALL 
USING (public.is_admin_user());