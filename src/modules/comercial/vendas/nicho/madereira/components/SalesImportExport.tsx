
import { Button } from "@/core/ui/library/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { Download, FileDown, FileUp, MoreVertical, Settings2, Upload } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface SalesImportExportProps {
  quotes: unknown[];
  onConfigureColumns?: () => void;
}

export function SalesImportExport({ quotes, onConfigureColumns }: SalesImportExportProps) {
  
  const handleExport = () => {
    try {
      if (!quotes || quotes.length === 0) {
        toast.error("Sem dados para exportar.");
        return;
      }

      // Format data for export
      const exportData = quotes.map(q => ({
        ID: q.id,
        Cliente: q.customer_name,
        'Documento Cliente': q.customer?.document || '',
        Status: q.status,
        Data: new Date(q.created_at).toLocaleDateString('pt-BR'),
        'Valor Total': q.total_price || 0,
        'Condição Pagamento': q.payment_condition || '',
        'Vendedor': q.seller_name || ''
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Orçamentos");
      XLSX.writeFile(wb, `Orcamentos_${new Date().getTime()}.xlsx`);
      
      toast.success("Exportação concluída com sucesso!");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao exportar dados.");
    }
  };

  const handleDownloadTemplate = () => {
     // Create a template structure
     const template = [
         { 
             "Nome do Cliente": "Exemplo Cliente", 
             "Telefone": "11999999999", 
             "Email": "cliente@email.com",
             "Observações": "Orçamento importado" 
         }
     ];
     const ws = XLSX.utils.json_to_sheet(template);
     const wb = XLSX.utils.book_new();
     XLSX.utils.book_append_sheet(wb, ws, "Modelo Importacao");
     XLSX.writeFile(wb, "Modelo_Importacao_Orcamentos.xlsx");
     toast.success("Modelo baixado com sucesso!");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted/50 data-[state=open]:bg-muted/50">
          <MoreVertical className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-56">
        {onConfigureColumns && (
            <>
                <DropdownMenuLabel>Visualização</DropdownMenuLabel>
                <DropdownMenuItem onClick={onConfigureColumns} className="cursor-pointer">
                  <Settings2 className="mr-2 h-4 w-4" />
                  Configurar Colunas
                </DropdownMenuItem>
                <DropdownMenuSeparator />
            </>
        )}
        
        <DropdownMenuLabel>Dados</DropdownMenuLabel>
        <DropdownMenuItem onClick={handleDownloadTemplate} className="cursor-pointer">
          <Download className="mr-2 h-4 w-4" />
          Baixar Template
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={handleExport} className="cursor-pointer">
          <FileDown className="mr-2 h-4 w-4" />
          Exportar Orçamentos
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <div className="relative">
             <input
                type="file"
                accept=".xlsx,.xls"
                disabled={true} 
                className="absolute inset-0 w-full h-full opacity-0 cursor-not-allowed"
                id="sales-upload"
             />
             <DropdownMenuItem disabled className="cursor-not-allowed w-full">
                <label htmlFor="sales-upload" className="flex items-center w-full cursor-not-allowed">
                    <Upload className="mr-2 h-4 w-4" />
                    <span>Importar Planilha</span>
                </label>
             </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
