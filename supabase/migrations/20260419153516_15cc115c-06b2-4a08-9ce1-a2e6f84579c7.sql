DO $$
DECLARE
  v_company RECORD;
  v_centers text[] := ARRAY['Corte', 'Montagem', 'Acabamento', 'Expedição'];
  v_center text;
BEGIN
  FOR v_company IN
    SELECT id FROM core.core_companies
    WHERE code IN ('MOVEIS', 'MADEIRAS')
       OR trade_name ILIKE '%móveis%'
       OR trade_name ILIKE '%madeiras%'
  LOOP
    FOREACH v_center IN ARRAY v_centers
    LOOP
      INSERT INTO mod_production.work_centers (hub_company_id, name, type, hourly_rate, active)
      SELECT v_company.id, v_center, 'labor', 0, true
      WHERE NOT EXISTS (
        SELECT 1 FROM mod_production.work_centers
        WHERE hub_company_id = v_company.id AND name = v_center
      );
    END LOOP;
  END LOOP;
END $$;