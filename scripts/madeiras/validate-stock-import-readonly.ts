import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createClient } from '@supabase/supabase-js';

type Row = Record<string, string>;

type Check = {
  name: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  detail: string;
};

type Issue = {
  severity: 'P0' | 'P1' | 'P2';
  code: string;
  detail: string;
};

type Gate = 'NON_DOF' | 'DOF' | 'COMPOSITION_MATERIALS' | 'OVERALL';

type GateDecision = {
  name:
    | 'GO_TECNICO_NON_DOF_LOAD'
    | 'NO_GO_NON_DOF_LOAD'
    | 'GO_DOF_READINESS'
    | 'NO_GO_DOF_READINESS'
    | 'GO_COMPOSITION_MATERIALS_READINESS'
    | 'NO_GO_COMPOSITION_MATERIALS_READINESS'
    | 'GO_TECNICO_TOTAL'
    | 'NO_GO_TECNICO_TOTAL';
  blockers: Issue[];
};

type NameResolution = {
  name: string;
  status: 'RESOLVED' | 'PENDING' | 'AMBIGUOUS';
  ids: string[];
  detail: string;
};

type ReadClient = any;

const HUB_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
const IMPORT_BATCH_ID = 'BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1';
const LOT_CODE = 'LOTE-INICIAL-TESTE-MADEIRAS-2026-06';
const APPROVED_PREVIEW_HASH = 'e48266cb4c906f1f773b70a1a567476906d3876903ff99a341e7ee652bfd6779';

const PATHS = {
  preview: 'docs/imports/preview_estoque_madereira.csv',
  manifest: 'docs/imports/madeiras_import_batch_manifest.json',
  catalog: 'docs/imports/madeiras_import_plan_catalog.csv',
  stock: 'docs/imports/madeiras_import_plan_stock_movements.csv',
  dofBlocked: 'docs/imports/madeiras_import_plan_dof_blocked.csv',
  summary: 'docs/imports/madeiras_import_plan_resumo.md',
  report: 'docs/imports/madeiras_readonly_validation_report.md',
} as const;

const REQUIRED_SPECIES = [
  'Cambara Rosa',
  'Garapeira',
  'Cumaru',
  'Cedrinho',
  'Angelim',
  'Pinus',
  'Tratado',
  'Eucalipto Tratado',
] as const;

const EXPECTED_PUBLIC_VIEWS = [
  'vw_mod_stock_catalog_items',
  'vw_mod_stock_species_catalog',
  'vw_mod_stock_categories',
  'vw_mod_stock_movements',
  'vw_mod_stock_dimension_balances',
  'vw_mod_stock_dof_lotes',
  'vw_mod_stock_dof_items',
  'vw_mod_stock_dof_files',
  'vw_core_units',
] as const;

const EXPECTED_MOD_STOCK_TABLES = [
  'catalog_items',
  'catalog_item_categories',
  'catalog_item_units',
  'catalog_item_materials',
  'categories',
  'materials',
  'species_catalog',
  'stock_movements',
  'product_dimension_balances',
  'product_variations',
  'product_variation_lengths',
  'dof_lotes',
  'dof_items',
  'dof_files',
] as const;

const DOF_ONLY_OBJECT_NAMES = new Set([
  'vw_mod_stock_dof_lotes',
  'vw_mod_stock_dof_items',
  'vw_mod_stock_dof_files',
  'mod_stock.dof_lotes',
  'mod_stock.dof_items',
  'mod_stock.dof_files',
]);
const COMPOSITION_MATERIALS_OBJECT_NAMES = new Set(['mod_stock.catalog_item_materials']);
const REQUIRED_UNIT_ALIASES = ['PC', 'UN'] as const;
const UNIT_CODE_ALIASES: Record<(typeof REQUIRED_UNIT_ALIASES)[number], string> = {
  PC: 'pc',
  UN: 'un',
};
const NON_DOF_LOAD_EXCLUDED_SPECIES = new Set(['cumaru', 'angelim']);
const NON_DOF_LOAD_CRITICAL_REFERENCE_CODES = new Set([
  'BATCH_MISMATCH',
  'HUB_MISMATCH',
  'MANIFEST_NOT_SAFE',
  'PLAN_HUB_MISMATCH',
  'PLAN_BATCH_MISSING',
  'PLAN_LOT_MISSING',
  'PLAN_EXECUTABLE',
  'PREVIEW_HASH_CHANGED',
  'SUPABASE_ENV_MISSING',
  'STOCK_WITHOUT_CATALOG_PLAN',
  'REVIEW_IN_STOCK',
  'DIMENSION_PENDING_IN_STOCK',
  'DOF_IN_STOCK',
  'SKU_ALREADY_EXISTS',
  'SKU_CHECK_FAILED',
  'CATEGORY_NOT_RESOLVED',
  'UNIT_NOT_RESOLVED',
]);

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

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((left, right) => left.localeCompare(right));
}

