import * as fs from 'node:fs';
import * as path from 'node:path';
import { createClient } from '@supabase/supabase-js';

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

type Check = {
  name: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  detail: string;
};

const HUB_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
const IMPORT_BATCH_ID = 'BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1';
const ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED = true;

const PATHS = {
  createdIdsReport: 'docs/imports/reports/madeiras_non_dof_import_created_ids.json',
  rollbackPlan: 'docs/imports/reports/madeiras_non_dof_rollback_plan.json',
  rollbackSummary: 'docs/imports/reports/madeiras_non_dof_rollback_summary.md',
} as const;

const EXTERNAL_DEPENDENCIES_TO_MAP = ['vendas', 'orcamentos', 'pedidos', 'Moveis links', 'external catalog_item references', 'external stock_movement references'];

function clean(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function ensureDir(filePath: string): void {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

function isExecuteMode(): boolean {
  return process.argv.includes('--execute');
}

function getSupabaseUrl(): string {
  return process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
}

function getSupabaseKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
}

function addCheck(checks: Check[], name: string, status: Check['status'], detail: string): void {
  checks.push({ name, status, detail });
}

function samePair(left: Record<string, unknown>, right: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((key) => clean(left[key]) === clean(right[key]));
}

function createdIdsHasIds(createdIds: CreatedIds): boolean {
  return (
    createdIds.catalog_items.length > 0 ||
    createdIds.catalog_item_categories.length > 0 ||
    createdIds.catalog_item_units.length > 0 ||
    createdIds.stock_movements.length > 0
  );
}

function assertExecuteGuards(checks: Check[]): boolean {
  let ok = true;
  const expected = {
    CONFIRM_IMPORT_BATCH: IMPORT_BATCH_ID,
    CONFIRM_COMPANY_ID: HUB_COMPANY_ID,
  };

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
    addCheck(checks, 'CONFIRM_OPERATOR', 'FAIL', 'Obrigatorio para rollback --execute.');
    ok = false;
  } else {
    addCheck(checks, 'CONFIRM_OPERATOR', 'PASS', operator);
  }

  return ok;
}

function loadCreatedIds(checks: Check[]): CreatedIds {
  if (!fs.existsSync(path.resolve(PATHS.createdIdsReport))) {
    addCheck(checks, 'CREATED_IDS_REPORT', 'FAIL', 'Relatorio created_ids nao encontrado.');
    return {
      mode: 'dry-run',
      import_batch_id: IMPORT_BATCH_ID,
      hub_company_id: HUB_COMPANY_ID,
      operator: '',
      created_at: new Date().toISOString(),
      catalog_items: [],
      catalog_item_categories: [],
      catalog_item_units: [],
      stock_movements: [],
    };
  }

  const parsed = JSON.parse(fs.readFileSync(path.resolve(PATHS.createdIdsReport), 'utf8')) as CreatedIds;
  addCheck(checks, 'CREATED_IDS_REPORT', 'PASS', 'Relatorio loaded.');
  addCheck(checks, 'CREATED_IDS_BATCH', parsed.import_batch_id === IMPORT_BATCH_ID ? 'PASS' : 'FAIL', parsed.import_batch_id);
  addCheck(checks, 'CREATED_IDS_COMPANY', parsed.hub_company_id === HUB_COMPANY_ID ? 'PASS' : 'FAIL', parsed.hub_company_id);
  addCheck(
    checks,
    'CREATED_IDS_NOT_EMPTY',
    createdIdsHasIds(parsed) ? 'PASS' : isExecuteMode() ? 'FAIL' : 'WARN',
    createdIdsHasIds(parsed) ? 'created_ids contem alvos de rollback.' : 'created_ids vazio; rollback real nao permitido.',
  );
  return parsed;
}

