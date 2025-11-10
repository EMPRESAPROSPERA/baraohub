import React from 'react';
import { Button } from "@/core/ui/library/button";
import styles from './ActionButtons.module.css';

export interface ActionButtonsProps {
  conversationNumber: string;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({ conversationNumber }) => {
  return (
    <div className={styles.container}>
      <div className={styles.actionsRow}>
        <div className={styles.buttonsGroup}>
          <Button variant="outline" size="sm">
            Fechar conversa
          </Button>
          <Button variant="outline" size="sm">
            Colocar em espera
          </Button>
        </div>
        <div className={styles.conversationNumber}>
          Conversa Nº A{conversationNumber}
        </div>
      </div>

      {/* Banner de tarefas */}
      <div className={styles.tasksBanner}>
        <div className={styles.tasksBannerContent}>
          <div className={styles.tasksDot}></div>
          <span className={styles.tasksText}>
            Nenhuma tarefa planejada, comece adicionando uma
          </span>
        </div>
      </div>
    </div>
  );
};