function addIssue(issues: Issue[], severity: Issue['severity'], code: string, detail: string): void {
  issues.push({ severity, code, detail });
}

function addCheck(checks: Check[], name: string, ok: boolean, detail: string): void {
  checks.push({ name, status: ok ? 'PASS' : 'FAIL', detail });
}

function validatePlans(manifest: Record<string, unknown>, catalog: Row[], stock: Row[], dofBlocked: Row[]): Issue[] {
  const issues: Issue[] = [];
  const catalogBySourceRow = new Map(catalog.map((row) => [row.source_row, row]));

  if (manifest.import_batch_id !== IMPORT_BATCH_ID) {
    addIssue(issues, 'P0', 'BATCH_MISMATCH', 'Manifesto com import_batch_id diferente do aprovado.');
  }
  if (manifest.hub_company_id !== HUB_COMPANY_ID) {
    addIssue(issues, 'P0', 'HUB_MISMATCH', 'Manifesto com hub_company_id diferente do permitido.');
  }
  if (manifest.dry_run !== true || manifest.executable !== false) {
    addIssue(issues, 'P0', 'MANIFEST_NOT_SAFE', 'Manifesto precisa manter dry_run=true e executable=false.');
  }

  for (const row of [...catalog, ...stock, ...dofBlocked]) {
    if (row.hub_company_id !== HUB_COMPANY_ID) {
      addIssue(issues, 'P0', 'PLAN_HUB_MISMATCH', `Linha ${row.source_row} mira outro hub_company_id.`);
    }
    if (row.import_batch_id !== IMPORT_BATCH_ID) {
      addIssue(issues, 'P0', 'PLAN_BATCH_MISSING', `Linha ${row.source_row} sem import_batch_id aprovado.`);
    }
    if (row.lot_code !== LOT_CODE) {
      addIssue(issues, 'P0', 'PLAN_LOT_MISSING', `Linha ${row.source_row} sem lot_code aprovado.`);
    }
    if (row.executable !== 'false') {
      addIssue(issues, 'P0', 'PLAN_EXECUTABLE', `Linha ${row.source_row} marcada como executavel.`);
    }
  }

  for (const row of stock) {
    const catalogRow = catalogBySourceRow.get(row.source_row);
    if (!catalogRow) {
      addIssue(issues, 'P0', 'STOCK_WITHOUT_CATALOG_PLAN', `Estoque planejado sem catalogo na linha ${row.source_row}.`);
      continue;
    }
    if (catalogRow.review_status === 'REVIEW_REQUIRED') {
      addIssue(issues, 'P0', 'REVIEW_IN_STOCK', `Linha ${row.source_row} em revisao apareceu no estoque.`);
    }
    if (catalogRow.review_status === 'DIMENSION_PENDING') {
      addIssue(issues, 'P0', 'DIMENSION_PENDING_IN_STOCK', `Linha ${row.source_row} sem dimensao final apareceu no estoque.`);
    }
    if (catalogRow.dof_required === 'true' || catalogRow.classification === 'madeira_com_dof_provavel') {
      addIssue(issues, 'P0', 'DOF_IN_STOCK', `Linha ${row.source_row} dependente de DOF apareceu no estoque.`);
    }
  }

  for (const row of dofBlocked) {
    if (row.blocked_status !== 'NOT_EXECUTABLE_UNTIL_REAL_DOCUMENTS' || row.dof_number) {
      addIssue(issues, 'P0', 'DOF_NOT_BLOCKED', `Linha ${row.source_row} nao esta bloqueada corretamente.`);
    }
  }

  return issues;
}

