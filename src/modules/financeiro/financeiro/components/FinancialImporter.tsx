import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle, Download, FileSpreadsheet, Upload, XCircle } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ParsedEntry {
  data: string;
  descricao: string;
  documento: string;
  entrada: number;
  saida: number;
  especificacao: string;
  tipo: 'in' | 'out';
  categoria_sugerida: string;
  forma_pagamento: string;
  status: 'valido' | 'aviso' | 'erro';
  mensagem?: string;
  error?: string;
}

interface ImporterProps {
  companyId: string;
  onImportComplete: () => void;
}

const CATEGORY_MAPPING: { [key: string]: string } = {
  // Funcionários
  'funcionario': 'Salários e Encargos',
  'vale': 'Salários e Encargos',
  'pagamento': 'Salários e Encargos',
  'prolabore': 'Salários e Encargos',
  'salario': 'Salários e Encargos',
  
  // Matéria Prima
  'materia prima': 'Custo de Mercadorias',
  'aquisição': 'Custo de Mercadorias',
  
  // Impostos
  'fgts': 'Impostos e Taxas',
  'sefaz': 'Impostos e Taxas',
  'darf': 'Impostos e Taxas',
  'imposto': 'Impostos e Taxas',
  
  // Despesas Financeiras
  'juros': 'Despesas Financeiras',
  'iof': 'Despesas Financeiras',
  'tarifa': 'Despesas Financeiras',
  'taxa': 'Despesas Financeiras',
  
  // Aluguel
  'aluguel': 'Aluguel e Condomínio',
  'condominio': 'Aluguel e Condomínio',
  
  // Marketing
  'mkt': 'Marketing e Publicidade',
  'marketing': 'Marketing e Publicidade',
  'publicidade': 'Marketing e Publicidade',
  
  // Infraestrutura
  'infraestrutura': 'Manutenção e Reparos',
  'manutenção': 'Manutenção e Reparos',
  'manutencao': 'Manutenção e Reparos',
  'reparo': 'Manutenção e Reparos',
  'ferramenta': 'Manutenção e Reparos',
  
  // Veículos
  'abastecimento': 'Veículos',
  'carro': 'Veículos',
  'veiculo': 'Veículos',
  'documento': 'Veículos',
  
  // Outros
  'cesta': 'Benefícios',
  'mercado': 'Despesas Administrativas',
};

const PAYMENT_METHOD_MAPPING: { [key: string]: string } = {
  'pix': 'PIX',
  'boleto': 'Boleto',
  'cheque': 'Cheque',
  'debito': 'Cartão de Débito',
  'credito': 'Cartão de Crédito',
  'master': 'Cartão de Crédito',
  'visa': 'Cartão de Crédito',
  'elo': 'Cartão de Débito',
};

