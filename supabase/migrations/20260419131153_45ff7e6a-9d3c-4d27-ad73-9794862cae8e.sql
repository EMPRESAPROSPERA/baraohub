DROP VIEW IF EXISTS public.vw_mod_crm_customers CASCADE;

CREATE VIEW public.vw_mod_crm_customers
WITH (security_invoker = true) AS
SELECT
  c.id,
  c.name,
  c.document,
  c.phone,
  c.email,
  c.address,
  c.city,
  c.state,
  c.zip_code,
  c.neighborhood,
  c.street_type,
  c.street_name,
  c.number,
  c.complement,
  c.reference,
  c.customer_type,
  c.hub_company_id,
  c.hub_company_id AS company_id,
  c.hub_unit_id,
  c.is_active,
  c.phone_secondary,
  c.phone_type,
  c.phone_whatsapp,
  c.phone_secondary_type,
  c.phone_secondary_whatsapp,
  c.block,
  c.lot,
  c.condominium,
  c.km,
  c.created_at,
  c.updated_at,
  COALESCE(
    NULLIF(CONCAT_WS(', ',
      NULLIF(CONCAT_WS(' ', c.street_type, c.street_name), ''),
      NULLIF(c.number, ''),
      NULLIF(c.neighborhood, ''),
      NULLIF(c.city, ''),
      NULLIF(c.state, '')
    ), ''),
    c.address,
    ''
  ) AS full_address
FROM mod_crm.customers c;

CREATE OR REPLACE FUNCTION public.fn_vw_mod_crm_customers_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
DECLARE
  inserted_row mod_crm.customers%ROWTYPE;
  effective_company_id uuid;
