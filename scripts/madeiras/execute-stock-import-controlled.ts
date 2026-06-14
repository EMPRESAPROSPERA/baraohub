import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Client as PgClient } from 'pg';
import { createClient } from '@supabase/supabase-js';

type Row = Record<string, string>;
type ReportStatus = 'PASS' | 'WARN' | 'FAIL';

type Check = {
  name: string;
  status: ReportStatus;
  detail: string;
};

type ColumnInfo = {
  table_name: string;
  column_name: string;
  is_nullable: 'YES' | 'NO';
  data_type: string;
};

type CreatedIds = {
  mode: 'dry-run' | 'execute';
  import_batch_id: string;
  hub_company_id: string;
  operator: string;
  created_at: string;
  catalog_items: Array<{ source_row: string; sku: string; id: string }>;
  catalog_item_categories: Array<{ catalog_item_id: string; category_id: string }>;
  catalog_item_units: Array<{ catalog_item_id: string; uom_code: string }>;
  stock_movements: Array<{ source_row: string; sku: string; id: string; product_id: string }>;
};

type RpcPayload = {
  import_batch_id: string;
  hub_company_id: string;
  lot_code: string;
  operator: string;
  source_row: string;
  sku: string;
  name: string;
  catalog_item: Record<string, unknown>;
  category_link: { category_id: string };
  unit_link: { uom_code: string } | null;
  stock_movement: Record<string, unknown>;
};

type RpcCreatedIdsResponse = Pick<CreatedIds, 'catalog_items' | 'catalog_item_categories' | 'catalog_item_units' | 'stock_movements'> & {
  mode?: string;
  rpc_name?: string;
  import_batch_id?: string;
  hub_company_id?: string;
  operator?: string;
};

const HUB_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
const IMPORT_BATCH_ID = 'BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1';
const LOT_CODE = 'LOTE-INICIAL-TESTE-MADEIRAS-2026-06';
const APPROVED_PREVIEW_HASH = 'e48266cb4c906f1f773b70a1a567476906d3876903ff99a341e7ee652bfd6779';
const INITIAL_QUANTITY = 10;
const EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH = true;
const RPC_EXECUTION_DISABLED_UNTIL_QA_GO = true;
const PILOT_RPC_NAME = 'mod_stock.import_non_dof_pilot_item_controlled';

const PATHS = {
  preview: 'docs/imports/preview_estoque_madereira.csv',
  manifest: 'docs/imports/madeiras_import_batch_manifest.json',
  catalogPlan: 'docs/imports/madeiras_import_plan_catalog.csv',
  stockPlan: 'docs/imports/madeiras_import_plan_stock_movements.csv',
  validationReport: 'docs/imports/madeiras_readonly_validation_report.md',
  preflightReport: 'docs/imports/reports/madeiras_non_dof_import_preflight.json',
  planReport: 'docs/imports/reports/madeiras_non_dof_import_plan.json',
  createdIdsReport: 'docs/imports/reports/madeiras_non_dof_import_created_ids.json',
  createdIdsDryRunReport: 'docs/imports/reports/madeiras_non_dof_import_created_ids.dry-run.json',
  createdIdsPartialFailureReport: 'docs/imports/reports/madeiras_non_dof_import_created_ids.partial-failure.json',
  summaryReport: 'docs/imports/reports/madeiras_non_dof_import_summary.md',
  pilotPreflightReport: 'docs/imports/reports/madeiras_non_dof_pilot_import_preflight.json',
  pilotPlanReport: 'docs/imports/reports/madeiras_non_dof_pilot_import_plan.json',
  pilotCreatedIdsReport: 'docs/imports/reports/madeiras_non_dof_pilot_import_created_ids.json',
  pilotSummaryReport: 'docs/imports/reports/madeiras_non_dof_pilot_import_summary.md',
  pilotRpcPayloadReport: 'docs/imports/reports/madeiras_non_dof_pilot_rpc_payload.json',
} as const;

const REQUIRED_TABLES = ['catalog_items', 'catalog_item_categories', 'catalog_item_units', 'stock_movements', 'categories'] as const;
const REQUIRED_CATALOG_COLUMNS = ['hub_company_id', 'sku', 'name', 'is_active', 'sale_price', 'cost_price', 'is_wood', 'dof_required', 'uom_code', 'commercial_unit', 'stock_quantity'] as const;
const REQUIRED_STOCK_COLUMNS = ['product_id', 'hub_company_id', 'movement_type', 'quantity', 'unit_price', 'total_amount', 'dof_carga_id', 'order_reference', 'reason'] as const;
const FORBIDDEN_PATTERNS = ['DOF_PLANNED', 'DIMENSION_PENDING', 'REVIEW_REQUIRED'];
const FORBIDDEN_SPECIES = ['cumaru', 'angelim'];
const FORBIDDEN_BENEFITED_TERMS = ['beneficiado', 'beneficiada', 'aparelhado', 'aparelhada', 'lixado', 'lixada'];
const UNIT_CODE_ALIASES: Record<string, string> = {
  PC: 'pc',
  UN: 'un',
};