export function FinancialImporter({ companyId, onImportComplete }: ImporterProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedEntry[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [bankAccountId, setBankAccountId] = useState<string>('');
  const [bankAccounts, setBankAccounts] = useState<unknown[]>([]);
  const [chartAccounts, setChartAccounts] = useState<unknown[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<unknown[]>([]);

  const loadRequiredData = useCallback(async () => {
    if (!companyId) return;
    
    // Carregar contas bancárias - ✅ CORRIGIDO: usa company_id
    const { data: banks } = await supabase
      .from('vw_mod_finance_bank_accounts')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);
    setBankAccounts(banks || []);

    // Carregar plano de contas - ✅ CORRIGIDO: usa company_id
    const { data: accounts } = await supabase
      .from('vw_mod_finance_chart_of_accounts')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);
    setChartAccounts(accounts || []);

    // Carregar formas de pagamento - ✅ CORRIGIDO: usa company_id
    const { data: methods } = await supabase
      .from('vw_mod_finance_payment_methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);
    setPaymentMethods(methods || []);
  }, [companyId]);

  // Carregar dados necessários
  useEffect(() => {
    loadRequiredData();
  }, [loadRequiredData]);

  function detectCategory(description: string, specification: string): string {
    const text = (description + ' ' + specification).toLowerCase();
    
    for (const [keyword, category] of Object.entries(CATEGORY_MAPPING)) {
      if (text.includes(keyword)) {
        return category;
      }
    }
    
    return 'Outras Despesas';
  }

  function detectPaymentMethod(description: string): string {
    const text = description.toLowerCase();
    
    for (const [keyword, method] of Object.entries(PAYMENT_METHOD_MAPPING)) {
      if (text.includes(keyword)) {
        return method;
      }
    }
    
    return 'Dinheiro';
  }

  function parseExcelDate(excelDate: unknown): string {
    if (typeof excelDate === 'string') {
      // Formato DD/MM/YY
      const parts = excelDate.split('/');
      if (parts.length === 3) {
        let year = parseInt(parts[2]);
        year = year < 100 ? 2000 + year : year;
        const month = parts[1].padStart(2, '0');
        const day = parts[0].padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    }
    
    // Excel serial date
    if (typeof excelDate === 'number') {
      const date = XLSX.SSF.parse_date_code(excelDate);
      return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
    }
    
    return new Date().toISOString().split('T')[0];
  }

  function parseAmount(value: unknown): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      // Remove R$, espaços e converte vírgula para ponto
      const cleaned = value.replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.');
      return parseFloat(cleaned) || 0;
    }
    return 0;
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const uploadedFile = event.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    
    try {
      const data = await uploadedFile.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      const parsed: ParsedEntry[] = [];
      
      // Pular cabeçalho (primeira linha)
      for (let i = 1; i < jsonData.length; i++) {
        const row: unknown = jsonData[i];
        
        if (!row[0]) continue; // Pular linhas vazias
        
        const entrada = parseAmount(row[4]);
        const saida = parseAmount(row[5]);
        
        if (entrada === 0 && saida === 0) continue;
        
        const tipo = entrada > 0 ? 'in' : 'out';
        const amount = entrada > 0 ? entrada : saida;
        const specification = row[6] || '';
        const description = row[1] || '';
        
        const categoria = tipo === 'in' 
          ? 'Vendas' 
          : detectCategory(description, specification);
          
        const paymentMethod = detectPaymentMethod(description);
        
        // Validar se categoria existe no plano de contas
        const accountExists = chartAccounts.some(acc => 
          acc.name.toLowerCase().includes(categoria.toLowerCase()) ||
          acc.category.toLowerCase().includes(categoria.toLowerCase())
        );

        const entry: ParsedEntry = {
          data: parseExcelDate(row[0]),
          descricao: description,
          documento: row[2] || '',
          entrada,
          saida,
          especificacao: specification,
          tipo,
          categoria_sugerida: categoria,
          forma_pagamento: paymentMethod,
          status: accountExists ? 'valido' : 'aviso',
          mensagem: accountExists ? undefined : 'Categoria não encontrada no plano de contas'
        };
        
        parsed.push(entry);
      }

      setParsedData(parsed);
      
      toast({
        title: 'Arquivo processado',
        description: `${parsed.length} transações encontradas`,
      });
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
      toast({
        title: 'Erro ao processar arquivo',
        description: 'Verifique se o arquivo está no formato correto',
        variant: 'destructive',
      });
    }
  }

  async function handleImport() {
    if (!bankAccountId) {
      toast({
        title: 'Conta bancária não selecionada',
        description: 'Selecione a conta bancária para vincular as transações',
        variant: 'destructive',
      });
      return;
    }

    setImporting(true);
    setProgress(0);

    const validEntries = parsedData.filter(e => e.status === 'valido');
    const batchId = crypto.randomUUID();
    let imported = 0;
    const errors: Array<{ entry: ParsedEntry; error: string }> = [];

    try {
      for (const entry of validEntries) {
        // Buscar conta do plano de contas
        const chartAccount = chartAccounts.find(acc => 
          acc.name.toLowerCase().includes(entry.categoria_sugerida.toLowerCase()) ||
          acc.category.toLowerCase().includes(entry.categoria_sugerida.toLowerCase())
        );

        // Buscar forma de pagamento
        const paymentMethod = paymentMethods.find(pm => 
          pm.name.toLowerCase() === entry.forma_pagamento.toLowerCase()
        );

        const cashEntry = {
          company_id: companyId,
          type: entry.tipo,
          account: entry.tipo === 'in' ? 'Receitas' : 'Despesas',
          chart_account_id: chartAccount?.id,
          bank_account_id: bankAccountId,
          payment_method_id: paymentMethod?.id,
          amount: entry.tipo === 'in' ? entry.entrada : entry.saida,
          description: `${entry.descricao} ${entry.especificacao ? '- ' + entry.especificacao : ''}`.trim(),
          date: entry.data,
          payment_date: entry.data,
          status: 'pago',
          document_number: entry.documento,
          source_ref: `IMPORT-${batchId}`,
        };

        const { error } = await supabase
          .from('cash_entries')
          .insert([cashEntry]);

        if (error) {
          console.error('Erro ao importar entrada:', entry, error);
          errors.push({ 
            entry, 
            error: error.message 
          });
        } else {
          imported++;
        }
        
        setProgress(Math.round(((imported + errors.length) / validEntries.length) * 100));
      }

      if (errors.length > 0) {
        console.error('Erros na importação:', errors);
        
        // Atualizar dados com erros
        const updatedData = parsedData.map(entry => {
          const errorInfo = errors.find(e => 
            e.entry.descricao === entry.descricao && 
            e.entry.data === entry.data &&
            e.entry.entrada === entry.entrada &&
            e.entry.saida === entry.saida
          );
          if (errorInfo) {
            return {
              ...entry,
              status: 'erro' as const,
              mensagem: errorInfo.error,
              error: errorInfo.error
            };
          }
          return entry;
        });
        
        setParsedData(updatedData);
        
        toast({
          title: 'Importação parcial',
          description: `${imported} importadas com sucesso, ${errors.length} falharam`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Importação concluída',
          description: `${imported} transações importadas com sucesso`,
        });
        
        // Limpar dados apenas se tudo deu certo
        setFile(null);
        setParsedData([]);
        setProgress(0);
      }

      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
      onImportComplete();
    } catch (error) {
      console.error('Erro fatal na importação:', error);
      toast({
        title: 'Erro na importação',
        description: 'Ocorreu um erro ao importar as transações',
        variant: 'destructive',
      });
    } finally {
      setImporting(false);
    }
  }

  const stats = {
    total: parsedData.length,
    validos: parsedData.filter(e => e.status === 'valido').length,
    avisos: parsedData.filter(e => e.status === 'aviso').length,
    erros: parsedData.filter(e => e.status === 'erro').length,
    receitas: parsedData.filter(e => e.tipo === 'in').reduce((sum, e) => sum + e.entrada, 0),
    despesas: parsedData.filter(e => e.tipo === 'out').reduce((sum, e) => sum + e.saida, 0),
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          Importador de Planilha Financeira
        </CardTitle>
        <CardDescription>
          Importe transações financeiras de arquivos Excel (.xlsx, .xls)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upload de arquivo */}
        <div className="space-y-2">
          <Label htmlFor="file-upload">Selecionar Planilha</Label>
          <div className="flex gap-2">
            <Input
              id="file-upload"
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              disabled={importing}
            />
            {file && (
              <Button variant="outline" onClick={() => {
                setFile(null);
                setParsedData([]);
              }}>
                Limpar
              </Button>
            )}
          </div>
        </div>

        {/* Seleção de conta bancária */}
        {parsedData.length > 0 && (
          <div className="space-y-2">
            <Label>Conta Bancária *</Label>
            <Select value={bankAccountId} onValueChange={setBankAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a conta bancária" />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.bank_name} - {account.account_number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Estatísticas */}
        {parsedData.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-xs text-muted-foreground">Total</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-green-600">{stats.validos}</div>
                <p className="text-xs text-muted-foreground">Válidos</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-yellow-600">{stats.avisos}</div>
                <p className="text-xs text-muted-foreground">Avisos</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-red-600">{stats.erros}</div>
                <p className="text-xs text-muted-foreground">Erros</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">
                  R$ {(stats.receitas - stats.despesas).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-muted-foreground">Saldo</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Preview dos dados */}
        {parsedData.length > 0 && (
          <div className="border rounded-lg">
            <div className="max-h-96 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.slice(0, 100).map((entry, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        {entry.status === 'valido' && <CheckCircle className="h-4 w-4 text-green-600" />}
                        {entry.status === 'aviso' && <AlertCircle className="h-4 w-4 text-yellow-600" />}
                        {entry.status === 'erro' && <XCircle className="h-4 w-4 text-red-600" />}
                      </TableCell>
                      <TableCell>{new Date(entry.data).toLocaleDateString('pt-BR')}</TableCell>
                      <TableCell className="max-w-xs truncate">{entry.descricao}</TableCell>
                      <TableCell>
                        <Badge variant={entry.tipo === 'in' ? 'default' : 'destructive'}>
                          {entry.tipo === 'in' ? 'receita' : 'despesa'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {entry.categoria_sugerida}
                        {entry.error && (
                          <div className="text-xs text-red-600 mt-1">{entry.error}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        R$ {(entry.tipo === 'in' ? entry.entrada : entry.saida).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {parsedData.length > 100 && (
              <Alert className="m-4">
                <AlertDescription>
                  Mostrando primeiras 100 transações de {parsedData.length} total
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Avisos e Erros */}
        {stats.avisos > 0 && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {stats.avisos} transações com avisos serão ignoradas. Verifique se as categorias existem no seu plano de contas.
            </AlertDescription>
          </Alert>
        )}
        
        {stats.erros > 0 && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>
              {stats.erros} transações falharam na importação. Verifique os detalhes na tabela acima.
            </AlertDescription>
          </Alert>
        )}

        {/* Progress bar */}
        {importing && (
          <div className="space-y-2">
            <Progress value={progress} />
            <p className="text-sm text-center text-muted-foreground">
              Importando... {progress}%
            </p>
          </div>
        )}

        {/* Botões de ação */}
        {parsedData.length > 0 && !importing && (
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => {
                setFile(null);
                setParsedData([]);
              }}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleImport}
              disabled={!bankAccountId || stats.validos === 0}
            >
              <Upload className="h-4 w-4 mr-2" />
              Importar {stats.validos} Transações
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
