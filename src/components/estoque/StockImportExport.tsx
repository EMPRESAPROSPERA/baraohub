import { Button } from "@/components/ui/button";
import { Download, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from 'xlsx';
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";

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
        'Tipo': 'ROLIÇO',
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
      { wch: 15 }, // Tipo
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

  const handleDownloadCurrentStock = () => {
    const stockData = products.map(product => ({
      'Nome': product.name || '',
      'Essência': product.wood_essence || '',
      'Unidade': product.unit_of_measure || '',
      'Bitola': product.wood_caliber || '',
      'Categoria': product.category || '',
      'Preço de Custo': product.cost || '0',
      'Preço de Venda': product.price || '0',
      'Estoque Mínimo': product.min_stock_quantity || '0',
      'Estoque Atual': product.stock_quantity || '0'
    }));

    const worksheet = XLSX.utils.json_to_sheet(stockData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Estoque Atual');

    // Ajustar largura das colunas
    worksheet['!cols'] = [
      { wch: 25 }, // Nome
      { wch: 15 }, // Essência
      { wch: 15 }, // Tipo
      { wch: 20 }, // Bitola
      { wch: 15 }, // Categoria
      { wch: 15 }, // Preço Custo
      { wch: 15 }, // Preço Venda
      { wch: 15 }, // Estoque Mín
      { wch: 15 }  // Estoque Atual
    ];

    XLSX.writeFile(workbook, `estoque_madereira_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast({
      title: "Estoque exportado",
      description: `${stockData.length} produtos exportados com sucesso`,
    });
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

          const productName = String(row['Nome'] || '');
          const costPriceStr = String(row['Preço de Custo'] || '0');
          const salePriceStr = String(row['Preço de Venda'] || '0');
          
          const productData = {
            company_id: companyId,
            sku: row['SKU'] ? String(row['SKU']) : generateSKU(productName),
            name: productName,
            wood_essence: String(row['Essência'] || ''),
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
            .eq('company_id', companyId)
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