async function runDependencyChecks(createdIds: CreatedIds, checks: Check[]): Promise<void> {
  const productIds = createdIds.catalog_items.map((item) => item.id).filter(Boolean);
  const movementIds = new Set(createdIds.stock_movements.map((item) => item.id));
  if (productIds.length === 0) {
    addCheck(checks, 'ROLLBACK_CREATED_PRODUCTS', isExecuteMode() ? 'FAIL' : 'WARN', 'Nenhum catalog_item em created_ids; rollback real nao teria alvo.');
    return;
  }

  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  if (!url || !key) {
    addCheck(checks, 'SUPABASE_CONNECTION', 'FAIL', 'Supabase nao configurado para checks read-only.');
    return;
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: products, error: productError } = await client
    .schema('mod_stock')
    .from('catalog_items')
    .select('id,hub_company_id')
    .in('id', productIds);

  if (productError) {
    addCheck(checks, 'ROLLBACK_PRODUCT_TENANT', 'FAIL', productError.message);
    return;
  }

  const productsById = new Map(((products ?? []) as Array<Record<string, unknown>>).map((row) => [clean(row.id), row]));
  const missingOrWrongTenant = productIds.filter((id) => clean(productsById.get(id)?.hub_company_id) !== HUB_COMPANY_ID);
  addCheck(
    checks,
    'ROLLBACK_PRODUCT_TENANT',
    missingOrWrongTenant.length === 0 ? 'PASS' : 'FAIL',
    `${missingOrWrongTenant.length} produto(s) ausente(s) ou fora do tenant.`,
  );

  const { data: movements, error: movementError } = await client
    .schema('mod_stock')
    .from('stock_movements')
    .select('id,product_id,created_at,order_reference')
    .eq('hub_company_id', HUB_COMPANY_ID)
    .in('product_id', productIds);

  if (movementError) {
    addCheck(checks, 'ROLLBACK_MOVEMENT_DEPENDENCIES', 'FAIL', movementError.message);
    return;
  }

  const externalMovements = ((movements ?? []) as Array<Record<string, unknown>>).filter((row) => !movementIds.has(clean(row.id)));
  addCheck(checks, 'ROLLBACK_MOVEMENT_DEPENDENCIES', externalMovements.length === 0 ? 'PASS' : 'FAIL', `${externalMovements.length} movimento(s) fora do created_ids.`);

  const { data: categoryLinks, error: categoryError } = await client
    .schema('mod_stock')
    .from('catalog_item_categories')
    .select('catalog_item_id,category_id')
    .in('catalog_item_id', productIds);

  if (categoryError) {
    addCheck(checks, 'ROLLBACK_CATEGORY_LINK_DEPENDENCIES', 'FAIL', categoryError.message);
    return;
  }

  const expectedCategoryLinks = createdIds.catalog_item_categories.map((link) => ({ catalog_item_id: link.catalog_item_id, category_id: link.category_id }));
  const externalCategoryLinks = ((categoryLinks ?? []) as Array<Record<string, unknown>>).filter(
    (row) => !expectedCategoryLinks.some((expected) => samePair(row, expected, ['catalog_item_id', 'category_id'])),
  );
  addCheck(
    checks,
    'ROLLBACK_CATEGORY_LINK_DEPENDENCIES',
    externalCategoryLinks.length === 0 ? 'PASS' : 'FAIL',
    `${externalCategoryLinks.length} vinculo(s) de categoria fora do created_ids.`,
  );

  const { data: unitLinks, error: unitError } = await client
    .schema('mod_stock')
    .from('catalog_item_units')
    .select('catalog_item_id,uom_code')
    .in('catalog_item_id', productIds);

  if (unitError) {
    addCheck(checks, 'ROLLBACK_UNIT_LINK_DEPENDENCIES', 'FAIL', unitError.message);
    return;
  }

  const expectedUnitLinks = createdIds.catalog_item_units.map((link) => ({ catalog_item_id: link.catalog_item_id, uom_code: link.uom_code }));
  const externalUnitLinks = ((unitLinks ?? []) as Array<Record<string, unknown>>).filter(
    (row) => !expectedUnitLinks.some((expected) => samePair(row, expected, ['catalog_item_id', 'uom_code'])),
  );
  addCheck(
    checks,
    'ROLLBACK_UNIT_LINK_DEPENDENCIES',
    externalUnitLinks.length === 0 ? 'PASS' : 'FAIL',
    `${externalUnitLinks.length} vinculo(s) de unidade fora do created_ids.`,
  );
}

function assertRollbackExecutionPath(checks: Check[]): boolean {
  if (!isExecuteMode()) {
    addCheck(
      checks,
      'ROLLBACK_EXTERNAL_DEPENDENCY_MAP',
      'WARN',
      'Checks de venda/orcamento ainda nao estao mapeados; rollback real permanece bloqueado.',
    );
    return true;
  }

  if (ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED) {
    addCheck(
      checks,
      'ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED',
      'FAIL',
      'Rollback real bloqueado ate mapear e validar venda/orcamento/vinculos externos com seguranca.',
    );
    return false;
  }

  addCheck(checks, 'ROLLBACK_EXTERNAL_DEPENDENCY_MAP', 'PASS', 'Dependencias externas mapeadas.');
  return true;
}

