import { Button } from "@/components/ui/button";
import { Download, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from 'xlsx';
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { WOOD_ESSENCES } from "@/lib/constants/wood";

interface StockImportExportProps {
  companyId: string;
  products: any[];
}

export const StockImportExport = ({ companyId, products }: StockImportExportProps) => {
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);

  const handleDownloadTemplate = () => {
    const templateData = [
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

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Estoque');

    // Ajustar largura das colunas
    worksheet['!cols'] = [
      { wch: 25 }, // Nome
      { wch: 15 }, // Essência
      { wch: 20 }, // Bitola
      { wch: 15 }, // Categoria
      { wch: 15 }, // Preço Custo
      { wch: 15 }, // Preço Venda
      { wch: 15 }, // Estoque Mín
      { wch: 15 }  // Estoque Atual
    ];

    XLSX.writeFile(workbook, 'template_estoque_madereira.xlsx');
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
        .from('products')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      // Buscar categorias separadamente
      const { data: categories } = await supabase
        .from('product_categories')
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
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

      let successCount = 0;
      let errorCount = 0;

      for (const row of jsonData) {
        try {
          // Gerar SKU automaticamente baseado no nome e timestamp
          const generateSKU = (name: string) => {
            const namePart = name.substring(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
            const timestamp = Date.now().toString().slice(-6);
            return `${namePart}${timestamp}`;
          };

          // Normalizar essência da planilha para as essências padronizadas
          const normalizeEssence = (essence: string): string | null => {
            if (!essence) return null;
            
            // Remover acentos e normalizar
            const removeAccents = (str: string) => {
              return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            };
            
            const normalized = removeAccents(essence.trim().toUpperCase());
            
            // Mapeamento de variações para essências padronizadas (sem acentos)
            const essenceMap: Record<string, string> = {
              'TRATADO': 'EUCALIPTO TRATADO',
              'EUCALIPTO': 'EUCALIPTO',
              'PINUS TRATADO': 'PINUS',
              'PINUS COM NO': 'PINUS',
              'PINUS SEM NO': 'PINUS',
              'CAMBARA': 'CAMBARA ROSA',
              'CAMBARA ROSA': 'CAMBARA ROSA',
              'GARAPEIRA': 'GARAPEIRA',
              'CEDRINHO': 'CEDRINHO',
              'CUMARU': 'CUMARU',
              'ANGELIM': 'ANGELIM',
            };
            
            // Verificar se existe mapeamento
            if (essenceMap[normalized]) {
              return essenceMap[normalized];
            }
            
            // Verificar se é uma essência válida (comparar sem acentos)
            const validEssence = WOOD_ESSENCES.find(e => removeAccents(e) === normalized);
            return validEssence || normalized; // Retorna a essência normalizada mesmo se não estiver na lista
          };

          const productName = String(row['Nome'] || '');
          const costPriceStr = String(row['Preço de Custo'] || '0');
          const salePriceStr = String(row['Preço de Venda'] || '0');
          const rawEssence = String(row['Essência'] || '');
          
          const productData = {
            company_id: companyId,
            hub_company_id: companyId, // ✅ CRÍTICO: Multi-tenant
            sku: row['SKU'] ? String(row['SKU']) : generateSKU(productName),
            name: productName,
            wood_essence: normalizeEssence(rawEssence),
            unit_of_measure: String(row['Unidade'] || 'un'),
            wood_caliber: String(row['Bitola'] || ''),
            category: String(row['Categoria'] || ''),
            cost: parseFloat(costPriceStr.replace(',', '.')),
            price: parseFloat(salePriceStr.replace(',', '.')),
            min_stock_quantity: parseInt(String(row['Estoque Mínimo'] || '0')),
            stock_quantity: parseInt(String(row['Estoque Atual'] || '0')),
            is_active: true
          };

          // Verificar se produto com mesmo nome e bitola já existe
          const { data: existing } = await supabase
            .from('products')
            .select('id')
            .eq('hub_company_id', companyId)
            .eq('name', productData.name)
            .eq('wood_caliber', productData.wood_caliber)
            .maybeSingle();

          if (existing) {
            // Atualizar produto existente
            const { error } = await supabase
              .from('products')
              .update(productData)
              .eq('id', existing.id);

            if (error) throw error;
          } else {
            // Inserir novo produto
            const { error } = await supabase
              .from('products')
              .insert(productData);

            if (error) throw error;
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
    <div className="flex gap-2 flex-wrap">
      <Button
        variant="outline"
        size="sm"
        onClick={handleDownloadTemplate}
        className="gap-2"
      >
        <Download className="h-4 w-4" />
        Baixar Template
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={handleDownloadCurrentStock}
        className="gap-2"
      >
        <Download className="h-4 w-4" />
        Exportar Estoque
      </Button>

      <div className="relative">
        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isImporting}
          id="stock-upload"
        />
        <Button
          variant="default"
          size="sm"
          className="gap-2"
          disabled={isImporting}
          asChild
        >
          <label htmlFor="stock-upload" className="cursor-pointer">
            <Upload className="h-4 w-4" />
            {isImporting ? 'Importando...' : 'Importar Planilha'}
          </label>
        </Button>
      </div>
    </div>
  );
};
