-- =============================================================================
-- SEED: Padrões Dimensionais para Madeireira
-- Data: 2026-02-19
-- Tabelas: mod_stock.catalog_dimension_shapes, mod_stock.catalog_dimension_schemas
--          mod_stock.catalog_dimension_schema_allowed_units
-- =============================================================================

-- -----------------------------------------------------------------------------
-- PARTE 1: FORMAS GLOBAIS (is_standard = true, hub_company_id = NULL)
-- Formas físicas base que definem como as dimensões são organizadas.
-- Não são por empresa — são do sistema.
-- -----------------------------------------------------------------------------

-- Garantir que hub_company_id permite NULL para formas globais
DO $$ BEGIN
    ALTER TABLE mod_stock.catalog_dimension_shapes
        ALTER COLUMN hub_company_id DROP NOT NULL;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

INSERT INTO mod_stock.catalog_dimension_shapes
    (hub_company_id, name, description, label_width, label_height, label_length,
     order_sequence, is_standard, is_active)
VALUES
    -- Forma 1: Peça Retangular 3D (tábuas, vigas, caibros, sarrafos)
    (NULL, 'Retangular 3D',
     'Peça sólida com três dimensões: espessura, largura e comprimento. Para tábuas, vigas, caibros, sarrafos.',
     'Espessura', 'Largura', 'Comprimento',
     ARRAY['height', 'width', 'length'],
     true, true),

    -- Forma 2: Chapa / Painel 2D (compensados, MDF, OSB)
    (NULL, 'Chapa 2D',
     'Painel plano com largura e comprimento. Para compensado, MDF, OSB, EucaPlac.',
     'Largura', 'Comprimento', 'Espessura',
     ARRAY['width', 'length', 'height'],
     true, true),

    -- Forma 3: Linear / Perfil (apenas comprimento)
    (NULL, 'Linear 1D',
     'Produto vendido/estocado por comprimento. Para cordoalhas, perfis, molduras.',
     'Largura', 'Altura', 'Comprimento',
     ARRAY['length'],
     true, true),

    -- Forma 4: Circular / Rolo (postes, tocos, bobinas)
    (NULL, 'Circular',
     'Peça de seção circular. Para postes, pilares circulares, toras.',
     'Diâmetro', 'Comprimento', 'Comprimento',
     ARRAY['width', 'length'],
     true, true)

ON CONFLICT (hub_company_id, name) WHERE hub_company_id IS NULL DO NOTHING;

-- -----------------------------------------------------------------------------
-- PARTE 2: REGRAS DIMENSIONAIS POR EMPRESA (catalog_dimension_schemas)
-- Cada regra define COMO um tipo de produto é medido para estoque e venda.
-- São por empresa pois podem ter nomes e configurações customizados.
-- -----------------------------------------------------------------------------

DO $$
DECLARE
    v_company_id    UUID;
    v_shape_3d_id   UUID;
    v_shape_2d_id   UUID;
    v_shape_1d_id   UUID;
    v_schema_id     UUID;
