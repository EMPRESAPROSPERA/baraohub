import React from 'react';
import { MessageCircle } from 'lucide-react';
import styles from './EmptyState.module.css';

export const EmptyState: React.FC = () => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <MessageCircle className={styles.icon} />
        <p className={styles.title}>Selecione uma conversa para começar</p>
        <p className={styles.subtitle}>Mensagens em tempo real do WhatsApp</p>
      </div>
    </div>
  );
};