function buildRollbackPlan(createdIds: CreatedIds, checks: Check[]): Record<string, unknown> {
  return {
    mode: isExecuteMode() ? 'execute' : 'dry-run',
    import_batch_id: IMPORT_BATCH_ID,
    hub_company_id: HUB_COMPANY_ID,
    checks,
    execution_enabled: isExecuteMode() && !ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED,
    execution_blocker: ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED
      ? 'ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED'
      : null,
    external_dependencies_to_map: EXTERNAL_DEPENDENCIES_TO_MAP,
    deletion_order: {
      stock_movements: createdIds.stock_movements.map((item) => item.id),
      catalog_item_units: createdIds.catalog_item_units,
      catalog_item_categories: createdIds.catalog_item_categories,
      catalog_items: createdIds.catalog_items.map((item) => item.id),
    },
    never_delete: ['BRUTO category', 'core.units pc/un', 'DOF tables', 'Moveis data', 'orcamento data'],
  };
}

async function executeRollback(createdIds: CreatedIds): Promise<void> {
  if (!isExecuteMode()) return;

  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  if (!url || !key) throw new Error('Supabase nao configurado para rollback --execute.');

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  for (const movement of createdIds.stock_movements) {
    const { error } = await client.schema('mod_stock').from('stock_movements').delete().eq('id', movement.id).eq('hub_company_id', HUB_COMPANY_ID);
    if (error) throw new Error(`rollback stock_movements ${movement.id}: ${error.message}`);
  }

  for (const unit of createdIds.catalog_item_units) {
    const { error } = await client.schema('mod_stock').from('catalog_item_units').delete().eq('catalog_item_id', unit.catalog_item_id).eq('uom_code', unit.uom_code);
    if (error) throw new Error(`rollback catalog_item_units ${unit.catalog_item_id}/${unit.uom_code}: ${error.message}`);
  }

  for (const category of createdIds.catalog_item_categories) {
    const { error } = await client.schema('mod_stock').from('catalog_item_categories').delete().eq('catalog_item_id', category.catalog_item_id).eq('category_id', category.category_id);
    if (error) throw new Error(`rollback catalog_item_categories ${category.catalog_item_id}/${category.category_id}: ${error.message}`);
  }

  for (const item of createdIds.catalog_items) {
    const { error } = await client.schema('mod_stock').from('catalog_items').delete().eq('id', item.id).eq('hub_company_id', HUB_COMPANY_ID);
    if (error) throw new Error(`rollback catalog_items ${item.id}: ${error.message}`);
  }
}

function writeReports(plan: Record<string, unknown>, checks: Check[]): void {
  ensureDir(PATHS.rollbackPlan);
  fs.writeFileSync(path.resolve(PATHS.rollbackPlan), JSON.stringify(plan, null, 2), 'utf8');
  fs.writeFileSync(
    path.resolve(PATHS.rollbackSummary),
    `# Rollback Controlado NON_DOF - Barão das Madeiras

mode: \`${isExecuteMode() ? 'execute' : 'dry-run'}\`
import_batch_id: \`${IMPORT_BATCH_ID}\`
hub_company_id: \`${HUB_COMPANY_ID}\`

- Checks: ${checks.length}
- Falhas: ${checks.filter((check) => check.status === 'FAIL').length}

Ordem: stock_movements -> catalog_item_units -> catalog_item_categories -> catalog_items.

Rollback real permanece bloqueado ate mapear: ${EXTERNAL_DEPENDENCIES_TO_MAP.join(', ')}.

Nunca remove BRUTO, pc/un, DOF, Moveis, orcamento, Aparelhado ou Deck.
`,
    'utf8',
  );
}

async function main(): Promise<void> {
  const checks: Check[] = [];
  const execute = isExecuteMode();
  addCheck(checks, 'MODE', execute ? 'WARN' : 'PASS', execute ? 'Rollback --execute solicitado.' : 'Dry-run padrao; zero escrita.');

  if (execute && !assertExecuteGuards(checks)) {
    const createdIds = loadCreatedIds(checks);
    writeReports(buildRollbackPlan(createdIds, checks), checks);
    process.exitCode = 1;
    return;
  }

  const createdIds = loadCreatedIds(checks);
  await runDependencyChecks(createdIds, checks);
  const rollbackPathAllowed = assertRollbackExecutionPath(checks);
  const plan = buildRollbackPlan(createdIds, checks);

  if (!rollbackPathAllowed || checks.some((check) => check.status === 'FAIL')) {
    writeReports(plan, checks);
    process.exitCode = 1;
    return;
  }

  await executeRollback(createdIds);
  writeReports(plan, checks);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const checks: Check[] = [{ name: 'SAFE_FAILURE', status: 'FAIL', detail: message }];
  writeReports({ mode: isExecuteMode() ? 'execute' : 'dry-run', error: message }, checks);
  process.exitCode = 1;
});
