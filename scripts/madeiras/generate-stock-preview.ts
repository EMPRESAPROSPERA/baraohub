import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import * as XLSX from 'xlsx';

type RawRow = {
  Nome?: string | number | null;
  Essencia?: string | number | null;
  'Essência'?: string | number | null;
  Tipo?: string | number | null;
  Bitola?: string | number | null;
  Categoria?: string | number | null;
  'Preço de Custo'?: string | number | null;
  'Preco de Custo'?: string | number | null;
  'Preço de Venda'?: string | number | null;
  'Preco de Venda'?: string | number | null;
  'Estoque Mínimo'?: string | number | null;
  'Estoque Minimo'?: string | number | null;
  'Estoque Atual'?: string | number | null;
  __rowNum__?: number;
};

type BitolaKind =
  | 'empty'
  | 'rect_2d'
  | 'rect_3d'
  | 'diameter_range'
  | 'unit'
  | 'liquid'
  | 'liquid_ml'
  | 'unknown';

type BitolaParse = {
  kind: BitolaKind;
  parseable: boolean;
  safeDimensional: boolean;
  widthCm: string;
  thicknessCm: string;
  lengthM: string;
  diameterMinCm: string;
  diameterMaxCm: string;
  diameterAvgCm: string;
  problems: string[];
};

type PreviewRow = Record<string, string>;

const INPUT_FILE = 'docs/imports/template_estoque_madereira.xlsx';
const PREVIEW_FILE = 'docs/imports/preview_estoque_madereira.csv';
const REVIEW_FILE = 'docs/imports/preview_estoque_madereira_revisao.csv';
const SUMMARY_FILE = 'docs/imports/preview_estoque_madereira_resumo.md';
const INPUT_PATH = path.resolve(INPUT_FILE);
const PREVIEW_PATH = path.resolve(PREVIEW_FILE);
const REVIEW_PATH = path.resolve(REVIEW_FILE);
const SUMMARY_PATH = path.resolve(SUMMARY_FILE);
const HUB_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
const INITIAL_LOT_CODE = 'LOTE-INICIAL-TESTE-MADEIRAS-2026-06';
const DOF_NUMBER = 'DOF-PROVISORIO-TESTE';
const DOF_LOT = 'LOTE-PROVISORIO-TESTE';
const INITIAL_QTY = 10;

const HEADERS = [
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

const DOF_SPECIES = new Set(['cambara rosa', 'garapeira', 'cumaru', 'cedrinho', 'angelim']);
const NO_DOF_SPECIES = new Set(['pinus', 'tratado', 'eucalipto tratado']);
const VARIANT_REVIEW_TOKENS = [
  'mesclado',
  'cerni',
  'com no',
  'sem no',
  'montana',
  'deck',
  'plastificado',
  'escora de laje',
  '3 face',
  '4 face',
  '1 face',
  '2 face',
  'comum',
];
const COMMON_PRODUCT_TOKENS = [
  'arame',
  'rolo de fita',
  'porta',
  'folha de porta',
  'rodape',
  'rodapé',
  'maderite',
  'massa mazza',
];
const APPROVED_COMMON_PRODUCT_TOKENS = [
  'prego',
  'manta termica',
  'manta térmica',
  'pentox',
  'presilha',
];

function clean(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\s+/g, ' ');
}

