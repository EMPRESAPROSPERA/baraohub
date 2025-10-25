import React, { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Progress } from '@/core/ui/library/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/core/ui/library/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Separator } from '@/core/ui/library/separator';
import { 
  Download, 
  MessageCircle, 
  Users, 
  Smartphone,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useWhatsAppSync } from '@/modules/configuracoes/hooks/useWhatsAppSync';
import styles from './WhatsAppSyncButton.module.css';

interface WhatsAppSyncButtonProps {
  variant?: 'default' | 'outline' | 'secondary';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}

export const WhatsAppSyncButton = ({ 
  variant = 'default', 
  size = 'default',
  className = '' 
}: WhatsAppSyncButtonProps) => {
  const { 
    syncContacts, 
    syncChats, 
    isSyncing, 
    syncProgress, 
    availableInstances 
  } = useWhatsAppSync();
  
  const [selectedInstance, setSelectedInstance] = useState<string>('auto');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleSyncContacts = async () => {
    try {
      await syncContacts(selectedInstance === 'auto' ? undefined : selectedInstance);
    } catch (error) {
      console.error('Erro na sincronização de contatos:', error);
    }
  };

  const handleSyncChats = async () => {
    try {
      await syncChats(selectedInstance === 'auto' ? undefined : selectedInstance);
    } catch (error) {
      console.error('Erro na sincronização de conversas:', error);
    }
  };

  const handleSyncAll = async () => {
    try {
      await syncContacts(selectedInstance === 'auto' ? undefined : selectedInstance);
      await syncChats(selectedInstance === 'auto' ? undefined : selectedInstance);
    } catch (error) {
      console.error('Erro na sincronização completa:', error);
    }
  };

  const connectedInstances = availableInstances.filter(i => i.isConnected);
  const hasConnectedInstances = connectedInstances.length > 0;

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          <Download className="h-4 w-4 mr-2" />
          Sincronizar WhatsApp
        </Button>
      </DialogTrigger>
      
      <DialogContent className={styles.dialog}>
        <DialogHeader>
          <DialogTitle className={styles.dialogTitle}>
            <Smartphone className={styles.dialogTitleIcon} />
            Sincronização WhatsApp
          </DialogTitle>
          <DialogDescription>
            Sincronize contatos e conversas das suas instâncias do WhatsApp com o sistema.
          </DialogDescription>
        </DialogHeader>

        <div className={styles.content}>
          {/* Status das Instâncias */}
          <Card className={styles.instancesCard}>
            <CardHeader className={styles.instancesHeader}>
              <CardTitle className={styles.instancesTitle}>
                <MessageCircle className={styles.instancesTitleIcon} />
                Instâncias Disponíveis
              </CardTitle>
            </CardHeader>
            <CardContent className={styles.instancesContent}>
              {availableInstances.length === 0 ? (
                <p className={styles.emptyInstances}>Nenhuma instância configurada</p>
              ) : (
                availableInstances.map((instance) => (
                  <div key={instance.name} className={styles.instanceItem}>
                    <span className={styles.instanceName}>{instance.name}</span>
                    <Badge variant={instance.isConnected ? 'default' : 'secondary'} className={styles.instanceBadge}>
                      {instance.isConnected ? (
                        <>
                          <CheckCircle className={styles.instanceBadgeIcon} />
                          Conectada
                        </>
                      ) : (
                        <>
                          <AlertCircle className={styles.instanceBadgeIcon} />
                          Desconectada
                        </>
                      )}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Seleção de Instância */}
          {hasConnectedInstances && (
            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Selecionar Instância:</label>
              <Select value={selectedInstance} onValueChange={setSelectedInstance}>
                <SelectTrigger>
                  <SelectValue placeholder="Usar instância ativa (recomendado)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Usar instância ativa</SelectItem>
                  {connectedInstances.map((instance) => (
                    <SelectItem key={instance.name} value={instance.name}>
                      {instance.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Progresso da Sincronização */}
          {syncProgress.isActive && (
            <Card className={styles.progressCard}>
              <CardContent className={styles.progressContent}>
                <div className={styles.progressInner}>
                  <div className={styles.progressHeader}>
                    <Loader2 className={styles.progressIcon} />
                    <span className={styles.progressStage}>{syncProgress.stage}</span>
                  </div>
                  {syncProgress.total > 0 && (
                    <div className={styles.progressDetails}>
                      <Progress 
                        value={(syncProgress.current / syncProgress.total) * 100} 
                        className={styles.progressBar}
                      />
                      <p className={styles.progressText}>
                        {syncProgress.current} de {syncProgress.total}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Botões de Ação */}
          <div className={styles.actionsContainer}>
            <Separator />
            
            <div className={styles.actionsGrid}>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncContacts}
                disabled={!hasConnectedInstances || isSyncing}
                className={styles.actionButton}
              >
                <Users className={styles.actionIcon} />
                Contatos
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncChats}
                disabled={!hasConnectedInstances || isSyncing}
                className={styles.actionButton}
              >
                <MessageCircle className={styles.actionIcon} />
                Conversas
              </Button>
            </div>
            
            <Button
              onClick={handleSyncAll}
              disabled={!hasConnectedInstances || isSyncing}
              className={styles.syncAllButton}
            >
              {isSyncing ? (
                <Loader2 className={styles.actionIcon} />
              ) : (
                <Download className={styles.actionIcon} />
              )}
              Sincronizar Tudo
            </Button>

            {!hasConnectedInstances && (
              <p className={styles.warning}>
                ⚠️ Configure e conecte uma instância do WhatsApp primeiro
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
