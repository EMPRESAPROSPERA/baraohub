
import React, { useEffect, useState } from 'react';
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent } from "@/core/ui/library/card";
import { Wifi, WifiOff, Activity, Database, Webhook } from 'lucide-react';
import { useWhatsAppRealtime } from '@/integrations/evolution';
import { supabase } from '@/integrations/supabase/client';
import styles from './RealTimeConnectionStatus.module.css';

export const RealTimeConnectionStatus = () => {
  const { realtimeStatus, lastUpdate, isConnected } = useWhatsAppRealtime();
  const [supabaseStatus, setSupabaseStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const [webhookStatus, setWebhookStatus] = useState<'active' | 'inactive'>('inactive');

  // Verificar status do Supabase
  useEffect(() => {
    const checkSupabaseConnection = async () => {
      try {
        const { data, error } = await supabase.from('mod_comercial_atendimento_chat_conversations').select('id').limit(1);
        setSupabaseStatus(error ? 'disconnected' : 'connected');
      } catch (error) {
        setSupabaseStatus('disconnected');
      }
    };

    checkSupabaseConnection();
    
    // Verificar a cada 30 segundos
    const interval = setInterval(checkSupabaseConnection, 30000);
    return () => clearInterval(interval);
  }, []);

  // Simular verificação de webhook (seria necessário uma rota de healthcheck)
  useEffect(() => {
    // Por enquanto, assumir que webhook está ativo se tempo real estiver funcionando
    setWebhookStatus(isConnected ? 'active' : 'inactive');
  }, [isConnected]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
      case 'active':
        return styles.statusBadgeConnected;
      case 'connecting':
        return styles.statusBadgeConnecting;
      default:
        return styles.statusBadgeDisconnected;
    }
  };

  const getStatusIcon = (status: string, type: 'realtime' | 'supabase' | 'webhook') => {
    const iconClass = status === 'connecting' 
      ? `${styles.statusIcon} ${styles.statusIconSpinning}`
      : styles.statusIcon;
    
    if (status === 'connecting') {
      return <Activity className={iconClass} />;
    }
    
    switch (type) {
      case 'realtime':
        return status === 'connected' ? <Wifi className={styles.statusIcon} /> : <WifiOff className={styles.statusIcon} />;
      case 'supabase':
        return <Database className={styles.statusIcon} />;
      case 'webhook':
        return <Webhook className={styles.statusIcon} />;
      default:
        return <Activity className={styles.statusIcon} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected':
      case 'active':
        return 'Ativo';
      case 'connecting':
        return 'Conectando...';
      default:
        return 'Inativo';
    }
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diff < 30) return 'agora';
    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}min`;
    return `${Math.floor(diff / 3600)}h`;
  };

  const overallStatus = isConnected && supabaseStatus === 'connected' && webhookStatus === 'active' 
    ? 'connected' : 'disconnected';

  return (
    <Card className={styles.card}>
      <CardContent className={styles.content}>
        <div className={styles.container}>
          {/* Status Geral */}
          <Badge className={`${styles.statusBadge} ${getStatusColor(overallStatus)}`}>
            {getStatusIcon(overallStatus, 'realtime')}
            Sistema {getStatusText(overallStatus)}
          </Badge>
          
          {/* Status Detalhado */}
          <div className={styles.detailedStatus}>
            <div className={styles.statusItem}>
              <div className={`${styles.statusDot} ${
                realtimeStatus === 'connected' ? styles.statusDotGreen : 
                realtimeStatus === 'connecting' ? styles.statusDotYellow : styles.statusDotRed
              }`} />
              <span className={styles.statusLabel}>Real-time</span>
            </div>
            
            <div className={styles.statusItem}>
              <div className={`${styles.statusDot} ${
                supabaseStatus === 'connected' ? styles.statusDotGreen : styles.statusDotRed
              }`} />
              <span className={styles.statusLabel}>BD</span>
            </div>
            
            <div className={styles.statusItem}>
              <div className={`${styles.statusDot} ${
                webhookStatus === 'active' ? styles.statusDotGreen : styles.statusDotRed
              }`} />
              <span className={styles.statusLabel}>Webhook</span>
            </div>
          </div>
          
          {/* Última atualização */}
          {isConnected && (
            <span className={styles.lastUpdate}>
              {getTimeAgo(lastUpdate)}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
