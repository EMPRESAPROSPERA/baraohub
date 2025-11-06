
import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Plus, Users, X, Trash2, MoreVertical, ChevronDown, Download, Trash2 as TrashIcon, Zap } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/core/ui/library/dropdown-menu";
import { ExcelUploadDownload } from '@/components/ExcelUploadDownload';
import { LeadConversionModal } from '../LeadConversionModal';
import { LeadImportModal } from '../LeadImportModal';
import { FunnelTypeIndicator } from '../settings/FunnelTypeIndicator';
import { useExcelExport } from '../../hooks/useExcelExport';
import { useCleanupNegocios } from '../../hooks/useCleanupNegocios';
import { useOptimizedImportNegocios } from '../../hooks/useOptimizedImportNegocios';
import { OptimizedImportPreview } from '../shared/OptimizedImportPreview';
import { useImportedLeads } from '../../hooks/useImportedLeads';
import { useAutoConvertLeadsAfterImport } from '../../hooks/useImportedLeadsToNegocios';
import { useToast } from "@/core/ui/hooks/useToast";
import { useQueryClient } from '@tanstack/react-query';
import { AvailableFunnel } from '../../hooks/useAvailableFunnels';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";

interface KanbanHeaderProps {
  selectedFunnelId: string;
  funnels: AvailableFunnel[];
  isSelectionMode: boolean;
  totalSelected: number;
  onFunnelChange: (funnelId: string) => void;
  onToggleSelectionMode: () => void;
  onBulkDelete: () => void;
  onCancelSelection: () => void;
  onCreateNegocio: () => void;
  onImportComplete: () => void;
  onToggleColumnEditMode?: () => void;
  isColumnEditMode?: boolean;
}