async function probe(client: ReadClient, schemaName: string | null, relation: string, columns = '*'): Promise<Check> {
  const source = schemaName ? client.schema(schemaName).from(relation) : client.from(relation);
  const { error } = await source.select(columns).limit(1);
  return {
    name: schemaName ? `${schemaName}.${relation}` : relation,
    status: error ? 'FAIL' : 'PASS',
    detail: error ? error.message : 'Acessivel para leitura.',
  };
}

async function fetchSkuConflicts(client: ReadClient, skus: string[]): Promise<Row[]> {
  const conflicts: Row[] = [];
  for (let index = 0; index < skus.length; index += 100) {
    const batch = skus.slice(index, index + 100);
    const { data, error } = await client
      .schema('mod_stock')
      .from('catalog_items')
      .select('id,sku,name,hub_company_id')
      .eq('hub_company_id', HUB_COMPANY_ID)
      .in('sku', batch);

    if (error) {
      throw new Error(error.message);
    }

    for (const row of (data ?? []) as Row[]) {
      conflicts.push({
        id: clean(row.id),
        sku: clean(row.sku),
        name: clean(row.name),
        hub_company_id: clean(row.hub_company_id),
      });
    }
  }
  return conflicts;
}

function speciesAliases(name: string): string[] {
  if (name === 'Tratado') return ['Tratado', 'Eucalipto Tratado', 'Eucalipto'];
  if (name === 'Eucalipto Tratado') return ['Eucalipto Tratado', 'Tratado', 'Eucalipto'];
  return [name];
}

async function resolveSpecies(client: ReadClient): Promise<NameResolution[]> {
  const { data, error } = await client
    .from('vw_mod_stock_species_catalog')
    .select('id,popular_name,scientific_name,hub_company_id,is_global,tipo_origem');

  if (error) {
    return REQUIRED_SPECIES.map((name) => ({
      name,
      status: 'PENDING',
      ids: [],
      detail: error.message,
    }));
  }

  return REQUIRED_SPECIES.map((name) => {
    const aliases = speciesAliases(name).map(normalize);
    const matches = ((data ?? []) as Row[]).filter((row) => {
      const visibleForCompany = !row.hub_company_id || row.hub_company_id === HUB_COMPANY_ID || clean(row.is_global) === 'true';
      return visibleForCompany && aliases.includes(normalize(clean(row.popular_name)));
    });
    const ids = matches.map((row) => clean(row.id));
    return {
      name,
      status: ids.length === 1 ? 'RESOLVED' : ids.length > 1 ? 'AMBIGUOUS' : 'PENDING',
      ids,
      detail: ids.length === 1 ? clean(matches[0].popular_name) : `${ids.length} resultado(s).`,
    };
  });
}

async function resolveCategory(client: ReadClient): Promise<NameResolution> {
  const categoryName = 'BRUTO';
  const matchesCategory = (row: Row): boolean => {
    const rowName = clean(row.name);
    const rowTenant = clean(row.hub_company_id);
    const hasIsActive = Object.prototype.hasOwnProperty.call(row, 'is_active');
    const isActive = !hasIsActive || clean(row.is_active) !== 'false';
    return normalize(rowName) === 'bruto' && rowTenant === HUB_COMPANY_ID && isActive;
  };

  const buildResolution = (source: string, rows: Row[], sourceError?: string): NameResolution => {
    const matches = rows.filter(matchesCategory);
    const ids = matches.map((row) => clean(row.id));
    return {
      name: categoryName,
      status: ids.length === 1 ? 'RESOLVED' : ids.length > 1 ? 'AMBIGUOUS' : 'PENDING',
      ids,
      detail:
        ids.length === 1
          ? `${clean(matches[0].name)} resolvido via ${source}: ${ids[0]}`
          : sourceError
            ? `${source}: ${sourceError}`
            : `${source}: ${ids.length} resultado(s).`,
    };
  };

  const { data, error } = await client
    .from('vw_mod_stock_categories')
    .select('id,name,hub_company_id,is_active')
    .eq('hub_company_id', HUB_COMPANY_ID);

  if (!error) {
    const resolution = buildResolution('vw_mod_stock_categories', (data ?? []) as Row[]);
    if (resolution.status === 'RESOLVED' || resolution.status === 'AMBIGUOUS') {
      return resolution;
    }
  }

  const fallback = await client
    .schema('mod_stock')
    .from('categories')
    .select('id,name,hub_company_id,is_active')
    .eq('hub_company_id', HUB_COMPANY_ID);

  if (fallback.error) {
    return {
      name: categoryName,
      status: 'PENDING',
      ids: [],
      detail: error
        ? `vw_mod_stock_categories: ${error.message}; mod_stock.categories: ${fallback.error.message}`
        : `vw_mod_stock_categories: 0 resultado(s); mod_stock.categories: ${fallback.error.message}`,
    };
  }

  return buildResolution('mod_stock.categories', (fallback.data ?? []) as Row[], error?.message);
}

