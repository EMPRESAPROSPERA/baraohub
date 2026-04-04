-- ============================================================
-- Views críticas para Go-Live do Barão das Madeiras (v2 - column order fix)
-- Column order in SELECT must match base table ordinal_position for RETURNING * compatibility
-- ============================================================

-- 1. vw_mod_finance_monthly_targets
-- Base table order: id, year, month, revenue_target, sales_target, leads_target, created_at, updated_at, hub_company_id, hub_unit_id
CREATE OR REPLACE VIEW public.vw_mod_finance_monthly_targets
WITH (security_invoker = on)
AS
SELECT id, year, month, revenue_target, sales_target, leads_target, created_at, updated_at, hub_company_id, hub_unit_id
FROM mod_finance.monthly_targets;

CREATE OR REPLACE RULE vw_mod_finance_monthly_targets_insert AS
  ON INSERT TO public.vw_mod_finance_monthly_targets DO INSTEAD
  INSERT INTO mod_finance.monthly_targets (year, month, revenue_target, sales_target, leads_target, hub_company_id, hub_unit_id)
  VALUES (NEW.year, NEW.month, NEW.revenue_target, NEW.sales_target, NEW.leads_target, NEW.hub_company_id, NEW.hub_unit_id)
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_monthly_targets_update AS
  ON UPDATE TO public.vw_mod_finance_monthly_targets DO INSTEAD
  UPDATE mod_finance.monthly_targets
  SET year = NEW.year, month = NEW.month, revenue_target = NEW.revenue_target,
      sales_target = NEW.sales_target, leads_target = NEW.leads_target, updated_at = now()
  WHERE id = OLD.id
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_monthly_targets_delete AS
  ON DELETE TO public.vw_mod_finance_monthly_targets DO INSTEAD
  DELETE FROM mod_finance.monthly_targets WHERE id = OLD.id RETURNING *;

-- 2. vw_mod_finance_sales
-- Base table order: id, user_id, amount, customer_name, product_description, sale_date, status, created_at, updated_at, hub_company_id, hub_unit_id
CREATE OR REPLACE VIEW public.vw_mod_finance_sales
WITH (security_invoker = on)
AS
SELECT id, user_id, amount, customer_name, product_description, sale_date, status, created_at, updated_at, hub_company_id, hub_unit_id
FROM mod_finance.mod_finance_sales;

CREATE OR REPLACE RULE vw_mod_finance_sales_insert AS
  ON INSERT TO public.vw_mod_finance_sales DO INSTEAD
  INSERT INTO mod_finance.mod_finance_sales (user_id, amount, customer_name, product_description, sale_date, status, hub_company_id, hub_unit_id)
  VALUES (NEW.user_id, NEW.amount, NEW.customer_name, NEW.product_description, NEW.sale_date, NEW.status, NEW.hub_company_id, NEW.hub_unit_id)
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_sales_update AS
  ON UPDATE TO public.vw_mod_finance_sales DO INSTEAD
  UPDATE mod_finance.mod_finance_sales
  SET amount = NEW.amount, customer_name = NEW.customer_name, product_description = NEW.product_description,
      sale_date = NEW.sale_date, status = NEW.status, updated_at = now()
  WHERE id = OLD.id
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_sales_delete AS
  ON DELETE TO public.vw_mod_finance_sales DO INSTEAD
  DELETE FROM mod_finance.mod_finance_sales WHERE id = OLD.id RETURNING *;

-- 3. vw_mod_finance_price_lists
-- Base table order: id, name, channel, rounding_rule, min_mc_percent, created_at, updated_at, hub_company_id
CREATE OR REPLACE VIEW public.vw_mod_finance_price_lists
WITH (security_invoker = on)
AS
SELECT id, name, channel, rounding_rule, min_mc_percent, created_at, updated_at, hub_company_id
FROM mod_crm.price_lists;

CREATE OR REPLACE RULE vw_mod_finance_price_lists_insert AS
  ON INSERT TO public.vw_mod_finance_price_lists DO INSTEAD
  INSERT INTO mod_crm.price_lists (name, channel, rounding_rule, min_mc_percent, hub_company_id)
  VALUES (NEW.name, NEW.channel, NEW.rounding_rule, NEW.min_mc_percent, NEW.hub_company_id)
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_price_lists_update AS
  ON UPDATE TO public.vw_mod_finance_price_lists DO INSTEAD
  UPDATE mod_crm.price_lists
  SET name = NEW.name, channel = NEW.channel, rounding_rule = NEW.rounding_rule,
      min_mc_percent = NEW.min_mc_percent, updated_at = now()
  WHERE id = OLD.id
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_price_lists_delete AS
  ON DELETE TO public.vw_mod_finance_price_lists DO INSTEAD
  DELETE FROM mod_crm.price_lists WHERE id = OLD.id RETURNING *;

-- 4. vw_mod_finance_price_list_items
-- Base table order: id, price_list_id, product_id, sell_unit, target_margin_percent, suggested_price, calc_snapshot, created_at, updated_at
CREATE OR REPLACE VIEW public.vw_mod_finance_price_list_items
WITH (security_invoker = on)
AS
SELECT id, price_list_id, product_id, sell_unit, target_margin_percent, suggested_price, calc_snapshot, created_at, updated_at
FROM mod_crm.price_list_items;

CREATE OR REPLACE RULE vw_mod_finance_price_list_items_insert AS
  ON INSERT TO public.vw_mod_finance_price_list_items DO INSTEAD
  INSERT INTO mod_crm.price_list_items (price_list_id, product_id, sell_unit, target_margin_percent, suggested_price, calc_snapshot)
  VALUES (NEW.price_list_id, NEW.product_id, NEW.sell_unit, NEW.target_margin_percent, NEW.suggested_price, NEW.calc_snapshot)
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_price_list_items_update AS
  ON UPDATE TO public.vw_mod_finance_price_list_items DO INSTEAD
  UPDATE mod_crm.price_list_items
  SET sell_unit = NEW.sell_unit, target_margin_percent = NEW.target_margin_percent,
      suggested_price = NEW.suggested_price, calc_snapshot = NEW.calc_snapshot, updated_at = now()
  WHERE id = OLD.id
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_finance_price_list_items_delete AS
  ON DELETE TO public.vw_mod_finance_price_list_items DO INSTEAD
  DELETE FROM mod_crm.price_list_items WHERE id = OLD.id RETURNING *;

-- 5. vw_mod_stock_grades
-- Base table order: id, name, description, active, created_at, updated_at, hub_company_id
CREATE OR REPLACE VIEW public.vw_mod_stock_grades
WITH (security_invoker = on)
AS
SELECT id, name, description, active, created_at, updated_at, hub_company_id
FROM mod_rh.grades;

CREATE OR REPLACE RULE vw_mod_stock_grades_insert AS
  ON INSERT TO public.vw_mod_stock_grades DO INSTEAD
  INSERT INTO mod_rh.grades (name, description, active, hub_company_id)
  VALUES (NEW.name, NEW.description, NEW.active, NEW.hub_company_id)
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_stock_grades_update AS
  ON UPDATE TO public.vw_mod_stock_grades DO INSTEAD
  UPDATE mod_rh.grades
  SET name = NEW.name, description = NEW.description, active = NEW.active, updated_at = now()
  WHERE id = OLD.id
  RETURNING *;

CREATE OR REPLACE RULE vw_mod_stock_grades_delete AS
  ON DELETE TO public.vw_mod_stock_grades DO INSTEAD
  DELETE FROM mod_rh.grades WHERE id = OLD.id RETURNING *;