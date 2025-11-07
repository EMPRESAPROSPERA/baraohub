import React from 'react';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  Icon: React.ComponentType<{ className?: string }>;
  message: string;
  subMessage: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ Icon, message, subMessage }) => {
  return (
    <div className={styles.container}>
      <Icon className={styles.icon} />
      <p className={styles.msg_content}>{message}</p>
      <p className={styles.subMessage}>{subMessage}</p>
    </div>
  );
};