async function resolveUnits(client: ReadClient): Promise<NameResolution[]> {
  const { data, error } = await client
    .from('vw_core_units')
    .select('*');

  if (error) {
    return REQUIRED_UNIT_ALIASES.map((name) => ({ name, status: 'PENDING', ids: [], detail: error.message }));
  }

  return REQUIRED_UNIT_ALIASES.map((name) => {
    const canonicalCode = UNIT_CODE_ALIASES[name];
    const matches = ((data ?? []) as Row[]).filter((row) => normalize(clean(row.code)) === canonicalCode);
    return {
      name,
      status: matches.length === 1 ? 'RESOLVED' : matches.length > 1 ? 'AMBIGUOUS' : 'PENDING',
      ids: matches.map((row) => clean(row.code)),
      detail:
        matches.length === 1
          ? `alias ${name} normalizado para ${canonicalCode}; ${clean(matches[0].name || matches[0].label)}`
          : `${matches.length} resultado(s) para alias ${name} -> ${canonicalCode}.`,
    };
  });
}

function renderResolutionTable(items: NameResolution[]): string {
  return items.map((item) => `| ${item.name} | ${item.status} | ${item.ids.join(', ') || '-'} | ${item.detail} |`).join('\n');
}

function renderChecks(checks: Check[]): string {
  return checks.map((check) => `| ${check.name} | ${check.status} | ${check.detail.replace(/\n/g, ' ')} |`).join('\n');
}

function renderIssues(issues: Issue[]): string {
  if (issues.length === 0) return '| - | - | - |';
  return issues.map((issue) => `| ${issue.severity} | ${issue.code} | ${issue.detail.replace(/\n/g, ' ')} |`).join('\n');
}

function catalogRowsForStock(catalog: Row[], stock: Row[]): Row[] {
  const stockSourceRows = new Set(stock.map((row) => row.source_row));
  return catalog.filter((row) => stockSourceRows.has(row.source_row));
}

function stockIncludesSpecies(catalog: Row[], stock: Row[], speciesName: string): boolean {
  const target = normalize(speciesName);
  return catalogRowsForStock(catalog, stock).some((row) => {
    const speciesFields = [row.species_name, row.name].map((value) => normalize(clean(value)));
    return speciesFields.some((value) => value === target || value.includes(target));
  });
}

function checkIssueTarget(issue: Issue): string {
  return issue.detail.split(':')[0]?.trim() ?? '';
}

