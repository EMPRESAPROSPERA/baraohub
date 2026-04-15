// @ts-nocheck
import { Button } from "@/core/ui/library/button";
import { Download, FileSpreadsheet, MoreVertical, Settings2, TreePine, Upload, Wrench } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import * as XLSX from 'xlsx';
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import {
  downloadWoodDofTemplate,
  downloadWoodNoDofTemplate,
  downloadGeneralMaterialTemplate,
} from './ProductImportTemplates';
import { useProductBulkImport } from '../hooks/useProductBulkImport';

interface StockImportExportProps {
  companyId: string;
  companyCode?: string | null;
  products: unknown[];
  onConfigureColumns?: () => void;
  hasActiveChanges?: boolean;
}

export const StockImportExport = ({ companyId, companyCode, products, onConfigureColumns, hasActiveChanges }: StockImportExportProps) => {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const { importFile, isImporting } = useProductBulkImport(companyId);

  const isMadereira = companyCode === 'MADEIRAS';
  const isMoveis = companyCode === 'MOVEIS';

  const handleDownloadCurrentStock = async () => {
    try {
      setIsExporting(true);
      toast({ title: "Exportando...", description: "Buscando todos os produtos da empresa" });

      const { data: allProducts, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      const { data: categories } = await supabase
        .from(TABLES.CATEGORIES)
        .select('id, name');

      const categoriesMap = new Map((categories || []).map(cat => [cat.id, cat.name]));

      const stockData = (allProducts || []).map(product => ({
        'SKU': product.sku || '',
        'Nome': product.name || '',
        'Categoria': categoriesMap.get(product.category_id) || product.category || '',
        'Essência': product.wood_essence || '',
        'Bitola': product.wood_caliber || '',
        'Unidade': product.unit_of_measure || '',
        'Preço Custo': product.cost || '0',
        'Preço Venda': product.price || '0',
        'Estoque Mínimo': product.min_stock_quantity || '0',
        'Estoque Atual': product.stock_quantity || '0',
        'Status': product.is_active ? 'Ativo' : 'Inativo',
      }));

      const worksheet = XLSX.utils.json_to_sheet(stockData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Estoque Completo');
      worksheet['!cols'] = [
        { wch: 15 }, { wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 20 },
        { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 10 },
      ];

      XLSX.writeFile(workbook, `estoque_completo_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast({ title: "Estoque exportado!", description: `${stockData.length} produtos exportados` });
    } catch (error) {
      console.error('Erro ao exportar estoque:', error);
      toast({ variant: "destructive", title: "Erro ao exportar", description: "Não foi possível exportar o estoque completo" });
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const result = await importFile(file);
    event.target.value = '';

    if (result.success > 0) {
      setTimeout(() => window.location.reload(), 1500);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`h-8 w-8 p-0 rounded-full border border-transparent hover:border-border/30 relative transition-colors
            ${hasActiveChanges 
              ? 'bg-gradient-brand text-primary-foreground shadow-sm' 
              : 'hover:bg-muted/50 dark:hover:bg-muted/30 dark:bg-transparent dark:data-[state=open]:bg-transparent'
            }`}
          title="Mais opções"
        >
          <MoreVertical className={`h-4 w-4 ${hasActiveChanges ? 'text-primary-foreground' : 'text-muted-foreground dark:text-white'}`} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {onConfigureColumns && (
          <>
            <DropdownMenuLabel>Visualização</DropdownMenuLabel>
            <DropdownMenuItem onClick={onConfigureColumns} className="cursor-pointer">
              <Settings2 className="h-4 w-4 mr-2" />
              Configurar Colunas
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuLabel>Baixar Templates</DropdownMenuLabel>

        {isMadereira && (
          <>
            <DropdownMenuItem onClick={() => downloadWoodDofTemplate(companyId)} className="cursor-pointer">
              <TreePine className="h-4 w-4 mr-2 text-primary" />
              Madeira COM DOF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => downloadWoodNoDofTemplate(companyId)} className="cursor-pointer">
              <TreePine className="h-4 w-4 mr-2 text-accent-foreground" />
              Madeira SEM DOF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => downloadGeneralMaterialTemplate(companyId)} className="cursor-pointer">
              <Wrench className="h-4 w-4 mr-2 text-muted-foreground" />
              Material Geral
            </DropdownMenuItem>
          </>
        )}

        {!isMadereira && (
          <DropdownMenuItem onClick={() => downloadGeneralMaterialTemplate(companyId)} className="cursor-pointer">
            <Download className="h-4 w-4 mr-2" />
            Baixar Template
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuLabel>Dados</DropdownMenuLabel>

        <DropdownMenuItem onClick={handleDownloadCurrentStock} disabled={isExporting} className="cursor-pointer">
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          {isExporting ? 'Exportando...' : 'Exportar Estoque Atual'}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <div className="relative">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileUpload}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isImporting}
            id="stock-upload"
          />
          <DropdownMenuItem disabled={isImporting} className="cursor-pointer" asChild>
            <label htmlFor="stock-upload" className="cursor-pointer flex items-center w-full">
              <Upload className="h-4 w-4 mr-2" />
              {isImporting ? 'Importando...' : 'Importar Planilha'}
            </label>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

