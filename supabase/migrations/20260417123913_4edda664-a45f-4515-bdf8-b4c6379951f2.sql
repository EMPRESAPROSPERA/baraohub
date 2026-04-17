
-- INSTEAD OF rules to allow INSERT/DELETE through the public views
CREATE OR REPLACE RULE vw_mod_finance_chart_categories_insert AS
ON INSERT TO public.vw_mod_finance_chart_categories DO INSTEAD
  INSERT INTO mod_finance.chart_categories (id, hub_company_id, name, account_type, created_at)
  VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.hub_company_id,
    NEW.name,
    NEW.account_type,
    COALESCE(NEW.created_at, now())
  )
  RETURNING id, hub_company_id, name, account_type, created_at;

CREATE OR REPLACE RULE vw_mod_finance_chart_categories_delete AS
ON DELETE TO public.vw_mod_finance_chart_categories DO INSTEAD
  DELETE FROM mod_finance.chart_categories WHERE id = OLD.id
  RETURNING id, hub_company_id, name, account_type, created_at;

CREATE OR REPLACE RULE vw_mod_finance_chart_subcategories_insert AS
ON INSERT TO public.vw_mod_finance_chart_subcategories DO INSTEAD
  INSERT INTO mod_finance.chart_subcategories (id, hub_company_id, category_id, name, created_at)
  VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.hub_company_id,
    NEW.category_id,
    NEW.name,
    COALESCE(NEW.created_at, now())
  )
  RETURNING id, hub_company_id, category_id, name, created_at;

CREATE OR REPLACE RULE vw_mod_finance_chart_subcategories_delete AS
ON DELETE TO public.vw_mod_finance_chart_subcategories DO INSTEAD
  DELETE FROM mod_finance.chart_subcategories WHERE id = OLD.id
  RETURNING id, hub_company_id, category_id, name, created_at;
