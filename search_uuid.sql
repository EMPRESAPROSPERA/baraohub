DO $$
DECLARE
    r RECORD;
    cnt INT;
BEGIN
    FOR r IN (SELECT table_schema, table_name, column_name 
              FROM information_schema.columns 
              WHERE data_type = 'uuid' 
              AND table_schema NOT IN ('information_schema', 'pg_catalog')) LOOP
        EXECUTE format('SELECT count(*) FROM %I.%I WHERE %I = %L', r.table_schema, r.table_name, r.column_name, '521ab92b-c53c-4f93-84be-bd267142e6e3') INTO cnt;
        IF cnt > 0 THEN
            RAISE NOTICE 'Found in %.% (%)', r.table_schema, r.table_name, r.column_name;
        END IF;
    END LOOP;
END;
$$;
