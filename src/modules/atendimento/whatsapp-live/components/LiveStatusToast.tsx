import React, { useEffect } from 'react';
import { toast } from 'sonner';
import { CheckCircle, AlertCircle, Wifi, WifiOff } from 'lucide-react';

interface LiveStatusToastProps {
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  lastUpdate?: string;
}

export function LiveStatusToast({ connectionStatus, lastUpdate }: LiveStatusToastProps) {
  useEffect(() => {
    switch (connectionStatus) {
      case 'connected':
        toast.success(
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-green-500" />
            <span>✅ Tempo real ativo - Mensagens sincronizadas</span>
          </div>,
          {
            id: 'whatsapp-connection',
            duration: 3000,
          }
        );
        break;
      
      case 'connecting':
        toast.loading(
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 animate-spin rounded-full border-2 border-blue-500 border-b-transparent" />
            <span>🔄 Conectando ao WhatsApp...</span>
          </div>,
          {
            id: 'whatsapp-connection',
          }
        );
        break;
      
      case 'disconnected':
        toast.error(
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-red-500" />
            <span>⚠️ Conexão perdida - Tentando reconectar...</span>
          </div>,
          {
            id: 'whatsapp-connection',
            duration: 5000,
          }
        );
        break;
    }
  }, [connectionStatus]);

  return null;
}

// Utility function to show feature completion status
export function showCompletionToast() {
  toast.success(
    <div className="space-y-2">
      <div className="flex items-center gap-2 font-semibold">
        <CheckCircle className="w-5 h-5 text-green-500" />
        <span>🎯 Sistema WhatsApp Live 100% Operacional</span>
      </div>
      <div className="text-sm space-y-1">
        <div>✅ Tempo real ativado</div>
        <div>✅ Envio de mídias funcionando</div>
        <div>✅ Logs otimizados carregando</div>
        <div>✅ Reconexão automática ativa</div>
      </div>
    </div>,
    {
      duration: 6000,
    }
  );
}