BEGIN
  effective_company_id := COALESCE(NEW.hub_company_id, NEW.company_id);

  INSERT INTO mod_crm.customers (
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
    block,
    lot,
    condominium,
    km,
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
    phone_secondary_whatsapp
  ) VALUES (
    NEW.name,
    NEW.document,
    NEW.phone,
    NEW.email,
    NEW.address,
    NEW.city,
    NEW.state,
    NEW.zip_code,
    NEW.neighborhood,
    NEW.street_type,
    NEW.street_name,
    NEW.number,
    NEW.block,
    NEW.lot,
    NEW.condominium,
    NEW.km,
    NEW.complement,
    NEW.reference,
    NEW.customer_type,
    effective_company_id,
    NEW.hub_unit_id,
    COALESCE(NEW.is_active, true),
    NEW.phone_secondary,
    NEW.phone_type,
    NEW.phone_whatsapp,
    NEW.phone_secondary_type,
    NEW.phone_secondary_whatsapp
  )
  RETURNING * INTO inserted_row;

  NEW.id := inserted_row.id;
  NEW.name := inserted_row.name;
  NEW.document := inserted_row.document;
  NEW.phone := inserted_row.phone;
  NEW.email := inserted_row.email;
  NEW.address := inserted_row.address;
  NEW.city := inserted_row.city;
  NEW.state := inserted_row.state;
  NEW.zip_code := inserted_row.zip_code;
  NEW.neighborhood := inserted_row.neighborhood;
  NEW.street_type := inserted_row.street_type;
  NEW.street_name := inserted_row.street_name;
  NEW.number := inserted_row.number;
  NEW.complement := inserted_row.complement;
  NEW.reference := inserted_row.reference;
  NEW.customer_type := inserted_row.customer_type;
  NEW.hub_company_id := inserted_row.hub_company_id;
  NEW.company_id := inserted_row.hub_company_id;
  NEW.hub_unit_id := inserted_row.hub_unit_id;
  NEW.is_active := inserted_row.is_active;
  NEW.phone_secondary := inserted_row.phone_secondary;
  NEW.phone_type := inserted_row.phone_type;
  NEW.phone_whatsapp := inserted_row.phone_whatsapp;
  NEW.phone_secondary_type := inserted_row.phone_secondary_type;
  NEW.phone_secondary_whatsapp := inserted_row.phone_secondary_whatsapp;
  NEW.block := inserted_row.block;
  NEW.lot := inserted_row.lot;
  NEW.condominium := inserted_row.condominium;
  NEW.km := inserted_row.km;
  NEW.created_at := inserted_row.created_at;
  NEW.updated_at := inserted_row.updated_at;
  NEW.full_address := COALESCE(
    NULLIF(CONCAT_WS(', ',
      NULLIF(CONCAT_WS(' ', inserted_row.street_type, inserted_row.street_name), ''),
      NULLIF(inserted_row.number, ''),
      NULLIF(inserted_row.neighborhood, ''),
      NULLIF(inserted_row.city, ''),
      NULLIF(inserted_row.state, '')
    ), ''),
    inserted_row.address,
    ''
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_vw_mod_crm_customers_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
DECLARE
  updated_row mod_crm.customers%ROWTYPE;
  effective_company_id uuid;
BEGIN
  effective_company_id := COALESCE(NEW.hub_company_id, NEW.company_id, OLD.hub_company_id, OLD.company_id);

  UPDATE mod_crm.customers AS t
  SET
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
    block = NEW.block,
    lot = NEW.lot,
    condominium = NEW.condominium,
    km = NEW.km,
    complement = NEW.complement,
    reference = NEW.reference,
    customer_type = NEW.customer_type,
    hub_company_id = effective_company_id,
    hub_unit_id = NEW.hub_unit_id,
    is_active = COALESCE(NEW.is_active, t.is_active),
    phone_secondary = NEW.phone_secondary,
    phone_type = NEW.phone_type,
    phone_whatsapp = NEW.phone_whatsapp,
    phone_secondary_type = NEW.phone_secondary_type,
    phone_secondary_whatsapp = NEW.phone_secondary_whatsapp,
    updated_at = now()
  WHERE t.id = OLD.id
  RETURNING t.* INTO updated_row;

  NEW.id := updated_row.id;
  NEW.name := updated_row.name;
  NEW.document := updated_row.document;
  NEW.phone := updated_row.phone;
  NEW.email := updated_row.email;
  NEW.address := updated_row.address;
  NEW.city := updated_row.city;
  NEW.state := updated_row.state;
  NEW.zip_code := updated_row.zip_code;
  NEW.neighborhood := updated_row.neighborhood;
  NEW.street_type := updated_row.street_type;
  NEW.street_name := updated_row.street_name;
  NEW.number := updated_row.number;
  NEW.complement := updated_row.complement;
  NEW.reference := updated_row.reference;
  NEW.customer_type := updated_row.customer_type;
  NEW.hub_company_id := updated_row.hub_company_id;
  NEW.company_id := updated_row.hub_company_id;
  NEW.hub_unit_id := updated_row.hub_unit_id;
  NEW.is_active := updated_row.is_active;
  NEW.phone_secondary := updated_row.phone_secondary;
  NEW.phone_type := updated_row.phone_type;
  NEW.phone_whatsapp := updated_row.phone_whatsapp;
  NEW.phone_secondary_type := updated_row.phone_secondary_type;
  NEW.phone_secondary_whatsapp := updated_row.phone_secondary_whatsapp;
  NEW.block := updated_row.block;
  NEW.lot := updated_row.lot;
  NEW.condominium := updated_row.condominium;
  NEW.km := updated_row.km;
  NEW.created_at := updated_row.created_at;
  NEW.updated_at := updated_row.updated_at;
  NEW.full_address := COALESCE(
    NULLIF(CONCAT_WS(', ',
      NULLIF(CONCAT_WS(' ', updated_row.street_type, updated_row.street_name), ''),
      NULLIF(updated_row.number, ''),
      NULLIF(updated_row.neighborhood, ''),
      NULLIF(updated_row.city, ''),
      NULLIF(updated_row.state, '')
    ), ''),
    updated_row.address,
    ''
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_vw_mod_crm_customers_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
BEGIN
  DELETE FROM mod_crm.customers WHERE id = OLD.id;
  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_vw_mod_crm_customers_insert
INSTEAD OF INSERT ON public.vw_mod_crm_customers
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_crm_customers_insert();

CREATE TRIGGER trg_vw_mod_crm_customers_update
INSTEAD OF UPDATE ON public.vw_mod_crm_customers
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_crm_customers_update();

CREATE TRIGGER trg_vw_mod_crm_customers_delete
INSTEAD OF DELETE ON public.vw_mod_crm_customers
FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_crm_customers_delete();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_crm_customers TO authenticated;
GRANT SELECT ON public.vw_mod_crm_customers TO anon;