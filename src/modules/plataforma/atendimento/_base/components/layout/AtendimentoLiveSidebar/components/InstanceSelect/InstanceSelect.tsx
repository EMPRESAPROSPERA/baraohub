import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import type { InstanceInfo } from '../../hooks/useConversationData';
import styles from './InstanceSelect.module.css';

export interface InstanceSelectProps {
  value: string; // ID da instância selecionada
  onChange: (value: string) => void; // Recebe ID
  instances: InstanceInfo[];
  currentInstance: string; // Nome da instância atual (para mostrar badge "Ativa")
}

export const InstanceSelect: React.FC<InstanceSelectProps> = ({
  value,
  onChange,
  instances,
  currentInstance,
}) => {
  // Encontrar a instância selecionada para mostrar o nome
  const selectedInstance = instances.find(inst => inst.id === value);
  const displayValue = selectedInstance?.name || (value === 'all' ? 'Todas as instâncias' : value);
  
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={styles.trigger}>
        <SelectValue placeholder="📱 Filtrar por instância...">
          {value === 'all' ? '📱 Todas as instâncias' : `📱 ${displayValue}`}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">
          <div className={styles.itemContainer}>
            <span className={styles.itemIcon}>📱</span>
            <span className={styles.itemName}>Todas as instâncias</span>
          </div>
        </SelectItem>
        {instances.map((instance) => (
          <SelectItem key={instance.id} value={instance.id}>
            <div className={styles.itemContainer}>
              <span className={styles.itemIcon}>📱</span>
              <span className={styles.itemName}>{instance.name}</span>
              {instance.name === currentInstance && (
                <Badge className={styles.badgeActive} variant="outline">
                  Ativa
                </Badge>
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

