// @ts-nocheck
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { WOOD_ESSENCES } from '../constants/wood';

const HEADER_GREEN = { rgb: '4A7C2E' };

function styleHeaders(ws: XLSX.WorkSheet, colCount: number) {
  for (let c = 0; c < colCount; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c });
    if (!ws[addr]) continue;
    ws[addr].s = {
      fill: { fgColor: HEADER_GREEN, patternType: 'solid' },
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
      alignment: { horizontal: 'center' },
    };
  }
}

export async function downloadWoodDofTemplate(companyId: string) {
  // Fetch species from DB for reference tab
  const { data: species } = await supabase
    .from(TABLES.SPECIES_CATALOG)
    .select('popular_name, scientific_name')
    .or(`is_global.eq.true,hub_company_id.eq.${companyId}`)
    .order('popular_name');

  const { data: categories } = await supabase
    .from(TABLES.CATEGORIES)
    .select('name')
    .eq('hub_company_id', companyId)
    .order('name');

  // Data sheet
  const templateData = [
    {
      'Nome': 'Caibro',
      'Categoria': 'MADEIRAS MACIÇAS',
      'Essência (DOF)': 'GARAPEIRA',
      'Nome Científico': 'Apuleia leiocarpa',
      'Nº DOF': 'DOF-2025-001',
      'Espessura (mm)': 50,
      'Largura (mm)': 50,
      'Comprimentos (m)': '3,4,5,6',
      'Unidade': 'm³',
      'Preço Custo': 1500.00,
      'Preço Venda': 2200.00,
      'Qtd por Comprimento': '10,15,20,8',
    },
    {
      'Nome': 'Viga',
      'Categoria': 'MADEIRAS MACIÇAS',
      'Essência (DOF)': 'CEDRINHO',
      'Nome Científico': 'Erisma uncinatum',
      'Nº DOF': 'DOF-2025-001',
      'Espessura (mm)': 60,
      'Largura (mm)': 120,
      'Comprimentos (m)': '4,5,6,7',
      'Unidade': 'm³',
      'Preço Custo': 1800.00,
      'Preço Venda': 2600.00,
      'Qtd por Comprimento': '5,10,8,3',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);
  ws['!cols'] = [
    { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 22 }, { wch: 18 },
    { wch: 14 }, { wch: 14 }, { wch: 20 }, { wch: 10 }, { wch: 14 },
    { wch: 14 }, { wch: 22 },
  ];

  // Reference sheet
  const speciesRef = (species || []).map(s => ({
    'Essência (Nome Popular)': s.popular_name,
    'Nome Científico': s.scientific_name || '',
  }));
  if (speciesRef.length === 0) {
    WOOD_ESSENCES.forEach(e => speciesRef.push({ 'Essência (Nome Popular)': e, 'Nome Científico': '' }));
  }

  const catRef = (categories || []).map(c => ({ 'Categorias Cadastradas': c.name }));
  const unitsRef = [
    { 'Unidade': 'm³', 'Descrição': 'Metro Cúbico' },
    { 'Unidade': 'un', 'Descrição': 'Unidade/Peça' },
    { 'Unidade': 'm²', 'Descrição': 'Metro Quadrado' },
    { 'Unidade': 'm', 'Descrição': 'Metro Linear' },
  ];

  const wsRef = XLSX.utils.json_to_sheet(speciesRef);
  XLSX.utils.sheet_add_json(wsRef, catRef, { origin: { r: 0, c: 3 } });
  XLSX.utils.sheet_add_json(wsRef, unitsRef, { origin: { r: 0, c: 5 } });
  wsRef['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 5 }, { wch: 25 }, { wch: 5 }, { wch: 10 }, { wch: 20 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Dados');
  XLSX.utils.book_append_sheet(wb, wsRef, 'Referência');
  XLSX.writeFile(wb, 'Template_Madeira_COM_DOF.xlsx');
  toast.success('Template Madeira com DOF baixado!');
}

export async function downloadWoodNoDofTemplate(companyId: string) {
  const { data: categories } = await supabase
    .from(TABLES.CATEGORIES)
    .select('name')
    .eq('hub_company_id', companyId)
    .order('name');

  const templateData = [
    {
      'Nome': 'Eucalipto Tratado',
      'Categoria': 'MADEIRAS',
      'Essência': 'EUCALIPTO',
      'Espessura (mm)': 80,
      'Largura (mm)': 80,
      'Comprimentos (m)': '2.5,3,4',
      'Unidade': 'un',
      'Preço Custo': 45.00,
      'Preço Venda': 75.00,
      'Qtd por Comprimento': '50,30,20',
      'Nº NF': '12345',
      'Fornecedor': 'Fornecedor XYZ',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);
  ws['!cols'] = [
    { wch: 22 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
    { wch: 20 }, { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 22 },
    { wch: 12 }, { wch: 20 },
  ];

  const catRef = (categories || []).map(c => ({ 'Categorias Cadastradas': c.name }));
  const essRef = WOOD_ESSENCES.map(e => ({ 'Essências Disponíveis': e }));
  const wsRef = XLSX.utils.json_to_sheet(essRef);
  XLSX.utils.sheet_add_json(wsRef, catRef, { origin: { r: 0, c: 2 } });
  wsRef['!cols'] = [{ wch: 25 }, { wch: 5 }, { wch: 25 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Dados');
  XLSX.utils.book_append_sheet(wb, wsRef, 'Referência');
  XLSX.writeFile(wb, 'Template_Madeira_SEM_DOF.xlsx');
  toast.success('Template Madeira sem DOF baixado!');
}

export async function downloadGeneralMaterialTemplate(companyId: string) {
  const { data: categories } = await supabase
    .from(TABLES.CATEGORIES)
    .select('name')
    .eq('hub_company_id', companyId)
    .order('name');

  const templateData = [
    {
      'Nome': 'Prego 18x27',
      'SKU': 'PRG-18X27',
      'Categoria': 'FERRAGENS',
      'Unidade': 'kg',
      'Preço Custo': 12.00,
      'Preço Venda': 18.50,
      'Estoque Mínimo': 50,
      'Quantidade Inicial': 200,
      'NCM': '7317.00.00',
      'Fornecedor': 'Gerdau',
      'Descrição': 'Prego cabeça chata',
    },
    {
      'Nome': 'Arame Recozido',
      'SKU': 'ARM-REC-001',
      'Categoria': 'FERRAGENS',
      'Unidade': 'kg',
      'Preço Custo': 8.00,
      'Preço Venda': 14.00,
      'Estoque Mínimo': 30,
      'Quantidade Inicial': 100,
      'NCM': '7217.10.10',
      'Fornecedor': 'Belgo',
      'Descrição': 'Arame recozido 18',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);
  ws['!cols'] = [
    { wch: 22 }, { wch: 15 }, { wch: 18 }, { wch: 10 }, { wch: 14 },
    { wch: 14 }, { wch: 15 }, { wch: 18 }, { wch: 14 }, { wch: 18 },
    { wch: 25 },
  ];

  const catRef = (categories || []).map(c => ({ 'Categorias Cadastradas': c.name }));
  const unitsRef = [
    { 'Unidade': 'kg', 'Descrição': 'Quilograma' },
    { 'Unidade': 'un', 'Descrição': 'Unidade' },
    { 'Unidade': 'pc', 'Descrição': 'Peça' },
    { 'Unidade': 'mt', 'Descrição': 'Metro' },
    { 'Unidade': 'lt', 'Descrição': 'Litro' },
    { 'Unidade': 'cx', 'Descrição': 'Caixa' },
  ];
  const wsRef = XLSX.utils.json_to_sheet(unitsRef);
  XLSX.utils.sheet_add_json(wsRef, catRef, { origin: { r: 0, c: 3 } });
  wsRef['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 5 }, { wch: 25 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Dados');
  XLSX.utils.book_append_sheet(wb, wsRef, 'Referência');
  XLSX.writeFile(wb, 'Template_Material_Geral.xlsx');
  toast.success('Template Material Geral baixado!');
}