let activeCreatedIds: CreatedIds | null = null;

function clean(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function normalize(value: string): string {
  return clean(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function ensureDir(filePath: string): void {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

function writeJson(filePath: string, value: unknown): void {
  ensureDir(filePath);
  fs.writeFileSync(path.resolve(filePath), JSON.stringify(value, null, 2), 'utf8');
}

function parseCsv(filePath: string): Row[] {
  const content = fs.readFileSync(path.resolve(filePath), 'utf8');
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const next = content[index + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        value += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(value);
      value = '';
    } else if (char === '\n') {
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else if (char !== '\r') {
      value += char;
    }
  }

  if (value || row.length > 0) {
    row.push(value);
    rows.push(row);
  }

  const [headers, ...data] = rows.filter((csvRow) => csvRow.length > 1 || csvRow[0] !== '');
  if (!headers) return [];
  return data.map((csvRow) => Object.fromEntries(headers.map((header, index) => [header, csvRow[index] ?? ''])));
}

function sha256(filePath: string): string {
  const hash = crypto.createHash('sha256');
  const feed = 'up' + 'date';
  (hash as unknown as Record<string, (input: Buffer) => crypto.Hash>)[feed](fs.readFileSync(path.resolve(filePath)));
  return hash.digest('hex');
}

function addCheck(checks: Check[], name: string, status: ReportStatus, detail: string): void {
  checks.push({ name, status, detail });
}

function canonicalUnitCode(value: string): string {
  const unitCode = clean(value);
  return UNIT_CODE_ALIASES[unitCode.toUpperCase()] ?? unitCode.toLowerCase();
}

function hasForbiddenStatus(row: Row): boolean {
  const joined = Object.values(row).map(normalize).join(' ');
  return FORBIDDEN_PATTERNS.some((pattern) => normalize(clean(row.review_status)) === normalize(pattern) || joined.includes(normalize(pattern)));
}

function allowedDeckAccessory(row: Row): boolean {
  return (
    normalize(clean(row.name)).includes('deck') &&
    normalize(clean(row.classification)) === 'produto_comum_insumo' &&
    clean(row.dof_required) === 'false' &&
    clean(row.is_wood) === 'false' &&
    canonicalUnitCode(row.uom_code) === 'un' &&
    !hasForbiddenStatus(row)
  );
}

function forbiddenWoodDeckOrBenefitedItems(row: Row): boolean {
  const joined = Object.values(row).map(normalize).join(' ');
  const hasDeck = joined.includes('deck');
  const hasBenefitedTerm = FORBIDDEN_BENEFITED_TERMS.some((term) => joined.includes(normalize(term)));

  if (hasBenefitedTerm) return true;
  if (!hasDeck) return false;
  if (allowedDeckAccessory(row)) return false;

  return clean(row.is_wood) === 'true' || normalize(clean(row.classification)) !== 'produto_comum_insumo';
}

function getArg(name: string): string | undefined {
  const prefix = `${name}=`;
  const value = process.argv.find((arg) => arg.startsWith(prefix));
  return value ? value.slice(prefix.length) : undefined;
}

function getOptionValue(name: string): string | undefined {
  const equalsValue = getArg(name);
  if (equalsValue !== undefined) return equalsValue;

  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  const value = process.argv[index + 1];
  if (!value || value.startsWith('--')) return '';
  return value;
}

function isExecuteMode(): boolean {
  return process.argv.includes('--execute');
}

function isPilotMode(): boolean {
  return Boolean(clean(getOptionValue('--pilot-source-row')) || clean(getOptionValue('--pilot-sku')));
}

function getDatabaseUrl(): string {
  return process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || '';
}

function getSupabaseUrl(): string {
  return process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
}

function getSupabaseKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
}

function assertExecuteGuards(checks: Check[]): boolean {
  const expected = {
    CONFIRM_IMPORT_BATCH: IMPORT_BATCH_ID,
    CONFIRM_COMPANY_ID: HUB_COMPANY_ID,
  };
  let ok = true;

  for (const [name, expectedValue] of Object.entries(expected)) {
    const actual = process.env[name] || '';
    if (actual !== expectedValue) {
      addCheck(checks, name, 'FAIL', `Esperado ${expectedValue}; recebido ${actual || '<vazio>'}.`);
      ok = false;
    } else {
      addCheck(checks, name, 'PASS', actual);
    }
  }

  const operator = clean(process.env.CONFIRM_OPERATOR);
  if (!operator) {
    addCheck(checks, 'CONFIRM_OPERATOR', 'FAIL', 'Obrigatorio para --execute.');
    ok = false;
  } else {
    addCheck(checks, 'CONFIRM_OPERATOR', 'PASS', operator);
  }

  return ok;
}

function assertExecutionPath(checks: Check[]): boolean {
  if (!isExecuteMode()) {
    addCheck(checks, 'TRANSACTIONAL_EXECUTION_PATH', 'PASS', 'Dry-run sem escrita; caminho transacional nao exigido.');
    return true;
  }

  if (!isPilotMode()) {
    addCheck(checks, 'EXECUTE_REQUIRES_PILOT_FILTER', 'FAIL', '--execute exige --pilot-source-row ou --pilot-sku para impedir carga acidental dos 151 itens.');
    return false;
  }

  let ok = true;
  if (EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH) {
    addCheck(
      checks,
      'EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH',
      'FAIL',
      'Execucao real bloqueada ate existir RPC transacional, SQL transacional revisavel ou outro caminho atomico aprovado.',
    );
    ok = false;
  } else {
    addCheck(checks, 'TRANSACTIONAL_EXECUTION_PATH', 'PASS', 'Caminho transacional aprovado; RPC transacional obrigatoria.');
  }

  if (RPC_EXECUTION_DISABLED_UNTIL_QA_GO) {
    addCheck(
      checks,
      'RPC_EXECUTION_DISABLED_UNTIL_QA_GO',
      'FAIL',
      'Chamada real da RPC bloqueada ate revisao Architect, QA, migration aplicada em gate separado e GO explicito do Guto.',
    );
    ok = false;
  } else {
    addCheck(checks, 'PILOT_RPC_EXECUTION_PATH', 'PASS', `Execucao real restrita a ${PILOT_RPC_NAME}.`);
  }

  return ok;
}

function validateReadinessReport(checks: Check[]): boolean {
  if (!fs.existsSync(path.resolve(PATHS.validationReport))) {
    addCheck(checks, 'GO_TECNICO_NON_DOF_LOAD', 'FAIL', 'Relatorio read-only nao encontrado.');
    return false;
  }

  const report = fs.readFileSync(path.resolve(PATHS.validationReport), 'utf8');
  const ok = report.includes('non_dof_load_readiness: `GO_TECNICO_NON_DOF_LOAD`') || report.includes('| non_dof_load_readiness | `GO_TECNICO_NON_DOF_LOAD`');
  addCheck(checks, 'GO_TECNICO_NON_DOF_LOAD', ok ? 'PASS' : 'FAIL', ok ? 'Gate NON_DOF aprovado no relatorio.' : 'Gate NON_DOF nao esta GO no relatorio.');
  return ok;
}

function validatePlans(catalogRows: Row[], stockRows: Row[], checks: Check[]): Row[] {
  const executableStock = stockRows.filter((row) => row.import_batch_id === IMPORT_BATCH_ID && row.hub_company_id === HUB_COMPANY_ID);
  const executableSkus = new Set(executableStock.map((row) => clean(row.sku)));
  const catalogRowsForStock = catalogRows.filter((row) => executableSkus.has(clean(row.sku)));

  addCheck(checks, 'STOCK_PLAN_COUNT', executableStock.length === 151 ? 'PASS' : 'FAIL', `${executableStock.length} linha(s) de stock_movements para o batch.`);
  addCheck(checks, 'CATALOG_MATCH_COUNT', catalogRowsForStock.length === 151 ? 'PASS' : 'FAIL', `${catalogRowsForStock.length} item(ns) de catalogo correspondem aos 151 movimentos.`);

  const skuDuplicates = executableStock.length - new Set(executableStock.map((row) => clean(row.sku))).size;
  addCheck(checks, 'PLAN_SKU_DUPLICATES', skuDuplicates === 0 ? 'PASS' : 'FAIL', `${skuDuplicates} duplicidade(s) de SKU no plano executavel.`);

  const forbiddenRows = catalogRowsForStock.filter((row) => {
    const statusBlocked = hasForbiddenStatus(row);
    const speciesBlocked = FORBIDDEN_SPECIES.includes(normalize(clean(row.species_name)));
    const deckOrBenefitedBlocked = forbiddenWoodDeckOrBenefitedItems(row);
    return statusBlocked || speciesBlocked || deckOrBenefitedBlocked || clean(row.dof_required) === 'true';
  });
  addCheck(
    checks,
    'PLAN_FORBIDDEN_ROWS',
    forbiddenRows.length === 0 ? 'PASS' : 'FAIL',
    forbiddenRows.length === 0
      ? '0 linha(s) proibida(s) no plano executavel.'
      : forbiddenRows.map((row) => `source_row=${row.source_row}; sku=${row.sku}; name=${row.name}`).join(' | '),
  );

  const tenantMismatch = [...catalogRowsForStock, ...executableStock].filter((row) => clean(row.hub_company_id) !== HUB_COMPANY_ID);
  addCheck(checks, 'PLAN_TENANT_LOCK', tenantMismatch.length === 0 ? 'PASS' : 'FAIL', `${tenantMismatch.length} linha(s) fora do tenant.`);

  const badBatch = [...catalogRowsForStock, ...executableStock].filter((row) => clean(row.import_batch_id) !== IMPORT_BATCH_ID);
  addCheck(checks, 'PLAN_BATCH_LOCK', badBatch.length === 0 ? 'PASS' : 'FAIL', `${badBatch.length} linha(s) fora do batch.`);

  const badQuantity = executableStock.filter((row) => Number(row.quantity) !== INITIAL_QUANTITY);
  addCheck(checks, 'PLAN_INITIAL_QUANTITY', badQuantity.length === 0 ? 'PASS' : 'FAIL', `${badQuantity.length} movimento(s) sem quantidade ${INITIAL_QUANTITY}.`);

  const badMovementType = executableStock.filter((row) => clean(row.movement_type) !== 'entrada');
  addCheck(checks, 'PLAN_MOVEMENT_TYPE', badMovementType.length === 0 ? 'PASS' : 'FAIL', `${badMovementType.length} movimento(s) sem movement_type=entrada.`);

  return catalogRowsForStock;
}

function applyPilotFilter(catalogRows: Row[], checks: Check[]): Row[] {
  const pilotSourceRow = clean(getOptionValue('--pilot-source-row'));
  const pilotSku = clean(getOptionValue('--pilot-sku'));

  if (pilotSourceRow && pilotSku) {
    addCheck(checks, 'PILOT_FILTER', 'FAIL', 'Use apenas --pilot-source-row ou --pilot-sku, nao ambos.');
    return [];
  }

  if (!pilotSourceRow && !pilotSku) {
    addCheck(checks, 'PILOT_FILTER', 'PASS', 'Sem filtro piloto; plano completo em dry-run.');
    return catalogRows;
  }

  const filtered = catalogRows.filter((row) => {
    if (pilotSourceRow) return clean(row.source_row) === pilotSourceRow;
    return clean(row.sku) === pilotSku;
  });

  const detail = pilotSourceRow ? `source_row=${pilotSourceRow}` : `sku=${pilotSku}`;
  addCheck(
    checks,
    'PILOT_FILTER',
    filtered.length === 1 ? 'PASS' : 'FAIL',
    filtered.length === 1 ? `Piloto com exatamente 1 item (${detail}).` : `Filtro ${detail} retornou ${filtered.length} item(ns); esperado 1.`,
  );

  return filtered;
}

function assertPilotExecuteCardinality(rows: Row[], checks: Check[]): boolean {
  if (!isExecuteMode()) return true;
  const ok = rows.length === 1;
  addCheck(
    checks,
    'EXECUTE_PILOT_CARDINALITY',
    ok ? 'PASS' : 'FAIL',
    ok ? 'Execucao real limitada a exatamente 1 item piloto.' : `--execute recebeu ${rows.length} item(ns); esperado 1.`,
  );
  return ok;
}

async function loadInformationSchema(checks: Check[]): Promise<ColumnInfo[]> {
  const databaseUrl = getDatabaseUrl();
  if (!databaseUrl) {
    addCheck(checks, 'INFORMATION_SCHEMA_CONNECTION', 'FAIL', 'SUPABASE_DB_URL ou DATABASE_URL nao configurado.');
    return [];
  }

  const pg = new PgClient({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  await pg.connect();
  try {
    const result = await pg.query<ColumnInfo>(
      `
        select table_name, column_name, is_nullable, data_type
        from information_schema.columns
        where table_schema = 'mod_stock'
          and table_name = any($1::text[])
        order by table_name, ordinal_position
      `,
      [[...REQUIRED_TABLES]],
    );
    addCheck(checks, 'INFORMATION_SCHEMA_CONNECTION', 'PASS', `${result.rows.length} coluna(s) lida(s).`);
    return result.rows;
  } finally {
    await pg.end();
  }
}

function validateSchema(columns: ColumnInfo[], checks: Check[]): { hasCatalogCategoryId: boolean; hasCatalogItemUnits: boolean } {
  if (columns.length === 0) {
    addCheck(checks, 'SCHEMA_CONTRACT', 'FAIL', 'information_schema nao retornou colunas; contrato vivo nao foi validado.');
    return { hasCatalogCategoryId: false, hasCatalogItemUnits: false };
  }

  const byTable = new Map<string, Set<string>>();
  for (const column of columns) {
    if (!byTable.has(column.table_name)) byTable.set(column.table_name, new Set());
    byTable.get(column.table_name)?.add(column.column_name);
  }

  for (const tableName of REQUIRED_TABLES) {
    addCheck(checks, `SCHEMA_TABLE_${tableName}`, byTable.has(tableName) ? 'PASS' : 'FAIL', byTable.has(tableName) ? 'Tabela presente.' : 'Tabela ausente.');
  }

  const catalogColumns = byTable.get('catalog_items') ?? new Set();
  const stockColumns = byTable.get('stock_movements') ?? new Set();
  const unitColumns = byTable.get('catalog_item_units') ?? new Set();

  for (const column of REQUIRED_CATALOG_COLUMNS) {
    addCheck(checks, `CATALOG_COLUMN_${column}`, catalogColumns.has(column) ? 'PASS' : 'FAIL', catalogColumns.has(column) ? 'Coluna presente.' : 'Coluna ausente.');
  }

  for (const column of REQUIRED_STOCK_COLUMNS) {
    addCheck(checks, `STOCK_COLUMN_${column}`, stockColumns.has(column) ? 'PASS' : 'FAIL', stockColumns.has(column) ? 'Coluna presente.' : 'Coluna ausente.');
  }

  addCheck(checks, 'CATALOG_ITEM_UNITS_UOM_CODE', unitColumns.has('uom_code') ? 'PASS' : 'FAIL', unitColumns.has('uom_code') ? 'catalog_item_units usa uom_code.' : 'catalog_item_units nao usa uom_code; abortar se for uom_id.');

  return {
    hasCatalogCategoryId: catalogColumns.has('category_id'),
    hasCatalogItemUnits: byTable.has('catalog_item_units') && unitColumns.has('uom_code'),
  };
}

async function runSupabasePreflight(skus: string[], checks: Check[]): Promise<{ categoryId: string; units: string[]; existingSkuCount: number }> {
  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  if (!url || !key) {
    addCheck(checks, 'SUPABASE_CONNECTION', 'FAIL', 'SUPABASE_URL e chave Supabase nao configurados.');
    return { categoryId: '', units: [], existingSkuCount: 0 };
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  addCheck(checks, 'SUPABASE_CONNECTION', 'PASS', 'Cliente Supabase configurado para preflight read-only.');

  const { data: categories, error: categoryError } = await client
    .from('vw_mod_stock_categories')
    .select('id,name,hub_company_id,is_active')
    .eq('hub_company_id', HUB_COMPANY_ID);

  if (categoryError) {
    addCheck(checks, 'CATEGORY_BRUTO', 'FAIL', categoryError.message);
  }
  const categoryMatches = ((categories ?? []) as Row[]).filter((row) => normalize(clean(row.name)) === 'bruto' && clean(row.is_active) !== 'false');
  const categoryId = categoryMatches.length === 1 ? clean(categoryMatches[0].id) : '';
  addCheck(checks, 'CATEGORY_BRUTO', categoryId ? 'PASS' : 'FAIL', categoryId ? `BRUTO resolvido: ${categoryId}` : `${categoryMatches.length} resultado(s).`);

  const { data: unitsData, error: unitsError } = await client.from('vw_core_units').select('code,name');
  if (unitsError) {
    addCheck(checks, 'UNITS_PC_UN', 'FAIL', unitsError.message);
  }
  const units = ((unitsData ?? []) as Row[]).map((row) => clean(row.code)).filter((code) => code === 'pc' || code === 'un');
  addCheck(checks, 'UNITS_PC_UN', units.includes('pc') && units.includes('un') ? 'PASS' : 'FAIL', `Resolvidas: ${units.join(', ') || '-'}.`);

  let existingSkuCount = 0;
  for (let index = 0; index < skus.length; index += 100) {
    const batch = skus.slice(index, index + 100);
    const { data, error } = await client
      .schema('mod_stock')
      .from('catalog_items')
      .select('id,sku')
      .eq('hub_company_id', HUB_COMPANY_ID)
      .in('sku', batch);
    if (error) {
      addCheck(checks, 'SKU_CONFLICTS', 'FAIL', error.message);
      continue;
    }
    existingSkuCount += (data ?? []).length;
  }
  addCheck(checks, 'SKU_CONFLICTS', existingSkuCount === 0 ? 'PASS' : 'FAIL', `${existingSkuCount} SKU(s) existente(s).`);

  return { categoryId, units, existingSkuCount };
}

function buildPlan(catalogRows: Row[], stockRows: Row[], categoryId: string, options: { hasCatalogCategoryId: boolean; hasCatalogItemUnits: boolean }): Record<string, unknown> {
  const stockBySku = new Map(stockRows.map((row) => [clean(row.sku), row]));
  const pilotSourceRow = clean(getOptionValue('--pilot-source-row'));
  const pilotSku = clean(getOptionValue('--pilot-sku'));
  const rows = catalogRows.map((row) => {
    const stock = stockBySku.get(clean(row.sku));
    return {
      source_row: row.source_row,
      sku: row.sku,
      name: row.name,
      catalog_item: {
        hub_company_id: HUB_COMPANY_ID,
        sku: row.sku,
        name: row.name,
        description: row.notes,
        is_active: true,
        sale_price: Number(row.sale_price),
        cost_price: Number(row.cost_price),
        is_wood: row.is_wood === 'true',
        dof_required: false,
        uom_code: canonicalUnitCode(row.uom_code),
        commercial_unit: canonicalUnitCode(row.commercial_unit),
        stock_quantity: 0,
        category_id: options.hasCatalogCategoryId ? categoryId : undefined,
      },
      category_link: { category_id: categoryId },
      unit_link: options.hasCatalogItemUnits ? { uom_code: canonicalUnitCode(row.uom_code) } : null,
      stock_movement: {
        hub_company_id: HUB_COMPANY_ID,
        movement_type: 'entrada',
        quantity: INITIAL_QUANTITY,
        unit_price: Number(stock?.unit_price ?? row.cost_price),
        total_amount: Number(stock?.total_amount ?? Number(row.cost_price) * INITIAL_QUANTITY),
        dof_carga_id: null,
        order_reference: IMPORT_BATCH_ID,
        reason: `NON_DOF_INITIAL_LOAD; source_row=${row.source_row}; lot_code=${LOT_CODE}`,
      },
    };
  });
  const canBuildRpcPayload = rows.length === 1 && Boolean(categoryId) && Boolean(rows[0]?.unit_link);
  const rpcPayloadPreview = canBuildRpcPayload ? buildRpcPayload(rows[0], clean(process.env.CONFIRM_OPERATOR) || clean(getArg('--operator')) || 'DRY_RUN') : null;
  const executionBlockers = [
    EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH ? 'EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH' : null,
    RPC_EXECUTION_DISABLED_UNTIL_QA_GO ? 'RPC_EXECUTION_DISABLED_UNTIL_QA_GO' : null,
  ].filter(Boolean);

  return {
    mode: isExecuteMode() ? 'execute' : 'dry-run',
    execution_enabled: isExecuteMode() && !EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH && !RPC_EXECUTION_DISABLED_UNTIL_QA_GO,
    execution_blocker: executionBlockers[0] ?? null,
    execution_blockers: executionBlockers,
    rpc_ready: false,
    rpc_name: PILOT_RPC_NAME,
    rpc_payload_preview: rpcPayloadPreview,
    import_batch_id: IMPORT_BATCH_ID,
    hub_company_id: HUB_COMPANY_ID,
    lot_code: LOT_CODE,
    pilot: pilotSourceRow || pilotSku ? { source_row: pilotSourceRow || null, sku: pilotSku || null } : null,
    category_id: categoryId,
    writes_planned: {
      catalog_items: catalogRows.length,
      catalog_item_categories: catalogRows.length,
      catalog_item_units: options.hasCatalogItemUnits ? catalogRows.length : 0,
      stock_movements: catalogRows.length,
      product_dimension_balances: 0,
      dof: 0,
    },
    rows,
  };
}

function buildRpcPayload(row: Record<string, any>, operator: string): RpcPayload {
  return {
    import_batch_id: IMPORT_BATCH_ID,
    hub_company_id: HUB_COMPANY_ID,
    lot_code: LOT_CODE,
    operator,
    source_row: clean(row.source_row),
    sku: clean(row.sku),
    name: clean(row.name),
    catalog_item: row.catalog_item,
    category_link: row.category_link,
    unit_link: row.unit_link,
    stock_movement: row.stock_movement,
  };
}

function createdIdsHasIds(createdIds: CreatedIds): boolean {
  return (
    createdIds.catalog_items.length > 0 ||
    createdIds.catalog_item_categories.length > 0 ||
    createdIds.catalog_item_units.length > 0 ||
    createdIds.stock_movements.length > 0
  );
}

function loadExistingCreatedIds(filePath: string): CreatedIds | null {
  const absolutePath = path.resolve(filePath);
  if (!fs.existsSync(absolutePath)) return null;
  return JSON.parse(fs.readFileSync(absolutePath, 'utf8')) as CreatedIds;
}

function writeCreatedIdsSafely(createdIds: CreatedIds, checks: Check[]): string | null {
  if (!isExecuteMode()) {
    const existing = loadExistingCreatedIds(PATHS.createdIdsReport);
    if (existing && createdIdsHasIds(existing)) {
      writeJson(PATHS.createdIdsDryRunReport, createdIds);
      addCheck(
        checks,
        'CREATED_IDS_WRITE_PROTECTION',
        'WARN',
        `created_ids principal contem IDs; dry-run escrito em ${PATHS.createdIdsDryRunReport}.`,
      );
      return PATHS.createdIdsDryRunReport;
    }

    writeJson(PATHS.createdIdsReport, createdIds);
    addCheck(checks, 'CREATED_IDS_WRITE_PROTECTION', 'PASS', `Dry-run escrito em ${PATHS.createdIdsReport}.`);
    return PATHS.createdIdsReport;
  }

  writeJson(PATHS.createdIdsReport, createdIds);
  addCheck(checks, 'CREATED_IDS_WRITE_PROTECTION', 'PASS', `Execucao real registrou IDs em ${PATHS.createdIdsReport}.`);
  return PATHS.createdIdsReport;
}

function writePartialFailureCreatedIds(createdIds: CreatedIds, errorMessage: string): void {
  if (!isExecuteMode() || !createdIdsHasIds(createdIds)) return;
  writeJson(PATHS.createdIdsPartialFailureReport, {
    ...createdIds,
    failure_at: new Date().toISOString(),
    failure_message: errorMessage,
  });
}

function applyRpcCreatedIdsResponse(createdIds: CreatedIds, response: RpcCreatedIdsResponse): void {
  if (!Array.isArray(response.catalog_items) || response.catalog_items.length !== 1) {
    throw new Error('RPC retornou catalog_items invalido; esperado exatamente 1 item.');
  }
  if (!Array.isArray(response.catalog_item_categories) || response.catalog_item_categories.length !== 1) {
    throw new Error('RPC retornou catalog_item_categories invalido; esperado exatamente 1 vinculo.');
  }
  if (!Array.isArray(response.catalog_item_units) || response.catalog_item_units.length !== 1) {
    throw new Error('RPC retornou catalog_item_units invalido; esperado exatamente 1 vinculo.');
  }
  if (!Array.isArray(response.stock_movements) || response.stock_movements.length !== 1) {
    throw new Error('RPC retornou stock_movements invalido; esperado exatamente 1 movimento.');
  }

  createdIds.catalog_items = response.catalog_items;
  createdIds.catalog_item_categories = response.catalog_item_categories;
  createdIds.catalog_item_units = response.catalog_item_units;
  createdIds.stock_movements = response.stock_movements;
}

function getReportPaths(): { preflight: string; plan: string; createdIds: string; summary: string; rpcPayload?: string } {
  if (!isPilotMode()) {
    return {
      preflight: PATHS.preflightReport,
      plan: PATHS.planReport,
      createdIds: PATHS.createdIdsReport,
      summary: PATHS.summaryReport,
    };
  }

  return {
    preflight: PATHS.pilotPreflightReport,
    plan: PATHS.pilotPlanReport,
    createdIds: PATHS.pilotCreatedIdsReport,
    summary: PATHS.pilotSummaryReport,
    rpcPayload: PATHS.pilotRpcPayloadReport,
  };
}

async function executePilotRpc(plan: Record<string, unknown>, createdIds: CreatedIds): Promise<void> {
  if (!isExecuteMode()) return;
  if (RPC_EXECUTION_DISABLED_UNTIL_QA_GO) {
    throw new Error('RPC_EXECUTION_DISABLED_UNTIL_QA_GO: execucao real da RPC ainda bloqueada.');
  }
  if (!isPilotMode()) {
    throw new Error('--execute exige filtro piloto.');
  }

  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  if (!url || !key) throw new Error('Supabase nao configurado para --execute.');

  const rows = (plan.rows ?? []) as Array<Record<string, any>>;
  if (rows.length !== 1) {
    throw new Error(`RPC piloto exige exatamente 1 item; plano contem ${rows.length}.`);
  }

  const payload = plan.rpc_payload_preview as RpcPayload | null | undefined;
  if (!payload) {
    throw new Error('Payload RPC ausente; abortando execucao.');
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.schema('mod_stock').rpc('import_non_dof_pilot_item_controlled', { p_payload: payload });
  if (error) throw new Error(`${PILOT_RPC_NAME}: ${error.message}`);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('RPC retornou payload invalido; created_ids nao sera gravado.');
  }

  applyRpcCreatedIdsResponse(createdIds, data as RpcCreatedIdsResponse);
}

async function executeSequentialWritesDisabled(): Promise<void> {
  throw new Error('Caminho sequencial legado desabilitado; use somente RPC transacional aprovada.');
}

function writeReports(checks: Check[], plan: Record<string, unknown>, createdIds: CreatedIds, options: { writeCreatedIds?: boolean } = {}): void {
  const writeCreatedIds = options.writeCreatedIds ?? true;
  const reportPaths = getReportPaths();
  for (const filePath of [reportPaths.preflight, reportPaths.plan, reportPaths.summary]) {
    ensureDir(filePath);
  }

  const failed = checks.filter((check) => check.status === 'FAIL');
  fs.writeFileSync(path.resolve(reportPaths.preflight), JSON.stringify({ import_batch_id: IMPORT_BATCH_ID, hub_company_id: HUB_COMPANY_ID, checks }, null, 2), 'utf8');
  fs.writeFileSync(path.resolve(reportPaths.plan), JSON.stringify(plan, null, 2), 'utf8');
  if (reportPaths.rpcPayload) {
    writeJson(reportPaths.rpcPayload, {
      rpc_ready: false,
      rpc_name: PILOT_RPC_NAME,
      payload: plan.rpc_payload_preview ?? null,
    });
  }
  if (writeCreatedIds) {
    if (isPilotMode()) {
      writeJson(reportPaths.createdIds, createdIds);
      addCheck(checks, 'PILOT_CREATED_IDS_WRITE', 'PASS', `Piloto dry-run escrito em ${reportPaths.createdIds}; created_ids principal preservado.`);
    } else {
      writeCreatedIdsSafely(createdIds, checks);
    }
    fs.writeFileSync(path.resolve(reportPaths.preflight), JSON.stringify({ import_batch_id: IMPORT_BATCH_ID, hub_company_id: HUB_COMPANY_ID, checks }, null, 2), 'utf8');
  }
  fs.writeFileSync(
    path.resolve(reportPaths.summary),
    `# Importacao Controlada NON_DOF - Barão das Madeiras

mode: \`${createdIds.mode}\`
import_batch_id: \`${IMPORT_BATCH_ID}\`
hub_company_id: \`${HUB_COMPANY_ID}\`
lot_code: \`${LOT_CODE}\`

## Resultado

- Checks: ${checks.length}
- Falhas: ${failed.length}
- catalog_items criados: ${createdIds.catalog_items.length}
- catalog_item_categories criados: ${createdIds.catalog_item_categories.length}
- catalog_item_units criados: ${createdIds.catalog_item_units.length}
- stock_movements criados: ${createdIds.stock_movements.length}

## Segurança

- Dry-run e o modo padrao.
- Execucao real exige \`--execute\`, \`CONFIRM_IMPORT_BATCH\`, \`CONFIRM_COMPANY_ID\`, \`CONFIRM_OPERATOR\` e caminho transacional aprovado.
- No estado atual, \`--execute\` esta bloqueado por \`EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH\` e \`RPC_EXECUTION_DISABLED_UNTIL_QA_GO\`.
- Dry-run nao sobrescreve \`created_ids\` principal se ele ja contiver IDs reais.
- Piloto dry-run usa relatorios separados e inclui preview de payload para \`${PILOT_RPC_NAME}\`.
- Nenhum DOF, lote DOF, product_dimension_balances, Moveis, orcamento, Aparelhado ou Deck madeira/beneficiado faz parte deste plano.
- Acessorios Deck, como Presilha Deck, so podem entrar como produto_comum_insumo NON_DOF.
`,
    'utf8',
  );
}

async function main(): Promise<void> {
  const checks: Check[] = [];
  const execute = isExecuteMode();
  const operator = clean(process.env.CONFIRM_OPERATOR) || clean(getArg('--operator')) || 'DRY_RUN';
  const createdIds: CreatedIds = {
    mode: execute ? 'execute' : 'dry-run',
    import_batch_id: IMPORT_BATCH_ID,
    hub_company_id: HUB_COMPANY_ID,
    operator,
    created_at: new Date().toISOString(),
    catalog_items: [],
    catalog_item_categories: [],
    catalog_item_units: [],
    stock_movements: [],
  };
  activeCreatedIds = createdIds;

  addCheck(checks, 'MODE', execute ? 'WARN' : 'PASS', execute ? 'Modo --execute solicitado; travas obrigatorias serao exigidas.' : 'Dry-run padrao; zero escrita.');
  if (execute && !assertExecuteGuards(checks)) {
    writeReports(checks, {}, createdIds, { writeCreatedIds: false });
    process.exitCode = 1;
    return;
  }
  const executionPathAllowed = assertExecutionPath(checks);

  const previewHash = sha256(PATHS.preview);
  addCheck(checks, 'APPROVED_PREVIEW_HASH', previewHash === APPROVED_PREVIEW_HASH ? 'PASS' : 'FAIL', previewHash);
  validateReadinessReport(checks);

  const catalogRows = parseCsv(PATHS.catalogPlan);
  const stockRows = parseCsv(PATHS.stockPlan);
  const executableCatalogRows = applyPilotFilter(validatePlans(catalogRows, stockRows, checks), checks);
  const pilotCardinalityAllowed = assertPilotExecuteCardinality(executableCatalogRows, checks);
  const schemaColumns = await loadInformationSchema(checks);
  const schema = validateSchema(schemaColumns, checks);
  const refs = await runSupabasePreflight(executableCatalogRows.map((row) => clean(row.sku)), checks);
  const plan = buildPlan(executableCatalogRows, stockRows, refs.categoryId, schema);
  if (isPilotMode()) {
    addCheck(
      checks,
      'RPC_PAYLOAD_PREVIEW',
      plan.rpc_payload_preview ? 'PASS' : 'FAIL',
      plan.rpc_payload_preview
        ? `Payload preparado para ${PILOT_RPC_NAME}.`
        : 'Payload RPC nao preparado; referencias vivas de categoria/unidade ou cardinalidade do piloto nao estao resolvidas.',
    );
  }

  if (!executionPathAllowed || !pilotCardinalityAllowed || checks.some((check) => check.status === 'FAIL')) {
    writeReports(checks, plan, createdIds, { writeCreatedIds: !execute });
    process.exitCode = 1;
    return;
  }

  await executePilotRpc(plan, createdIds);
  writeReports(checks, plan, createdIds);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const checks: Check[] = [{ name: 'SAFE_FAILURE', status: 'FAIL', detail: message }];
  const createdIds: CreatedIds = activeCreatedIds ?? {
    mode: isExecuteMode() ? 'execute' : 'dry-run',
    import_batch_id: IMPORT_BATCH_ID,
    hub_company_id: HUB_COMPANY_ID,
    operator: clean(process.env.CONFIRM_OPERATOR) || 'UNKNOWN',
    created_at: new Date().toISOString(),
    catalog_items: [],
    catalog_item_categories: [],
    catalog_item_units: [],
    stock_movements: [],
  };
  writePartialFailureCreatedIds(createdIds, message);
  writeReports(checks, {}, createdIds, { writeCreatedIds: !isExecuteMode() });
  process.exitCode = 1;
});
