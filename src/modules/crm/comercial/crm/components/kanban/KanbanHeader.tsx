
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
import { useNegocioCleanup } from '../../hooks/useNegocioCleanup';
import { useLeadConversion } from '../../hooks/useLeadConversion';
import type { CrmFunnel } from '../../types/funnel.types';

interface KanbanHeaderProps {
  funnels: CrmFunnel[];
  selectedFunnelId: string | null;
  onFunnelChange: (funnelId: string) => void;
  onAddDeal: () => void;
  isSelectionMode: boolean;
  selectedDeals: Set<string>;
  onToggleSelectionMode: () => void;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  unconvertedLeads: any[];
}

export function KanbanHeader({
  funnels,
  selectedFunnelId,
  onFunnelChange,
  onAddDeal,
  isSelectionMode,
  selectedDeals,
  onToggleSelectionMode,
  onClearSelection,
  onBulkDelete,
  unconvertedLeads
}: KanbanHeaderProps) {
  const [isLeadConversionOpen, setIsLeadConversionOpen] = useState(false);
  const [isLeadImportOpen, setIsLeadImportOpen] = useState(false);
  const [isOptimizedImportOpen, setIsOptimizedImportOpen] = useState(false);
  
  const { handleExport, isExporting } = useExcelExport(selectedFunnelId, funnels);
  const { handleCleanup, isCleaningUp } = useNegocioCleanup(selectedFunnelId);
  const { handleBulkConvertLeads } = useLeadConversion(selectedFunnelId);

  const hasFunnelSelected = !!selectedFunnelId && funnels.length > 0;

  const handleDownloadModel = () => {
    if (!hasFunnelSelected) return;
    handleExport();
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <Select value={selectedFunnelId || ''} onValueChange={onFunnelChange}>
              <SelectTrigger className="w-[240px] h-9 rounded-lg border-border/60 dark:border-border/40 shadow-sm">
                <SelectValue placeholder="Selecionar Funil" />
              </SelectTrigger>
              <SelectContent>
                {funnels.map((funnel) => (
                  <SelectItem key={funnel.id} value={funnel.id}>
                    <div className="flex items-center gap-2">
                      <span>{funnel.name}</span>
                      {funnel.funnel_type && (
                        <Badge variant="outline" className="text-xs">
                          {funnel.funnel_type === 'sales' ? 'Vendas' : 'Marketing'}
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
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
              className="h-7 px-3 rounded-lg border-amber-500/60 bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100/80 dark:hover:bg-amber-950/40 shadow-sm hover:shadow-md transition-all duration-200"
            >
              <Users className="h-3 w-3 mr-1.5 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {unconvertedLeads.length} {unconvertedLeads.length === 1 ? 'Lead' : 'Leads'}
              </span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {!isSelectionMode ? (
            <>
              <Button 
                onClick={onAddDeal}
                size="sm"
                disabled={!hasFunnelSelected}
                className="h-7 px-3 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 bg-primary hover:bg-primary/90 text-xs font-medium"
              >
                <Plus className="h-3 w-3 mr-1.5" />
                Novo Negócio
              </Button>

              {/* Actions Dropdown */}
              {hasFunnelSelected && (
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
                        <span>{isCleaningUp ? 'Limpando...' : 'Limpar orfãs'}</span>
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
                </>
              )}
            </>
          ) : (
            <>
              {/* Modo Seleção */}
              <Badge variant="secondary" className="h-7 px-3 text-xs">
                {selectedDeals.size} selecionado(s)
              </Badge>
              <Button
                onClick={onBulkDelete}
                size="sm"
                variant="destructive"
                disabled={selectedDeals.size === 0}
                className="h-7 px-3 rounded-lg text-xs"
              >
                <Trash2 className="h-3 w-3 mr-1.5" />
                Deletar
              </Button>
              <Button
                onClick={onClearSelection}
                size="sm"
                variant="ghost"
                className="h-7 px-3 rounded-lg text-xs"
              >
                <X className="h-3 w-3 mr-1.5" />
                Cancelar
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Lead Conversion Modal */}
      <LeadConversionModal
        open={isLeadConversionOpen}
        onOpenChange={setIsLeadConversionOpen}
        leads={unconvertedLeads}
        selectedFunnelId={selectedFunnelId}
        onConvert={handleBulkConvertLeads}
      />

      {/* Lead Import Modal */}
      <LeadImportModal
        open={isLeadImportOpen}
        onOpenChange={setIsLeadImportOpen}
        selectedFunnelId={selectedFunnelId}
      />

      {/* Optimized Import Modal */}
      <ExcelUploadDownload
        open={isOptimizedImportOpen}
        onOpenChange={setIsOptimizedImportOpen}
        selectedFunnelId={selectedFunnelId}
      />
    </>
  );
}
