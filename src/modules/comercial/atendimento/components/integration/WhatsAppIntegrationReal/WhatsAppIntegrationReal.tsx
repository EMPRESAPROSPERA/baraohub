
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { MessageCircle, CheckCircle, AlertCircle, Activity } from 'lucide-react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import styles from './WhatsAppIntegrationReal.module.css';

export const WhatsAppIntegrationReal = () => {
  const { integration, metrics, isLoading } = useWhatsAppIntegration();

  // Listener para atualizações em tempo real
  useEffect(() => {
    const handleIntegrationUpdate = (event: CustomEvent) => {
      console.log('🔄 Atualização da integração WhatsApp:', event.detail);
    };

    const handleLogUpdate = (event: CustomEvent) => {
      console.log('📝 Novo log WhatsApp:', event.detail);
    };

    window.addEventListener('whatsapp-integration-update', handleIntegrationUpdate as EventListener);
    window.addEventListener('whatsapp-log-update', handleLogUpdate as EventListener);

    return () => {
      window.removeEventListener('whatsapp-integration-update', handleIntegrationUpdate as EventListener);
      window.removeEventListener('whatsapp-log-update', handleLogUpdate as EventListener);
    };
  }, []);

  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingContent}>
          <Activity className={styles.loadingIcon} />
          <span>Carregando status...</span>
        </div>
      </div>
    );
  }

  const isConnected = integration?.is_connected;
  const currentStatus = integration?.connection_status;

  return (
    <div className={styles.container}>
      {/* Status da Conexão em Tempo Real */}
      <Card className={styles.card}>
        <CardHeader>
          <div className={styles.headerContent}>
            <CardTitle className={styles.title}>
              <MessageCircle className={styles.titleIcon} />
              Status do WhatsApp - Tempo Real
            </CardTitle>
            <Badge 
              variant={isConnected ? "default" : "secondary"}
              className={styles.statusBadge}
            >
              <div className={styles.statusBadge}>
                {isConnected ? (
                  <CheckCircle className={styles.statusIcon} />
                ) : (
                  <AlertCircle className={styles.statusIcon} />
                )}
                {currentStatus || 'Desconectado'}
              </div>
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isConnected ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                ✅ WhatsApp conectado e funcionando em tempo real!
                {integration?.last_connection_check && (
                  <> Última verificação: {new Date(integration.last_connection_check).toLocaleString()}</>
                )}
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                WhatsApp não está conectado. Configure nas Integrações para ativar o atendimento.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Métricas em Tempo Real */}
      {isConnected && (
        <div className={styles.metricsGrid}>
          <Card>
            <CardContent className={styles.metricCard}>
              <div className={styles.metricContent}>
                <div className={styles.metricValue}>{metrics?.conversations_today || 0}</div>
                <div className={styles.metricLabel}>Conversas Hoje</div>
                <div className={`${styles.metricIndicator} ${styles.metricIndicatorBlue}`} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className={styles.metricCard}>
              <div className={styles.metricContent}>
                <div className={styles.metricValue}>{metrics?.messages_pending || 0}</div>
                <div className={styles.metricLabel}>Mensagens Pendentes</div>
                <div className={`${styles.metricIndicator} ${styles.metricIndicatorYellow}`} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className={styles.metricCard}>
              <div className={styles.metricContent}>
                <div className={styles.metricValue}>{metrics?.response_rate || 0}%</div>
                <div className={styles.metricLabel}>Taxa de Resposta</div>
                <div className={`${styles.metricIndicator} ${styles.metricIndicatorGreen}`} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className={styles.metricCard}>
              <div className={styles.metricContent}>
                <div className={styles.metricValue}>{metrics?.avg_response_time_minutes || 0}min</div>
                <div className={styles.metricLabel}>Tempo Médio</div>
                <div className={`${styles.metricIndicator} ${styles.metricIndicatorPurple}`} />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