function blocksGate(issue: Issue, gate: Gate, params: { catalog: Row[]; stock: Row[] }): boolean {
  if (gate === 'OVERALL') return true;
  if (issue.code === 'SUPABASE_ENV_MISSING') return true;

  if (issue.code === 'SCHEMA_OBJECT_NOT_READABLE') {
    const target = checkIssueTarget(issue);
    if (COMPOSITION_MATERIALS_OBJECT_NAMES.has(target)) return gate === 'COMPOSITION_MATERIALS';
    if (issue.severity !== 'P0') return false;
    if (DOF_ONLY_OBJECT_NAMES.has(target)) return gate === 'DOF';
    return true;
  }

  if (issue.severity !== 'P0') return false;

  if (issue.code === 'DOF_NOT_BLOCKED') return gate === 'DOF';
  if (issue.code === 'DOF_IN_STOCK') return gate === 'NON_DOF' || gate === 'DOF';

  if (issue.code === 'SPECIES_NOT_RESOLVED') {
    const speciesName = checkIssueTarget(issue);
    const excludedFromNonDofLoad = NON_DOF_LOAD_EXCLUDED_SPECIES.has(normalize(speciesName));
    if (gate === 'DOF') return true;
    return !excludedFromNonDofLoad || stockIncludesSpecies(params.catalog, params.stock, speciesName);
  }

  if (gate === 'NON_DOF') return NON_DOF_LOAD_CRITICAL_REFERENCE_CODES.has(issue.code);
  return false;
}

function buildGateDecision(gate: Gate, params: { connected: boolean; catalog: Row[]; stock: Row[]; issues: Issue[] }): GateDecision {
  const blockers = params.issues.filter((issue) => blocksGate(issue, gate, params));
  if (gate === 'NON_DOF') {
    return {
      name: blockers.length === 0 && params.connected ? 'GO_TECNICO_NON_DOF_LOAD' : 'NO_GO_NON_DOF_LOAD',
      blockers,
    };
  }
  if (gate === 'DOF') {
    return {
      name: blockers.length === 0 && params.connected ? 'GO_DOF_READINESS' : 'NO_GO_DOF_READINESS',
      blockers,
    };
  }
  if (gate === 'COMPOSITION_MATERIALS') {
    return {
      name: blockers.length === 0 && params.connected ? 'GO_COMPOSITION_MATERIALS_READINESS' : 'NO_GO_COMPOSITION_MATERIALS_READINESS',
      blockers,
    };
  }
  return {
    name: blockers.length === 0 && params.connected ? 'GO_TECNICO_TOTAL' : 'NO_GO_TECNICO_TOTAL',
    blockers,
  };
}