function normalize(value: unknown): string {
  return clean(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function toNumber(value: unknown): number | null {
  const raw = clean(value).replace(/^R\$\s*/i, '').replace(/\s+/g, '');
  if (!raw) return null;
  const normalized = raw.includes(',') && raw.includes('.')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatNumber(value: number | null | undefined, digits = 4): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const fixed = value.toFixed(digits);
  return fixed.replace(/\.?0+$/, '');
}

function parseNumericToken(token: string): number | null {
  return toNumber(token.replace(/\b(cm|m|mm)\b/gi, '').trim());
}

function parseBitola(value: string): BitolaParse {
  const raw = clean(value);
  const bitola = normalize(raw);
  const base: BitolaParse = {
    kind: 'unknown',
    parseable: false,
    safeDimensional: false,
    widthCm: '',
    thicknessCm: '',
    lengthM: '',
    diameterMinCm: '',
    diameterMaxCm: '',
    diameterAvgCm: '',
    problems: [],
  };

  if (!raw) {
    return { ...base, kind: 'empty', problems: ['bitola_vazia'] };
  }

  if (['unidade', 'un', 'unitario'].includes(bitola)) {
    return { ...base, kind: 'unit', parseable: true };
  }

  if (/^\d+(?:[.,]\d+)?\s*(litros?|l)\.?$/.test(bitola)) {
    return { ...base, kind: 'liquid', parseable: true };
  }

  if (/^\d+(?:[.,]\d+)?\s*(ml|m[l1])\.?$/.test(bitola)) {
    const problems = /^0[,.]9\s*/.test(bitola) ? ['unidade_suspeita_0_9_ml'] : [];
    return { ...base, kind: 'liquid_ml', parseable: true, problems };
  }

  const diameter = bitola.match(
    /^(\d+(?:[.,]\d+)?)\s*a\s*(\d+(?:[.,]\d+)?)\s*cm\s*x\s*(\d+(?:[.,]\d+)?)\s*m?$/,
  );
  if (diameter) {
    const min = toNumber(diameter[1]);
    const max = toNumber(diameter[2]);
    const length = toNumber(diameter[3]);
    if (min !== null && max !== null && length !== null) {
      return {
        ...base,
        kind: 'diameter_range',
        parseable: true,
        safeDimensional: true,
        diameterMinCm: formatNumber(min),
        diameterMaxCm: formatNumber(max),
        diameterAvgCm: formatNumber((min + max) / 2),
        lengthM: formatNumber(length),
        problems: ['estimated_diameter'],
      };
    }
  }

  const parts = bitola.split(/\s*x\s*/);
  if (parts.length === 2 || parts.length === 3) {
    const nums = parts.map(parseNumericToken);
    if (nums.every((num) => num !== null)) {
      const [width, thickness, length] = nums as number[];
      if (parts.length === 2) {
        return {
          ...base,
          kind: 'rect_2d',
          parseable: true,
          widthCm: formatNumber(width),
          thicknessCm: formatNumber(thickness),
          problems: ['missing_length'],
        };
      }
      return {
        ...base,
        kind: 'rect_3d',
        parseable: true,
        safeDimensional: true,
        widthCm: formatNumber(width),
        thicknessCm: formatNumber(thickness),
        lengthM: formatNumber(length),
      };
    }
  }

  return { ...base, kind: 'unknown', problems: ['bitola_nao_parseavel'] };
}

function slugify(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toUpperCase();
}

function buildSku(nome: string, essencia: string, bitola: string, sourceRow: string): string {
  const parts = ['BM', slugify(nome), slugify(essencia || 'SEM-ESSENCIA'), slugify(bitola || 'SEM-BITOLA')]
    .filter(Boolean)
    .join('-');
  return `${parts}-L${sourceRow}`.slice(0, 120);
}

function isCommonProduct(nome: string, essencia: string, bitola: BitolaParse): boolean {
  const n = normalize(nome);
  const e = normalize(essencia);
  return APPROVED_COMMON_PRODUCT_TOKENS.some((token) => n.includes(normalize(token)))
    || COMMON_PRODUCT_TOKENS.some((token) => n.includes(normalize(token)))
    || ['unit', 'liquid', 'liquid_ml'].includes(bitola.kind)
    || e === 'cupinicida'
    || ['1 face', '2 face'].includes(e);
}

function isApprovedCommonProduct(nome: string, essencia: string, bitola: BitolaParse): boolean {
  const n = normalize(nome);
  const e = normalize(essencia);
  return APPROVED_COMMON_PRODUCT_TOKENS.some((token) => n.includes(normalize(token)))
    || bitola.kind === 'unit'
    || bitola.kind === 'liquid'
    || e === 'cupinicida'
    || ['1 face', '2 face'].includes(e);
}

function isVariantEssence(essencia: string): boolean {
  const e = normalize(essencia);
  return VARIANT_REVIEW_TOKENS.some((token) => e.includes(token));
}

function isNoDofEssence(essencia: string): boolean {
  const e = normalize(essencia);
  return NO_DOF_SPECIES.has(e) || e.includes('pinus') || e.includes('tratado') || e.includes('eucalipto');
}

function isDofEssence(essencia: string): boolean {
  return DOF_SPECIES.has(normalize(essencia));
}

function calcVolume(bitola: BitolaParse): string {
  if (bitola.kind === 'rect_3d') {
    const width = toNumber(bitola.widthCm);
    const thickness = toNumber(bitola.thicknessCm);
    const length = toNumber(bitola.lengthM);
    if (width !== null && thickness !== null && length !== null) {
      return formatNumber((width / 100) * (thickness / 100) * length * INITIAL_QTY, 6);
    }
  }

  if (bitola.kind === 'diameter_range') {
    const diameter = toNumber(bitola.diameterAvgCm);
    const length = toNumber(bitola.lengthM);
    if (diameter !== null && length !== null) {
      const diameterM = diameter / 100;
      return formatNumber(Math.PI * (diameterM / 2) ** 2 * length * INITIAL_QTY, 6);
    }
  }

  return '';
}

function classify(raw: RawRow): PreviewRow {
  const sourceRow = raw.__rowNum__ === undefined ? '' : String(raw.__rowNum__ + 1);
  const nome = clean(raw.Nome);
  const essencia = clean(raw['Essência'] ?? raw.Essencia);
  const tipo = clean(raw.Tipo);
  const bitolaRaw = clean(raw.Bitola);
  const categoria = clean(raw.Categoria);
  const cost = toNumber(raw['Preço de Custo'] ?? raw['Preco de Custo']);
  const rawCost = clean(raw['Preço de Custo'] ?? raw['Preco de Custo']);
  const rawSale = clean(raw['Preço de Venda'] ?? raw['Preco de Venda']);
  const bitola = parseBitola(bitolaRaw);
  const commonProduct = isCommonProduct(nome, essencia, bitola);
  const approvedCommonProduct = isApprovedCommonProduct(nome, essencia, bitola);
  const dofEssence = isDofEssence(essencia);
  const noDofEssence = isNoDofEssence(essencia);
  const variantEssence = isVariantEssence(essencia);
  const reviewReasons = new Set<string>();

  if (!HUB_COMPANY_ID) reviewReasons.add('hub_company_id_missing');
  if (!sourceRow) reviewReasons.add('source_row_missing');
  if (!nome) reviewReasons.add('nome_vazio');
  if (cost === null || cost <= 0) reviewReasons.add('preco_custo_invalido');
  if (!bitola.parseable && !approvedCommonProduct) {
    bitola.problems.forEach((problem) => reviewReasons.add(problem));
  }
  bitola.problems.forEach((problem) => {
    if (
      !approvedCommonProduct
      && problem !== 'missing_length'
      && problem !== 'estimated_diameter'
    ) {
      reviewReasons.add(problem);
    }
  });

  if (variantEssence && !approvedCommonProduct) reviewReasons.add('essencia_variante_nao_mapeada');
  if (!essencia && !commonProduct) reviewReasons.add('essencia_vazia_critica');
  if (bitola.kind === 'liquid_ml' && normalize(bitolaRaw).startsWith('0,9')) {
    reviewReasons.add('unidade_suspeita_0_9_ml');
  }

  const isWood = !commonProduct && (Boolean(essencia) || ['rect_2d', 'rect_3d', 'diameter_range'].includes(bitola.kind));
  const nativeWood = isWood && dofEssence;
  const dimensionPending = bitola.kind === 'rect_2d' && isWood;

  if (isWood && !dofEssence && !noDofEssence) {
    reviewReasons.add('essencia_sem_regra_dof_confirmada');
  }

  if (commonProduct && bitola.kind === 'unknown' && !approvedCommonProduct) {
    reviewReasons.add('unidade_ou_bitola_comum_ambigua');
  }

  const reviewRequired = reviewReasons.size > 0;
  const reviewStatus = reviewRequired
    ? 'REVIEW_REQUIRED'
    : dimensionPending
      ? 'DIMENSION_PENDING'
      : nativeWood
        ? 'DOF_PLANNED'
        : 'APPROVED_FOR_INITIAL_LOAD';

  let classification = 'revisao_manual';
  if (!reviewRequired) {
    if (commonProduct) classification = 'produto_comum_insumo';
    else if (nativeWood) classification = 'madeira_com_dof_provavel';
    else if (isWood && noDofEssence) classification = 'madeira_sem_dof';
  }

  const approvedForLoad = reviewStatus !== 'REVIEW_REQUIRED';
  const dofRequired = approvedForLoad && nativeWood;
  const uomCode = commonProduct ? 'UN' : 'PC';
  const salePrice = cost === null ? '' : formatNumber(cost, 2);
  const stockFlow = reviewStatus === 'REVIEW_REQUIRED'
    ? 'BLOCKED'
    : dimensionPending
      ? 'CATALOG_ONLY_DIMENSION_PENDING'
      : commonProduct
        ? 'CATALOG_AND_STOCK_MOVEMENT'
        : 'CATALOG_STOCK_MOVEMENT_DIMENSION_BALANCE';
  const importAction = reviewStatus === 'REVIEW_REQUIRED'
    ? 'DO_NOT_IMPORT'
    : dimensionPending
      ? 'PREVIEW_ONLY_CATALOG_FOR_COMMERCIAL'
      : 'PREVIEW_APPROVED_NO_IMPORT';
  const recommendedAction = reviewStatus === 'REVIEW_REQUIRED'
    ? 'Revisar manualmente antes de qualquer carga.'
    : dimensionPending
      ? 'Aprovar apenas catalogo comercial; definir comprimento antes de estoque dimensional.'
      : dofRequired
        ? 'Validar suporte a DOF provisorio antes de executar carga.'
        : 'Apto para preview da primeira carga operacional de teste.';

  return {
    source_row: sourceRow,
    hub_company_id: HUB_COMPANY_ID,
    raw_nome: nome,
    raw_essencia: essencia,
    raw_tipo: tipo,
    raw_bitola: bitolaRaw,
    raw_categoria: categoria,
    raw_cost_price: rawCost,
    raw_sale_price: rawSale,
    classification,
    review_status: reviewStatus,
    review_reasons: Array.from(reviewReasons).sort().join('|'),
    sku_sugerido: buildSku(nome, essencia, bitolaRaw, sourceRow),
    catalog_name: [nome, essencia, bitolaRaw].filter(Boolean).join(' - '),
    category_name: categoria || 'Bruto',
    species_name: isWood ? essencia : '',
    species_id_resolve_status: isWood
      ? (variantEssence || !essencia ? 'REVIEW_REQUIRED' : 'PENDING_LOOKUP')
      : 'NOT_APPLICABLE',
    is_wood: String(isWood),
    dof_required: String(dofRequired),
    uom_code: uomCode,
    commercial_unit: uomCode,
    width_cm: bitola.widthCm,
    thickness_cm: bitola.thicknessCm,
    length_m: bitola.lengthM,
    diameter_min_cm: bitola.diameterMinCm,
    diameter_max_cm: bitola.diameterMaxCm,
    diameter_avg_cm: bitola.diameterAvgCm,
    quantity_initial_pieces: approvedForLoad ? String(INITIAL_QTY) : '',
    volume_m3_for_10_pieces: dimensionPending ? '' : calcVolume(bitola),
    cost_price: cost === null ? '' : formatNumber(cost, 2),
    sale_price: salePrice,
    price_status: approvedForLoad ? 'PROVISORIO_IGUAL_CUSTO' : '',
    stock_flow: stockFlow,
    lot_code: approvedForLoad ? INITIAL_LOT_CODE : '',
    dof_number: dofRequired ? DOF_NUMBER : '',
    dof_status: dofRequired ? 'PROVISORIO_TESTE|PENDING_REAL_DOF_DOCUMENTS' : 'NO_DOF',
    import_action: importAction,
    recommended_action: dofRequired
      ? `${recommendedAction} Lote DOF planejado: ${DOF_LOT}.`
      : recommendedAction,
  };
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toCsv(rows: PreviewRow[], headers: readonly string[]): string {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((header) => csvEscape(row[header] ?? '')).join(','));
  }
  return `${lines.join('\n')}\n`;
}

function countBy(rows: PreviewRow[], field: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[field] || '<empty>';
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function formatCounts(counts: Map<string, number>): string {
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, count]) => `| ${label} | ${count} |`)
    .join('\n');
}

