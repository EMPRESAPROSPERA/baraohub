import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

type Row = Record<string, string>;

type PlanOutputs = {
  catalog: Row[];
  stockMovements: Row[];
  dimensionBalances: Row[];
  dofBlocked: Row[];
  errors: Row[];
};

const HUB_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
const IMPORT_BATCH_ID = 'BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1';
const LOT_CODE = 'LOTE-INICIAL-TESTE-MADEIRAS-2026-06';
const SOURCE_FILE = 'docs/imports/preview_estoque_madereira.csv';
const SOURCE_PATH = path.resolve(SOURCE_FILE);
const APPROVED_PREVIEW_HASH = 'e48266cb4c906f1f773b70a1a567476906d3876903ff99a341e7ee652bfd6779';

const OUTPUTS = {
  manifest: path.resolve('docs/imports/madeiras_import_batch_manifest.json'),
  catalog: path.resolve('docs/imports/madeiras_import_plan_catalog.csv'),
  stockMovements: path.resolve('docs/imports/madeiras_import_plan_stock_movements.csv'),
  dimensionBalances: path.resolve('docs/imports/madeiras_import_plan_dimension_balances.csv'),
  dofBlocked: path.resolve('docs/imports/madeiras_import_plan_dof_blocked.csv'),
  rollback: path.resolve('docs/imports/madeiras_import_plan_rollback.json'),
  errors: path.resolve('docs/imports/madeiras_import_plan_errors.csv'),
  summary: path.resolve('docs/imports/madeiras_import_plan_resumo.md'),
} as const;

const UNIT_CODE_ALIASES: Record<string, string> = {
  PC: 'pc',
  UN: 'un',
};

const REQUIRED_HEADERS = [
  'source_row',
  'hub_company_id',
  'raw_nome',
  'raw_essencia',
  'raw_tipo',
  'raw_bitola',
  'raw_categoria',
  'raw_cost_price',
  'raw_sale_price',
  'classification',
  'review_status',
  'review_reasons',
  'sku_sugerido',
  'catalog_name',
  'category_name',
  'species_name',
  'species_id_resolve_status',
  'is_wood',
  'dof_required',
  'uom_code',
  'commercial_unit',
  'width_cm',
  'thickness_cm',
  'length_m',
  'diameter_min_cm',
  'diameter_max_cm',
  'diameter_avg_cm',
  'quantity_initial_pieces',
  'volume_m3_for_10_pieces',
  'cost_price',
  'sale_price',
  'price_status',
  'stock_flow',
  'lot_code',
  'dof_number',
  'dof_status',
  'import_action',
  'recommended_action',
] as const;

const CATALOG_HEADERS = [
  'import_batch_id',
  'dry_run',
  'executable',
  'source_row',
  'hub_company_id',
  'operation',
  'target_table',
  'sku',
  'name',
  'category_name',
  'classification',
  'review_status',
  'catalog_mode',
  'is_wood',
  'dof_required',
  'species_name',
  'species_id_resolve_status',
  'uom_code',
  'commercial_unit',
  'width_cm',
  'thickness_cm',
  'length_m',
  'diameter_min_cm',
  'diameter_max_cm',
  'cost_price',
  'sale_price',
  'price_status',
  'lot_code',
  'notes',
] as const;

const STOCK_HEADERS = [
  'import_batch_id',
  'dry_run',
  'executable',
  'source_row',
  'hub_company_id',
  'operation',
  'target_table',
  'sku',
  'movement_type',
  'quantity',
  'uom_code',
  'unit_price',
  'total_amount',
  'lot_code',
  'dof_carga_id',
  'reason',
  'notes',
] as const;

const DIMENSION_HEADERS = [
  'import_batch_id',
  'dry_run',
  'executable',
  'source_row',
  'hub_company_id',
  'operation',
  'target_table',
  'sku',
  'quantity',
  'width_cm',
  'thickness_cm',
  'length_m',
  'volume_m3_for_10_pieces',
  'lot_code',
  'notes',
] as const;

const DOF_BLOCKED_HEADERS = [
  'import_batch_id',
  'dry_run',
  'executable',
  'source_row',
  'hub_company_id',
  'operation',
  'target_table',
  'sku',
  'catalog_name',
  'species_name',
  'species_id_resolve_status',
  'dof_required',
  'dof_number',
  'dof_status',
  'blocked_status',
  'lot_code',
  'required_next_step',
  'notes',
] as const;