BEGIN
    -- Buscar IDs das formas globais
    SELECT id INTO v_shape_3d_id FROM mod_stock.catalog_dimension_shapes WHERE name = 'Retangular 3D' AND is_standard = true;
    SELECT id INTO v_shape_2d_id FROM mod_stock.catalog_dimension_shapes WHERE name = 'Chapa 2D'       AND is_standard = true;
    SELECT id INTO v_shape_1d_id FROM mod_stock.catalog_dimension_shapes WHERE name = 'Linear 1D'     AND is_standard = true;

    -- Iterar por todas as empresas ativas no sistema
    FOR v_company_id IN
        SELECT id FROM core.core_companies WHERE status = 'active'
    LOOP

        -- -------------------------------------------------------
        -- SCHEMA 1: Tábua Serrada
        -- Peça retangular 3D. Estoque em m³, venda em m³ ou un.
        -- -------------------------------------------------------
        INSERT INTO mod_stock.catalog_dimension_schemas
            (hub_company_id, name, shape_id, order_sequence,
             label_width, label_height, label_length,
             default_stock_strategy, default_stock_uom_code,
             default_logistics_profile, is_active)
        VALUES
            (v_company_id, 'Tábua Serrada', v_shape_3d_id,
             ARRAY['height', 'width', 'length'],
             'Espessura', 'Largura', 'Comprimento',
             'dimensional', 'm3',
             '[{"metric":"WEIGHT","schemaId":"general","uomCode":"kg"},{"metric":"VOLUME","schemaId":"general","uomCode":"m3"}]'::jsonb,
             true)
        ON CONFLICT (hub_company_id, name) DO NOTHING
        RETURNING id INTO v_schema_id;

        -- Unidades permitidas para Tábua Serrada
        IF v_schema_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_dimension_schema_allowed_units (hub_company_id, schema_id, uom_code, is_active)
            VALUES
                (v_company_id, v_schema_id, 'm3', true),
                (v_company_id, v_schema_id, 'un', true),
                (v_company_id, v_schema_id, 'm2', true)
            ON CONFLICT (hub_company_id, schema_id, uom_code) DO NOTHING;
        END IF;

        -- -------------------------------------------------------
        -- SCHEMA 2: Viga / Caibro / Barrote
        -- Peça retangular mais robusta. Estoque em m³ ou un.
        -- -------------------------------------------------------
        v_schema_id := NULL;
        INSERT INTO mod_stock.catalog_dimension_schemas
            (hub_company_id, name, shape_id, order_sequence,
             label_width, label_height, label_length,
             default_stock_strategy, default_stock_uom_code,
             default_logistics_profile, is_active)
        VALUES
            (v_company_id, 'Viga / Caibro', v_shape_3d_id,
             ARRAY['height', 'width', 'length'],
             'Espessura', 'Largura', 'Comprimento',
             'dimensional', 'm3',
             '[{"metric":"WEIGHT","schemaId":"general","uomCode":"kg"}]'::jsonb,
             true)
        ON CONFLICT (hub_company_id, name) DO NOTHING
        RETURNING id INTO v_schema_id;

        IF v_schema_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_dimension_schema_allowed_units (hub_company_id, schema_id, uom_code, is_active)
            VALUES
                (v_company_id, v_schema_id, 'm3', true),
                (v_company_id, v_schema_id, 'un', true),
                (v_company_id, v_schema_id, 'm',  true)
            ON CONFLICT (hub_company_id, schema_id, uom_code) DO NOTHING;
        END IF;

        -- -------------------------------------------------------
        -- SCHEMA 3: Painel / Chapa (MDF, OSB, Compensado)
        -- Chapa 2D. Estoque e venda em m² ou un.
        -- -------------------------------------------------------
        v_schema_id := NULL;
        INSERT INTO mod_stock.catalog_dimension_schemas
            (hub_company_id, name, shape_id, order_sequence,
             label_width, label_height, label_length,
             default_stock_strategy, default_stock_uom_code,
             default_logistics_profile, is_active)
        VALUES
            (v_company_id, 'Painel / Chapa', v_shape_2d_id,
             ARRAY['width', 'length', 'height'],
             'Largura', 'Comprimento', 'Espessura',
             'dimensional', 'm2',
             '[{"metric":"WEIGHT","schemaId":"general","uomCode":"kg"}]'::jsonb,
             true)
        ON CONFLICT (hub_company_id, name) DO NOTHING
        RETURNING id INTO v_schema_id;

        IF v_schema_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_dimension_schema_allowed_units (hub_company_id, schema_id, uom_code, is_active)
            VALUES
                (v_company_id, v_schema_id, 'm2', true),
                (v_company_id, v_schema_id, 'un', true)
            ON CONFLICT (hub_company_id, schema_id, uom_code) DO NOTHING;
        END IF;

        -- -------------------------------------------------------
        -- SCHEMA 4: Ripa / Sarrafo / Moldura (Linear)
        -- Venda por comprimento (metro). Estoque por unidade ou metro.
        -- -------------------------------------------------------
        v_schema_id := NULL;
        INSERT INTO mod_stock.catalog_dimension_schemas
            (hub_company_id, name, shape_id, order_sequence,
             label_width, label_height, label_length,
             default_stock_strategy, default_stock_uom_code,
             default_logistics_profile, is_active)
        VALUES
            (v_company_id, 'Ripa / Sarrafo', v_shape_1d_id,
             ARRAY['height', 'width', 'length'],
             'Espessura', 'Largura', 'Comprimento',
             'dimensional', 'm',
             '[{"metric":"WEIGHT","schemaId":"general","uomCode":"kg"}]'::jsonb,
             true)
        ON CONFLICT (hub_company_id, name) DO NOTHING
        RETURNING id INTO v_schema_id;

        IF v_schema_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_dimension_schema_allowed_units (hub_company_id, schema_id, uom_code, is_active)
            VALUES
                (v_company_id, v_schema_id, 'm',  true),
                (v_company_id, v_schema_id, 'un', true)
            ON CONFLICT (hub_company_id, schema_id, uom_code) DO NOTHING;
        END IF;

        -- -------------------------------------------------------
        -- SCHEMA 5: Poste / Tora / Mourão (Circular)
        -- Produto circular. Estoque por unidade ou m³.
        -- -------------------------------------------------------
        v_schema_id := NULL;
        INSERT INTO mod_stock.catalog_dimension_schemas
            (hub_company_id, name, shape_id, order_sequence,
             label_width, label_height, label_length,
             default_stock_strategy, default_stock_uom_code,
             default_logistics_profile, is_active)
        VALUES
            (v_company_id, 'Poste / Tora', NULL,
             ARRAY['width', 'length'],
             'Diâmetro', 'Comprimento', 'Comprimento',
             'dimensional', 'un',
             '[{"metric":"WEIGHT","schemaId":"general","uomCode":"kg"},{"metric":"VOLUME","schemaId":"general","uomCode":"m3"}]'::jsonb,
             true)
        ON CONFLICT (hub_company_id, name) DO NOTHING
        RETURNING id INTO v_schema_id;

        IF v_schema_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_dimension_schema_allowed_units (hub_company_id, schema_id, uom_code, is_active)
            VALUES
                (v_company_id, v_schema_id, 'un', true),
                (v_company_id, v_schema_id, 'm3', true)
            ON CONFLICT (hub_company_id, schema_id, uom_code) DO NOTHING;
        END IF;

        -- -------------------------------------------------------
        -- SCHEMA 6: Unitário / Produto Acabado
        -- Para produtos sem dimensão relevante (tinta, parafuso, etc.)
        -- -------------------------------------------------------
        v_schema_id := NULL;
        INSERT INTO mod_stock.catalog_dimension_schemas
            (hub_company_id, name, shape_id, order_sequence,
             label_width, label_height, label_length,
             default_stock_strategy, default_stock_uom_code,
             default_logistics_profile, is_active)
        VALUES
            (v_company_id, 'Unitário', NULL,
             ARRAY['length'],
             'Largura', 'Altura', 'Comprimento',
             'unitary', 'un',
             '[]'::jsonb,
             true)
        ON CONFLICT (hub_company_id, name) DO NOTHING
        RETURNING id INTO v_schema_id;

        IF v_schema_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_dimension_schema_allowed_units (hub_company_id, schema_id, uom_code, is_active)
            VALUES
                (v_company_id, v_schema_id, 'un',  true),
                (v_company_id, v_schema_id, 'kg',  true),
                (v_company_id, v_schema_id, 'l',   true)
            ON CONFLICT (hub_company_id, schema_id, uom_code) DO NOTHING;
        END IF;

    END LOOP;
END $$;

-- =============================================================================
-- NOTA: O MeasurementManager.tsx lê de 'catalog_dimension_schemas' (sem prefixo
-- de schema = public). O admin escreve em 'mod_stock.catalog_dimension_schemas'.
-- Fix aplicado diretamente no código: MeasurementManager agora usa
-- 'mod_stock.catalog_dimension_schemas' para consistência.
-- =============================================================================
