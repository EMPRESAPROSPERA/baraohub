import React from 'react';
import { Avatar, AvatarFallback } from "@/core/ui/library/avatar";
import { Phone } from 'lucide-react';
import { getDisplayName } from '../../utils/formatters';
import styles from './LeadHeader.module.css';

export interface LeadHeaderProps {
  clientName?: string;
  theme?: 'light' | 'dark';
}

const getInitials = (name: string): string => {
  // Remove números e caracteres especiais
  const cleaned = name.replace(/[0-9()+-\s]/g, '');
  
  // Se não sobrou nada (era só número), retorna vazio
  if (!cleaned) return '';
  
  const words = name.trim().split(/\s+/);
  
  if (words.length === 1) {
    // Se só tem uma palavra, pega as 2 primeiras letras
    return words[0].slice(0, 2).toUpperCase();
  }
  
  // Se tem mais de uma palavra, pega a primeira letra de cada uma (máximo 2)
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

const isPhoneNumber = (str?: string): boolean => {
  if (!str) return false;
  const onlyDigits = str.replace(/\D/g, '');
  return onlyDigits.length >= 10 && onlyDigits === str;
};

export const LeadHeader: React.FC<LeadHeaderProps> = ({ 
  clientName,
  theme = 'light' 
}) => {
  const displayName = getDisplayName(clientName || '', clientName);
  const isPhone = isPhoneNumber(clientName);
  const initials = isPhone ? '' : getInitials(clientName || '');

  return (
    <div className={styles.container} data-theme={theme}>
      <Avatar className={styles.avatar}>
        <AvatarFallback className={styles.avatarFallback}>
          {isPhone ? (
            <Phone className={`h-5 w-5 ${styles.avatarIcon}`} />
          ) : (
            initials || 'U'
          )}
        </AvatarFallback>
      </Avatar>
      <div className={styles.nameContainer}>
        <h2 className={styles.name} data-theme={theme}>
          {displayName}
        </h2>
      </div>
      <div className={styles.actions} />
    </div>
  );
};

