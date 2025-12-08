
import { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/ui/library/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { RefreshCw } from 'lucide-react';
import { CreativeStatus, STATUS_LABELS, STATUS_COLORS } from "../../types/creative";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';

interface CreativeStatusButtonProps {
  currentStatus: CreativeStatus;
  creativeId: string;
  onStatusUpdate?: () => void;
  variant?: 'default' | 'compact';
}

export const CreativeStatusButton = ({ 
  currentStatus, 
  creativeId, 
  onStatusUpdate,
  variant = 'default'
}: CreativeStatusButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<CreativeStatus>(currentStatus);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleUpdateStatus = async () => {
    console.log('🔄 [STATUS BUTTON] Iniciando atualização de status');
    console.log('🔄 [STATUS BUTTON] Current status:', currentStatus);
    console.log('🔄 [STATUS BUTTON] New status:', newStatus);
    console.log('🔄 [STATUS BUTTON] Creative ID:', creativeId);
    
    if (newStatus === currentStatus) {
      console.log('🔄 [STATUS BUTTON] Status não mudou, fechando modal');
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    try {
      console.log('🔄 [STATUS BUTTON] Fazendo update no Supabase...');
      
      const updateData = { 
        workflow_status: newStatus,
        updated_at: new Date().toISOString()
      };
      
      console.log('🔄 [STATUS BUTTON] Update data:', updateData);
      
      // Verificar se o creative existe antes de atualizar
      const { data: existingCreative, error: fetchError } = await supabase
        .from('campaign_creatives')
        .select('id, workflow_status')
        .eq('id', creativeId)
        .single();
      
      if (fetchError) {
        console.error('❌ [STATUS BUTTON] Erro ao buscar criativo:', fetchError);
        throw new Error(`Erro ao buscar criativo: ${fetchError.message}`);
      }
      
      console.log('🔄 [STATUS BUTTON] Criativo encontrado:', existingCreative);
      
      const { data, error } = await supabase
        .from('campaign_creatives')
        .update(updateData)
        .eq('id', creativeId)
        .select()
        .single();

      console.log('🔄 [STATUS BUTTON] Supabase response data:', data);
      console.log('🔄 [STATUS BUTTON] Supabase response error:', error);

      if (error) {
        console.error('❌ [STATUS BUTTON] Erro do Supabase:', error);
        console.error('❌ [STATUS BUTTON] Error code:', error.code);
        console.error('❌ [STATUS BUTTON] Error message:', error.message);
        console.error('❌ [STATUS BUTTON] Error details:', error.details);
        console.error('❌ [STATUS BUTTON] Error hint:', error.hint);
        throw new Error(`Erro no banco de dados: ${error.message}`);
      }

      // Log da mudança de status
      if (notes) {
        console.log('🔄 [STATUS BUTTON] Criando log de mudança...');
        const { data: userData } = await supabase.auth.getUser();
        const logResult = await supabase
          .from('creative_logs')
          .insert([{
            creative_id: creativeId,
            action: 'status_change',
            field_changed: 'workflow_status',
            old_value: currentStatus,
            new_value: newStatus,
            user_id: userData.user?.id
          }]);
        
        console.log('🔄 [STATUS BUTTON] Log result:', logResult);
      }

      console.log('✅ [STATUS BUTTON] Status atualizado com sucesso!');
      toast({
        title: "Status atualizado",
        description: `Status alterado para ${STATUS_LABELS[newStatus]}`,
      });
      
      onStatusUpdate?.();
      setIsOpen(false);
    } catch (error: any) {
      console.error('❌ [STATUS BUTTON] Erro capturado:', error);
      console.error('❌ [STATUS BUTTON] Error message:', error.message);
      console.error('❌ [STATUS BUTTON] Error stack:', error.stack);
      
      toast({
        title: "Erro ao atualizar status",
        description: error.message || 'Erro desconhecido',
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (variant === 'compact') {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm" className="h-6 px-2">
            <RefreshCw className="h-3 w-3" />
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Atualizar Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Novo Status</label>
              <Select value={newStatus} onValueChange={(value) => setNewStatus(value as CreativeStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Observações (opcional)</label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Adicione observações sobre a mudança..."
                className="mt-1"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleUpdateStatus} disabled={isLoading} className="flex-1">
                {isLoading ? 'Atualizando...' : 'Atualizar'}
              </Button>
              <Button variant="outline" onClick={() => setIsOpen(false)} className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Atualizar Status
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atualizar Status do Criativo</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Status Atual</label>
            <Badge className={`mt-1 ${STATUS_COLORS[currentStatus]}`}>
              {STATUS_LABELS[currentStatus]}
            </Badge>
          </div>
          <div>
            <label className="text-sm font-medium">Novo Status</label>
            <Select value={newStatus} onValueChange={(value) => setNewStatus(value as CreativeStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Observações (opcional)</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Adicione observações sobre a mudança..."
              className="mt-1"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleUpdateStatus} disabled={isLoading} className="flex-1">
              {isLoading ? 'Atualizando...' : 'Atualizar Status'}
            </Button>
            <Button variant="outline" onClick={() => setIsOpen(false)} className="flex-1">
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
