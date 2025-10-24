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
        const cleanDate = dateValue.trim();
        
        // Formato DD/MM/YYYY ou DD/MM/YY
        if (cleanDate.includes('/')) {
          const parts = cleanDate.split('/');
          if (parts.length === 3) {
            let [day, month, year] = parts.map(p => parseInt(p));
            
            // Converter ano de 2 dígitos
            if (year < 100) {
              year += year < 50 ? 2000 : 1900;
            }
            
            // Validar data
            if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 2000) {
              return format(new Date(year, month - 1, day), 'yyyy-MM-dd');
            }
          }
        }
        
        // Formato YYYY-MM-DD
        if (cleanDate.includes('-') && cleanDate.length === 10) {
          return cleanDate;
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
      // Formato brasileiro: 1.790,00 (ponto = milhares, vírgula = decimal)
      // 1. Remove tudo exceto dígitos, vírgula e ponto
      let cleaned = value.replace(/[^\d,.]/g, '');
      // 2. Remove pontos (separador de milhares)
      cleaned = cleaned.replace(/\./g, '');
      // 3. Substitui vírgula por ponto (separador decimal)
      cleaned = cleaned.replace(',', '.');
      return parseFloat(cleaned) || 0;
    }
    return 0;
  };

  const detectPaymentInstallments = (paymentText: string): number => {
    if (!paymentText) return 1;
    const text = String(paymentText).toLowerCase();
    const match = text.match(/(\d+)\s*x/i);
    return match ? parseInt(match[1]) : 1;
  };

  const normalizePaymentMethod = (paymentText: string): string => {
    if (!paymentText) return 'Outros';
    
    const text = String(paymentText).toLowerCase().trim();
    
    // Mapeamento de formas de pagamento
    if (text.includes('pix')) return 'PIX';
    if (text.includes('dinheiro')) return 'Dinheiro';
    if (text.includes('débito') || text.includes('debito')) return 'Débito';
    if (text.includes('crédito') || text.includes('credito')) return 'Crédito';
    if (text.includes('cheque')) return 'Cheque';
    if (text.includes('boleto')) return 'Boleto';
    if (text.includes('permuta')) return 'Permuta';
    if (text.includes('vale') || text.includes('troca')) return 'Vale Troca';
    if (text.includes('aberto')) return 'Em Aberto';
    
    return 'Outros';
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
      
      console.log('📊 Abas encontradas:', workbook.SheetNames);
      
      // Processar cada aba de mês
      const salesData: ParsedSale[] = [];
      
      for (const sheetName of workbook.SheetNames) {
        console.log(`🔍 Processando aba: "${sheetName}"`);
        
        // Ignorar abas de categorias e comissões
        if (sheetName.includes('Categoria') || sheetName.includes('Comissão')) {
          console.log(`⏭️ Pulando aba "${sheetName}" (categoria/comissão)`);
          continue;
        }
        
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        console.log(`📋 Aba "${sheetName}": ${jsonData.length} linhas encontradas`);
        
        // Encontrar linha de cabeçalho (contém "Data", "Tipo", "Cliente", etc.)
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(50, jsonData.length); i++) {
          const row = jsonData[i];
          if (row && row.some((cell: any) => {
            if (!cell || typeof cell !== 'string') return false;
            const cellLower = cell.toLowerCase();
            return cellLower.includes('data') || 
                   cellLower.includes('tipo') || 
                   cellLower.includes('cliente') ||
                   cellLower.includes('vendedor') ||
                   cellLower.includes('valor') ||
                   cellLower.includes('pagamento') ||
                   cellLower.includes('vencimento') ||
                   cellLower.includes('documento') ||
                   cellLower.includes('nº');
          })) {
            headerRowIndex = i;
            console.log(`📍 Cabeçalho encontrado na linha ${i}:`, row);
            break;
          }
        }

        if (headerRowIndex === -1) {
          console.log(`❌ Cabeçalho não encontrado na aba "${sheetName}"`);
          console.log('🔍 Primeiras 5 linhas da aba:', jsonData.slice(0, 5));
          continue;
        }

        // Processar linhas de dados
        let validRowsInSheet = 0;
        for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length < 5) continue;

          const [date, type, docNum, customer, salesperson, grossAmt, disc, netAmt, pmtMethod, dueDate, toReceive, cardFee, received] = row;

          // Log primeira linha de dados para debug
          if (i === headerRowIndex + 1) {
            console.log(`📝 Primeira linha de dados (linha ${i}):`, { date, type, docNum, customer, salesperson, grossAmt, disc, netAmt, pmtMethod, dueDate, toReceive, cardFee, received });
          }

          // Verificar se é uma linha de venda válida - ser mais flexível
          if (!date && !customer && !netAmt && !grossAmt) {
            if (i <= headerRowIndex + 5) { // Log apenas primeiras linhas para debug
              console.log(`⚠️ Linha ${i} ignorada: completamente vazia`);
            }
            continue;
          }

          // Se tiver pelo menos customer e algum valor, tentar processar
          if (!customer || (parseAmount(netAmt) === 0 && parseAmount(grossAmt) === 0)) {
            if (i <= headerRowIndex + 5) { // Log apenas primeiras linhas para debug
              console.log(`⚠️ Linha ${i} ignorada: customer=${customer}, netAmt=${netAmt}, grossAmt=${grossAmt}`);
            }
            continue;
          }
          
          // Pular linhas de resumo/totais
          const customerStr = String(customer).toLowerCase();
          if (customerStr.includes('ainda em aberto')) continue;
          if (customerStr.includes('valor bruto')) continue;
          if (customerStr.includes('total')) continue;
          if (customerStr.includes('tx máquina')) continue;
          if (customerStr.includes('valor líquido')) continue;

          const errors: string[] = [];
          const parsedDate = parseDate(date);
          const parsedDueDate = parseDate(dueDate);

          // Ser mais flexível com validações - permitir warning em vez de erro
          if (!parsedDate && date) {
            errors.push('Data em formato não reconhecido');
          } else if (!date) {
            errors.push('Data não informada');
          }
          
          if (!customer || customer === '') {
            errors.push('Cliente não informado');
          }

          const grossAmount = parseAmount(grossAmt);
          const discountAmount = parseAmount(disc);
          const netAmount = parseAmount(netAmt);
          const amountToReceive = parseAmount(toReceive);
          const cardFeeAmount = parseAmount(cardFee);
          const receivedAmount = parseAmount(received);

          // Validar valores - usar gross se net for zero
          const finalNetAmount = netAmount > 0 ? netAmount : grossAmount;
          if (finalNetAmount === 0) {
            errors.push('Valor de venda zerado');
          }

          // Detectar parcelas
          const paymentMethodStr = String(pmtMethod || '');
          const normalizedPaymentMethod = normalizePaymentMethod(paymentMethodStr);
          const installments = detectPaymentInstallments(paymentMethodStr);
          const installmentsList: Array<{number: number; paymentMethod: string; dueDate: string; amount: number}> = [];

          if (installments > 1 && amountToReceive > 0) {
            const installmentAmount = amountToReceive / installments;
            for (let inst = 1; inst <= installments; inst++) {
              installmentsList.push({
                number: inst,
                paymentMethod: normalizedPaymentMethod,
                dueDate: parsedDueDate || parsedDate || '',
                amount: installmentAmount
              });
            }
          }

          // Determinar status - ser menos rigoroso para permitir importação com warnings
          let status: 'valid' | 'error' | 'warning' = 'valid';
          if (errors.length > 0) {
            // Se são apenas problemas de data ou vendedor, marcar como warning
            const criticalErrors = errors.filter(e => 
              !e.includes('Data') && 
              !e.includes('Vendedor') && 
              !e.includes('vencimento')
            );
            status = criticalErrors.length > 0 ? 'error' : 'warning';
          }

          const sale: ParsedSale = {
            date: parsedDate || new Date().toISOString().split('T')[0], // usar data atual se não tiver
            type: String(type || 'PED'),
            documentNumber: String(docNum || `AUTO-${Date.now()}-${i}`).trim(), // gerar número se não tiver
            customerName: String(customer || '').trim(),
            salesperson: String(salesperson || '').trim(),
            grossAmount,
            discount: discountAmount,
            netAmount: finalNetAmount, // usar o valor calculado
            paymentMethod: normalizedPaymentMethod,
            dueDate: parsedDueDate || parsedDate || new Date().toISOString().split('T')[0],
            amountToReceive: amountToReceive > 0 ? amountToReceive : finalNetAmount,
            cardFee: cardFeeAmount,
            receivedAmount,
            status,
            errors,
            installments: installmentsList
          };

          salesData.push(sale);
          validRowsInSheet++;
        }
        
        console.log(`✅ Aba "${sheetName}": ${validRowsInSheet} vendas válidas processadas`);
      }

      console.log(`🎯 Total de vendas processadas: ${salesData.length}`);
      setParsedData(salesData);

      // Calcular estatísticas
      const validCount = salesData.filter(s => s.status === 'valid').length;
      const errorCount = salesData.filter(s => s.status === 'error').length;
      const warningCount = salesData.filter(s => s.status === 'warning').length;

      console.log(`📊 Estatísticas finais: ${validCount} válidas, ${errorCount} com erro, ${warningCount} com aviso`);

      setStats({
        total: salesData.length,
        valid: validCount,
        errors: errorCount,
        warnings: warningCount
      });

      if (salesData.length === 0) {
        toast.error('Nenhuma venda foi encontrada na planilha. Verifique o formato do arquivo.');
      } else if (validCount === 0) {
        toast.error(`${salesData.length} vendas encontradas, mas nenhuma válida. Verifique os dados.`);
      } else {
        toast.success(`${salesData.length} vendas identificadas (${validCount} válidas, ${errorCount} com erro, ${warningCount} com aviso)`);
      }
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

    // Cache de clientes e vendedores para performance
    const customerCache = new Map<string, string>();
    const salespersonCache = new Map<string, string | null>();

    // Pré-carregar formas de pagamento, plano de contas e regras de comissão
    const { data: paymentMethods } = await supabase
      .from('payment_methods')
      .select('id,name')
      .eq('company_id', companyId)
      .eq('is_active', true);

    const { data: chartAccounts } = await supabase
      .from('chart_of_accounts')
      .select('id,name,category,account_type')
      .eq('company_id', companyId)
      .eq('is_active', true);

    const { data: commissionRules } = await supabase
      .from('commission_rules')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);

    const findPaymentMethodId = (normalized: string): string | null => {
      if (!paymentMethods) return null;
      const norm = normalized.toLowerCase();
      // Tentar matching direto
      let found = paymentMethods.find(pm => pm.name.toLowerCase() === norm);
      if (found) return found.id;
      // Heurísticas comuns
      if (norm.startsWith('dé') || norm.startsWith('deb')) {
        found = paymentMethods.find(pm => pm.name.toLowerCase().includes('déb') || pm.name.toLowerCase().includes('deb'));
        if (found) return found.id;
      }
      if (norm.startsWith('cr') || norm.includes('crédit') || norm.includes('cred')) {
        found = paymentMethods.find(pm => pm.name.toLowerCase().includes('créd') || pm.name.toLowerCase().includes('cred'));
        if (found) return found.id;
      }
      if (norm.includes('pix')) {
        found = paymentMethods.find(pm => pm.name.toLowerCase().includes('pix'));
        if (found) return found.id;
      }
      if (norm.includes('boleto')) {
        found = paymentMethods.find(pm => pm.name.toLowerCase().includes('boleto'));
        if (found) return found.id;
      }
      if (norm.includes('dinhe')) {
        found = paymentMethods.find(pm => pm.name.toLowerCase().includes('dinhe'));
        if (found) return found.id;
      }
      return null;
    };

    const revenueAccountId = chartAccounts?.find(
      (a: any) => a.name.toLowerCase().includes('venda') || a.account_type?.toLowerCase() === 'receita' || a.category?.toLowerCase().includes('receita')
    )?.id || null;

    const cardFeeAccountId = chartAccounts?.find(
      (a: any) => a.name.toLowerCase().includes('taxa') || a.name.toLowerCase().includes('tarifa') || a.category?.toLowerCase().includes('financeira')
    )?.id || null;

    const commissionAccountId = chartAccounts?.find(
      (a: any) => a.name.toLowerCase().includes('comiss') || a.category?.toLowerCase().includes('vendas') || a.category?.toLowerCase().includes('pessoal')
    )?.id || null;

    console.log('💰 Contas encontradas:', {
      receita: revenueAccountId ? '✅' : '❌',
      taxaCartao: cardFeeAccountId ? '✅' : '❌',
      comissao: commissionAccountId ? '✅' : '❌',
      metodosDeP: paymentMethods?.length || 0
    });

    if (!revenueAccountId) {
      toast.error('Conta de receita não encontrada no plano de contas. Crie uma conta com "Venda" no nome.');
      setIsImporting(false);
      return;
    }
    for (let i = 0; i < validSales.length; i++) {
      const sale = validSales[i];

      try {
        // 1. Criar/buscar cliente com cache
        let customerId: string | null = null;
        const customerKey = sale.customerName.toLowerCase().trim();
        
        if (customerCache.has(customerKey)) {
          customerId = customerCache.get(customerKey)!;
        } else {
          const { data: existingCustomer } = await supabase
            .from('customers')
            .select('id')
            .eq('company_id', companyId)
            .ilike('name', sale.customerName)
            .maybeSingle();

          if (existingCustomer) {
            customerId = existingCustomer.id;
          } else {
            // Verificar se é "Venda Balcão"
            const isBalcao = sale.customerName.toLowerCase().includes('balc') || 
                            sale.customerName.toLowerCase().includes('venda balcão');
            
            const { data: newCustomer, error: customerError } = await supabase
              .from('customers')
              .insert({
                company_id: companyId,
                name: sale.customerName,
                customer_type: isBalcao ? 'PF' : 'PF'
              })
              .select('id')
              .single();

            if (customerError) throw customerError;
            customerId = newCustomer.id;
          }
          
          customerCache.set(customerKey, customerId);
        }

        // 2. Buscar vendedor com cache
        let salespersonId: string | null = null;
        if (sale.salesperson) {
          const salespersonKey = sale.salesperson.toLowerCase().trim();
          
          if (salespersonCache.has(salespersonKey)) {
            salespersonId = salespersonCache.get(salespersonKey)!;
          } else {
            const { data: salesperson } = await supabase
              .from('profiles')
              .select('user_id')
              .eq('company_id', companyId)
              .ilike('name', sale.salesperson)
              .maybeSingle();

            salespersonId = salesperson?.user_id || null;
            salespersonCache.set(salespersonKey, salespersonId);
          }
        }

        // 3. Verificar se venda já existe
        const { data: existingQuote } = await supabase
          .from('quotes')
          .select('id')
          .eq('company_id', companyId)
          .eq('document_number', sale.documentNumber)
          .maybeSingle();

        if (existingQuote) {
          console.log(`Venda ${sale.documentNumber} já existe, pulando...`);
          continue;
        }

        // 4. Criar orçamento/venda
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

        // 5. Criar parcelas se houver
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

        // 6. Lançamentos financeiros (receitas e despesas)
        const entries: any[] = [];

        // Receita das parcelas ou à vista
        const baseAmount = sale.amountToReceive > 0 ? sale.amountToReceive : sale.netAmount;
        
        if (baseAmount > 0) {
          if (sale.installments.length > 0) {
            // Criar uma entrada para cada parcela
            for (const inst of sale.installments) {
              const paymentMethodId = findPaymentMethodId(inst.paymentMethod || sale.paymentMethod);
              
              entries.push({
                company_id: companyId,
                type: 'in',
                account: 'Receita de Vendas',
                chart_account_id: revenueAccountId,
                payment_method_id: paymentMethodId,
                amount: inst.amount,
                description: `Venda ${sale.documentNumber} - Parcela ${inst.number}/${sale.installments.length} - ${sale.customerName}`,
                date: sale.date,
                payment_date: inst.dueDate || sale.date,
                status: 'pendente',
                document_number: `${sale.documentNumber}-P${inst.number}`,
                customer_supplier_id: customerId
              });
            }
          } else {
            // Venda à vista
            const paymentMethodId = findPaymentMethodId(sale.paymentMethod);
            
            entries.push({
              company_id: companyId,
              type: 'in',
              account: 'Receita de Vendas',
              chart_account_id: revenueAccountId,
              payment_method_id: paymentMethodId,
              amount: baseAmount,
              description: `Venda ${sale.documentNumber} - ${sale.customerName}`,
              date: sale.date,
              payment_date: sale.dueDate || sale.date,
              status: sale.receivedAmount >= baseAmount ? 'pago' : 'pendente',
              document_number: sale.documentNumber,
              customer_supplier_id: customerId
            });
          }
        }

        // Despesa: taxa de cartão
        if (sale.cardFee && sale.cardFee > 0 && cardFeeAccountId) {
          entries.push({
            company_id: companyId,
            type: 'out',
            account: 'Taxa de Cartão',
            chart_account_id: cardFeeAccountId,
            amount: sale.cardFee,
            description: `Taxa de cartão - venda ${sale.documentNumber}`,
            date: sale.date,
            payment_date: sale.date,
            status: 'pago',
            document_number: `${sale.documentNumber}-TAXA`
          });
        }

        // Despesa: comissão do vendedor
        if (salespersonId && sale.netAmount > 0 && commissionAccountId) {
          let commissionAmount = 0;
          let percent = 0;
          let bonus = 0;

          if (commissionRules && commissionRules.length > 0) {
            const rule = commissionRules.find((r: any) =>
              sale.netAmount >= Number(r.min_sales_amount || 0) &&
              (r.max_sales_amount == null || sale.netAmount <= Number(r.max_sales_amount))
            );
            
            if (rule) {
              percent = Number(rule.effective_commission_percent || rule.base_commission_percent || 0);
              bonus = Number(rule.bonus_amount || 0);
              commissionAmount = (sale.netAmount * (percent / 100)) + bonus;
            }
          }

          if (commissionAmount > 0) {
            entries.push({
              company_id: companyId,
              type: 'out',
              account: 'Comissão de Vendas',
              chart_account_id: commissionAccountId,
              amount: commissionAmount,
              description: `Comissão ${percent.toFixed(1)}%${bonus > 0 ? ' + bônus' : ''} - ${sale.salesperson || 'Vendedor'} - ${sale.documentNumber}`,
              date: sale.date,
              payment_date: sale.dueDate || sale.date,
              status: 'pendente',
              document_number: `${sale.documentNumber}-COM`
            });
          }
        }

        // Inserir todos os lançamentos financeiros
        console.log(`📝 Criando ${entries.length} lançamentos para venda ${sale.documentNumber}`);
        
        if (entries.length > 0) {
          const { data: insertedEntries, error: cashErr } = await supabase
            .from('cash_entries')
            .insert(entries)
            .select('id, type, amount, document_number');
          
          if (cashErr) {
            console.error('❌ Erro ao criar lançamentos financeiros:', cashErr);
            throw new Error(`Falha ao criar lançamentos: ${cashErr.message}`);
          }
          
          console.log(`✅ ${insertedEntries?.length || 0} lançamentos criados:`, insertedEntries);
        } else {
          console.warn(`⚠️ Nenhum lançamento criado para venda ${sale.documentNumber}`);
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
          <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950/20">
            <AlertDescription>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="flex flex-col items-center gap-2 p-3 bg-white dark:bg-gray-900 rounded-lg">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{stats.valid}</p>
                    <p className="text-xs text-muted-foreground">Válidas</p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-2 p-3 bg-white dark:bg-gray-900 rounded-lg">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600">{stats.errors}</p>
                    <p className="text-xs text-muted-foreground">Com erro</p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-2 p-3 bg-white dark:bg-gray-900 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  <div className="text-center">
                    <p className="text-2xl font-bold text-yellow-600">{stats.warnings}</p>
                    <p className="text-xs text-muted-foreground">Avisos</p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-2 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Preview dos dados */}
        {parsedData.length > 0 && !isImporting && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Preview das Vendas</h3>
              <p className="text-xs text-muted-foreground">
                Mostrando {Math.min(50, parsedData.length)} de {parsedData.length} vendas
              </p>
            </div>
            <div className="border rounded-lg max-h-96 overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    <TableHead className="w-12">Status</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Doc</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead className="text-right">Valor Líq.</TableHead>
                    <TableHead>Forma Pgto</TableHead>
                    <TableHead className="text-right">Recebido</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.slice(0, 50).map((sale, idx) => (
                    <TableRow key={idx} className={
                      sale.status === 'error' ? 'bg-red-50 dark:bg-red-950/20' :
                      sale.status === 'warning' ? 'bg-yellow-50 dark:bg-yellow-950/20' :
                      'hover:bg-muted/50'
                    }>
                      <TableCell>
                        {sale.status === 'valid' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                        {sale.status === 'error' && <XCircle className="h-4 w-4 text-red-500" />}
                        {sale.status === 'warning' && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                      </TableCell>
                      <TableCell className="text-xs">{sale.date}</TableCell>
                      <TableCell className="text-xs font-mono">{sale.documentNumber}</TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate" title={sale.customerName}>
                        {sale.customerName}
                      </TableCell>
                      <TableCell className="text-xs">{sale.salesperson}</TableCell>
                      <TableCell className="text-xs text-right font-medium">
                        R$ {sale.netAmount.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {sale.paymentMethod}
                        {sale.installments.length > 0 && (
                          <span className="ml-1 text-blue-600">({sale.installments.length}x)</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-right">
                        <span className={sale.receivedAmount >= sale.amountToReceive ? 'text-green-600 font-medium' : 'text-orange-600'}>
                          R$ {sale.receivedAmount.toFixed(2)}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Progresso da importação */}
        {isImporting && (
          <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Importando vendas...</Label>
              <span className="text-sm font-medium text-blue-600">{importProgress}%</span>
            </div>
            <Progress value={importProgress} className="h-3" />
            <p className="text-sm text-muted-foreground text-center">
              Criando clientes, vendas e parcelas. Aguarde...
            </p>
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
