import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Separator } from "@/core/ui/library/separator";
import { 
  Download, 
  MessageCircle, 
  Users, 
  Smartphone,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useWhatsAppSync } from '@/modules/sistema/configuracoes/hooks/useWhatsAppSync';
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
  const { syncContacts, isSyncing } = useWhatsAppSync();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleSyncAll = async () => {
    try {
      await syncContacts();
    } catch (error) {
      console.error('Erro na sincronização:', error);
    }
  };

  const availableInstances: any[] = [];
  const syncProgress = { isActive: false, stage: '', current: 0, total: 0 };
  const hasConnectedInstances = false;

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