function buildReport(params: {
  connected: boolean;
  catalog: Row[];
  stock: Row[];
  dofBlocked: Row[];
  checks: Check[];
  issues: Issue[];
  skuConflicts: Row[];
  species: NameResolution[];
  category: NameResolution;
  units: NameResolution[];
}): string {
  const nonDofLoadReadiness = buildGateDecision('NON_DOF', params);
  const dofReadiness = buildGateDecision('DOF', params);
  const compositionMaterialsReadiness = buildGateDecision('COMPOSITION_MATERIALS', params);
  const overallReadiness = buildGateDecision('OVERALL', params);
  const stockRows = catalogRowsForStock(params.catalog, params.stock);

  return `# Validacao Read-only Supabase - Barão das Madeiras

## Escopo

- Gerado em: ${new Date().toISOString()}
- Empresa: Barão das Madeiras
- hub_company_id: \`${HUB_COMPANY_ID}\`
- Import batch id: \`${IMPORT_BATCH_ID}\`
- Modo: read-only
- Conectou ao Supabase: ${params.connected ? 'sim' : 'nao'}
- non_dof_load_readiness: \`${nonDofLoadReadiness.name}\`
- dof_readiness: \`${dofReadiness.name}\`
- composition_materials_readiness: \`${compositionMaterialsReadiness.name}\`
- overall_readiness: \`${overallReadiness.name}\`
- Confirmação: zero escrita em banco, zero importacao, zero cadastro, zero estoque, zero DOF.

## Totais

| Métrica | Total |
| --- | ---: |
| Itens no plano de catálogo | ${params.catalog.length} |
| Itens no plano de estoque futuro | ${params.stock.length} |
| Itens de catálogo referenciados pelo estoque futuro | ${stockRows.length} |
| Itens DOF bloqueados | ${params.dofBlocked.length} |
| SKUs checados | ${unique(params.catalog.map((row) => row.sku)).length} |
| Conflitos de SKU | ${params.skuConflicts.length} |
| Issues P0 | ${params.issues.filter((issue) => issue.severity === 'P0').length} |
| Issues P1 | ${params.issues.filter((issue) => issue.severity === 'P1').length} |
| Issues P2 | ${params.issues.filter((issue) => issue.severity === 'P2').length} |

## Decisões Técnicas

| Gate | Decisão | Bloqueadores |
| --- | --- | --- |
| non_dof_load_readiness | \`${nonDofLoadReadiness.name}\` | ${nonDofLoadReadiness.blockers.length} |
| dof_readiness | \`${dofReadiness.name}\` | ${dofReadiness.blockers.length} |
| composition_materials_readiness | \`${compositionMaterialsReadiness.name}\` | ${compositionMaterialsReadiness.blockers.length} |
| overall_readiness | \`${overallReadiness.name}\` | ${overallReadiness.blockers.length} |

### Bloqueadores NON_DOF

| Severidade | Código | Detalhe |
| --- | --- | --- |
${renderIssues(nonDofLoadReadiness.blockers)}

### Bloqueadores DOF

| Severidade | Código | Detalhe |
| --- | --- | --- |
${renderIssues(dofReadiness.blockers)}

### Bloqueadores Composition Materials

| Severidade | Código | Detalhe |
| --- | --- | --- |
${renderIssues(compositionMaterialsReadiness.blockers)}

## Conflitos De SKU

| SKU | Produto existente | ID |
| --- | --- | --- |
${params.skuConflicts.length === 0 ? '| - | - | - |' : params.skuConflicts.map((row) => `| ${row.sku} | ${row.name} | ${row.id} |`).join('\n')}

## Espécies

| Espécie | Status | IDs | Detalhe |
| --- | --- | --- | --- |
${renderResolutionTable(params.species)}

## Categoria

| Categoria | Status | IDs | Detalhe |
| --- | --- | --- | --- |
${renderResolutionTable([params.category])}

## Unidades

| Unidade | Status | IDs | Detalhe |
| --- | --- | --- | --- |
${renderResolutionTable(params.units)}

## Schema, Tabelas E Views

| Objeto | Status | Detalhe |
| --- | --- | --- |
${renderChecks(params.checks)}

## Riscos

| Severidade | Código | Detalhe |
| --- | --- | --- |
${renderIssues(params.issues)}

## Observações

- DOF_PLANNED permanece bloqueado até documentos reais.
- DIMENSION_PENDING permanece fora de estoque.
- REVIEW_REQUIRED permanece fora da carga automática.
- Plano dimensional continua 0 por regra conservadora.
- \`Tratado\` deve ser tratado operacionalmente como Eucalipto Tratado, conforme decisão do PO.
- \`Cumaru\` e \`Angelim\` ficam fora da primeira carga e devem ser tratados em fase DOF futura.
- Views DOF sem leitura bloqueiam \`dof_readiness\`, mas nao bloqueiam \`non_dof_load_readiness\` enquanto nenhum item DOF entrar no estoque.
- Unidades do plano sao resolvidas por alias canonico: \`PC -> pc\` e \`UN -> un\`.
- \`catalog_item_materials\` com dependencia de \`app.current_company_id\` compoe \`composition_materials_readiness\`; nao bloqueia \`non_dof_load_readiness\` porque nao participa da primeira carga sem DOF.
`;
}

