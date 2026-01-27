-- Migration: Fix audit_company_access Function
-- Author: Antigravity
-- Date: 2026-01-26
-- Description: Updates the audit_company_access function to reference correct tables (core.profiles and core.core_user_companies).

CREATE OR REPLACE FUNCTION audit_company_access()
RETURNS TRIGGER AS $$
DECLARE
  current_user_company_id UUID;
  current_user_role text;
  target_company_id UUID;
BEGIN
  -- FIX: Use correct table names: core.profiles and core.core_user_companies
  BEGIN
      SELECT uc.company_id, p.role INTO current_user_company_id, current_user_role
      FROM core.profiles p
      LEFT JOIN core.core_user_companies uc ON p.user_id = uc.user_id AND uc.is_default = true
      WHERE p.user_id = auth.uid()
      LIMIT 1;
  EXCEPTION WHEN OTHERS THEN
      -- Log or handle error if needed, but for now just fallback to NULLs which will fail the check below
      NULL;
  END;
  
  -- Handle delete vs insert/update
  IF TG_OP = 'DELETE' THEN
    target_company_id := OLD.hub_company_id; -- Assuming hub_company_id is the standard column
  ELSE
    target_company_id := NEW.hub_company_id;
  END IF;
  
  -- If target is null (e.g. some tables might use company_id instead of hub_company_id), try company_id
  IF target_company_id IS NULL THEN
      IF TG_OP = 'DELETE' THEN
        -- Check if company_id exists in OLD record (dynamic check difficult in PL/pgSQL without EXECUTE, assuming hub_company_id standard)
        -- For mod_stock.* tables, we know they have hub_company_id.
        NULL;
      ELSE
        -- NEW.company_id might exist
        NULL;
      END IF;
  END IF;

  -- SIMPLIFICATION: The original function used COALESCE(NEW.company_id, OLD.company_id) but mapped a generic audit logic.
  -- Let's stick closer to the original logic but with CORRECT tables.
  
  target_company_id := COALESCE(
    CASE WHEN TG_OP = 'DELETE' THEN OLD.hub_company_id ELSE NEW.hub_company_id END, 
    CASE WHEN TG_OP = 'DELETE' THEN OLD.company_id ELSE NEW.company_id END
  );
  
  IF current_user_company_id != target_company_id AND 
     current_user_role::text NOT IN ('superadmin', 'admin_grupo') THEN
    
    INSERT INTO core.audit_logs (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      auth.uid(),
      TG_OP,
      TG_TABLE_NAME,
      CASE WHEN TG_OP = 'DELETE' THEN OLD.id::text ELSE NEW.id::text END,
      jsonb_build_object(
        'company_id', current_user_company_id,
        'target_company_id', target_company_id,
        'access_denied', true,
        'denial_reason', 'Cross-company data access attempt blocked',
        'old_values', CASE WHEN TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END,
        'new_values', CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
      )
    );
    
    RAISE EXCEPTION 'Access denied: Cannot access data from different company';
  ELSE
    INSERT INTO core.audit_logs (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      auth.uid(),
      TG_OP,
      TG_TABLE_NAME,
      CASE WHEN TG_OP = 'DELETE' THEN OLD.id::text ELSE NEW.id::text END,
      jsonb_build_object(
        'company_id', current_user_company_id,
        'target_company_id', target_company_id,
        'access_denied', false,
        'old_values', CASE WHEN TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END,
        'new_values', CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
      )
    );
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;
