import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Upload, CheckCircle2, XCircle, AlertTriangle, Download } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { format, parse } from "date-fns";

interface ParsedSale {
  date: string;
  type: string;
  documentNumber: string;
  customerName: string;
  salesperson: string;
  grossAmount: number;
  discount: number;
  netAmount: number;
  paymentMethod: string;
  dueDate: string;
  amountToReceive: number;
  cardFee: number;
  receivedAmount: number;
  status: 'valid' | 'error' | 'warning';
  errors: string[];
  installments: Array<{
    number: number;
    paymentMethod: string;
    dueDate: string;
    amount: number;
  }>;
}

interface ImportStats {
  total: number;
  valid: number;
  errors: number;
  warnings: number;
}

export const BaraoMoveisImporter = ({ companyId }: { companyId: string }) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedSale[]>([]);
  const [stats, setStats] = useState<ImportStats>({ total: 0, valid: 0, errors: 0, warnings: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [isImporting, setIsImporting] = useState(false);

  const parseDate = (dateValue: any): string | null => {
    if (!dateValue) return null;
    
    try {
      // Se for número (Excel serial date)
      if (typeof dateValue === 'number') {
        const date = XLSX.SSF.parse_date_code(dateValue);
        return format(new Date(date.y, date.m - 1, date.d), 'yyyy-MM-dd');
      }
      
      // Se for string
      if (typeof dateValue === 'string') {
        // Tentar formato DD/MM/YYYY
        if (dateValue.includes('/')) {
          const [day, month, year] = dateValue.split('/');
          return format(new Date(parseInt(year), parseInt(month) - 1, parseInt(day)), 'yyyy-MM-dd');
        }
      }
      
      return null;
    } catch (error) {
      return null;
    }
  };

  const parseAmount = (value: any): number => {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      const cleaned = value.replace(/[^\d,.]/g, '').replace(',', '.');
      return parseFloat(cleaned) || 0;
    }
    return 0;
  };

  const detectPaymentInstallments = (paymentText: string): number => {
    if (!paymentText) return 1;
    const match = paymentText.match(/(\d+)x/i);
    return match ? parseInt(match[1]) : 1;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = event.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setIsProcessing(true);
    setParsedData([]);

    try {
      const data = await uploadedFile.arrayBuffer();
      const workbook = XLSX.read(data);
      
      // Processar cada aba de mês
      const salesData: ParsedSale[] = [];
      
      for (const sheetName of workbook.SheetNames) {
        // Ignorar abas de categorias e comissões
        if (sheetName.includes('Categoria') || sheetName.includes('Comissão')) continue;
        
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        // Encontrar linha de cabeçalho (contém "Data", "Tipo", "Cliente", etc.)
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(50, jsonData.length); i++) {
          const row = jsonData[i];
          if (row && row.some((cell: any) => 
            cell && typeof cell === 'string' && 
            (cell.toLowerCase().includes('data') || cell.toLowerCase().includes('tipo') || cell.toLowerCase().includes('cliente'))
          )) {
            headerRowIndex = i;
            break;
          }
        }

        if (headerRowIndex === -1) continue;

        // Processar linhas de dados
        for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length < 5) continue;

          const [date, type, docNum, customer, salesperson, grossAmt, disc, netAmt, pmtMethod, dueDate, toReceive, cardFee, received] = row;

          // Verificar se é uma linha de venda válida
          if (!date || !customer || !netAmt) continue;
          if (String(customer).toLowerCase().includes('ainda em aberto')) continue;
          if (String(customer).toLowerCase().includes('valor bruto')) continue;

          const errors: string[] = [];
          const parsedDate = parseDate(date);
          const parsedDueDate = parseDate(dueDate);

          if (!parsedDate) errors.push('Data inválida');
          if (!customer || customer === '') errors.push('Cliente não informado');

          const grossAmount = parseAmount(grossAmt);
          const discountAmount = parseAmount(disc);
          const netAmount = parseAmount(netAmt);
          const amountToReceive = parseAmount(toReceive);
          const cardFeeAmount = parseAmount(cardFee);
          const receivedAmount = parseAmount(received);

          // Detectar parcelas
          const paymentMethodStr = String(pmtMethod || '');
          const installments = detectPaymentInstallments(paymentMethodStr);
          const installmentsList: Array<{number: number; paymentMethod: string; dueDate: string; amount: number}> = [];

          if (installments > 1) {
            for (let inst = 1; inst <= installments; inst++) {
              installmentsList.push({
                number: inst,
                paymentMethod: paymentMethodStr,
                dueDate: parsedDueDate || parsedDate || '',
                amount: amountToReceive / installments
              });
            }
          }

          const sale: ParsedSale = {
            date: parsedDate || '',
            type: String(type || 'PED'),
            documentNumber: String(docNum || ''),
            customerName: String(customer || ''),
            salesperson: String(salesperson || ''),
            grossAmount,
            discount: discountAmount,
            netAmount,
            paymentMethod: paymentMethodStr,
            dueDate: parsedDueDate || '',
            amountToReceive,
            cardFee: cardFeeAmount,
            receivedAmount,
            status: errors.length > 0 ? 'error' : 'valid',
            errors,
            installments: installmentsList
          };

          salesData.push(sale);
        }
      }

      setParsedData(salesData);

      // Calcular estatísticas
      const validCount = salesData.filter(s => s.status === 'valid').length;
      const errorCount = salesData.filter(s => s.status === 'error').length;
      const warningCount = salesData.filter(s => s.status === 'warning').length;

      setStats({
        total: salesData.length,
        valid: validCount,
        errors: errorCount,
        warnings: warningCount
      });

      toast.success(`${salesData.length} vendas identificadas na planilha`);
    } catch (error: any) {
      console.error('Erro ao processar arquivo:', error);
      toast.error(`Erro ao processar arquivo: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImport = async () => {
    if (parsedData.length === 0) {
      toast.error('Nenhum dado para importar');
      return;
    }

    const validSales = parsedData.filter(s => s.status === 'valid');
    if (validSales.length === 0) {
      toast.error('Nenhuma venda válida para importar');
      return;
    }

    setIsImporting(true);
    setImportProgress(0);

    let imported = 0;
    let errors = 0;

    for (let i = 0; i < validSales.length; i++) {
      const sale = validSales[i];

      try {
        // 1. Criar/buscar cliente
        let customerId: string | null = null;
        
        const { data: existingCustomer } = await supabase
          .from('customers')
          .select('id')
          .eq('company_id', companyId)
          .ilike('name', sale.customerName)
          .maybeSingle();

        if (existingCustomer) {
          customerId = existingCustomer.id;
        } else {
          const { data: newCustomer, error: customerError } = await supabase
            .from('customers')
            .insert({
              company_id: companyId,
              name: sale.customerName,
              customer_type: 'PF'
            })
            .select('id')
            .single();

          if (customerError) throw customerError;
          customerId = newCustomer.id;
        }

        // 2. Buscar vendedor
        let salespersonId: string | null = null;
        if (sale.salesperson) {
          const { data: salesperson } = await supabase
            .from('profiles')
            .select('user_id')
            .eq('company_id', companyId)
            .ilike('name', sale.salesperson)
            .maybeSingle();

          salespersonId = salesperson?.user_id || null;
        }

        // 3. Criar orçamento/venda
        const { data: quote, error: quoteError } = await supabase
          .from('quotes')
          .insert({
            company_id: companyId,
            customer_id: customerId,
            document_number: sale.documentNumber,
            sale_date: sale.date,
            sale_type: sale.type,
            gross_amount: sale.grossAmount,
            discount_amount: sale.discount,
            net_amount: sale.netAmount,
            total: sale.netAmount,
            amount_to_receive: sale.amountToReceive,
            card_fee_amount: sale.cardFee,
            received_amount: sale.receivedAmount,
            salesperson_id: salespersonId,
            salesperson_name: sale.salesperson,
            due_date: sale.dueDate || null,
            status: sale.receivedAmount >= sale.amountToReceive ? 'won' : 'pending',
            quote_type: 'furniture'
          })
          .select('id')
          .single();

        if (quoteError) throw quoteError;

        // 4. Criar parcelas se houver
        if (sale.installments.length > 0) {
          const installments = sale.installments.map(inst => ({
            company_id: companyId,
            quote_id: quote.id,
            installment_number: inst.number,
            due_date: inst.dueDate,
            amount: inst.amount,
            payment_method: inst.paymentMethod,
            status: 'pending'
          }));

          const { error: installmentsError } = await supabase
            .from('order_installments')
            .insert(installments);

          if (installmentsError) console.error('Erro ao criar parcelas:', installmentsError);
        }

        imported++;
      } catch (error: any) {
        console.error(`Erro ao importar venda ${sale.documentNumber}:`, error);
        errors++;
      }

      setImportProgress(Math.round(((i + 1) / validSales.length) * 100));
    }

    setIsImporting(false);
    
    if (imported > 0) {
      toast.success(`${imported} vendas importadas com sucesso!`);
    }
    if (errors > 0) {
      toast.error(`${errors} vendas com erro na importação`);
    }

    // Limpar dados
    setParsedData([]);
    setFile(null);
    setStats({ total: 0, valid: 0, errors: 0, warnings: 0 });
  };

  const downloadTemplate = () => {
    toast.info('Utilize a planilha existente do Barão dos Móveis');
  };

  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Importador Barão dos Móveis
        </CardTitle>
        <CardDescription>
          Importe a planilha financeira completa do Barão dos Móveis com histórico de vendas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload */}
        <div className="space-y-2">
          <Label htmlFor="file-upload">Selecionar Planilha Excel</Label>
          <Input
            id="file-upload"
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileUpload}
            disabled={isProcessing || isImporting}
          />
          <p className="text-sm text-muted-foreground">
            Formato aceito: Excel (.xlsx, .xls) com múltiplas abas de meses
          </p>
        </div>

        {/* Estatísticas */}
        {parsedData.length > 0 && (
          <Alert>
            <AlertDescription>
              <div className="grid grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span>{stats.valid} válidas</span>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-500" />
                  <span>{stats.errors} com erro</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  <span>{stats.warnings} avisos</span>
                </div>
                <div>
                  <strong>{stats.total} total</strong>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Preview dos dados */}
        {parsedData.length > 0 && !isImporting && (
          <div className="border rounded-lg max-h-96 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Doc</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Vendedor</TableHead>
                  <TableHead>Valor Líq.</TableHead>
                  <TableHead>Forma Pgto</TableHead>
                  <TableHead>Recebido</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parsedData.slice(0, 50).map((sale, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      {sale.status === 'valid' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                      {sale.status === 'error' && <XCircle className="h-4 w-4 text-red-500" />}
                      {sale.status === 'warning' && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                    </TableCell>
                    <TableCell className="text-xs">{sale.date}</TableCell>
                    <TableCell className="text-xs">{sale.documentNumber}</TableCell>
                    <TableCell className="text-xs">{sale.customerName}</TableCell>
                    <TableCell className="text-xs">{sale.salesperson}</TableCell>
                    <TableCell className="text-xs">R$ {sale.netAmount.toFixed(2)}</TableCell>
                    <TableCell className="text-xs">{sale.paymentMethod}</TableCell>
                    <TableCell className="text-xs">R$ {sale.receivedAmount.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {parsedData.length > 50 && (
              <p className="text-center text-sm text-muted-foreground p-2">
                Mostrando 50 de {parsedData.length} vendas
              </p>
            )}
          </div>
        )}

        {/* Progresso da importação */}
        {isImporting && (
          <div className="space-y-2">
            <Label>Importando vendas...</Label>
            <Progress value={importProgress} />
            <p className="text-sm text-muted-foreground text-center">{importProgress}%</p>
          </div>
        )}

        {/* Ações */}
        <div className="flex gap-2">
          <Button
            onClick={handleImport}
            disabled={parsedData.length === 0 || stats.valid === 0 || isImporting || isProcessing}
            className="flex-1"
          >
            {isImporting ? 'Importando...' : `Importar ${stats.valid} Vendas Válidas`}
          </Button>
          <Button
            variant="outline"
            onClick={downloadTemplate}
            disabled={isImporting}
          >
            <Download className="h-4 w-4 mr-2" />
            Info
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