const ERROR_HEADERS = [
  'severity',
  'source_row',
  'hub_company_id',
  'sku',
  'code',
  'message',
  'blocking',
] as const;

function parseCsv(content: string): Row[] {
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

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toCsv(rows: Row[], headers: readonly string[]): string {
  return `${[
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header] ?? '')).join(',')),
  ].join('\n')}\n`;
}

function toMoney(value: string): number {
  const raw = value.trim().replace(/^R\$\s*/i, '').replace(/\s+/g, '');
  const normalized = raw.includes(',') && raw.includes('.')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function canonicalUnitCode(value: string): string {
  const cleanValue = String(value || '').trim();
  return UNIT_CODE_ALIASES[cleanValue.toUpperCase()] ?? cleanValue.toLowerCase();
}

function sameMoney(left: string, right: string): boolean {
  const leftValue = toMoney(left);
  const rightValue = toMoney(right);
  return Number.isFinite(leftValue) && Number.isFinite(rightValue) && Math.abs(leftValue - rightValue) < 0.0001;
}

function hasRawSalePrice(row: Row): boolean {
  return String(row.raw_sale_price || '').trim().length > 0;
}

function plannedSalePrice(row: Row): string {
  return hasRawSalePrice(row) ? row.sale_price : '';
}

function plannedPriceStatus(row: Row): string {
  return hasRawSalePrice(row) ? row.price_status : 'PENDING_GUTO_PRICING';
}

function hasCompleteDimensions(row: Row): boolean {
  return Boolean(row.width_cm && row.thickness_cm && row.length_m);
}

function countBy(rows: Row[], field: string): Record<string, number> {
  return rows.reduce<Record<string, number>>((counts, row) => {
    const value = row[field] || '<empty>';
    counts[value] = (counts[value] ?? 0) + 1;
    return counts;
  }, {});
}

function formatCountTable(counts: Record<string, number>): string {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, count]) => `| ${label} | ${count} |`)
    .join('\n');
}

function pushError(errors: Row[], row: Partial<Row>, code: string, message: string): void {
  errors.push({
    severity: 'P0',
    source_row: row.source_row ?? '',
    hub_company_id: row.hub_company_id ?? '',
    sku: row.sku_sugerido ?? row.sku ?? '',
    code,
    message,
    blocking: 'true',
  });
}

function validateInput(rows: Row[], headers: string[]): Row[] {
  const errors: Row[] = [];
  const sourceRows = new Set<string>();
  const skus = new Set<string>();

  for (const header of REQUIRED_HEADERS) {
    if (!headers.includes(header)) {
      pushError(errors, {}, 'MISSING_HEADER', `Header obrigatorio ausente: ${header}`);
    }
  }

  for (const row of rows) {
    if (!row.source_row) {
      pushError(errors, row, 'SOURCE_ROW_MISSING', 'source_row vazio.');
    } else if (sourceRows.has(row.source_row)) {
      pushError(errors, row, 'SOURCE_ROW_DUPLICATED', `source_row duplicado: ${row.source_row}`);
    }
    sourceRows.add(row.source_row);

    if (row.hub_company_id !== HUB_COMPANY_ID) {
      pushError(errors, row, 'HUB_COMPANY_ID_INVALID', 'hub_company_id ausente ou diferente do permitido.');
    }

    if (!row.sku_sugerido || skus.has(row.sku_sugerido)) {
      pushError(errors, row, 'SKU_DUPLICATED_OR_EMPTY', `SKU vazio ou duplicado: ${row.sku_sugerido}`);
    }
    skus.add(row.sku_sugerido);

    if (row.classification === 'produto_comum_insumo' && row.dof_required === 'true') {
      pushError(errors, row, 'COMMON_PRODUCT_WITH_DOF', 'Produto comum/insumo com dof_required=true.');
    }

    if (row.width_cm && row.thickness_cm && !row.length_m && row.volume_m3_for_10_pieces) {
      pushError(errors, row, 'MISSING_LENGTH_WITH_VOLUME', 'Item sem comprimento com volume_m3 preenchido.');
    }

    if (hasRawSalePrice(row) && !sameMoney(row.raw_sale_price, row.sale_price)) {
      pushError(errors, row, 'SALE_PRICE_PARSE_MISMATCH', 'raw_sale_price nao confere com sale_price normalizado.');
    }

    if (row.review_status === 'REVIEW_REQUIRED' && row.import_action !== 'DO_NOT_IMPORT') {
      pushError(errors, row, 'REVIEW_REQUIRED_EXECUTABLE', 'REVIEW_REQUIRED com import_action diferente de DO_NOT_IMPORT.');
    }

    if (row.lot_code && row.lot_code !== LOT_CODE) {
      pushError(errors, row, 'LOT_CODE_INVALID', 'lot_code diferente do lote aprovado.');
    }
  }

  return errors;
}

