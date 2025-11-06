
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { CheckCircle, AlertTriangle, Settings, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import styles from './WhatsAppConfigurationFix.module.css';

export const WhatsAppConfigurationFix = () => {
  const { integrations, isLoading, saveIntegration } = useWhatsAppIntegration();
  const [selectedId, setSelectedId] = useState('');
  const [isFixing, setIsFixing] = useState(false);

  const selectedIntegration = integrations?.find(i => i.id === selectedId);

  // URL correto do webhook para Supabase
  const correctWebhookUrl = `https://apuamoerskotzllteudx.supabase.co/functions/v1/whatsapp-webhook`;
  const currentWebhookUrl = selectedIntegration?.webhook_url;
  const isWebhookCorrect = currentWebhookUrl === correctWebhookUrl;

  const handleFixWebhook = async () => {
    if (!selectedIntegration) {
      toast.error('Selecione uma integração');
      return;
    }
    setIsFixing(true);
    try {
      await saveIntegration.mutateAsync({
        webhook_url: correctWebhookUrl,
        is_connected: selectedIntegration.is_connected, // Incluir is_connected obrigatório
        id: selectedIntegration.id
      });
      toast.success('Webhook URL corrigido! Agora configure na Evolution API');
    } catch (error) {
      toast.error('Erro ao corrigir webhook URL');
    } finally {
      setIsFixing(false);
    }
  };

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(correctWebhookUrl);
    toast.success('URL copiado para área de transferência');
  };

  return (
    <Card className={styles.card}>
      <CardHeader>
        <CardTitle className={styles.title}>
          <Settings className={styles.titleIcon} />
          Configuração da Instância Evolution API
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.content}>
        {/* Seleção de integração */}
        <div className={styles.selectGroup}>
          <label className={styles.selectLabel}>Selecione a Instância Evolution</label>
          <select value={selectedId} onChange={e => setSelectedId(e.target.value)} className={styles.select}>
            <option value="">Selecione...</option>
            {integrations?.map(inst => (
              <option key={inst.id} value={inst.id}>
                {inst.instance_name} ({inst.api_url})
              </option>
            ))}
          </select>
        </div>

        {/* Detalhes da integração selecionada */}
        {selectedIntegration && (
          <div className={styles.detailsContainer}>
            <div className={styles.detailsGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Nome da Instância</label>
                <Input value={selectedIntegration.instance_name} readOnly />
              </div>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>API URL</label>
                <Input value={selectedIntegration.api_url} readOnly />
              </div>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>API Key</label>
                <Input value={selectedIntegration.api_key} readOnly type="password" />
              </div>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Webhook URL</label>
                <Input value={selectedIntegration.webhook_url || ''} readOnly />
              </div>
            </div>

            {/* Status da configuração */}
            <div className={styles.detailsContainer}>
              <div className={styles.statusBox}>
                <div className={styles.statusBoxInfo}>
                  <div className={styles.statusBoxTitle}>URL do Webhook</div>
                  <div className={styles.statusBoxValue}>
                    {currentWebhookUrl || 'Não configurado'}
                  </div>
                </div>
                <Badge variant={isWebhookCorrect ? "default" : "destructive"} className={styles.statusBadge}>
                  {isWebhookCorrect ? (
                    <><CheckCircle className="h-3 w-3 mr-1" />Correto</>
                  ) : (
                    <><AlertTriangle className="h-3 w-3 mr-1" />Incorreto</>
                  )}
                </Badge>
              </div>
              {!isWebhookCorrect && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>PROBLEMA IDENTIFICADO:</strong> A URL do webhook está incorreta. 
                    Deveria ser: <code className={styles.instructionsCode}>{correctWebhookUrl}</code>
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Correção automática */}
            {!isWebhookCorrect && (
              <div className={styles.detailsContainer}>
                <Button 
                  onClick={handleFixWebhook}
                  disabled={isFixing || !selectedIntegration}
                  className={styles.fixButton}
                >
                  {isFixing ? 'Corrigindo...' : '🔧 Corrigir Webhook URL Automaticamente'}
                </Button>
                <div className={styles.webhookBox}>
                  <div className={styles.webhookBoxTitle}>📋 URL Correto do Webhook:</div>
                  <div className={styles.webhookInputGroup}>
                    <Input 
                      value={correctWebhookUrl}
                      readOnly
                      className={styles.webhookInput}
                    />
                    <Button size="sm" variant="outline" onClick={copyWebhookUrl} className={styles.copyButton}>
                      Copiar
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Instruções para configurar na Evolution API */}
            <div className={styles.instructionsBox}>
              <div className={styles.instructionsTitle}>
                <ExternalLink className={styles.instructionsTitleIcon} />
                Configuração na Evolution API
              </div>
              <div className={styles.instructionsContent}>
                <p>Após corrigir o webhook aqui, você deve configurar na Evolution API:</p>
                <ol className={styles.instructionsList}>
                  <li>Acesse seu painel da Evolution API</li>
                  <li>Vá em Configurações → Webhooks</li>
                  <li>Configure a URL: <code className={styles.instructionsCode}>{correctWebhookUrl}</code></li>
                  <li>Ative os eventos: <code className={styles.instructionsCode}>messages.upsert</code>, <code className={styles.instructionsCode}>connection.update</code></li>
                  <li>Salve as configurações</li>
                </ol>
              </div>
            </div>

            {/* Status da correção */}
            {isWebhookCorrect && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  ✅ Webhook configurado corretamente! Agora as mensagens do WhatsApp devem aparecer no atendimento.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