export const KanbanHeader = ({
  selectedFunnelId,
  funnels,
  isSelectionMode,
  totalSelected,
  onFunnelChange,
  onToggleSelectionMode,
  onBulkDelete,
  onCancelSelection,
  onCreateNegocio,
  onImportComplete,
  onToggleColumnEditMode,
  isColumnEditMode = false
}: KanbanHeaderProps) => {
  const [isLeadConversionOpen, setIsLeadConversionOpen] = useState(false);
  const [isLeadImportOpen, setIsLeadImportOpen] = useState(false);
  const [isOptimizedImportOpen, setIsOptimizedImportOpen] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: leads = [] } = useImportedLeads();
  const autoConvert = useAutoConvertLeadsAfterImport();
  const { exportModelSheet, isExporting, canExport } = useExcelExport(selectedFunnelId);
  const { cleanupOrphanCompanies, isCleaningUp } = useCleanupNegocios();
  const { importNegocios, isImporting } = useOptimizedImportNegocios();
  
  const unconvertedLeads = leads.filter(lead => lead.status !== 'convertido');
  const hasFunnelSelected = !!selectedFunnelId && selectedFunnelId !== 'all';
  
  const handleImportComplete = () => {
    onImportComplete();
    
    // Auto-converter leads após importação se houver funil selecionado
    if (selectedFunnelId && unconvertedLeads.length > 0) {
      autoConvert.mutate({
        funnelId: selectedFunnelId,
        targetStage: 'lead'
      });
    }
  };

  const handleDownloadModel = () => {
    if (!hasFunnelSelected) {
      toast({
        title: '?? Selecione um funil',
        description: 'Por favor, selecione um funil antes de baixar o modelo.',
        variant: 'warning',
      });
      return;
    }
    exportModelSheet();
  };

  const handleCleanup = () => {
    cleanupOrphanCompanies();
  };

  const handleLeadImportComplete = () => {
    setIsLeadImportOpen(false);
    onImportComplete?.();
  };

  return (
    <>
      {/* Header Principal com Design Moderno */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-50/80 via-background dark:via-background to-purple-50/80 rounded-xl shadow-lg border border-border/60 dark:border-border/40 backdrop-blur-sm">
        {/* Decoração de fundo */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/8 via-purple-500/8 to-pink-500/8"></div>
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-400/15 to-purple-600/15 rounded-full -translate-y-12 translate-x-12"></div>
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-green-400/15 to-blue-600/15 rounded-full translate-y-10 -translate-x-10"></div>
        
        <div className="relative z-10 px-3 py-2">
          {/* Layout Principal */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1.5">
            
            {/* Seção Esquerda - Seleção de Funil */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-2 min-w-0 flex-1">
              {/* Título e Seletor */}
              <div className="flex items-center gap-2 min-w-0 w-full lg:w-auto">
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white/90 rounded-lg border border-border/60 dark:border-border/40 shadow-sm">
                  <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"></div>
                  <span className="text-xs font-semibold text-foreground dark:text-foreground">Funil</span>
                </div>
                
                <Select value={selectedFunnelId} onValueChange={onFunnelChange}>
                  <SelectTrigger className="w-full sm:w-80 lg:w-72 h-8 text-xs bg-white/95 border-border/60 dark:border-border/40 shadow-sm hover:shadow-md transition-all duration-200 rounded-lg min-w-0">
                    <SelectValue placeholder="Selecione um funil" className="truncate text-left" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border/60 dark:border-border/40 shadow-xl">
                    {/* Todos os Funis Ativos */}
                    {funnels && funnels.length > 0 && (
                      <>
                        <div className="px-3 py-2 text-xs font-semibold text-muted-foreground dark:text-muted-foreground/70 bg-slate-50/80 border-b border-border/60 dark:border-border/40">
                          ?? Funis Disponíveis
                        </div>
                        {funnels.map((funnel) => (
                          <SelectItem key={funnel.id} value={funnel.id} className="rounded-lg mx-2 my-1">
                            <div className="flex items-center gap-3 min-w-0 w-full">
                              <span className="font-medium truncate flex-1">{funnel.name}</span>
                              {funnel.type && (
                                <Badge variant="default" className="text-xs bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 flex-shrink-0">
                                  {funnel.type === 'corporate' ? 'Corporativo' : 
                                   funnel.type === 'individual' ? 'Individual' :
                                   funnel.type === 'partnership' ? 'Parceria' : funnel.type}
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </>
                    )}
                  </SelectContent>
                </Select>
                
                {/* Indicador do Tipo de Funil Atual */}
                {selectedFunnelId && funnels.length > 0 && (
                  <FunnelTypeIndicator 
                    funnel={funnels.find(f => f.id === selectedFunnelId)!}
                    className="ml-2"
                  />
                )}
              </div>

              {/* Indicador de Leads Não Convertidos */}
              {unconvertedLeads.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsLeadConversionOpen(true)}
                  className="relative bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200/60 text-amber-700 hover:from-amber-100 hover:to-orange-100 hover:border-amber-300/60 shadow-sm rounded-xl px-4 py-2 h-10"
                >
                  <Users className="h-4 w-4 mr-2" />
                  <span className="font-medium">Leads Importados</span>
                  <Badge variant="secondary" className="ml-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
                    {unconvertedLeads.length}
                  </Badge>
                </Button>
              )}
            </div>

            {/* Seção Direita - Ações */}
            <div className="flex items-center gap-3">
              {isSelectionMode ? (
                <>
                  {/* Modo Seleção Ativo */}
                  <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200/60 rounded-xl">
                    <Badge variant="outline" className="px-3 py-1 bg-white/80 border-red-200/60 text-red-700">
                      {totalSelected} selecionados
                    </Badge>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={onBulkDelete}
                      disabled={totalSelected === 0}
                      className="h-9 px-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-200"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onCancelSelection}
                      className="h-9 px-4 rounded-lg border-border/60 dark:border-border/40 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancelar
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  {/* Modo Normal */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="h-7 px-3 rounded-lg border-border/60 dark:border-border/40 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 bg-white/90 text-xs font-medium"
                          >
                            <Users className="h-3 w-3 mr-1.5" />
                            <span className="font-medium">Selecionar</span>
                            <ChevronDown className="h-3 w-3 ml-1.5" />
                          </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onClick={onToggleSelectionMode}>
                        <Users className="h-4 w-4 mr-2" />
                        <span>Selecionar Negócios</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleDownloadModel} disabled={!hasFunnelSelected || isExporting}>
                        <Download className="h-4 w-4 mr-2" />
                        <span>{isExporting ? 'Gerando...' : 'Baixar Modelo'}</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleCleanup} disabled={isCleaningUp}>
                        <TrashIcon className="h-4 w-4 mr-2" />
                        <span>{isCleaningUp ? 'Limpando...' : 'Limpar Órfãs'}</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setIsLeadImportOpen(true)} disabled={!hasFunnelSelected}>
                        <Users className="h-4 w-4 mr-2" />
                        <span>Importar Leads</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setIsOptimizedImportOpen(true)} disabled={!hasFunnelSelected}>
                        <Zap className="h-4 w-4 mr-2" />
                        <span>Importação Otimizada</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Botão de Edição de Colunas */}
                  {onToggleColumnEditMode && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onToggleColumnEditMode}
                      className={`h-7 px-2 rounded-lg border-border/60 dark:border-border/40 hover:border-slate-300/60 shadow-sm hover:shadow-md transition-all duration-200 ${
                        isColumnEditMode 
                          ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 text-blue-700' 
                          : 'bg-white/90'
                      }`}
                      title={isColumnEditMode ? 'Sair do modo de edição de colunas' : 'Editar colunas'}
                    >
                      <MoreVertical className="h-3 w-3" />
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Conversão de Leads */}
      <LeadConversionModal
        isOpen={isLeadConversionOpen}
        onClose={() => setIsLeadConversionOpen(false)}
        selectedFunnelId={selectedFunnelId}
      />

      {/* Modal de Importação de Leads */}
      <LeadImportModal
        isOpen={isLeadImportOpen}
        onClose={() => setIsLeadImportOpen(false)}
        funnelId={selectedFunnelId}
        onImportComplete={handleLeadImportComplete}
      />

      {/* Modal de Importação Otimizada */}
      <Dialog open={isOptimizedImportOpen} onOpenChange={setIsOptimizedImportOpen}>
        <DialogContent className="mp-glass-card max-w-5xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              Importação Otimizada de Negócios
            </DialogTitle>
          </DialogHeader>
          <OptimizedImportPreview 
            funnelId={selectedFunnelId} 
            onClose={() => setIsOptimizedImportOpen(false)} 
            onImportComplete={onImportComplete}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};
