// @ts-nocheck
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

// Physical table for DML operations — views are not reliably writable
const CATALOG_ITEMS_TABLE = 'mod_stock.catalog_items';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

interface ImportResult {
  success: number;
  errors: number;
  details: string[];
}

type TemplateType = 'wood_dof' | 'wood_no_dof' | 'general' | 'furniture_loja' | 'unknown';

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function detectTemplateType(headers: string[]): TemplateType {
  const h = headers.map(norm);
  // Móveis – planilha "Produtos Loja Separada"
  if (h.includes('descricao do produto') && h.includes('medida') && h.includes('fornecedor')) {
    return 'furniture_loja';
  }
  if (h.includes('nº dof') || h.includes('no dof') || h.includes('nome cientifico')) return 'wood_dof';
  if (h.includes('espessura (mm)') && !h.some(x => x.includes('dof'))) return 'wood_no_dof';
  if (h.includes('quantidade inicial') || h.includes('ncm')) return 'general';
  if (h.includes('comprimentos (m)')) return 'wood_no_dof';
  return 'unknown';
}

function parseDimensionsString(value: unknown): { width: number | null; length: number | null; height: number | null; raw: string } {
  if (!value) return { width: null, length: null, height: null, raw: '' };
  const raw = String(value).trim();
  const parts = raw.toLowerCase().replace(/,/g, '.').split(/[x×*]/);
  const nums: number[] = [];
  for (const p of parts) {
    const m = p.match(/[\d.]+/);
    if (m) {
      const n = parseFloat(m[0]);
      if (!isNaN(n)) nums.push(n);
    }
  }
  return {
    width: nums[0] ?? null,
    length: nums[1] ?? null,
    height: nums[2] ?? null,
    raw,
  };
}

function parseNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  const cleaned = String(value).replace(/R\$/g, '').replace(/\s/g, '').replace(',', '.');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

function parseLengths(value: string): number[] {
  if (!value) return [];
  return String(value).split(/[,;]/).map(s => parseFloat(s.trim().replace(',', '.'))).filter(n => !isNaN(n) && n > 0);
}

