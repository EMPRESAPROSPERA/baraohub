import { useState } from 'react';
import { toast } from 'sonner';

export const useWhatsAppSync = () => {
  const [isSyncing, setIsSyncing] = useState(false);

  const syncContacts = async () => {
    setIsSyncing(true);
    try {
      // Implementação futura
      toast.success('Sincronização iniciada');
    } catch (error) {
      toast.error('Erro ao sincronizar contatos');
    } finally {
      setIsSyncing(false);
    }
  };

  return { syncContacts, isSyncing };
};