function sampleRows(rows: PreviewRow[], status: string, limit = 8): string {
  return rows
    .filter((row) => row.review_status === status)
    .slice(0, limit)
    .map((row) => `| ${row.source_row} | ${row.catalog_name} | ${row.classification} | ${row.review_reasons || '-'} |`)
    .join('\n');
}

function validatePreview(rows: PreviewRow[]): string[] {
  const errors: string[] = [];

  for (const row of rows) {
    const approved = row.review_status !== 'REVIEW_REQUIRED';
    const common = row.classification === 'produto_comum_insumo';
    const noLength = !row.length_m && row.width_cm && row.thickness_cm;
    const dofPlanned = row.dof_required === 'true';

    if (row.review_status === 'REVIEW_REQUIRED' && row.import_action !== 'DO_NOT_IMPORT') {
      errors.push(`Linha ${row.source_row}: REVIEW_REQUIRED com import_action invalida.`);
    }
    if (common && row.dof_required === 'true') {
      errors.push(`Linha ${row.source_row}: produto comum com DOF.`);
    }
    if (noLength && row.volume_m3_for_10_pieces) {
      errors.push(`Linha ${row.source_row}: item sem comprimento com volume_m3.`);
    }
    if (!row.hub_company_id) {
      errors.push(`Linha ${row.source_row}: hub_company_id vazio.`);
    }
    if (approved && !row.source_row) {
      errors.push('Item aprovado sem source_row.');
    }
    if (approved && !row.price_status) {
      errors.push(`Linha ${row.source_row}: item aprovado sem price_status.`);
    }
    if (dofPlanned && !/(PROVISORIO_TESTE|PENDING_REAL_DOF_DOCUMENTS)/.test(row.dof_status)) {
      errors.push(`Linha ${row.source_row}: DOF planejado sem status provisorio/pendente.`);
    }
  }

  return errors;
}

