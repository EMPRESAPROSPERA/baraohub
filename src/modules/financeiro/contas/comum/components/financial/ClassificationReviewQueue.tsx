import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { 
  Loader2, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  Filter, 
  ArrowRight,
  History,
  Info,
  User,
  Clock
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/core/ui/library/dialog";
import { useClassificationReview, ClassificationReviewEntry } from '@/modules/financeiro/contas/hooks/useClassificationReview';
import { useFinancialCategories } from '../../hooks/useFinancialCategories';
import { useClassificationHistory } from '@/modules/financeiro/contas/hooks/useClassificationHistory';
import { formatCurrency } from '../../utils/formatters';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type ClassificationStatus = 'completo' | 'revisar' | 'corrigir';

export const ClassificationReviewQueue = () => {
  const { entries, isLoading, reclassify, isReclassifying } = useClassificationReview();
  const { data: allCategories } = useFinancialCategories();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ClassificationStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'entrada' | 'saida' | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const [isIndividualModalOpen, setIsIndividualModalOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [targetEntry, setTargetEntry] = useState<ClassificationReviewEntry | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const { data: history, isLoading: isLoadingHistory } = useClassificationHistory(targetEntry?.id || null);

  // 1. Lógica de Status Visual - Conforme Requisito
  const getEntryStatus = (entry: ClassificationReviewEntry): { status: ClassificationStatus, reason: string } => {
    // CORRIGIR (Vermelho)
    if (!entry.chart_account_id) return { status: 'corrigir', reason: 'Sem categoria' };
    if (entry.is_active === false) return { status: 'corrigir', reason: 'Categoria inativa' };
    if (entry.category_name?.toUpperCase().includes('LEGADO')) return { status: 'corrigir', reason: 'Categoria LEGADO' };
    if (entry.category_code?.toUpperCase().includes('-LEG')) return { status: 'corrigir', reason: 'Categoria LEGADO' };
    if (!entry.dre_group) return { status: 'corrigir', reason: 'Sem grupo DRE' };
    if (!entry.cashflow_group) return { status: 'corrigir', reason: 'Sem grupo Fluxo' };

    // REVISAR (Amarelo)
    const genericNames = ['OUTROS', 'AJUSTES', 'DIVERSAS', 'GENÉRICA', 'NÃO CLASSIFICADA', 'REVISAR'];
    if (genericNames.some(name => entry.category_name?.toUpperCase().includes(name))) {
      return { status: 'revisar', reason: 'Revisar categoria' };
    }

    // COMPLETO (Verde)
    return { status: 'completo', reason: 'Completo' };
  };

  // 2. Filtros e Categorias Disponíveis - Conforme Requisito 6
  const filteredCategories = useMemo(() => {
    if (!allCategories) return [];
    return allCategories.filter(cat => 
      cat.is_active && 
      !cat.name.toUpperCase().includes('LEGADO') && 
      !(cat.code && cat.code.toUpperCase().includes('-LEG'))
    );
  }, [allCategories]);

  const processedEntries = useMemo(() => {
    if (!entries) return [];
    return entries.map(entry => ({
      ...entry,
      ...getEntryStatus(entry)
    }));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return processedEntries.filter(entry => {
      const matchesSearch = entry.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || entry.status === statusFilter;
      const matchesType = typeFilter === 'all' || (entry.type === 'receita' && typeFilter === 'entrada') || (entry.type === 'despesa' && typeFilter === 'saida');
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [processedEntries, searchTerm, statusFilter, typeFilter]);

  // 3. Métricas de Resumo
  const stats = useMemo(() => {
    const initial = { completo: 0, corrigir: 0, revisar: 0, valorPendente: 0, valorRevisao: 0 };
    return processedEntries.reduce((acc, curr) => {
      acc[curr.status]++;
      if (curr.status === 'corrigir') acc.valorPendente += Number(curr.amount);
      if (curr.status === 'revisar') acc.valorRevisao += Number(curr.amount);
      return acc;
    }, initial);
  }, [processedEntries]);

  // 4. Handlers
  const handleShowHistory = (entry: ClassificationReviewEntry) => {
    setTargetEntry(entry);
    setIsHistoryModalOpen(true);
  };

  const handleIndividualClassify = (entry: ClassificationReviewEntry) => {
    setTargetEntry(entry);
    setSelectedCategoryId(entry.chart_account_id || '');
    setIsIndividualModalOpen(true);
  };

  const handleBatchClassify = () => {
    if (selectedIds.length === 0) return;
    setSelectedCategoryId('');
    setIsBatchModalOpen(true);
  };

  const executeClassification = async (ids: string[]) => {
    if (!selectedCategoryId) return;
    try {
      await reclassify({ entryIds: ids, chartAccountId: selectedCategoryId });
      setIsIndividualModalOpen(false);
      setIsBatchModalOpen(false);
      setSelectedIds([]);
    } catch (error) {
      // Toast já tratado no hook
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredEntries.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredEntries.map(e => e.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card className="bg-green-50/50 border-green-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-green-700 uppercase">Total Completo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">{stats.completo}</div>
          </CardContent>
        </Card>
        <Card className="bg-red-50/50 border-red-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-red-700 uppercase">Precisa Corrigir</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-700">{stats.corrigir}</div>
          </CardContent>
        </Card>
        <Card className="bg-amber-50/50 border-amber-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-amber-700 uppercase">Revisar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{stats.revisar}</div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2 bg-blue-50/50 border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-blue-700 uppercase">Valores em Aberto</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-between items-end">
            <div>
              <div className="text-sm text-blue-600/70">Pendência Crítica</div>
              <div className="text-xl font-bold text-blue-700">{formatCurrency(stats.valorPendente)}</div>
            </div>
            <div className="text-right">
              <div className="text-sm text-blue-600/70">Em Revisão</div>
              <div className="text-lg font-semibold text-blue-600">{formatCurrency(stats.valorRevisao)}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Barra de Filtros e Ações */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por descrição..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                <SelectTrigger className="w-[150px]">
                  <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Status Visual" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos Status</SelectItem>
                  <SelectItem value="completo">Completo (Verde)</SelectItem>
                  <SelectItem value="corrigir">Corrigir (Vermelho)</SelectItem>
                  <SelectItem value="revisar">Revisar (Amarelo)</SelectItem>
                </SelectContent>
              </Select>

              <Select value={typeFilter} onValueChange={(v: any) => setTypeFilter(v)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos Tipos</SelectItem>
                  <SelectItem value="entrada">Receitas</SelectItem>
                  <SelectItem value="saida">Despesas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button 
                variant="default" 
                disabled={selectedIds.length === 0}
                onClick={handleBatchClassify}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Reclassificar Lote ({selectedIds.length})
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Lançamentos */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox 
                  checked={selectedIds.length === filteredEntries.length && filteredEntries.length > 0}
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Categoria Atual</TableHead>
              <TableHead>Motivo Alerta</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  Nenhum lançamento pendente encontrado com os filtros atuais.
                </TableCell>
              </TableRow>
            ) : (
              filteredEntries.map((entry) => (
                <TableRow key={entry.id} className="hover:bg-muted/30">
                  <TableCell>
                    <Checkbox 
                      checked={selectedIds.includes(entry.id)}
                      onCheckedChange={() => toggleSelect(entry.id)}
                    />
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {format(new Date(entry.date), 'dd/MM/yyyy', { locale: ptBR })}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate font-medium">
                    {entry.description}
                  </TableCell>
                  <TableCell className={entry.type === 'receita' ? 'text-green-600' : 'text-red-600'}>
                    {formatCurrency(Number(entry.amount))}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm">{entry.category_name || '—'}</span>
                      {entry.category_code && <span className="text-[10px] text-muted-foreground">{entry.category_code}</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {entry.status === 'corrigir' && <AlertCircle className="h-3 w-3 text-red-500" />}
                      {entry.status === 'revisar' && <AlertTriangle className="h-3 w-3 text-amber-500" />}
                      {entry.status === 'completo' && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                      {entry.reason}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline" 
                      className={`
                        ${entry.status === 'completo' ? 'border-green-200 bg-green-50 text-green-700' : ''}
                        ${entry.status === 'corrigir' ? 'border-red-200 bg-red-50 text-red-700' : ''}
                        ${entry.status === 'revisar' ? 'border-amber-200 bg-amber-50 text-amber-700' : ''}
                      `}
                    >
                      {entry.status === 'completo' ? 'Completo' : entry.status === 'corrigir' ? 'Corrigir' : 'Revisar'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleShowHistory(entry)} title="Ver histórico">
                        <History className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleIndividualClassify(entry)} title="Reclassificar">
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Modal de Classificação Individual */}
      <Dialog open={isIndividualModalOpen} onOpenChange={setIsIndividualModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reclassificar Lançamento</DialogTitle>
            <DialogDescription>
              Altere a categoria do lançamento para corrigir a pendência.
            </DialogDescription>
          </DialogHeader>
          {targetEntry && (
            <div className="space-y-4 py-4">
              <div className="p-3 bg-muted/30 rounded-lg text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Descrição:</span>
                  <span className="font-medium">{targetEntry.description}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valor:</span>
                  <span className="font-medium">{formatCurrency(targetEntry.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Categoria Atual:</span>
                  <span className="text-red-600 font-medium">{targetEntry.category_name || 'Sem Categoria'}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Selecione a Nova Categoria</label>
                <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha uma categoria ativa..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {filteredCategories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Mostrando apenas categorias ativas e não-legadas da empresa ou compartilhadas.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsIndividualModalOpen(false)}>Cancelar</Button>
            <Button 
              onClick={() => targetEntry && executeClassification([targetEntry.id])}
              disabled={!selectedCategoryId || isReclassifying}
            >
              {isReclassifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmar Alteração
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Classificação em Lote */}
      <Dialog open={isBatchModalOpen} onOpenChange={setIsBatchModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reclassificação em Lote</DialogTitle>
            <DialogDescription>
              Você está alterando a categoria de <strong>{selectedIds.length}</strong> lançamentos simultaneamente.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Alert className="bg-blue-50 border-blue-100">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-700">
                Lançamentos selecionados: <strong>{selectedIds.length}</strong><br />
                Soma total: <strong>{formatCurrency(
                  filteredEntries
                    .filter(e => selectedIds.includes(e.id))
                    .reduce((sum, e) => sum + Number(e.amount), 0)
                )}</strong>.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <label className="text-sm font-medium">Nova Categoria para o Lote</label>
              <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha a categoria destino..." />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {filteredCategories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedCategoryId && (
                <p className="text-xs text-blue-600 font-medium">
                  Categoria escolhida: {filteredCategories.find(c => c.id === selectedCategoryId)?.name}
                </p>
              )}
            </div>
            
            <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded border border-dashed">
              Aviso: <strong>Somente a classificação será alterada.</strong><br />
              Apenas os campos <strong>chart_account_id</strong> e <strong>updated_at</strong> serão modificados.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBatchModalOpen(false)}>Cancelar</Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => executeClassification(selectedIds)}
              disabled={!selectedCategoryId || isReclassifying}
            >
              {isReclassifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Aplicar em {selectedIds.length} Registros
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Histórico de Auditoria */}
      <Dialog open={isHistoryModalOpen} onOpenChange={setIsHistoryModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Histórico de Reclassificações
            </DialogTitle>
            <DialogDescription>
              Acompanhe as alterações feitas neste lançamento.
            </DialogDescription>
          </DialogHeader>

          {targetEntry && (
            <div className="py-4 space-y-6">
              {/* Resumo do Lançamento */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg text-sm border">
                <div className="space-y-1">
                  <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Descrição</span>
                  <span className="font-medium">{targetEntry.description}</span>
                </div>
                <div className="space-y-1 text-right">
                  <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Valor / Data</span>
                  <span className="font-medium block">{formatCurrency(targetEntry.amount)}</span>
                  <span className="text-muted-foreground text-[11px]">
                    {format(new Date(targetEntry.date), "dd/MM/yyyy")} • {targetEntry.type === 'receita' ? 'Receita' : 'Despesa'}
                  </span>
                </div>
              </div>

              {/* Timeline de Auditoria */}
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {isLoadingHistory ? (
                  <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-2" />
                    <p>Carregando histórico...</p>
                  </div>
                ) : !history || history.length === 0 ? (
                  <div className="text-center py-10 border border-dashed rounded-lg bg-muted/10">
                    <Info className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-muted-foreground italic">Este lançamento ainda não possui alterações registradas.</p>
                  </div>
                ) : (
                  <div className="relative space-y-6 before:absolute before:inset-0 before:ml-4 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-blue-500 before:via-blue-300 before:to-transparent">
                    {history.map((log) => (
                      <div key={log.id} className="relative pl-10 group">
                        {/* Dot */}
                        <div className="absolute left-0 w-8 h-8 bg-blue-50 dark:bg-blue-900/30 rounded-full border-2 border-blue-500 flex items-center justify-center -ml-px group-hover:scale-110 transition-transform">
                          <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-medium">
                              <User className="h-3 w-3 text-muted-foreground" />
                              <span>{log.user_name}</span>
                              <Badge variant="outline" className="text-[10px] py-0 h-4 bg-muted/50">
                                {log.source === 'manual_review' ? 'Revisão Manual' : log.source}
                              </Badge>
                            </div>
                            <span className="text-[10px] text-muted-foreground italic">
                              {format(new Date(log.changed_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                            </span>
                          </div>

                          <div className="p-3 bg-card border rounded-md shadow-sm space-y-2 group-hover:border-blue-200 dark:group-hover:border-blue-900/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 space-y-0.5">
                                <span className="text-[9px] text-muted-foreground uppercase font-bold">Anterior</span>
                                <p className="text-xs text-muted-foreground line-through decoration-red-400/50">
                                  {log.previous_category_name}
                                </p>
                              </div>
                              <ArrowRight className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                              <div className="flex-1 space-y-0.5">
                                <span className="text-[9px] text-blue-600 dark:text-blue-400 uppercase font-bold">Nova</span>
                                <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                                  {log.new_category_name}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsHistoryModalOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