function buildPlans(rows: Row[]): PlanOutputs {
  const outputs: PlanOutputs = {
    catalog: [],
    stockMovements: [],
    dimensionBalances: [],
    dofBlocked: [],
    errors: [],
  };

  for (const row of rows) {
    const reviewRequired = row.review_status === 'REVIEW_REQUIRED';
    const dimensionPending = row.review_status === 'DIMENSION_PENDING';
    const commonProduct = row.classification === 'produto_comum_insumo';
    const dofPlanned = row.dof_required === 'true' || row.classification === 'madeira_com_dof_provavel';
    const approved = !reviewRequired;
    const canPlanStock = approved && !dimensionPending && !dofPlanned;
    const canPlanDimensional = canPlanStock && !commonProduct && hasCompleteDimensions(row);

    if (reviewRequired) {
      continue;
    }

    outputs.catalog.push({
      import_batch_id: IMPORT_BATCH_ID,
      dry_run: 'true',
      executable: 'false',
      source_row: row.source_row,
      hub_company_id: row.hub_company_id,
      operation: 'PLAN_CATALOG_ITEM',
      target_table: 'mod_stock.catalog_items',
      sku: row.sku_sugerido,
      name: row.catalog_name,
      category_name: row.category_name,
      classification: row.classification,
      review_status: row.review_status,
      catalog_mode: dimensionPending ? 'catalog_only_dimension_pending' : 'catalog_planned',
      is_wood: row.is_wood,
      dof_required: row.dof_required,
      species_name: row.species_name,
      species_id_resolve_status: row.species_id_resolve_status,
      uom_code: canonicalUnitCode(row.uom_code),
      commercial_unit: row.commercial_unit,
      width_cm: row.width_cm,
      thickness_cm: row.thickness_cm,
      length_m: row.length_m,
      diameter_min_cm: row.diameter_min_cm,
      diameter_max_cm: row.diameter_max_cm,
      cost_price: row.cost_price,
      sale_price: plannedSalePrice(row),
      price_status: plannedPriceStatus(row),
      lot_code: LOT_CODE,
      notes: dimensionPending
        ? 'Catalogo comercial apenas; sem estoque, saldo dimensional, producao ou logistica dimensional.'
        : hasRawSalePrice(row)
          ? 'Catalogo planejado em dry-run; sem escrita em banco.'
          : 'Preco de venda pendente; nao liberar venda ate precificacao aprovada pelo Guto.',
    });

    if (dofPlanned) {
      outputs.dofBlocked.push({
        import_batch_id: IMPORT_BATCH_ID,
        dry_run: 'true',
        executable: 'false',
        source_row: row.source_row,
        hub_company_id: row.hub_company_id,
        operation: 'BLOCK_DOF_DEPENDENT_STOCK',
        target_table: 'mod_stock.dof_lotes|mod_stock.dof_items|mod_stock.dof_files',
        sku: row.sku_sugerido,
        catalog_name: row.catalog_name,
        species_name: row.species_name,
        species_id_resolve_status: row.species_id_resolve_status,
        dof_required: row.dof_required,
        dof_number: '',
        dof_status: 'NOT_EXECUTABLE_UNTIL_REAL_DOCUMENTS',
        blocked_status: 'NOT_EXECUTABLE_UNTIL_REAL_DOCUMENTS',
        lot_code: LOT_CODE,
        required_next_step: 'Resolver species_id e anexar DOF/NF/romaneio reais antes de qualquer estoque dependente de DOF.',
        notes: 'Nenhum DOF real, fake ou provisorio sera criado por este plano.',
      });
    }

    if (!canPlanStock) {
      continue;
    }

    outputs.stockMovements.push({
      import_batch_id: IMPORT_BATCH_ID,
      dry_run: 'true',
      executable: 'false',
      source_row: row.source_row,
      hub_company_id: row.hub_company_id,
      operation: 'PLAN_STOCK_MOVEMENT',
      target_table: 'mod_stock.stock_movements',
      sku: row.sku_sugerido,
      movement_type: 'entrada',
      quantity: row.quantity_initial_pieces,
      uom_code: canonicalUnitCode(row.uom_code),
      unit_price: row.cost_price,
      total_amount: (toMoney(row.cost_price) * Number(row.quantity_initial_pieces)).toFixed(2),
      lot_code: LOT_CODE,
      dof_carga_id: '',
      reason: `Dry-run ${IMPORT_BATCH_ID}; source_row=${row.source_row}; lot_code=${LOT_CODE}`,
      notes: commonProduct
        ? 'Produto comum/insumo planejado sem DOF e sem saldo dimensional.'
        : 'Madeira sem DOF planejada para entrada futura, sem executar banco.',
    });

    if (canPlanDimensional) {
      outputs.dimensionBalances.push({
        import_batch_id: IMPORT_BATCH_ID,
        dry_run: 'true',
        executable: 'false',
        source_row: row.source_row,
        hub_company_id: row.hub_company_id,
        operation: 'PLAN_DIMENSION_BALANCE',
        target_table: 'mod_stock.product_dimension_balances',
        sku: row.sku_sugerido,
        quantity: row.quantity_initial_pieces,
        width_cm: row.width_cm,
        thickness_cm: row.thickness_cm,
        length_m: row.length_m,
        volume_m3_for_10_pieces: row.volume_m3_for_10_pieces,
        lot_code: LOT_CODE,
        notes: 'Saldo dimensional planejado apenas para madeira sem DOF com dimensoes completas.',
      });
    }
  }

  return outputs;
}

