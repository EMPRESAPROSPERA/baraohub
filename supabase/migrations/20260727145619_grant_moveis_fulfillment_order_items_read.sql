-- The Móveis fulfillment view uses security_invoker=true.  Its existing
-- company-isolation RLS policy remains the authority for visible rows; this
-- grant only allows authenticated callers to evaluate the view dependency.
GRANT SELECT ON TABLE mod_production.order_items TO authenticated;
