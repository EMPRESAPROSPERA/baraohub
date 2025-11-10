import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/core/ui/library/card";
import { WhatsAppSyncButton } from '@/modules/crm/comercial/atendimento/components/integration/WhatsAppSyncButton';
import styles from './LoadingState.module.css';

export interface LoadingStateProps {
  Icon: React.ComponentType<{ className?: string }>;
  title: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ Icon, title }) => {
  return (
    <Card className={styles.card}>
      <CardHeader>
        <div className={styles.header}>
          <CardTitle className={styles.title}>
            <Icon className={styles.icon} />
            {title}
          </CardTitle>
          <WhatsAppSyncButton variant="outline" size="sm" />
        </div>
      </CardHeader>
      <CardContent className={styles.content}>
        <div className={styles.msg_content}>Carregando conversas...</div>
      </CardContent>
    </Card>
  );
};