function validatePlans(outputs: PlanOutputs): Row[] {
  const errors: Row[] = [];
  const executablePlans = [
    ...outputs.catalog,
    ...outputs.stockMovements,
    ...outputs.dimensionBalances,
    ...outputs.dofBlocked,
  ];

  for (const row of executablePlans) {
    if (row.executable !== 'false') {
      pushError(errors, row, 'PLAN_MARKED_EXECUTABLE', 'Plano dry-run marcado como executavel.');
    }
    if (row.import_batch_id !== IMPORT_BATCH_ID) {
      pushError(errors, row, 'IMPORT_BATCH_ID_MISSING', 'Operacao sem import_batch_id aprovado.');
    }
    if (row.lot_code !== LOT_CODE) {
      pushError(errors, row, 'PLAN_LOT_CODE_MISSING', 'Operacao sem lot_code aprovado.');
    }
    if (row.hub_company_id !== HUB_COMPANY_ID) {
      pushError(errors, row, 'PLAN_TENANT_INVALID', 'Operacao mirando outro tenant.');
    }
  }

  for (const row of outputs.stockMovements) {
    if (row.dof_carga_id) {
      pushError(errors, row, 'DOF_REFERENCE_IN_STOCK_PLAN', 'Plano de estoque com dof_carga_id.');
    }
  }

  for (const row of outputs.dimensionBalances) {
    if (!row.length_m || !row.width_cm || !row.thickness_cm) {
      pushError(errors, row, 'DIMENSION_BALANCE_INCOMPLETE', 'Saldo dimensional sem dimensoes completas.');
    }
  }

  for (const row of outputs.dofBlocked) {
    if (row.dof_number || row.target_table === 'mod_stock.dof_lotes') {
      pushError(errors, row, 'DOF_REAL_OR_FAKE_ATTEMPT', 'Tentativa de criar DOF real/fake no dry-run.');
    }
  }

  return errors;
}

