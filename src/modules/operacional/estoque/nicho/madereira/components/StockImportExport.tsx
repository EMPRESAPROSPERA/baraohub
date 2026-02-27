import { Button } from "@/core/ui/library/button";
import { Download, MoreVertical, Settings2, Upload } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import * as XLSX from 'xlsx';
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useState } from "react";
import { WOOD_ESSENCES } from "@/modules/operacional/estoque/nicho/madereira/constants/wood";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";

interface StockImportExportProps {
  companyId: string;
  companyCode?: string | null;
  products: unknown[];
  onConfigureColumns?: () => void;
  hasActiveChanges?: boolean;
}

export const StockImportExport = ({ companyId, companyCode, products, onConfigureColumns, hasActiveChanges }: StockImportExportProps) => {
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  // ... existing code ...

  const isMadereira = companyCode === 'MADEIRAS';
  const isMoveis = companyCode === 'MOVEIS';

  const handleDownloadTemplate = () => {
    let templateData: unknown[];
    let fileName: string;
    let columnWidths: unknown[];

    if (isMoveis) {
      // Template específico para Barão dos Móveis
      templateData = [
        {
          'Nome': 'Guarda-Roupa 3 Portas',
          'SKU': 'GR-3P-001',
          'Tipo de Móvel': 'Guarda-Roupa',
          'Categoria': 'DORMITÓRIOS',
          'Dimensões': '2.50m x 2.20m x 0.60m',
          'Acabamento': 'MDF Branco',
          'Portas/Gavetas': '3',
          'Acessórios': 'Puxadores cromados, LED interno',
          'Preço de Custo': '1500.00',
          'Preço de Venda': '2500.00',
          'Estoque Mínimo': '2',
          'Estoque Atual': '5'
        }
      ];
      fileName = 'template_estoque_moveis.xlsx';
      columnWidths = [
        { wch: 30 }, // Nome
        { wch: 15 }, // SKU
        { wch: 20 }, // Tipo de Móvel
        { wch: 20 }, // Categoria
        { wch: 25 }, // Dimensões
        { wch: 20 }, // Acabamento
        { wch: 15 }, // Portas/Gavetas
        { wch: 35 }, // Acessórios
        { wch: 15 }, // Preço Custo
        { wch: 15 }, // Preço Venda
        { wch: 15 }, // Estoque Mín
        { wch: 15 }  // Estoque Atual
      ];
    } else {
      // Template para Barão das Madeiras (padrão)
      templateData = [
        {
          'Nome': 'Eucalipto Tratado',
          'Essência': 'EUCALIPTO',
          'Bitola': '08 A 10 X 2.50',
          'Categoria': 'RÚSTICA',
          'Preço de Custo': '50.00',
          'Preço de Venda': '75.00',
          'Estoque Mínimo': '10',
          'Estoque Atual': '100'
        }
      ];
      fileName = 'template_estoque_madeiras.xlsx';
      columnWidths = [
        { wch: 25 }, // Nome
        { wch: 15 }, // Essência
        { wch: 20 }, // Bitola
        { wch: 15 }, // Categoria
        { wch: 15 }, // Preço Custo
        { wch: 15 }, // Preço Venda
        { wch: 15 }, // Estoque Mín
        { wch: 15 }  // Estoque Atual
      ];
    }

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Estoque');
    worksheet['!cols'] = columnWidths;

    XLSX.writeFile(workbook, fileName);
    toast({
      title: "Template baixado",
      description: "Preencha a planilha e faça o upload para importar os produtos",
    });
  };

  const handleDownloadCurrentStock = async () => {
    try {
      toast({
        title: "Exportando...",
        description: "Buscando todos os produtos da empresa",
      });

      // Buscar TODOS os produtos da empresa sem paginação
      const { data: allProducts, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      // Buscar categorias separadamente
      const { data: categories } = await supabase
        
        .from(TABLES.CATEGORIES)
        .select('id, name');

      const categoriesMap = new Map(
        (categories || []).map(cat => [cat.id, cat.name])
      );

      const stockData = (allProducts || []).map(product => ({
        'SKU': product.sku || '',
        'Nome': product.name || '',
        'Categoria': categoriesMap.get(product.category_id) || product.category || '',
        'Descrição': product.description || '',
        'Essência': product.wood_essence || '',
        'Bitola': product.wood_caliber || '',
        'Comprimento (m)': product.wood_length || '',
        'Unidade de Medida': product.unit_of_measure || '',
        'Tipo de Móvel': product.furniture_type || '',
        'Dimensões': product.dimensions || '',
        'Acabamento': product.finish || '',
        'Portas/Gavetas': product.doors || '',
        'Acessórios': product.accessories || '',
        'Preço de Custo': product.cost || '0',
        'Preço de Venda': product.price || '0',
        'Margem Contribuição (%)': product.contribution_margin || '0',
        'Margem Lucro (%)': product.profit_margin || '0',
        'Estoque Mínimo': product.min_stock_quantity || '0',
        'Estoque Atual': product.stock_quantity || '0',
        'QR Code': product.qr_code || '',
        'Data Criação': product.created_at ? new Date(product.created_at).toLocaleDateString('pt-BR') : '',
        'Data Atualização': product.updated_at ? new Date(product.updated_at).toLocaleDateString('pt-BR') : '',
        'Status': product.is_active ? 'Ativo' : 'Inativo'
      }));

      const worksheet = XLSX.utils.json_to_sheet(stockData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Estoque Completo');

      // Ajustar largura das colunas
      worksheet['!cols'] = [
        { wch: 15 }, // SKU
        { wch: 30 }, // Nome
        { wch: 20 }, // Categoria
        { wch: 40 }, // Descrição
        { wch: 15 }, // Essência
        { wch: 20 }, // Bitola
        { wch: 12 }, // Comprimento
        { wch: 15 }, // Unidade
        { wch: 25 }, // Tipo Móvel
        { wch: 25 }, // Dimensões
        { wch: 20 }, // Acabamento
        { wch: 15 }, // Portas
        { wch: 30 }, // Acessórios
        { wch: 15 }, // Custo
        { wch: 15 }, // Venda
        { wch: 15 }, // MC%
        { wch: 15 }, // ML%
        { wch: 15 }, // Est. Mín
        { wch: 15 }, // Est. Atual
        { wch: 30 }, // QR Code
        { wch: 15 }, // Data Criação
        { wch: 15 }, // Data Atualização
        { wch: 10 }  // Status
      ];

      XLSX.writeFile(workbook, `estoque_completo_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast({
        title: "Estoque exportado com sucesso!",
        description: `${stockData.length} produtos exportados com todos os campos`,
      });
    } catch (error) {
      console.error('Erro ao exportar estoque:', error);
      toast({
        variant: "destructive",
        title: "Erro ao exportar",
        description: "Não foi possível exportar o estoque completo",
      });
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData: unknown[] = XLSX.utils.sheet_to_json(worksheet);

      let successCount = 0;
      let errorCount = 0;

      // 1. Verificar categorias existentes
      const { data: categoryData } = await supabase
        
        .from(TABLES.CATEGORIES)
        .select('id, name')
        .eq('hub_company_id', companyId);

      const categoryMap = new Map(categoryData?.map(cat => [cat.name.toUpperCase(), cat.id]) || []);

      // 2. Verificar produtos existentes (apenas SKUs para otimização)
      const { data: existingProducts } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('id, sku')
        .eq('hub_company_id', companyId);

      const existingProductMap = new Map(existingProducts?.map(prod => [prod.sku, prod.id]) || []);


      for (const row of jsonData) {
        try {
          // Gerar SKU automaticamente baseado no nome e timestamp
          const generateSKU = (name: string) => {
            const namePart = name.substring(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
            const timestamp = Date.now().toString().slice(-6);
            return `${namePart}${timestamp}`;
          };

          // Normalizar essência da planilha - retorna NULL se vazio
          const normalizeEssence = (essence: string): string | null => {
            if (!essence || essence.trim() === '') return null;
            
            // Remove acentos e normaliza
            const normalized = essence
              .toUpperCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .trim();
            
            // Mapeamento de variações comuns
            const mapping: Record<string, string> = {
              'CAMBARA': 'CAMBARA ROSA',
              'CAMBARA ROSA': 'CAMBARA ROSA',
              'GARAPEIRA': 'GARAPEIRA',
              'CEDRINHO': 'CEDRINHO',
              'CERNI': 'CEDRINHO',
              'CUMARU': 'CUMARU',
              'EUCALIPTO': 'EUCALIPTO',
              'EUCALIPTO TRATADO': 'EUCALIPTO TRATADO',
              'TRATADO': 'EUCALIPTO TRATADO',
              'PINUS': 'PINUS',
              'PINUS TRATADO': 'PINUS',
              'PINUS COM NO': 'PINUS',
              'PINUS SEM NO': 'PINUS',
              'ANGELIM': 'ANGELIM'
            };
            
            return mapping[normalized] || null;
          };

          // Parser de números no formato PT-BR (vírgula decimal)
          const parseNumber = (value: string | number): number => {
            if (typeof value === 'number') return value;
            if (!value || value.toString().trim() === '') return 0;
            
            const cleaned = value.toString()
              .replace(/R\$/g, '')
              .replace(/\s/g, '')
              .replace(',', '.');
            
            const parsed = parseFloat(cleaned);
            return isNaN(parsed) ? 0 : parsed;
          };

          const productName = String(row['Nome'] || '');
          const costPriceStr = String(row['Preço de Custo'] || '0');
          const salePriceStr = String(row['Preço de Venda'] || '0');
          const rawEssence = String(row['Essência'] || '');
          const categoryName = String(row['Categoria'] || '').trim();
          let categoryId: string | null = null;

          if (categoryName) {
            const normalizedCategoryName = categoryName.toUpperCase();
            if (categoryMap.has(normalizedCategoryName)) {
              categoryId = categoryMap.get(normalizedCategoryName)!;
            } else {
              // Inserir nova categoria se não existir
              const { data: newCategory, error: categoryError } = await supabase
                
                .from(TABLES.CATEGORIES)
                .insert({
                  name: categoryName,
                  hub_company_id: companyId
                })
                .select()
                .single();

              if (categoryError) throw categoryError;
              categoryId = newCategory.id;
              categoryMap.set(normalizedCategoryName, newCategory.id); // Adicionar ao mapa para evitar duplicatas na mesma importação
            }
          }
          
          // Preparar dados base
          const productData: unknown = {
            hub_company_id: companyId, // ✅ CRÍTICO: Multi-tenant (sistema novo)
            sku: row['SKU'] ? String(row['SKU']).trim() : generateSKU(productName),
            name: productName.trim(),
            unit_of_measure: String(row['Unidade'] || 'un'),
            category_id: categoryId, // Usar category_id
            category: categoryName, // Manter category para compatibilidade ou migração
            cost: parseNumber(costPriceStr),
            price: parseNumber(salePriceStr),
            min_stock_quantity: parseNumber(row['Estoque Mínimo']),
            stock_quantity: parseNumber(row['Estoque Atual']),
            is_active: true
          };

          // Campos específicos por empresa
          if (isMoveis) {
            // Campos para Barão dos Móveis
            productData.furniture_type = String(row['Tipo de Móvel'] || '').trim();
            productData.dimensions = String(row['Dimensões'] || '').trim();
            productData.finish = String(row['Acabamento'] || '').trim();
            productData.doors = String(row['Portas/Gavetas'] || '').trim();
            productData.accessories = String(row['Acessórios'] || '').trim();
          } else {
            // Campos para Barão das Madeiras
            productData.wood_essence = normalizeEssence(rawEssence);
            productData.wood_caliber = String(row['Bitola'] || '').trim();
          }

          // Usar SKU como chave única para evitar duplicatas
          const existingProductId = existingProductMap.get(productData.sku);

          if (existingProductId) {
            // Atualizar produto existente
            const { error } = await supabase
              
              .from(TABLES.CATALOG_ITEMS)
              .update(productData)
              .eq('id', existingProductId);

            if (error) throw error;
          } else {
            // Inserir novo produto
            const { error: insertError } = await supabase
              
              .from(TABLES.CATALOG_ITEMS)
              .insert(productData);

            if (insertError) throw insertError;
          }

          successCount++;
        } catch (error) {
          console.error('Erro ao importar produto:', error);
          errorCount++;
        }
      }

      toast({
        title: "Importação concluída",
        description: `${successCount} produtos importados com sucesso${errorCount > 0 ? `, ${errorCount} erros` : ''}`,
      });

      // Resetar input
      event.target.value = '';
      
      // Recarregar página para mostrar novos produtos
      window.location.reload();
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
      toast({
        variant: "destructive",
        title: "Erro na importação",
        description: "Não foi possível processar o arquivo. Verifique o formato.",
      });
    } finally {
      setIsImporting(false);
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
      <DropdownMenuContent align="end" className="w-56">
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
        <DropdownMenuLabel>Dados</DropdownMenuLabel>
        <DropdownMenuItem onClick={handleDownloadTemplate} className="cursor-pointer">
          <Download className="h-4 w-4 mr-2" />
          Baixar Template
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDownloadCurrentStock} className="cursor-pointer">
          <Download className="h-4 w-4 mr-2" />
          Exportar Estoque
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
          <DropdownMenuItem
            disabled={isImporting}
            className="cursor-pointer"
            asChild
          >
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

