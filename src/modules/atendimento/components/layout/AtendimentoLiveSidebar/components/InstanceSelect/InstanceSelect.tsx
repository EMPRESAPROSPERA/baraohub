import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import styles from './InstanceSelect.module.css';

export interface InstanceSelectProps {
  value: string;
  onChange: (value: string) => void;
  instances: string[];
  currentInstance: string;
}

export const InstanceSelect: React.FC<InstanceSelectProps> = ({
  value,
  onChange,
  instances,
  currentInstance,
}) => {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={styles.trigger}>
        <SelectValue placeholder="📱 Filtrar por instância..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">
          <div className={styles.itemContainer}>
            <span className={styles.itemIcon}>📱</span>
            <span className={styles.itemName}>Todas as instâncias</span>
          </div>
        </SelectItem>
        {instances.map((instanceName) => (
          <SelectItem key={instanceName} value={instanceName}>
            <div className={styles.itemContainer}>
              <span className={styles.itemIcon}>📱</span>
              <span className={styles.itemName}>{instanceName}</span>
              {instanceName === currentInstance && (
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

