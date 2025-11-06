
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Checkbox } from "@/core/ui/library/checkbox";
import { useImportedLeads } from '../hooks/useImportedLeads';
import { useConvertLeadsToNegocios } from '../hooks/useImportedLeadsToNegocios';
import { useFunnelStages } from '../hooks/useFunnelStages';
import { ImportedLead } from '../hooks/useImportedLeads';

interface LeadConversionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFunnelId: string;
}

export const LeadConversionModal = ({ isOpen, onClose, selectedFunnelId }: LeadConversionModalProps) => {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [targetStage, setTargetStage] = useState('lead');
  
  const { data: leads = [] } = useImportedLeads();
  const { data: stages = [] } = useFunnelStages(selectedFunnelId);
  const convertLeads = useConvertLeadsToNegocios();

  // Filtrar apenas leads não convertidos
  const unconvertedLeads = leads.filter(lead => lead.status !== 'convertido');

  const handleToggleLead = (leadId: string) => {
    setSelectedLeads(prev => 
      prev.includes(leadId) 
        ? prev.filter(id => id !== leadId)
        : [...prev, leadId]
    );
  };

  const handleSelectAll = () => {
    if (selectedLeads.length === unconvertedLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(unconvertedLeads.map(lead => lead.id));
    }
  };

  const handleConvert = async () => {
    if (selectedLeads.length === 0) return;

    await convertLeads.mutateAsync({
      leadIds: selectedLeads,
      funnelId: selectedFunnelId,
      targetStage
    });

    setSelectedLeads([]);
    onClose();
  };

  const getLeadStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'ativo': return 'bg-green-100 text-green-800';
      case 'inativo': return 'bg-red-100 text-red-800';
      case 'pendente': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Converter Leads para Negócios</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Controles */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
              >
                {selectedLeads.length === unconvertedLeads.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
              </Button>
              <span className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                {selectedLeads.length} de {unconvertedLeads.length} selecionados
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm">Etapa destino:</span>
              <Select value={targetStage} onValueChange={setTargetStage}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {stages.map(stage => (
                    <SelectItem key={stage.id} value={stage.name.toLowerCase()}>
                      {stage.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Lista de Leads */}
          <ScrollArea className="h-96 border rounded-lg p-4">
            {unconvertedLeads.length === 0 ? (
              <div className="text-center text-muted-foreground dark:text-muted-foreground/70 py-8">
                Nenhum lead disponível para conversão
              </div>
            ) : (
              <div className="space-y-2">
                {unconvertedLeads.map((lead: ImportedLead) => (
                  <div
                    key={lead.id}
                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/30 dark:bg-muted/20 cursor-pointer"
                    onClick={() => handleToggleLead(lead.id)}
                  >
                    <Checkbox
                      checked={selectedLeads.includes(lead.id)}
                      onCheckedChange={() => handleToggleLead(lead.id)}
                    />
                    
                    <div className="flex-1 grid grid-cols-3 gap-4">
                      <div>
                        <p className="font-medium">{lead.nome}</p>
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{lead.telefone}</p>
                      </div>
                      
                      <div>
                        <p className="text-sm font-medium">{lead.produto}</p>
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{lead.cidade}, {lead.estado}</p>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <Badge className={getLeadStatusColor(lead.status)}>
                          {lead.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                          {new Date(lead.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Ações */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              onClick={handleConvert}
              disabled={selectedLeads.length === 0 || convertLeads.isPending}
            >
              {convertLeads.isPending 
                ? 'Convertendo...' 
                : `Converter ${selectedLeads.length} Lead${selectedLeads.length !== 1 ? 's' : ''}`
              }
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