function buildManifest(rows: Row[], outputs: PlanOutputs, previewHash: string): Record<string, unknown> {
  const plannedSourceRows = outputs.catalog.map((row) => row.source_row);
  const reviewRows = rows.filter((row) => row.review_status === 'REVIEW_REQUIRED').map((row) => row.source_row);
  const dimensionPendingRows = rows.filter((row) => row.review_status === 'DIMENSION_PENDING').map((row) => row.source_row);
  const pricePendingRows = rows
    .filter((row) => !hasRawSalePrice(row) && row.review_status !== 'REVIEW_REQUIRED')
    .map((row) => row.source_row);

  return {
    import_batch_id: IMPORT_BATCH_ID,
    hub_company_id: HUB_COMPANY_ID,
    source_file: SOURCE_FILE,
    preview_hash: previewHash,
    generated_at: new Date().toISOString(),
    lot_code: LOT_CODE,
    dry_run: true,
    executable: false,
    created_ids: [],
    counts: {
      total_rows_read: rows.length,
      by_review_status: countBy(rows, 'review_status'),
      by_classification: countBy(rows, 'classification'),
      catalog_plan_rows: outputs.catalog.length,
      stock_movement_plan_rows: outputs.stockMovements.length,
      dimension_balance_plan_rows: outputs.dimensionBalances.length,
      dof_blocked_rows: outputs.dofBlocked.length,
      errors: outputs.errors.length,
      review_required_blocked: reviewRows.length,
      dimension_pending_catalog_only: dimensionPendingRows.length,
      price_pending_rows: pricePendingRows.length,
    },
    planned_source_rows: plannedSourceRows,
    blocked_review_required_source_rows: reviewRows,
    dimension_pending_catalog_only_source_rows: dimensionPendingRows,
    price_pending_source_rows: pricePendingRows,
    planned_operations: [
      { operation: 'PLAN_CATALOG_ITEM', file: path.relative(process.cwd(), OUTPUTS.catalog), count: outputs.catalog.length },
      { operation: 'PLAN_STOCK_MOVEMENT', file: path.relative(process.cwd(), OUTPUTS.stockMovements), count: outputs.stockMovements.length },
      { operation: 'PLAN_DIMENSION_BALANCE', file: path.relative(process.cwd(), OUTPUTS.dimensionBalances), count: outputs.dimensionBalances.length },
      { operation: 'BLOCK_DOF_DEPENDENT_STOCK', file: path.relative(process.cwd(), OUTPUTS.dofBlocked), count: outputs.dofBlocked.length },
    ],
    rollback_plan: path.relative(process.cwd(), OUTPUTS.rollback),
  };
}

function buildRollback(outputs: PlanOutputs): Record<string, unknown> {
  return {
    import_batch_id: IMPORT_BATCH_ID,
    lot_code: LOT_CODE,
    dry_run: true,
    executable: false,
    source_rows_planned: outputs.catalog.map((row) => row.source_row),
    operations_planned: {
      catalog_items: outputs.catalog.length,
      stock_movements: outputs.stockMovements.length,
      product_dimension_balances: outputs.dimensionBalances.length,
      dof_blocked: outputs.dofBlocked.length,
    },
    created_ids: [],
    rollback_strategy_futura: [
      'Localizar registros criados pelo import_batch_id, lot_code e source_row.',
      'Reverter na ordem inversa: saldos dimensionais, movimentos de estoque, vinculos de catalogo, itens de catalogo.',
      'Abortar reversao automatica se houver movimentacao posterior dependente dos itens criados.',
      'Nao reverter manualmente sem snapshot e relatorio antes/depois.',
    ],
    aviso: 'Nada foi criado nesta fase; este rollback e apenas um contrato para execucao futura.',
    bloqueio_reversao_futura: 'Se houver venda, producao, expedicao, inventario ou ajuste posterior dependente, rollback automatico deve ser bloqueado.',
  };
}

