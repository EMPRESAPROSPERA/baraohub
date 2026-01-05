import React from 'react';
import { Play } from 'lucide-react';
import { WorkflowTranslatorService } from '../../../../services/WorkflowTranslatorService';
import { toast } from 'sonner'; 

interface ActionButtonProps {
  label?: string;
  workflowId?: string;
  settings?: any;
}

export const ActionButton: React.FC<ActionButtonProps> = ({ 
  label = "Executar Ação", 
  workflowId,
  settings 
}) => {

  const handleClick = async () => {
    if (!workflowId) {
      toast.error("Nenhum fluxo vinculado a este botão.");
      return;
    }

    const toastId = toast.loading("Executando fluxo...");

    try {
      // Trigger the translator service
      const result = await WorkflowTranslatorService.executeWorkflow(workflowId, {
        origin: 'ui-builder',
        timestamp: Date.now()
      });

      console.log('Workflow Result:', result);
      toast.success("Fluxo iniciado com sucesso!", { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error("Erro ao executar fluxo.", { id: toastId });
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`
        px-4 py-2 rounded-md font-medium transition-all active:scale-95 flex items-center gap-2
        ${settings?.variant === 'outline' ? 'border-2 border-blue-500 text-blue-500 hover:bg-blue-50' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'}
      `}
      style={{
          backgroundColor: settings?.backgroundColor,
          color: settings?.textColor,
          borderRadius: settings?.borderRadius ? `${settings.borderRadius}px` : undefined
      }}
    >
      <Play size={16} />
      {label}
    </button>
  );
};
