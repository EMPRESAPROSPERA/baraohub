import React from 'react';
import { Users, User } from 'lucide-react';
import { Badge } from "@/core/ui/library/badge";
import styles from './ConversationTypeIndicator.module.css';

interface ConversationTypeIndicatorProps {
  conversationType: 'individual' | 'group';
  clientName: string;
  className?: string;
}

export const ConversationTypeIndicator = ({ 
  conversationType, 
  clientName, 
  className = "" 
}: ConversationTypeIndicatorProps) => {
  const isGroup = conversationType === 'group';

  return (
    <div className={`${styles.container} ${className}`}>
      {isGroup ? (
        <>
          <Users className={`${styles.icon} ${styles.iconGroup}`} />
          <span className={styles.name}>{clientName}</span>
          <Badge variant="outline" className={styles.badge}>
            Grupo
          </Badge>
        </>
      ) : (
        <>
          <User className={`${styles.icon} ${styles.iconIndividual}`} />
          <span className={styles.name}>{clientName}</span>
          <Badge variant="outline" className={styles.badge}>
            Individual
          </Badge>
        </>
      )}
    </div>
  );
};