function buildSummary(rows: Row[], outputs: PlanOutputs, previewHash: string): string {
  return `# Dry-run Importacao Estoque Madeireira

## Escopo

- Empresa: Barao das Madeiras
- hub_company_id: \`${HUB_COMPANY_ID}\`
- Import batch id: \`${IMPORT_BATCH_ID}\`
- Lot code: \`${LOT_CODE}\`
- Fonte: \`${SOURCE_FILE}\`
- Preview hash SHA-256: \`${previewHash}\`
- Dry-run: true
- Executable: false
- Nenhum banco, SQL, migration, importacao, produto, estoque ou DOF foi executado.

## Totais

| Metrica | Total |
| --- | ---: |
| Linhas lidas | ${rows.length} |
| Plano catalogo | ${outputs.catalog.length} |
| Plano stock_movements | ${outputs.stockMovements.length} |
| Plano saldo dimensional | ${outputs.dimensionBalances.length} |
| DOF bloqueado | ${outputs.dofBlocked.length} |
| Erros P0 | ${outputs.errors.length} |
| REVIEW_REQUIRED bloqueados | ${rows.filter((row) => row.review_status === 'REVIEW_REQUIRED').length} |
| DIMENSION_PENDING catalogo apenas | ${rows.filter((row) => row.review_status === 'DIMENSION_PENDING').length} |
| Preco de venda pendente | ${rows.filter((row) => !hasRawSalePrice(row) && row.review_status !== 'REVIEW_REQUIRED').length} |

## Por Review Status

| Review Status | Total |
| --- | ---: |
${formatCountTable(countBy(rows, 'review_status'))}

## Por Classification

| Classification | Total |
| --- | ---: |
${formatCountTable(countBy(rows, 'classification'))}

## Regras Aplicadas

- REVIEW_REQUIRED ficou fora de todos os planos executaveis.
- DIMENSION_PENDING gerou apenas catalogo comercial, sem estoque e sem saldo dimensional.
- Produtos comuns/insumos nao geraram DOF nem saldo dimensional.
- Itens DOF_PLANNED foram enviados para plano bloqueado com \`NOT_EXECUTABLE_UNTIL_REAL_DOCUMENTS\`.
- Linhas sem preco de venda na planilha ficaram como \`PENDING_GUTO_PRICING\`; o plano nao copia custo para venda.
- Todos os planos estao marcados como \`dry_run=true\` e \`executable=false\`.

## Riscos Remanescentes

- P0: execucao real ainda exige validacao read-only de SKU existente, species_id, categorias e unidades no banco alvo.
- P0: itens DOF_PLANNED continuam bloqueados ate documentos reais e decisao operacional formal.
- P1: itens com preco de venda pendente nao podem ser publicados como vendaveis ate precificacao aprovada.
- P1: DIMENSION_PENDING nao atende producao/logistica dimensional ate definir comprimento.
`;
}

function main(): void {
  const source = fs.readFileSync(SOURCE_PATH, 'utf8');
  const previewHash = crypto.createHash('sha256').update(source).digest('hex');
  if (previewHash !== APPROVED_PREVIEW_HASH) {
    throw new Error(
      `O preview mudou e precisa nova aprovação. Hash atual: ${previewHash}. Hash aprovado: ${APPROVED_PREVIEW_HASH}.`,
    );
  }

  const headerLine = source.split(/\r?\n/, 1)[0] ?? '';
  const headers = headerLine.split(',');
  const rows = parseCsv(source);

  const inputErrors = validateInput(rows, headers);
  const outputs = buildPlans(rows);
  const planErrors = validatePlans(outputs);
  outputs.errors = [...inputErrors, ...planErrors];

  fs.writeFileSync(OUTPUTS.catalog, toCsv(outputs.catalog, CATALOG_HEADERS), 'utf8');
  fs.writeFileSync(OUTPUTS.stockMovements, toCsv(outputs.stockMovements, STOCK_HEADERS), 'utf8');
  fs.writeFileSync(OUTPUTS.dimensionBalances, toCsv(outputs.dimensionBalances, DIMENSION_HEADERS), 'utf8');
  fs.writeFileSync(OUTPUTS.dofBlocked, toCsv(outputs.dofBlocked, DOF_BLOCKED_HEADERS), 'utf8');
  fs.writeFileSync(OUTPUTS.errors, toCsv(outputs.errors, ERROR_HEADERS), 'utf8');
  fs.writeFileSync(OUTPUTS.manifest, `${JSON.stringify(buildManifest(rows, outputs, previewHash), null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUTPUTS.rollback, `${JSON.stringify(buildRollback(outputs), null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUTPUTS.summary, buildSummary(rows, outputs, previewHash), 'utf8');

  if (outputs.errors.length > 0) {
    throw new Error(`Dry-run abortado por ${outputs.errors.length} erro(s) P0. Veja ${path.relative(process.cwd(), OUTPUTS.errors)}.`);
  }

  console.log(`Dry-run gerado: ${rows.length} linhas lidas, ${outputs.catalog.length} catalogo, ${outputs.stockMovements.length} estoque, ${outputs.dimensionBalances.length} saldo dimensional, ${outputs.dofBlocked.length} DOF bloqueado.`);
}

main();
