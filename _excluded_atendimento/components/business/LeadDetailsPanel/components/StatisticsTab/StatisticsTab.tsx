import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { BarChart3, Clock } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import styles from './StatisticsTab.module.css';

export interface StatisticsTabProps {
  conversation: ChatConversation;
}

export const StatisticsTab: React.FC<StatisticsTabProps> = ({ conversation }) => {
  return (
    <Card className={styles.card}>
      <CardHeader className={styles.header}>
        <CardTitle className={styles.title}>
          <div className={styles.titleIcon}>
            <BarChart3 className="h-4 w-4 text-green-600 dark:text-green-400" />
          </div>
          Estatísticas do Lead
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.content}>
        <div className={styles.metricsGrid}>
          <div className={`${styles.metricCard} ${styles.metricCardBlue}`}>
            <div className={`${styles.metricValue} ${styles.metricValueBlue}`}>0</div>
            <div className={`${styles.metricLabel} ${styles.metricLabelBlue}`}>Mensagens</div>
          </div>
          <div className={`${styles.metricCard} ${styles.metricCardGreen}`}>
            <div className={`${styles.metricValue} ${styles.metricValueGreen}`}>0</div>
            <div className={`${styles.metricLabel} ${styles.metricLabelGreen}`}>Dias Ativo</div>
          </div>
        </div>
        
        <div className={styles.activitySection}>
          <h4 className={styles.activityTitle}>
            <Clock className={styles.activityTitleIcon} />
            Atividade Recente
          </h4>
          <div className={styles.activityList}>
            <div className={styles.activityItem}>
              <div className={`${styles.activityDot} ${styles.activityDotBlue}`}></div>
              <span className={styles.activityText}>
                Conversa criada em {formatDate(conversation.conv_created_at)}
              </span>
            </div>
            <div className={styles.activityItem}>
              <div className={`${styles.activityDot} ${styles.activityDotGreen}`}></div>
              <span className={styles.activityText}>
                Última atualização em {formatDate(conversation.conv_updated_at)}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};