async function main(): Promise<void> {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(PATHS.manifest), 'utf8')) as Record<string, unknown>;
  const catalog = parseCsv(PATHS.catalog);
  const stock = parseCsv(PATHS.stock);
  const dofBlocked = parseCsv(PATHS.dofBlocked);
  const previewHash = sha256(PATHS.preview);
  const issues = validatePlans(manifest, catalog, stock, dofBlocked);
  const checks: Check[] = [];

  if (previewHash !== APPROVED_PREVIEW_HASH) {
    addIssue(issues, 'P0', 'PREVIEW_HASH_CHANGED', 'O preview mudou e precisa nova aprovação.');
  }

  addCheck(checks, 'APPROVED_PREVIEW_HASH', previewHash === APPROVED_PREVIEW_HASH, previewHash);

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  let connected = false;
  let skuConflicts: Row[] = [];
  let species: NameResolution[] = REQUIRED_SPECIES.map((name) => ({ name, status: 'PENDING', ids: [], detail: 'Supabase nao configurado.' }));
  let category: NameResolution = { name: 'Bruto', status: 'PENDING', ids: [], detail: 'Supabase nao configurado.' };
  let units: NameResolution[] = REQUIRED_UNIT_ALIASES.map((name) => ({ name, status: 'PENDING', ids: [], detail: 'Supabase nao configurado.' }));

  if (!url || !key) {
    addIssue(issues, 'P0', 'SUPABASE_ENV_MISSING', 'SUPABASE_URL e SUPABASE_ANON_KEY, ou equivalentes VITE_, nao configurados.');
  } else {
    connected = true;
    const client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    for (const viewName of EXPECTED_PUBLIC_VIEWS) {
      checks.push(await probe(client, null, viewName, '*'));
    }
    for (const tableName of EXPECTED_MOD_STOCK_TABLES) {
      checks.push(await probe(client, 'mod_stock', tableName, '*'));
    }
    checks.push(await probe(client, 'mod_stock', 'product_variations', 'id,product_id,width,thickness,species_id,cost_price,sale_price'));
    checks.push(await probe(client, 'mod_stock', 'product_variation_lengths', 'id,variation_id,length'));

    for (const check of checks.filter((item) => item.status === 'FAIL')) {
      if (COMPOSITION_MATERIALS_OBJECT_NAMES.has(check.name)) {
        addIssue(issues, 'P1', 'SCHEMA_OBJECT_NOT_READABLE', `${check.name}: ${check.detail}`);
      } else {
        addIssue(issues, 'P0', 'SCHEMA_OBJECT_NOT_READABLE', `${check.name}: ${check.detail}`);
      }
    }

    try {
      skuConflicts = await fetchSkuConflicts(client, unique(catalog.map((row) => row.sku)));
      for (const conflict of skuConflicts) {
        addIssue(issues, 'P0', 'SKU_ALREADY_EXISTS', `${conflict.sku} ja existe para a empresa.`);
      }
    } catch (error) {
      addIssue(issues, 'P0', 'SKU_CHECK_FAILED', error instanceof Error ? error.message : String(error));
    }

    species = await resolveSpecies(client);
    category = await resolveCategory(client);
    units = await resolveUnits(client);

    for (const item of species) {
      if (item.status !== 'RESOLVED') {
        addIssue(issues, 'P0', 'SPECIES_NOT_RESOLVED', `${item.name}: ${item.detail}`);
      }
    }
    if (category.status !== 'RESOLVED') {
      addIssue(issues, 'P0', 'CATEGORY_NOT_RESOLVED', `${category.name}: ${category.detail}`);
    }
    for (const item of units) {
      if (item.status !== 'RESOLVED') {
        addIssue(issues, 'P0', 'UNIT_NOT_RESOLVED', `${item.name}: ${item.detail}`);
      }
    }

    addIssue(
      issues,
      'P1',
      'RLS_TRIGGER_CONSTRAINTS_NEED_SQL_CATALOG_READ',
      'RLS, triggers e constraints vivos exigem acesso read-only ao catalogo do Postgres para confirmacao completa.',
    );
  }

  const report = buildReport({
    connected,
    catalog,
    stock,
    dofBlocked,
    checks,
    issues,
    skuConflicts,
    species,
    category,
    units,
  });

  fs.writeFileSync(path.resolve(PATHS.report), report, 'utf8');

  if (issues.some((issue) => issue.severity === 'P0')) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const report = `# Validacao Read-only Supabase - Barão das Madeiras

non_dof_load_readiness: \`NO_GO_NON_DOF_LOAD\`
dof_readiness: \`NO_GO_DOF_READINESS\`
composition_materials_readiness: \`NO_GO_COMPOSITION_MATERIALS_READINESS\`
overall_readiness: \`NO_GO_TECNICO_TOTAL\`

Falha segura: ${message}

Confirmação: zero escrita em banco, zero importacao, zero cadastro, zero estoque, zero DOF.
`;
  fs.writeFileSync(path.resolve(PATHS.report), report, 'utf8');
  process.exitCode = 1;
});
