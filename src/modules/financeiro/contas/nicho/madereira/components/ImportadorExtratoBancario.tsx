/**
 * Importador de Extrato Bancário
 * Parseia extratos bancários (.xls/.xlsx) e cria lançamentos financeiros
 */
import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  AlertCircle, ArrowDownCircle, ArrowUpCircle, CheckCircle, 
  FileSpreadsheet, Info, Trash2, Upload, Download
} from "lucide-react";
import * as XLSX from 'xlsx';
import { TABLES } from "@/core/utils/supabase-tables";

interface ExtractRow {
  id: string;
  data: string;
  descricao: string;
  documento: string;
  valor: number;
  tipo: 'entrada' | 'saida';
  formaPagamento: string;
  selected: boolean;
  status: 'pendente' | 'sucesso' | 'erro' | 'duplicado';
  erro?: string;
}

interface ImportadorExtratoBancarioProps {
  companyId: string;
}

// Mapeamento de documento/descrição para forma de pagamento
const PAYMENT_METHOD_MAP: Record<string, string> = {
  'PIX_CRED': 'PIX',
  'PIX_DEB': 'PIX',
  'PIX': 'PIX',
  'TED': 'Transferência',
  'DOC': 'Transferência',
  'BOLETO': 'Boleto',
  'LIQUIDACAO BOLETO': 'Boleto',
  'CHEQUE': 'Cheque',
  'CHEQUE COMPE': 'Cheque',
  'VE': 'Cartão Débito',
  'COMPRAS NACIONAIS': 'Cartão Débito',
  'DEBITO': 'Débito Automático',
  'IOF': 'Taxa Bancária',
  'TARIFA': 'Taxa Bancária',
};

