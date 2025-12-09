-- ============================================================================
-- Migração: Migrar dados de tabelas antigas para mod_comercial_contacts
-- Data: 2025-12-09
-- Descrição: Migra dados de mod_marketing_leads, commercial_leads, 
--            mod_comercial_crm_deals, mod_comercial_clientes e customers
--            para a tabela unificada mod_comercial_contacts
-- ============================================================================

DO $$
DECLARE
    v_count INTEGER;
    v_duplicates INTEGER;
BEGIN
    RAISE NOTICE '╔══════════════════════════════════════════════════════════════╗';
    RAISE NOTICE '║  INICIANDO MIGRAÇÃO DE CONTATOS                             ║';
    RAISE NOTICE '╚══════════════════════════════════════════════════════════════╝';

    -- ========================================================================
    -- 1. MIGRAR mod_marketing_leads
    -- ========================================================================
    RAISE NOTICE '║  Migrando mod_marketing_leads...';
    
    INSERT INTO mod_comercial_contacts (
        id,
        name,
        email,
        phone,
        document,
        entity_type,
        status,
        source,
        campaign_id,
        landing_page_id,
        interest,
        budget_range,
        assigned_to,
        owner_id,
        priority,
        notes,
        hub_company_id,
        hub_unit_id,
        company_id,
        created_at,
        updated_at,
        last_contact_at,
        metadata
    )
    SELECT 
        ml.id,
        ml.name,
        ml.email,
        ml.phone,
        NULL as document,
        'CONTACT' as entity_type,
        CASE ml.status
            WHEN 'new' THEN 'prospect'
            WHEN 'contacted' THEN 'lead'
            WHEN 'qualified' THEN 'qualified'
            WHEN 'converted' THEN 'customer'
            WHEN 'lost' THEN 'lost'
            ELSE 'prospect'
        END as status,
        COALESCE(ml.source, 'manual') as source,
        ml.campaign_id,
        ml.landing_page_id,
        ml.interest,
        ml.budget_range,
        ml.assigned_to,
        ml.assigned_to as owner_id,
        'medium' as priority,
        ml.notes,
        ml.hub_company_id,
        ml.hub_unit_id,
        ml.company_id,
        ml.created_at,
        ml.updated_at,
        ml.updated_at as last_contact_at,
        jsonb_build_object(
            'original_table', 'mod_marketing_leads',
            'original_status', ml.status
        ) as metadata
    FROM mod_marketing_leads ml
    WHERE NOT EXISTS (
        SELECT 1 FROM mod_comercial_contacts c 
        WHERE c.id = ml.id
    )
    ON CONFLICT (id) DO NOTHING;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE '║    → % registros migrados de mod_marketing_leads', v_count;

    -- ========================================================================
    -- 2. MIGRAR commercial_leads
    -- ========================================================================
    RAISE NOTICE '║  Migrando commercial_leads...';
    
    INSERT INTO mod_comercial_contacts (
        id,
        name,
        email,
        phone,
        document,
        entity_type,
        status,
        source,
        interest,
        budget_range,
        estimated_value,
        assigned_to,
        owner_id,
        priority,
        notes,
        hub_company_id,
        company_id,
        created_at,
        updated_at,
        last_contact_at,
        metadata
    )
    SELECT 
        cl.id,
        COALESCE(cl.name, 'Contato sem nome') as name,
        cl.email,
        cl.phone,
        cl.document,
        CASE cl.lead_type
            WHEN 'individual' THEN 'PF'
            WHEN 'company' THEN 'PJ'
            ELSE 'CONTACT'
        END as entity_type,
        CASE cl.stage
            WHEN 'lead' THEN 'lead'
            WHEN 'qualified' THEN 'qualified'
            WHEN 'proposal' THEN 'proposal'
            WHEN 'negotiation' THEN 'negotiation'
            WHEN 'won' THEN 'customer'
            WHEN 'lost' THEN 'lost'
            ELSE 'lead'
        END as status,
        COALESCE(cl.source, 'whatsapp') as source,
        NULL as interest,
        NULL as budget_range,
        cl.value as estimated_value,
        cl.owner_id as assigned_to,
        cl.owner_id as owner_id,
        COALESCE(cl.priority, 'medium')::text as priority,
        cl.notes,
        -- Mapear company_id para hub_company_id (se necessário)
        (SELECT id FROM core_hub_companies WHERE id::text = cl.company_id::text LIMIT 1) as hub_company_id,
        cl.company_id,
        cl.created_at,
        cl.updated_at,
        cl.last_contact_at,
        jsonb_build_object(
            'original_table', 'commercial_leads',
            'original_stage', cl.stage,
            'lead_type', cl.lead_type
        ) as metadata
    FROM commercial_leads cl
    WHERE NOT EXISTS (
        SELECT 1 FROM mod_comercial_contacts c 
        WHERE c.id = cl.id
    )
    AND EXISTS (
        SELECT 1 FROM core_hub_companies hc 
        WHERE hc.id::text = cl.company_id::text
    )
    ON CONFLICT (id) DO NOTHING;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE '║    → % registros migrados de commercial_leads', v_count;

    -- ========================================================================
    -- 3. MIGRAR mod_comercial_crm_deals (via client_data)
    -- ========================================================================
    RAISE NOTICE '║  Migrando mod_comercial_crm_deals...';
    
    INSERT INTO mod_comercial_contacts (
        id,
        name,
        email,
        phone,
        document,
        entity_type,
        status,
        source,
        interest,
        budget_range,
        estimated_value,
        assigned_to,
        owner_id,
        priority,
        notes,
        hub_company_id,
        company_id,
        created_at,
        updated_at,
        last_contact_at,
        converted_at,
        metadata
    )
    SELECT 
        gen_random_uuid() as id, -- Novo ID pois deals são diferentes de contatos
        COALESCE(
            (cd.client_data->>'name')::text,
            (cd.client_data->>'nome')::text,
            cd.title,
            'Contato sem nome'
        ) as name,
        (cd.client_data->>'email')::text as email,
        COALESCE(
            (cd.client_data->>'phone')::text,
            (cd.client_data->>'cel')::text,
            (cd.client_data->>'telefone')::text
        ) as phone,
        (cd.client_data->>'document')::text as document,
        'CONTACT' as entity_type,
        CASE cd.stage
            WHEN 'lead' THEN 'lead'
            WHEN 'qualified' THEN 'qualified'
            WHEN 'proposal' THEN 'proposal'
            WHEN 'negotiation' THEN 'negotiation'
            WHEN 'won' THEN 'customer'
            WHEN 'lost' THEN 'lost'
            ELSE 'lead'
        END as status,
        COALESCE(
            (cd.client_data->>'source')::text,
            'manual'
        ) as source,
        (cd.client_data->>'interest')::text as interest,
        (cd.client_data->>'budget_range')::text as budget_range,
        cd.value as estimated_value,
        cd.assigned_to,
        cd.created_by as owner_id,
        COALESCE(cd.priority, 'medium')::text as priority,
        cd.description as notes,
        cd.hub_company_id,
        cd.company_id,
        cd.created_at,
        cd.updated_at,
        cd.updated_at as last_contact_at,
        cd.actual_close_date as converted_at,
        jsonb_build_object(
            'original_table', 'mod_comercial_crm_deals',
            'original_deal_id', cd.id,
            'funnel_id', cd.funnel_id,
            'original_stage', cd.stage,
            'client_data', cd.client_data
        ) as metadata
    FROM mod_comercial_crm_deals cd
    WHERE cd.client_data IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM mod_comercial_contacts c 
        WHERE c.metadata->>'original_deal_id' = cd.id::text
    )
    ON CONFLICT DO NOTHING;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE '║    → % registros migrados de mod_comercial_crm_deals', v_count;

    -- ========================================================================
    -- 4. MIGRAR mod_comercial_clientes
    -- ========================================================================
    RAISE NOTICE '║  Migrando mod_comercial_clientes...';
    
    INSERT INTO mod_comercial_contacts (
        id,
        name,
        email,
        phone,
        document,
        entity_type,
        status,
        source,
        address,
        street_type,
        street_name,
        number,
        block,
        lot,
        neighborhood,
        condominium,
        km,
        city,
        hub_company_id,
        hub_unit_id,
        company_id,
        created_at,
        updated_at,
        metadata
    )
    SELECT 
        c.id,
        c.name,
        c.email,
        c.phone,
        c.document,
        COALESCE(c.customer_type, 'PF') as entity_type,
        'customer' as status, -- Todos são clientes
        'manual' as source,
        c.address,
        c.street_type,
        c.street_name,
        c.number,
        c.block,
        c.lot,
        c.neighborhood,
        c.condominium,
        c.km,
        c.city,
        c.hub_company_id,
        c.hub_unit_id,
        c.company_id,
        c.created_at,
        c.updated_at,
        jsonb_build_object(
            'original_table', 'mod_comercial_clientes',
            'customer_type', c.customer_type
        ) as metadata
    FROM mod_comercial_clientes c
    WHERE NOT EXISTS (
        SELECT 1 FROM mod_comercial_contacts cont 
        WHERE cont.id = c.id
    )
    ON CONFLICT (id) DO NOTHING;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE '║    → % registros migrados de mod_comercial_clientes', v_count;

    -- ========================================================================
    -- 5. MIGRAR customers (legado)
    -- ========================================================================
    RAISE NOTICE '║  Migrando customers (legado)...';
    
    INSERT INTO mod_comercial_contacts (
        id,
        name,
        email,
        phone,
        document,
        entity_type,
        status,
        source,
        address,
        hub_company_id,
        company_id,
        created_at,
        updated_at,
        metadata
    )
    SELECT 
        c.id,
        c.name,
        c.email,
        c.phone,
        c.document,
        'CONTACT' as entity_type,
        'customer' as status,
        'manual' as source,
        c.address,
        -- Mapear company_id para hub_company_id
        (SELECT id FROM core_hub_companies WHERE id::text = c.company_id::text LIMIT 1) as hub_company_id,
        c.company_id,
        c.created_at,
        c.updated_at,
        jsonb_build_object(
            'original_table', 'customers'
        ) as metadata
    FROM customers c
    WHERE NOT EXISTS (
        SELECT 1 FROM mod_comercial_contacts cont 
        WHERE cont.id = c.id
    )
    AND EXISTS (
        SELECT 1 FROM core_hub_companies hc 
        WHERE hc.id::text = c.company_id::text
    )
    ON CONFLICT (id) DO NOTHING;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RAISE NOTICE '║    → % registros migrados de customers', v_count;

    -- ========================================================================
    -- 6. DEDUPLICAR CONTATOS (por email, phone ou document)
    -- ========================================================================
    RAISE NOTICE '║  Verificando duplicatas...';
    
    -- Identificar duplicatas por email
    WITH duplicates_email AS (
        SELECT 
            email,
            array_agg(id ORDER BY created_at) as ids,
            count(*) as cnt
        FROM mod_comercial_contacts
        WHERE email IS NOT NULL 
        AND email != ''
        AND is_active = true
        GROUP BY email
        HAVING count(*) > 1
    )
    SELECT count(*) INTO v_duplicates FROM duplicates_email;
    
    RAISE NOTICE '║    → % grupos de duplicatas por email encontrados', v_duplicates;

    -- Identificar duplicatas por phone
    WITH duplicates_phone AS (
        SELECT 
            phone,
            array_agg(id ORDER BY created_at) as ids,
            count(*) as cnt
        FROM mod_comercial_contacts
        WHERE phone IS NOT NULL 
        AND phone != ''
        AND is_active = true
        GROUP BY phone
        HAVING count(*) > 1
    )
    SELECT count(*) INTO v_duplicates FROM duplicates_phone;
    
    RAISE NOTICE '║    → % grupos de duplicatas por telefone encontrados', v_duplicates;

    -- Identificar duplicatas por document
    WITH duplicates_doc AS (
        SELECT 
            document,
            array_agg(id ORDER BY created_at) as ids,
            count(*) as cnt
        FROM mod_comercial_contacts
        WHERE document IS NOT NULL 
        AND document != ''
        AND is_active = true
        GROUP BY document
        HAVING count(*) > 1
    )
    SELECT count(*) INTO v_duplicates FROM duplicates_doc;
    
    RAISE NOTICE '║    → % grupos de duplicatas por documento encontrados', v_duplicates;

    -- ========================================================================
    -- 7. RESUMO FINAL
    -- ========================================================================
    SELECT COUNT(*) INTO v_count FROM mod_comercial_contacts;
    
    RAISE NOTICE '║';
    RAISE NOTICE '║  RESUMO DA MIGRAÇÃO:';
    RAISE NOTICE '║    → Total de contatos em mod_comercial_contacts: %', v_count;
    RAISE NOTICE '║';
    RAISE NOTICE '╚══════════════════════════════════════════════════════════════╝';
    RAISE NOTICE 'Migração concluída!';

EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Erro na migração: %', SQLERRM;
END $$;