function generateSKU(name: string): string {
  const part = name.substring(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${part}${Date.now().toString().slice(-6)}`;
}

export function useProductBulkImport(companyId: string) {
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const importFile = async (file: File): Promise<ImportResult> => {
    setIsImporting(true);
    const res: ImportResult = { success: 0, errors: 0, details: [] };

    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(ws);

      if (rows.length === 0) {
        toast.error('Planilha vazia');
        return res;
      }

      const headers = Object.keys(rows[0]);
      const type = detectTemplateType(headers);

      if (type === 'unknown') {
        toast.error('Tipo de planilha não reconhecido. Use um dos 3 templates.');
        return res;
      }

      // Load categories map
      const { data: catData } = await supabase
        .from(TABLES.CATEGORIES)
        .select('id, name')
        .eq('hub_company_id', companyId);
      const catMap = new Map((catData || []).map(c => [c.name.toUpperCase(), c.id]));

      // Load existing products
      const { data: existingProds } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('id, sku, name')
        .eq('hub_company_id', companyId);
      const skuMap = new Map((existingProds || []).map(p => [p.sku, p.id]));

      // Para template Móveis: garantir categoria padrão "MÓVEIS"
      let furnitureCategoryId: string | null = null;
      if (type === 'furniture_loja') {
        const key = 'MÓVEIS';
        if (catMap.has(key)) {
          furnitureCategoryId = catMap.get(key)!;
        } else {
          const { data: newCat, error: catErr } = await supabase
            .from(TABLES.CATEGORIES)
            .insert({ name: 'MÓVEIS', hub_company_id: companyId })
            .select()
            .single();
          if (!catErr && newCat) {
            furnitureCategoryId = (newCat as any).id;
            catMap.set(key, (newCat as any).id);
          }
        }
      }

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 2; // Excel row number
        try {
          const nameRaw =
            row['Nome'] ||
            row['DESCRIÇÃO DO PRODUTO'] ||
            row['Descrição do Produto'] ||
            row['Descricao do Produto'] ||
            '';
          const name = String(nameRaw).trim();
          if (!name) { res.details.push(`Linha ${rowNum}: Nome vazio, ignorada`); res.errors++; continue; }

          const catName = String(row['Categoria'] || '').trim();
          let categoryId: string | null = null;

          if (catName) {
            const key = catName.toUpperCase();
            if (catMap.has(key)) {
              categoryId = catMap.get(key)!;
            } else {
              const { data: newCat, error: catErr } = await supabase
                .from(TABLES.CATEGORIES)
                .insert({ name: catName, hub_company_id: companyId })
                .select()
                .single();
              if (catErr) throw catErr;
              categoryId = newCat.id;
              catMap.set(key, newCat.id);
            }
          }

          if (type === 'furniture_loja') {
            await importFurnitureLoja(row, name, furnitureCategoryId, skuMap, companyId);
          } else if (type === 'general') {
            await importGeneralMaterial(row, name, categoryId, skuMap, companyId);
          } else {
            await importWoodProduct(row, name, categoryId, skuMap, companyId, type === 'wood_dof');
          }

          res.success++;
        } catch (err: any) {
          console.error(`Erro linha ${rowNum}:`, err);
          res.details.push(`Linha ${rowNum} (${row['Nome'] || row['DESCRIÇÃO DO PRODUTO'] || '?'}): ${err.message || 'Erro desconhecido'}`);
          res.errors++;
        }
      }

      toast.success(`Importação concluída: ${res.success} OK, ${res.errors} erros`);
      if (res.errors > 0) {
        toast.warning(`${res.errors} linhas com erro. Verifique o console.`);
      }
    } catch (err: any) {
      console.error('Erro geral importação:', err);
      toast.error('Erro ao processar arquivo: ' + (err.message || ''));
    } finally {
      setIsImporting(false);
      setResult(res);
    }

    return res;
  };

  return { importFile, isImporting, result };
}

async function importGeneralMaterial(
  row: Record<string, unknown>,
  name: string,
  categoryId: string | null,
  skuMap: Map<string, string>,
  companyId: string
) {
  const sku = String(row['SKU'] || '').trim() || generateSKU(name);
  const existingId = skuMap.get(sku);

  const productData = {
    hub_company_id: companyId,
    name,
    sku,
    category_id: categoryId,
    category: String(row['Categoria'] || ''),
    unit_of_measure: String(row['Unidade'] || 'un'),
    cost: parseNumber(row['Preço Custo']),
    price: parseNumber(row['Preço Venda']),
    min_stock_quantity: parseNumber(row['Estoque Mínimo']),
    stock_quantity: parseNumber(row['Quantidade Inicial']),
    description: String(row['Descrição'] || ''),
    is_wood: false,
    dof_required: false,
    is_active: true,
  };

  if (existingId) {
    const { error } = await supabase.from(CATALOG_ITEMS_TABLE).update(productData).eq('id', existingId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from(CATALOG_ITEMS_TABLE).insert(productData);
    if (error) throw error;
    skuMap.set(sku, 'new');
  }
}

async function importWoodProduct(
  row: Record<string, unknown>,
  name: string,
  categoryId: string | null,
  skuMap: Map<string, string>,
  companyId: string,
  hasDof: boolean
) {
  const essence = String(row['Essência (DOF)'] || row['Essência'] || '').trim().toUpperCase();
  const thickness = parseNumber(row['Espessura (mm)']);
  const width = parseNumber(row['Largura (mm)']);
  const lengths = parseLengths(String(row['Comprimentos (m)'] || ''));
  const quantities = parseLengths(String(row['Qtd por Comprimento'] || ''));

  // Build bitola string for SKU
  const bitola = `${thickness}x${width}`;
  const sku = generateSKU(`${name}-${essence}-${bitola}`);

  const totalQty = quantities.reduce((s, q) => s + q, 0);

  const productData = {
    hub_company_id: companyId,
    name,
    sku,
    category_id: categoryId,
    category: String(row['Categoria'] || ''),
    unit_of_measure: String(row['Unidade'] || 'm³'),
    cost: parseNumber(row['Preço Custo']),
    price: parseNumber(row['Preço Venda']),
    wood_essence: essence || null,
    wood_caliber: bitola,
    is_wood: true,
    dof_required: hasDof,
    stock_quantity: totalQty,
    is_active: true,
  };

  // Insert product
  const { data: inserted, error: insertErr } = await supabase
    .from(CATALOG_ITEMS_TABLE)
    .insert(productData)
    .select('id')
    .single();
  if (insertErr) throw insertErr;

  const productId = inserted.id;
  skuMap.set(sku, productId);

  // Insert lengths into product_variation_lengths
  if (lengths.length > 0) {
    const lengthRows = lengths.map(l => ({
      product_id: productId,
      length: l,
      hub_company_id: companyId,
    }));
    await supabase.from('product_variation_lengths').insert(lengthRows);
  }

  // If DOF, create the DOF lot
  if (hasDof) {
    const dofNumber = String(row['Nº DOF'] || '').trim();
    const scientificName = String(row['Nome Científico'] || '').trim();

    if (dofNumber) {
      await supabase.from('mod_erp_stock_dof_lotes').insert({
        hub_company_id: companyId,
        dof_number: dofNumber,
        wood_species: essence,
        scientific_name: scientificName || null,
        initial_quantity: totalQty,
        current_quantity: totalQty,
        status: 'ativo',
        entry_date: new Date().toISOString().split('T')[0],
        unit: String(row['Unidade'] || 'm³'),
        unit_price: parseNumber(row['Preço Custo']),
        total_price: parseNumber(row['Preço Custo']) * totalQty,
      });
    }
  }

  // Create stock entry movement
  if (totalQty > 0) {
    await supabase.from(TABLES.STOCK_MOVEMENTS).insert({
      hub_company_id: companyId,
      product_id: productId,
      movement_type: 'entrada',
      quantity: totalQty,
      reason: hasDof ? `Importação DOF ${row['Nº DOF'] || ''}` : 'Importação planilha',
    });
  }
}

// =====================================================================
// IMPORT — Móveis (planilha "Produtos Loja Separada")
// Mapeia para os campos REAIS da view vw_mod_stock_catalog_items
// =====================================================================
async function importFurnitureLoja(
  row: Record<string, unknown>,
  name: string,
  categoryId: string | null,
  skuMap: Map<string, string>,
  companyId: string
) {
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const v = row[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return '';
  };

  const medida = String(get('MEDIDA', 'Medida', 'Dimensões', 'Dimensoes') || '').trim();
  const dims = parseDimensionsString(medida);
  const material = String(get('MADEIRA / MATERIAL / ACABAMENTO', 'Material', 'Acabamento') || '').trim();
  const supplier = String(get('FORNECEDOR', 'Fornecedor') || '').trim();
  const cost = parseNumber(get('VALOR DE CUSTO', 'Preço Custo', 'Preco Custo'));
  const price = parseNumber(get('VALOR DE VENDA', 'Preço Venda', 'Preco Venda'));
  const qty = parseNumber(get('QUANTIDADE', 'Quantidade', 'Quantidade Inicial'));

  const sku = generateSKU(`${name}-${supplier || 'MOV'}`);

  // Descrição preserva a medida original (texto livre) + material + fornecedor
  const descParts: string[] = [];
  if (medida) descParts.push(`Medida: ${medida}`);
  if (material) descParts.push(`Material/Acabamento: ${material}`);
  if (supplier) descParts.push(`Fornecedor: ${supplier}`);
  const description = descParts.join(' | ');

  const productData: Record<string, unknown> = {
    hub_company_id: companyId,
    name,
    sku,
    category_id: categoryId,
    description,
    material: material || null,
    supplier_code: supplier || null,
    width: dims.width,
    length: dims.length,
    height: dims.height,
    commercial_unit: 'un',
    uom: 'un',
    uom_code: 'un',
    cost_price: cost,
    sale_price: price,
    stock_quantity: qty,
    min_stock: 0,
    is_wood: false,
    dof_required: false,
    is_active: true,
    is_finished_product: true,
    inventory_type: 'unidade',
  };

  // Tenta gravar via view writable; se falhar, tenta tabela física
  let inserted: any = null;
  let insertErr: any = null;
  ({ data: inserted, error: insertErr } = await supabase
    .from(TABLES.CATALOG_ITEMS as any)
    .insert(productData)
    .select('id')
    .single());

  if (insertErr) {
    const fallback = await supabase
      .from(CATALOG_ITEMS_TABLE)
      .insert(productData)
      .select('id')
      .single();
    if (fallback.error) throw insertErr;
    inserted = fallback.data;
  }

  const productId = inserted?.id;
  if (productId) skuMap.set(sku, productId);

  // Movimento de entrada para refletir no /produtos/estoque
  if (qty > 0 && productId) {
    await supabase.from(TABLES.STOCK_MOVEMENTS).insert({
      hub_company_id: companyId,
      product_id: productId,
      movement_type: 'entrada',
      quantity: qty,
      reason: 'Importação planilha Móveis',
    });
  }
}
