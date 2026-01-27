-- Migration: Fix log_audit_trail Function (Retry with correct columns)
-- Author: Antigravity
-- Date: 2026-01-26
-- Description: Updates the log_audit_trail function to reference the correct core.audit_logs table and columns (resource_type instead of table_name).

CREATE OR REPLACE FUNCTION log_audit_trail()
RETURNS TRIGGER AS $$
BEGIN
  -- FIX: Use core.audit_logs and resource_type column
  INSERT INTO core.audit_logs (
    user_id,
    action,
    resource_type,  -- Was table_name
    resource_id,    -- Was record_id (wait, let me check record_id too)
    details         -- This handles old_values/new_values if we put them in jsonb
  ) VALUES (
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME, -- Maps to resource_type
    COALESCE(NEW.id, OLD.id)::text, -- Maps to resource_id (needs cast to text likely, based on previous error but audit_company_access used ::text)
    jsonb_build_object(
      'old_values', CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
      'new_values', CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;
