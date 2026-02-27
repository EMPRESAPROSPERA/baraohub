import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { AlertCircle, Building2, CheckCircle, CreditCard, FileSpreadsheet, Upload } from "lucide-react";
import * as XLSX from 'xlsx';
import { ImportadorExtratoBancario } from "./ImportadorExtratoBancario";
import { TABLES } from "@/core/utils/supabase-tables";

interface ImportedRow {
  data: string;
  categoria: string;
  descricao: string;
  valor: number;
  mes: string;
  dreClassification?: string;
  chartAccountId?: string;
  status: 'pendente' | 'sucesso' | 'erro';
  erro?: string;
}

interface CategoryMapping {
  [key: string]: {
    dre_classification: string;
    conta_pattern: string;
  };
}

export const ImportadorFinanceiroCompleto = ({ companyId }: { companyId: string }) => {
  const { toast } = useToast();
  const [rows, setRows] = useState<ImportedRow[]>([]);
  const [importing, setImporting] = useState(false);

  // Mapeamento de categorias da planilha para classificação DRE
  const categoryMapping: CategoryMapping = {
    // Custos Diretos
    "Materia Prima": { dre_classification: "CUSTOS_MERCADORIA", conta_pattern: "3.1" },
    "Mão Obra Direta": { dre_classification: "CUSTOS_MOD", conta_pattern: "3.2" },
    
    // Despesas Operacionais
    "Escritório": { dre_classification: "DESPESAS_ADMINISTRATIVAS", conta_pattern: "4.1" },
    "Manutenção": { dre_classification: "DESPESAS_ADMINISTRATIVAS", conta_pattern: "4.1" },
    "Funcionario": { dre_classification: "DESPESAS_PESSOAL_ADM", conta_pattern: "4.2" },
    
    // Comercial
    "Publicidade / Mkt": { dre_classification: "DESPESAS_VENDAS", conta_pattern: "4.3" },
    
    // Financeiras
    "Financeiro": { dre_classification: "DESPESAS_FINANCEIRAS", conta_pattern: "5" },
    
    // Impostos
    "Imposto": { dre_classification: "IMPOSTOS", conta_pattern: "6" },
    
    // Pró-Labore
    "Prolabore": { dre_classification: "OUTRAS_DESPESAS", conta_pattern: "7.1" },
    
    // Investimentos (não entra na DRE)
    "Investimento": { dre_classification: "NAO_DRE", conta_pattern: "8" },
    
    // Diversos
    "Diversos": { dre_classification: "OUTRAS_DESPESAS", conta_pattern: "7.2" }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      // Usar defval para preencher células vazias e evitar sparse arrays
      const jsonData: unknown[] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

      const parsedRows: ImportedRow[] = [];
      let headerRowIndex = -1;

      // Encontrar linha de cabeçalho com validação robusta
      for (let i = 0; i < Math.min(10, jsonData.length); i++) {
        const row = jsonData[i];
        if (row && Array.isArray(row)) {
          const hasCategoria = row.some((cell: unknown) => {
            const cellStr = String(cell ?? '').toLowerCase();
            return cellStr.includes('categoria');
          });
          const hasDescricao = row.some((cell: unknown) => {
            const cellStr = String(cell ?? '').toLowerCase();
            return cellStr.includes('descri');
          });
          
          if (hasCategoria && hasDescricao) {
            headerRowIndex = i;
            break;
          }
        }
      }

      if (headerRowIndex === -1) {
        throw new Error("Cabeçalho não encontrado. Verifique se a planilha tem as colunas 'Categoria' e 'Descrição'");
      }

      // Usar Array.from para garantir array denso sem buracos
      const headers = Array.from(jsonData[headerRowIndex], (h: unknown) => 
        String(h ?? '').trim().toLowerCase()
      );
      
      console.log('🔍 Headers processados:', headers.length, 'colunas');
      console.log('📋 Primeiros 10 headers:', headers.slice(0, 10));
      
      const categoriaIdx = headers.findIndex((h: string) => 
        h && typeof h === 'string' && h.includes('categoria')
      );
      const descricaoIdx = headers.findIndex((h: string) => 
        h && typeof h === 'string' && h.includes('descri')
      );
      
      if (categoriaIdx === -1 || descricaoIdx === -1) {
        throw new Error(`Colunas não encontradas. Categoria: ${categoriaIdx}, Descrição: ${descricaoIdx}`);
      }
      
      // Encontrar colunas de meses (incluir variações com/sem acento)
      const mesColumns: { nome: string; index: number }[] = [];
      const meses = [
        'janeiro', 'fevereiro', 'fevereiro', 'março', 'marco', 
        'abril', 'maio', 'junho', 'julho', 
        'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
      ];
      
      headers.forEach((header, idx) => {
        if (!header || typeof header !== 'string') return;
        
        const mesEncontrado = meses.find(m => header.toLowerCase().includes(m));
        if (mesEncontrado) {
          // Normalizar nome do mês
          const mesNormalizado = mesEncontrado === 'marco' ? 'março' : mesEncontrado;
          mesColumns.push({ nome: mesNormalizado, index: idx });
        }
      });

      console.log('📊 Estrutura detectada:', { 
        categoriaIdx, 
        descricaoIdx, 
        totalMeses: mesColumns.length,
        mesesEncontrados: mesColumns.map(m => m.nome) 
      });

      // Processar linhas
      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) continue;

        const categoria = row[categoriaIdx] ? String(row[categoriaIdx]).trim() : '';
        const descricao = row[descricaoIdx] ? String(row[descricaoIdx]).trim() : '';

        // Ignorar linhas vazias ou totais
        if (!descricao || descricao.toLowerCase().includes('total')) continue;

        // Processar cada mês com valor
        mesColumns.forEach(({ nome, index }) => {
          const valorRaw = row[index];
          if (!valorRaw || valorRaw === '' || valorRaw === 0) return;

          let valor = 0;
          if (typeof valorRaw === 'number') {
            valor = valorRaw;
          } else if (typeof valorRaw === 'string') {
            const cleaned = valorRaw.replace(/\./g, '').replace(',', '.');
            valor = parseFloat(cleaned) || 0;
          }

          if (valor === 0) return;

          // Mapear categoria
          const mapping = categoryMapping[categoria] || { dre_classification: 'OUTRAS_DESPESAS', conta_pattern: '7.2' };

          parsedRows.push({
            data: `${nome}/2025`,
            categoria,
            descricao,
            valor,
            mes: nome,
            dreClassification: mapping.dre_classification,
            status: 'pendente'
          });
        });
      }

      setRows(parsedRows);
      
      toast({
        title: "Planilha carregada",
        description: `${parsedRows.length} lançamentos identificados`
      });

    } catch (error: unknown) {
      console.error('❌ Erro ao processar planilha:', error);
      toast({
        title: "Erro ao processar planilha",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleImport = async () => {
    if (!companyId || rows.length === 0) return;

    setImporting(true);

    try {
      // Buscar plano de contas - ✅ CORRIGIDO: usa hub_company_id
      const { data: accounts } = await supabase
        .from('vw_mod_finance_chart_of_accounts')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      if (!accounts || accounts.length === 0) {
        throw new Error("Plano de contas não encontrado. Configure o plano de contas antes de importar.");
      }

      // Buscar conta fallback (Outras Despesas)
      const fallbackAccount = accounts.find(acc => 
        acc.dre_classification === 'OUTRAS_DESPESAS' || 
        acc.name?.toLowerCase().includes('outras despesas') ||
        acc.name?.toLowerCase().includes('diversos')
      ) || accounts.find(acc => acc.account_type === 'despesa') || accounts[0];

      console.log('💡 Conta fallback definida:', fallbackAccount?.name);

      // Buscar conta padrão do centro de custo - ✅ CORRIGIDO: usa hub_company_id
      const { data: costCenters } = await supabase
        .from('vw_mod_finance_cost_centers')
        .select('id')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .limit(1);

      const costCenterId = costCenters?.[0]?.id;

      // Buscar forma de pagamento padrão - ✅ CORRIGIDO: usa hub_company_id
      const { data: paymentMethods } = await supabase
        .from('vw_mod_finance_payment_methods')
        .select('id')
        .eq('hub_company_id', companyId)
        .limit(1);

      const paymentMethodId = paymentMethods?.[0]?.id;

      const updatedRows = [...rows];
      let successCount = 0;
      let warningCount = 0;

      // Helper para encontrar conta com heurísticas melhoradas
      const findAccount = (row: ImportedRow) => {
        // 1. Tentar por classificação DRE exata
        let account = accounts.find(acc => 
          acc.dre_classification === row.dreClassification
        );
        if (account) return { account, matched: 'DRE exata' };

        // 2. Tentar por categoria (normalizar texto)
        const categoriaNorm = row.categoria.toLowerCase()
          .replace(/[áàâã]/g, 'a')
          .replace(/[éèê]/g, 'e')
          .replace(/[íì]/g, 'i')
          .replace(/[óòô]/g, 'o')
          .replace(/[úù]/g, 'u');

        account = accounts.find(acc => {
          const categoryNorm = (acc.category || '').toLowerCase()
            .replace(/[áàâã]/g, 'a')
            .replace(/[éèê]/g, 'e')
            .replace(/[íì]/g, 'i')
            .replace(/[óòô]/g, 'o')
            .replace(/[úù]/g, 'u');
          return categoryNorm.includes(categoriaNorm) || categoriaNorm.includes(categoryNorm);
        });
        if (account) return { account, matched: 'Categoria' };

        // 3. Tentar por descrição (keywords)
        const descricaoNorm = row.descricao.toLowerCase();
        account = accounts.find(acc => {
          const nameNorm = (acc.name || '').toLowerCase();
          const keywords = nameNorm.split(' ');
          return keywords.some(kw => kw.length > 3 && descricaoNorm.includes(kw));
        });
        if (account) return { account, matched: 'Palavra-chave' };

        // 4. Fallback
        return { account: fallbackAccount, matched: 'Fallback (outras despesas)' };
      };

      for (let i = 0; i < updatedRows.length; i++) {
        const row = updatedRows[i];
        
        try {
          // Encontrar conta contábil com fallback
          const { account, matched } = findAccount(row);

          if (!account) {
            throw new Error(`Nenhuma conta disponível no sistema`);
          }

          // Log do matching para debug
          if (matched.includes('Fallback')) {
            console.log(`⚠️ Linha ${i}: usando fallback para "${row.categoria}" -> ${account.name}`);
            warningCount++;
          } else {
            console.log(`✅ Linha ${i}: ${matched} -> ${account.name}`);
          }

          // Converter nome do mês para data
          const mesMap: unknown = {
            'janeiro': '01', 'fevereiro': '02', 'março': '03', 'abril': '04',
            'maio': '05', 'junho': '06', 'julho': '07', 'agosto': '08',
            'setembro': '09', 'outubro': '10', 'novembro': '11', 'dezembro': '12'
          };

          const mesNumero = mesMap[row.mes.toLowerCase()];
          const dataLancamento = `2025-${mesNumero}-01`;

          // Inserir lançamento com type padronizado para "despesa"
          const { error } = await supabase
        .from('vw_mod_finance_transactions') // ✅ CORRIGIDO: Tabela modular
            .insert({
              hub_company_id: companyId, // ✅ CORRIGIDO: Campo obrigatório para RLS
              company_id: companyId,
              type: 'despesa',
              chart_account_id: account.id,
              cost_center_id: costCenterId,
              payment_method_id: paymentMethodId,
              amount: row.valor,
              description: `${row.descricao} (${row.categoria})`,
              account: row.descricao,
              date: dataLancamento,
              status: 'pago',
              document_number: `IMP-${row.mes.substring(0,3).toUpperCase()}-${i}`
            });

          if (error) throw error;

          updatedRows[i].status = 'sucesso';
          updatedRows[i].chartAccountId = account.id;
          successCount++;

        } catch (error: unknown) {
          console.error(`❌ Erro linha ${i}:`, error);
          updatedRows[i].status = 'erro';
          updatedRows[i].erro = error.message;
        }
      }

      setRows(updatedRows);

      const message = warningCount > 0 
        ? `${successCount} importados (${warningCount} com conta fallback)`
        : `${successCount} de ${rows.length} lançamentos importados`;

      toast({
        title: "Importação concluída",
        description: message,
        variant: warningCount > 0 ? "default" : "default"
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sucesso':
        return <Badge variant="default" className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" />Importado</Badge>;
      case 'erro':
        return <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" />Erro</Badge>;
      default:
        return <Badge variant="secondary">Pendente</Badge>;
    }
  };

  const stats = {
    total: rows.length,
    sucesso: rows.filter(r => r.status === 'sucesso').length,
    erro: rows.filter(r => r.status === 'erro').length,
    pendente: rows.filter(r => r.status === 'pendente').length
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="extrato" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="extrato" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Extrato Bancário
          </TabsTrigger>
          <TabsTrigger value="dre" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Planilha DRE
          </TabsTrigger>
        </TabsList>

        <TabsContent value="extrato">
          <ImportadorExtratoBancario companyId={companyId} />
        </TabsContent>

        <TabsContent value="dre">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5" />
                Importador Planilha DRE
              </CardTitle>
              <CardDescription>
                Importação padronizada com classificação DRE brasileira (formato com meses em colunas)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileUpload}
                  className="flex-1"
                />
                <Button
                  onClick={handleImport}
                  disabled={rows.length === 0 || importing}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {importing ? 'Importando...' : 'Importar'}
                </Button>
              </div>

              {rows.length > 0 && (
                <div className="grid grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{stats.total}</p>
                    <p className="text-sm text-muted-foreground">Total</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{stats.sucesso}</p>
                    <p className="text-sm text-muted-foreground">Importados</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600">{stats.erro}</p>
                    <p className="text-sm text-muted-foreground">Erros</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-yellow-600">{stats.pendente}</p>
                    <p className="text-sm text-muted-foreground">Pendentes</p>
                  </div>
                </div>
              )}

              {rows.length > 0 && (
                <div className="max-h-96 overflow-auto border rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="p-2 text-left">Mês</th>
                        <th className="p-2 text-left">Categoria</th>
                        <th className="p-2 text-left">Descrição</th>
                        <th className="p-2 text-right">Valor</th>
                        <th className="p-2 text-left">Classificação DRE</th>
                        <th className="p-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 50).map((row, idx) => (
                        <tr key={idx} className="border-t hover:bg-muted/50">
                          <td className="p-2">{row.mes}</td>
                          <td className="p-2">{row.categoria}</td>
                          <td className="p-2">
                            <div>{row.descricao}</div>
                            {row.erro && (
                              <div className="text-xs text-red-600 mt-1">
                                ⚠️ {row.erro}
                              </div>
                            )}
                          </td>
                          <td className="p-2 text-right font-mono">
                            R$ {row.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-xs">
                              {row.dreClassification}
                            </Badge>
                          </td>
                          <td className="p-2 text-center">
                            {getStatusBadge(row.status)}
                          </td>
                        </tr>
                      ))}
                      {rows.length > 50 && (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-muted-foreground">
                            ... e mais {rows.length - 50} linhas
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