function buildSummary(rows: PreviewRow[], reviewRows: PreviewRow[], errors: string[]): string {
  const classificationCounts = countBy(rows, 'classification');
  const statusCounts = countBy(rows, 'review_status');
  const approved = rows.filter((row) => row.review_status !== 'REVIEW_REQUIRED').length;
  const review = reviewRows.length;
  const dimensionPending = rows.filter((row) => row.review_status === 'DIMENSION_PENDING').length;
  const dofPlanned = rows.filter((row) => row.dof_required === 'true').length;
  const common = rows.filter((row) => row.classification === 'produto_comum_insumo').length;

  return `# Preview Estoque Madeireira

## Escopo

- Empresa: Barao das Madeiras
- hub_company_id: \`${HUB_COMPANY_ID}\`
- Origem: \`${INPUT_FILE}\`
- Lote planejado: \`${INITIAL_LOT_CODE}\`
- Quantidade inicial planejada: ${INITIAL_QTY} pecas por item aprovado
- Nenhum SQL, migration, cadastro, importacao ou estoque foi executado.

## Totais

| Metrica | Total |
| --- | ---: |
| Linhas no preview | ${rows.length} |
| Aprovadas para planejamento de carga inicial | ${approved} |
| Em revisao manual | ${review} |
| DIMENSION_PENDING | ${dimensionPending} |
| DOF_PLANNED | ${dofPlanned} |
| Produto comum/insumo | ${common} |

## Contagem Por Classification

| Classification | Total |
| --- | ---: |
${formatCounts(classificationCounts)}

## Contagem Por Review Status

| Review Status | Total |
| --- | ---: |
${formatCounts(statusCounts)}

## Exemplos Aprovados

| Linha | Item | Classification | Motivos |
| ---: | --- | --- | --- |
${sampleRows(rows, 'APPROVED_FOR_INITIAL_LOAD') || '| - | - | - | - |'}

## Exemplos DIMENSION_PENDING

| Linha | Item | Classification | Motivos |
| ---: | --- | --- | --- |
${sampleRows(rows, 'DIMENSION_PENDING') || '| - | - | - | - |'}

## Exemplos Revisao Manual

| Linha | Item | Classification | Motivos |
| ---: | --- | --- | --- |
${sampleRows(rows, 'REVIEW_REQUIRED') || '| - | - | - | - |'}

## Validacoes Obrigatorias

${errors.length === 0 ? '- PASS: criterios obrigatorios satisfeitos no preview.' : errors.map((error) => `- FAIL: ${error}`).join('\n')}

## Riscos

- P0: DOF provisorio nao pode ser confundido com documento fiscal/legal real.
- P0: Itens sem comprimento nao podem gerar volume_m3 nem saldo dimensional definitivo.
- P1: Preco de venda e provisorio e igual ao custo, inadequado para operacao comercial real.
- P1: Species_id ainda exige lookup/aprovacao antes de importacao.
- P2: Unidade de produtos comuns esta provisoria em UN e precisa validacao operacional.
`;
}

function main(): void {
  const workbook = XLSX.read(fs.readFileSync(INPUT_PATH), { type: 'buffer' });
  const sheet = workbook.Sheets.Estoque ?? workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: '', raw: false });
  const previewRows = rawRows
    .map(classify)
    .filter((row) => row.raw_nome && (row.raw_bitola || row.raw_cost_price || row.raw_essencia || row.raw_categoria));
  const reviewRows = previewRows.filter((row) => row.review_status === 'REVIEW_REQUIRED');
  const errors = validatePreview(previewRows);

  fs.writeFileSync(PREVIEW_PATH, toCsv(previewRows, HEADERS), 'utf8');
  fs.writeFileSync(REVIEW_PATH, toCsv(reviewRows, HEADERS), 'utf8');
  fs.writeFileSync(SUMMARY_PATH, buildSummary(previewRows, reviewRows, errors), 'utf8');

  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
    return;
  }

  console.log(`Preview gerado: ${PREVIEW_PATH}`);
  console.log(`Revisao gerada: ${REVIEW_PATH}`);
  console.log(`Resumo gerado: ${SUMMARY_PATH}`);
  console.log(`Linhas: ${previewRows.length}`);
}

main();
