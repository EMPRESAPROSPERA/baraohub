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
        'SKU': 'EXEMPLO001',
        'Nome': 'Exemplo de Produto',
        'Essência': 'Pinus',
        'Tipo': 'Tábua',
        'Bitola': '2x4',
        'Categoria': 'Madeira Bruta',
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
    const maxWidth = 20;
    worksheet['!cols'] = [
      { wch: 15 },
      { wch: maxWidth },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: maxWidth },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 }
    ];

    XLSX.writeFile(workbook, 'template_estoque_madereira.xlsx');
    toast({
      title: "Template baixado",
      description: "Preencha a planilha e faça o upload para importar os produtos",
    });
  };

  const handleDownloadCurrentStock = () => {
    const stockData = products.map(product => ({
      'SKU': product.sku || '',
      'Nome': product.name || '',
      'Essência': product.wood_essence || '',
      'Tipo': product.wood_type || '',
      'Bitola': product.wood_caliber || '',
      'Categoria': product.category || '',
      'Preço de Custo': product.cost_price || '0',
      'Preço de Venda': product.price || '0',
      'Estoque Mínimo': product.min_stock || '0',
      'Estoque Atual': product.current_stock || '0'
    }));

    const worksheet = XLSX.utils.json_to_sheet(stockData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Estoque Atual');

    // Ajustar largura das colunas
    const maxWidth = 20;
    worksheet['!cols'] = [
      { wch: 15 },
      { wch: maxWidth },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: maxWidth },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 }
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
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      let successCount = 0;
      let errorCount = 0;

      for (const row of jsonData as any[]) {
        try {
          const productData = {
            company_id: companyId,
            sku: row['SKU']?.toString() || '',
            name: row['Nome']?.toString() || '',
            wood_essence: row['Essência']?.toString() || '',
            wood_type: row['Tipo']?.toString() || '',
            wood_caliber: row['Bitola']?.toString() || '',
            category: row['Categoria']?.toString() || '',
            cost_price: parseFloat(row['Preço de Custo']?.toString().replace(',', '.') || '0'),
            price: parseFloat(row['Preço de Venda']?.toString().replace(',', '.') || '0'),
            min_stock: parseInt(row['Estoque Mínimo']?.toString() || '0'),
            current_stock: parseInt(row['Estoque Atual']?.toString() || '0'),
            is_active: true
          };

          // Verificar se SKU já existe
          const { data: existing } = await supabase
            .from('products')
            .select('id')
            .eq('company_id', companyId)
            .eq('sku', productData.sku)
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
