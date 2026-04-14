
-- View: vw_mod_crm_customers (customers from mod_crm.customers)
CREATE OR REPLACE VIEW public.vw_mod_crm_customers WITH (security_invoker = on) AS
SELECT
  id,
  name,
  document,
  phone,
  email,
  address,
  city,
  state,
  zip_code,
  neighborhood,
  street_type,
  street_name,
  number,
  complement,
  reference,
  customer_type,
  hub_company_id,
  hub_unit_id,
  is_active,
  phone_secondary,
  phone_type,
  phone_whatsapp,
  phone_secondary_type,
  phone_secondary_whatsapp,
  created_at,
  updated_at,
  COALESCE(
    NULLIF(CONCAT_WS(', ', 
      NULLIF(CONCAT_WS(' ', street_type, street_name), ''),
      NULLIF(number, ''),
      NULLIF(neighborhood, ''),
      NULLIF(city, ''),
      NULLIF(state, '')
    ), ''),
    address,
    ''
  ) AS full_address
FROM mod_crm.customers;

-- INSTEAD OF INSERT
CREATE OR REPLACE FUNCTION public.fn_vw_mod_crm_customers_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO mod_crm.customers (
    name, document, phone, email, address, city, state, zip_code,
    neighborhood, street_type, street_name, number, complement,
    reference, customer_type, hub_company_id, hub_unit_id, is_active,
    phone_secondary, phone_type, phone_whatsapp, phone_secondary_type,
    phone_secondary_whatsapp
  ) VALUES (
    NEW.name, NEW.document, NEW.phone, NEW.email, NEW.address,
    NEW.city, NEW.state, NEW.zip_code, NEW.neighborhood,
    NEW.street_type, NEW.street_name, NEW.number, NEW.complement,
    NEW.reference, NEW.customer_type, NEW.hub_company_id,
    NEW.hub_unit_id, COALESCE(NEW.is_active, true),
    NEW.phone_secondary, NEW.phone_type, NEW.phone_whatsapp,
    NEW.phone_secondary_type, NEW.phone_secondary_whatsapp
  )
  RETURNING * INTO NEW;
  NEW.full_address := COALESCE(
    NULLIF(CONCAT_WS(', ', 
      NULLIF(CONCAT_WS(' ', NEW.street_type, NEW.street_name), ''),
      NULLIF(NEW.number, ''),
      NULLIF(NEW.neighborhood, ''),
      NULLIF(NEW.city, ''),
      NULLIF(NEW.state, '')
    ), ''),
    NEW.address,
    ''
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_vw_mod_crm_customers_insert
INSTEAD OF INSERT ON public.vw_mod_crm_customers
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_crm_customers_insert();

-- INSTEAD OF UPDATE
CREATE OR REPLACE FUNCTION public.fn_vw_mod_crm_customers_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE mod_crm.customers SET
    name = NEW.name,
    document = NEW.document,
    phone = NEW.phone,
    email = NEW.email,
    address = NEW.address,
    city = NEW.city,
    state = NEW.state,
    zip_code = NEW.zip_code,
    neighborhood = NEW.neighborhood,
    street_type = NEW.street_type,
    street_name = NEW.street_name,
    number = NEW.number,
    complement = NEW.complement,
    reference = NEW.reference,
    customer_type = NEW.customer_type,
    hub_unit_id = NEW.hub_unit_id,
    is_active = NEW.is_active,
    phone_secondary = NEW.phone_secondary,
    phone_type = NEW.phone_type,
    phone_whatsapp = NEW.phone_whatsapp,
    phone_secondary_type = NEW.phone_secondary_type,
    phone_secondary_whatsapp = NEW.phone_secondary_whatsapp,
    updated_at = now()
  WHERE id = OLD.id
  RETURNING * INTO NEW;
  NEW.full_address := COALESCE(
    NULLIF(CONCAT_WS(', ', 
      NULLIF(CONCAT_WS(' ', NEW.street_type, NEW.street_name), ''),
      NULLIF(NEW.number, ''),
      NULLIF(NEW.neighborhood, ''),
      NULLIF(NEW.city, ''),
      NULLIF(NEW.state, '')
    ), ''),
    NEW.address,
    ''
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_vw_mod_crm_customers_update
INSTEAD OF UPDATE ON public.vw_mod_crm_customers
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_crm_customers_update();

-- INSTEAD OF DELETE
CREATE OR REPLACE FUNCTION public.fn_vw_mod_crm_customers_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM mod_crm.customers WHERE id = OLD.id;
  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_vw_mod_crm_customers_delete
INSTEAD OF DELETE ON public.vw_mod_crm_customers
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_crm_customers_delete();

-- View: vw_mod_finance_payment_terms
CREATE OR REPLACE VIEW public.vw_mod_finance_payment_terms WITH (security_invoker = on) AS
SELECT
  id,
  name,
  description,
  is_active,
  hub_company_id,
  created_at,
  updated_at
FROM mod_finance.payment_terms;

-- INSTEAD OF INSERT
CREATE OR REPLACE FUNCTION public.fn_vw_mod_finance_payment_terms_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO mod_finance.payment_terms (name, description, is_active, hub_company_id)
  VALUES (NEW.name, NEW.description, COALESCE(NEW.is_active, true), NEW.hub_company_id)
  RETURNING * INTO NEW;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_vw_mod_finance_payment_terms_insert
INSTEAD OF INSERT ON public.vw_mod_finance_payment_terms
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_finance_payment_terms_insert();

-- INSTEAD OF UPDATE
CREATE OR REPLACE FUNCTION public.fn_vw_mod_finance_payment_terms_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE mod_finance.payment_terms SET
    name = NEW.name,
    description = NEW.description,
    is_active = NEW.is_active,
    updated_at = now()
  WHERE id = OLD.id
  RETURNING * INTO NEW;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_vw_mod_finance_payment_terms_update
INSTEAD OF UPDATE ON public.vw_mod_finance_payment_terms
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_finance_payment_terms_update();

-- INSTEAD OF DELETE
CREATE OR REPLACE FUNCTION public.fn_vw_mod_finance_payment_terms_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM mod_finance.payment_terms WHERE id = OLD.id;
  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_vw_mod_finance_payment_terms_delete
INSTEAD OF DELETE ON public.vw_mod_finance_payment_terms
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_finance_payment_terms_delete();
