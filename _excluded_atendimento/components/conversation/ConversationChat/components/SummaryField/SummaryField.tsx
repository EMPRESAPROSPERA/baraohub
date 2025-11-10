import React from 'react';
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Button } from "@/core/ui/library/button";
import { MessageCircle } from 'lucide-react';
import styles from './SummaryField.module.css';

export interface SummaryFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  isSaving: boolean;
}

export const SummaryField: React.FC<SummaryFieldProps> = ({
  value,
  onChange,
  onSave,
  isSaving,
}) => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.header}>
          <Label htmlFor="conversationSummary" className={styles.label}>
            <MessageCircle className={styles.icon} />
            Contexto da Conversa
          </Label>
          <Button
            onClick={onSave}
            size="sm"
            variant="outline"
            disabled={isSaving}
            className={styles.saveButton}
          >
            {isSaving ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
        <Textarea
          id="conversationSummary"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Resumo das principais informações e contexto desta conversa..."
          rows={3}
          className={styles.textarea}
        />
      </div>
    </div>
  );
};