export const ImportadorExtratoBancario = ({ companyId }: ImportadorExtratoBancarioProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [rows, setRows] = useState<ExtractRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [selectedBankAccount, setSelectedBankAccount] = useState<string>('');
  const [defaultChartAccount, setDefaultChartAccount] = useState<string>('none');
  const [defaultCostCenter, setDefaultCostCenter] = useState<string>('none');
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState<string>('outro');
  const [selectAll, setSelectAll] = useState(true);

  // Buscar contas bancárias
  const { data: bankAccounts } = useQuery({
    queryKey: ['bank-accounts', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_bank_accounts')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Buscar plano de contas
  const { data: chartAccounts } = useQuery({
    queryKey: ['chart-accounts', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_of_accounts')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Buscar centros de custo
  const { data: costCenters } = useQuery({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Detectar forma de pagamento pelo documento/descrição
  const detectPaymentMethod = (documento: string, descricao: string): string => {
    const combined = `${documento} ${descricao}`.toUpperCase();
    
    for (const [pattern, method] of Object.entries(PAYMENT_METHOD_MAP)) {
      if (combined.includes(pattern)) {
        return method;
      }
    }
    return defaultPaymentMethod;
  };

  // Parsear data do extrato (DD/MM/YYYY)
  const parseDate = (dateStr: string): string => {
    if (!dateStr) return new Date().toISOString().split('T')[0];
    
    // Se já está no formato ISO
    if (dateStr.includes('-') && dateStr.length === 10) return dateStr;
    
    // Formato DD/MM/YYYY
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const [day, month, year] = parts;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    return new Date().toISOString().split('T')[0];
  };

  // Regex para validar data DD/MM/YYYY (filtra rodapé Sicredi com colunas deslocadas)
  const isValidDateCell = (cell: unknown): boolean => {
    if (cell === null || cell === undefined || cell === '') return false;
    const s = String(cell).trim();
    return /^\d{2}\/\d{2}\/\d{4}$/.test(s);
  };

  // Núcleo de parse (reutilizado por upload manual e pré-carga)
  const parseExtratoArrayBuffer = async (data: ArrayBuffer, sourceLabel: string) => {
    try {
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData: unknown[] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

      console.log('📄 Dados brutos do extrato:', jsonData.slice(0, 15));

      // Encontrar linha de cabeçalho (procurar por Data + Descrição + Valor)
      let headerRowIndex = -1;
      let dataIdx = -1, descIdx = -1, docIdx = -1, valorIdx = -1;

      for (let i = 0; i < Math.min(15, jsonData.length); i++) {
        const row = jsonData[i];
        if (!row || !Array.isArray(row)) continue;

        const headers = row.map((h: unknown) => String(h || '').toLowerCase().trim());
        
        dataIdx = headers.findIndex(h => h === 'data' || h.includes('data'));
        descIdx = headers.findIndex(h => h.includes('descri') || h.includes('histórico'));
        docIdx = headers.findIndex(h => h.includes('documento') || h.includes('doc'));
        valorIdx = headers.findIndex(h => h.includes('valor') && !h.includes('saldo'));

        if (dataIdx !== -1 && descIdx !== -1 && valorIdx !== -1) {
          headerRowIndex = i;
          break;
        }
      }

      if (headerRowIndex === -1) {
        throw new Error("Formato de extrato não reconhecido. Esperado colunas: Data, Descrição, Valor");
      }

      console.log('📊 Estrutura detectada:', { dataIdx, descIdx, docIdx, valorIdx, headerRowIndex });

      const parsedRows: ExtractRow[] = [];

      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) continue;

        const dataCell = row[dataIdx];
        const descricao = String(row[descIdx] || '').trim();
        const documento = docIdx !== -1 ? String(row[docIdx] || '').trim() : '';
        const valorRaw = row[valorIdx];

        // Ignorar linhas sem data ou descrição
        if (!dataCell || !descricao) continue;
        // Filtro estrito: data deve ser DD/MM/YYYY (ignora rodapé Sicredi com colunas deslocadas)
        if (!isValidDateCell(dataCell)) continue;
        // Ignorar linha de saldo anterior
        if (descricao.toLowerCase().includes('saldo anterior')) continue;

        // Parsear valor
        let valor = 0;
        if (typeof valorRaw === 'number') {
          valor = valorRaw;
        } else if (typeof valorRaw === 'string') {
          const cleaned = valorRaw.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
          valor = parseFloat(cleaned) || 0;
        }

        if (valor === 0) continue;

        // Inferir tipo (entrada/saída) pelo valor e descrição
        let tipo: 'entrada' | 'saida' = valor > 0 ? 'entrada' : 'saida';
        if (descricao.toLowerCase().includes('recebimento') || documento.includes('CRED')) {
          tipo = 'entrada';
        } else if (descricao.toLowerCase().includes('pagamento') || documento.includes('DEB')) {
          tipo = 'saida';
        }

        // Detectar forma de pagamento
        const formaPagamento = detectPaymentMethod(documento, descricao);

        // Parsear data
        const dataFormatada = parseDate(String(dataCell));

        parsedRows.push({
          id: `${i}-${Date.now()}`,
          data: dataFormatada,
          descricao,
          documento,
          valor: Math.abs(valor),
          tipo,
          formaPagamento,
          selected: true,
          status: 'pendente'
        });
      }

      setRows(parsedRows);
      setSelectAll(true);
      
      toast({
        title: "Extrato carregado",
        description: `${sourceLabel}: ${parsedRows.length} transações (${parsedRows.filter(r => r.tipo === 'entrada').length} entradas, ${parsedRows.filter(r => r.tipo === 'saida').length} saídas)`
      });

    } catch (error: unknown) {
      console.error('❌ Erro ao processar extrato:', error);
      toast({
        title: "Erro ao processar extrato",
        description: (error as Error)?.message ?? 'Falha ao ler o arquivo',
        variant: "destructive"
      });
    }
  };

  // Upload manual via input
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    await parseExtratoArrayBuffer(data, file.name);
  };

  // Pré-carga do extrato Sicredi mar–abr/2026 (Barão das Madeiras)
  const [loadingPreset, setLoadingPreset] = useState(false);
  const handleLoadSicrediMarAbr = async () => {
    try {
      setLoadingPreset(true);
      const resp = await fetch('/extratos/sicredi-madeiras-mar-abr-2026.xls');
      if (!resp.ok) throw new Error(`HTTP ${resp.status} ao baixar o arquivo`);
      const buf = await resp.arrayBuffer();
      await parseExtratoArrayBuffer(buf, 'Sicredi mar–abr/2026');
    } catch (error: unknown) {
      console.error('❌ Erro ao carregar extrato pré-anexado:', error);
      toast({
        title: "Erro ao carregar extrato",
        description: (error as Error)?.message ?? 'Falha ao buscar o arquivo',
        variant: "destructive"
      });
    } finally {
      setLoadingPreset(false);
    }
  };

  // Toggle seleção individual
  const toggleRowSelection = (id: string) => {
    setRows(prev => prev.map(row => 
      row.id === id ? { ...row, selected: !row.selected } : row
    ));
  };

  // Toggle selecionar todos
  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    setRows(prev => prev.map(row => ({ ...row, selected: checked })));
  };

  // Remover linha
  const removeRow = (id: string) => {
    setRows(prev => prev.filter(row => row.id !== id));
  };

  // Importar lançamentos selecionados
  const handleImport = async () => {
    const selectedRows = rows.filter(r => r.selected && r.status === 'pendente');
    
    if (selectedRows.length === 0) {
      toast({
        title: "Nenhuma transação selecionada",
        description: "Selecione ao menos uma transação para importar",
        variant: "destructive"
      });
      return;
    }

    if (!selectedBankAccount) {
      toast({
        title: "Conta bancária obrigatória",
        description: "Selecione uma conta bancária para associar os lançamentos",
        variant: "destructive"
      });
      return;
    }

    setImporting(true);

    try {
      // Buscar lançamentos existentes para verificar duplicatas
      const { data: existingEntries } = await supabase
        .from('cash_entries')
        .select('date, amount, description, type, bank_account_id')
        .eq('company_id', companyId)
        .eq('bank_account_id', selectedBankAccount);

      const existingKeys = new Set(
        (existingEntries || []).map(e => 
          `${e.date}|${e.amount}|${e.type}|${(e.description || '').substring(0, 50)}`
        )
      );

      const updatedRows = [...rows];
      let successCount = 0;
      let duplicateCount = 0;

      for (let i = 0; i < updatedRows.length; i++) {
        const row = updatedRows[i];
        if (!row.selected || row.status !== 'pendente') continue;

        try {
          // Verificar duplicata
          const key = `${row.data}|${row.valor}|${row.tipo === 'entrada' ? 'receita' : 'despesa'}|${row.descricao.substring(0, 50)}`;
          if (existingKeys.has(key)) {
            updatedRows[i].status = 'duplicado';
            updatedRows[i].erro = 'Lançamento já existe';
            duplicateCount++;
            continue;
          }

          // Inserir lançamento
          const { error } = await supabase
            .schema('mod_finance')
            .from('vw_mod_finance_transactions') // ✅ CORRIGIDO: Tabela modular
            .insert({
              hub_company_id: companyId, // ✅ CORRIGIDO: Campo obrigatório para RLS
              company_id: companyId,
              type: row.tipo === 'entrada' ? 'receita' : 'despesa',
              amount: row.valor,
              description: row.descricao,
              account: row.descricao.substring(0, 100),
              date: row.data,
              payment_date: row.data,
              status: 'pago',
              bank_account_id: selectedBankAccount,
              chart_account_id: defaultChartAccount && defaultChartAccount !== 'none' ? defaultChartAccount : null,
              cost_center_id: defaultCostCenter && defaultCostCenter !== 'none' ? defaultCostCenter : null,
              document_number: row.documento || null
            });

          if (error) throw error;

          updatedRows[i].status = 'sucesso';
          successCount++;
          existingKeys.add(key); // Adicionar ao set para evitar duplicatas na mesma importação

        } catch (error: unknown) {
          console.error(`❌ Erro linha ${i}:`, error);
          updatedRows[i].status = 'erro';
          updatedRows[i].erro = error.message;
        }
      }

      setRows(updatedRows);
      
      // Invalidar cache
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });

      const message = duplicateCount > 0 
        ? `${successCount} importados, ${duplicateCount} duplicados ignorados`
        : `${successCount} lançamentos importados com sucesso`;

      toast({
        title: "Importação concluída",
        description: message
      });

    } catch (error: unknown) {
      console.error('❌ Erro na importação:', error);
      toast({
        title: "Erro na importação",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setImporting(false);
    }
  };

  // Estatísticas
  const stats = useMemo(() => ({
    total: rows.length,
    selecionados: rows.filter(r => r.selected).length,
    entradas: rows.filter(r => r.tipo === 'entrada').length,
    saidas: rows.filter(r => r.tipo === 'saida').length,
    valorEntradas: rows.filter(r => r.selected && r.tipo === 'entrada').reduce((acc, r) => acc + r.valor, 0),
    valorSaidas: rows.filter(r => r.selected && r.tipo === 'saida').reduce((acc, r) => acc + r.valor, 0),
    sucesso: rows.filter(r => r.status === 'sucesso').length,
    erro: rows.filter(r => r.status === 'erro').length,
    duplicado: rows.filter(r => r.status === 'duplicado').length
  }), [rows]);

  const getStatusBadge = (row: ExtractRow) => {
    switch (row.status) {
      case 'sucesso':
        return <Badge variant="default" className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" />Importado</Badge>;
      case 'erro':
        return <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" />Erro</Badge>;
      case 'duplicado':
        return <Badge variant="secondary"><Info className="h-3 w-3 mr-1" />Duplicado</Badge>;
      default:
        return row.tipo === 'entrada' 
          ? <Badge variant="outline" className="text-green-600 border-green-600"><ArrowUpCircle className="h-3 w-3 mr-1" />Entrada</Badge>
          : <Badge variant="outline" className="text-red-600 border-red-600"><ArrowDownCircle className="h-3 w-3 mr-1" />Saída</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Importar Extrato Bancário
          </CardTitle>
          <CardDescription>
            Importe transações de extratos bancários (.xls, .xlsx). O sistema detecta automaticamente entradas/saídas e formas de pagamento.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Atalho de pré-carga (Sicredi mar–abr/2026, Barão das Madeiras) */}
          <div className="rounded-lg border border-emerald-600/30 bg-emerald-50/40 dark:bg-emerald-900/10 p-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="text-sm">
              <p className="font-medium text-emerald-900 dark:text-emerald-200">
                Extrato Sicredi pronto para importar
              </p>
              <p className="text-xs text-muted-foreground">
                Período 01/03/2026 a 18/04/2026 — conta 0723 / 81256-2. Selecione a conta bancária Sicredi antes de importar.
              </p>
            </div>
            <Button
              type="button"
              variant="default"
              onClick={handleLoadSicrediMarAbr}
              disabled={loadingPreset}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Download className="h-4 w-4 mr-2" />
              {loadingPreset ? 'Carregando…' : 'Carregar extrato Sicredi (mar–abr/2026)'}
            </Button>
          </div>

          {/* Upload manual */}
          <div className="flex items-center gap-4">
            <Input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="flex-1"
            />
          </div>

          {/* Configurações de mapeamento */}
          {rows.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
              <div className="space-y-2">
                <Label>Conta Bancária *</Label>
                <Select value={selectedBankAccount} onValueChange={setSelectedBankAccount}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts?.map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.bank_name} - {acc.account_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Plano de Contas (padrão)</Label>
                <Select value={defaultChartAccount} onValueChange={setDefaultChartAccount}>
                  <SelectTrigger>
                    <SelectValue placeholder="Opcional" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {chartAccounts?.map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Centro de Custo (padrão)</Label>
                <Select value={defaultCostCenter} onValueChange={setDefaultCostCenter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Opcional" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {costCenters?.map(cc => (
                      <SelectItem key={cc.id} value={cc.id}>
                        {cc.code} - {cc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Forma Pagto. (fallback)</Label>
                <Select value={defaultPaymentMethod} onValueChange={setDefaultPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="outro">Outro</SelectItem>
                    <SelectItem value="PIX">PIX</SelectItem>
                    <SelectItem value="Transferência">Transferência</SelectItem>
                    <SelectItem value="Boleto">Boleto</SelectItem>
                    <SelectItem value="Cartão Débito">Cartão Débito</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Estatísticas */}
          {rows.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4 bg-muted rounded-lg">
              <div className="text-center">
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.selecionados}</p>
                <p className="text-sm text-muted-foreground">Selecionados</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">
                  {stats.valorEntradas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                <p className="text-sm text-muted-foreground">{stats.entradas} Entradas</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">
                  {stats.valorSaidas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                <p className="text-sm text-muted-foreground">{stats.saidas} Saídas</p>
              </div>
              {stats.sucesso > 0 && (
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{stats.sucesso}</p>
                  <p className="text-sm text-muted-foreground">Importados</p>
                </div>
              )}
              {stats.duplicado > 0 && (
                <div className="text-center">
                  <p className="text-2xl font-bold text-yellow-600">{stats.duplicado}</p>
                  <p className="text-sm text-muted-foreground">Duplicados</p>
                </div>
              )}
            </div>
          )}

          {/* Botão de importação */}
          {rows.length > 0 && (
            <div className="flex justify-end">
              <Button
                onClick={handleImport}
                disabled={importing || stats.selecionados === 0 || !selectedBankAccount}
                size="lg"
              >
                <Upload className="h-4 w-4 mr-2" />
                {importing ? 'Importando...' : `Importar ${stats.selecionados} Lançamentos`}
              </Button>
            </div>
          )}

          {/* Tabela de pré-visualização */}
          {rows.length > 0 && (
            <div className="max-h-[500px] overflow-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-muted sticky top-0">
                  <tr>
                    <th className="p-2 text-center w-10">
                      <Checkbox 
                        checked={selectAll} 
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="p-2 text-left">Data</th>
                    <th className="p-2 text-left">Descrição</th>
                    <th className="p-2 text-left">Documento</th>
                    <th className="p-2 text-left">Forma Pgto</th>
                    <th className="p-2 text-right">Valor</th>
                    <th className="p-2 text-center">Status</th>
                    <th className="p-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr 
                      key={row.id} 
                      className={`border-t hover:bg-muted/50 ${
                        row.status === 'sucesso' ? 'bg-green-50' : 
                        row.status === 'erro' ? 'bg-red-50' :
                        row.status === 'duplicado' ? 'bg-yellow-50' : ''
                      }`}
                    >
                      <td className="p-2 text-center">
                        <Checkbox 
                          checked={row.selected}
                          onCheckedChange={() => toggleRowSelection(row.id)}
                          disabled={row.status !== 'pendente'}
                        />
                      </td>
                      <td className="p-2">{new Date(row.data + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                      <td className="p-2 max-w-xs truncate" title={row.descricao}>{row.descricao}</td>
                      <td className="p-2 font-mono text-xs">{row.documento}</td>
                      <td className="p-2">
                        <Badge variant="outline" className="text-xs">{row.formaPagamento}</Badge>
                      </td>
                      <td className={`p-2 text-right font-mono ${row.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'}`}>
                        {row.tipo === 'entrada' ? '+' : '-'}
                        {row.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </td>
                      <td className="p-2 text-center">
                        {getStatusBadge(row)}
                        {row.erro && (
                          <p className="text-xs text-red-500 mt-1">{row.erro}</p>
                        )}
                      </td>
                      <td className="p-2 text-center">
                        {row.status === 'pendente' && (
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => removeRow(row.id)}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Mensagem inicial */}
          {rows.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Faça upload de um extrato bancário para começar</p>
              <p className="text-sm mt-2">Formatos suportados: .xls, .xlsx, .csv</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
