
import React, { useState, useEffect } from 'react';
import { Badge } from "@/core/ui/library/badge";
import { Wifi, WifiOff } from 'lucide-react';
import styles from './RealTimeIndicator.module.css';

export const RealTimeIndicator = () => {
  const [isConnected, setIsConnected] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdate(new Date());
    }, 30000); // Atualizar a cada 30 segundos

    return () => clearInterval(interval);
  }, []);

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diff < 60) return 'agora';
    if (diff < 3600) return `${Math.floor(diff / 60)}min`;
    return `${Math.floor(diff / 3600)}h`;
  };

  return (
    <div className={styles.container}>
      <Badge variant={isConnected ? "default" : "destructive"} className={styles.badge}>
        {isConnected ? (
          <>
            <Wifi className={styles.badgeIcon} />
            Conectado
          </>
        ) : (
          <>
            <WifiOff className={styles.badgeIcon} />
            Desconectado
          </>
        )}
      </Badge>
      <span className={styles.lastUpdate}>
        Última atualização: {getTimeAgo(lastUpdate)}
      </span>
    </div>
  );
};
