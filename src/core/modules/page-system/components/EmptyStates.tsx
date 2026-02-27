import React from 'react';
import { 
  Calendar, 
  Database, 
  FileText, 
  Filter, 
  Inbox, 
  MessageSquare,
  Plus,
  Search,
  ShoppingCart,
  Target,
  TrendingUp,
  Users
} from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import type { EmptyStateProps } from '../types';

// Re-export do tipo para componentes externos
export type { EmptyStateProps };

const emptyConfigs = {
  nodata: {
    icon: Database,
    title: 'Nenhum dado encontrado',
    message: 'N�o h� informa��es dispon�veis no momento.',
    actionLabel: 'Recarregar',
    color: 'text-gray-400'
  },
  search: {
    icon: Search,
    title: 'Nenhum resultado encontrado',
    message: 'Tente ajustar os termos de busca ou filtros.',
    actionLabel: 'Limpar busca',
    color: 'text-blue-400'
  },
  filter: {
    icon: Filter,
    title: 'Nenhum item corresponde aos filtros',
    message: 'Ajuste os filtros para ver mais resultados.',
    actionLabel: 'Limpar filtros',
    color: 'text-purple-400'
  },
  create: {
    icon: Plus,
    title: 'Comece criando o primeiro item',
    message: 'Parece que voc� ainda n�o tem nenhum item aqui.',
    actionLabel: 'Criar primeiro item',
    color: 'text-green-400'
  },
  inbox: {
    icon: Inbox,
    title: 'Caixa de entrada vazia',
    message: 'Voc� est� em dia! Nenhuma nova mensagem.',
    actionLabel: 'Atualizar',
    color: 'text-indigo-400'
  },
  cart: {
    icon: ShoppingCart,
    title: 'Carrinho vazio',
    message: 'Adicione alguns itens ao seu carrinho.',
    actionLabel: 'Continuar comprando',
    color: 'text-orange-400'
  },
  messages: {
    icon: MessageSquare,
    title: 'Nenhuma conversa',
    message: 'Comece uma nova conversa ou aguarde novas mensagens.',
    actionLabel: 'Nova conversa',
    color: 'text-green-400'
  },
  events: {
    icon: Calendar,
    title: 'Nenhum evento agendado',
    message: 'Sua agenda est� livre neste per�odo.',
    actionLabel: 'Agendar evento',
    color: 'text-blue-400'
  },
  leads: {
    icon: Target,
    title: 'Nenhum lead encontrado',
    message: 'Comece capturando seus primeiros leads.',
    actionLabel: 'Importar leads',
    color: 'text-teal-400'
  },
  metrics: {
    icon: TrendingUp,
    title: 'Dados insuficientes',
    message: 'Aguarde mais dados para gerar m�tricas.',
    actionLabel: 'Ver configura��es',
    color: 'text-yellow-400'
  }
};

const sizeClasses = {
  sm: {
    container: 'min-h-[200px]',
    icon: 'h-12 w-12',
    title: 'text-lg',
    message: 'text-sm'
  },
  md: {
    container: 'min-h-[300px]',
    icon: 'h-16 w-16',
    title: 'text-xl',
    message: 'text-base'
  },
  lg: {
    container: 'min-h-[400px]',
    icon: 'h-20 w-20',
    title: 'text-2xl',
    message: 'text-lg'
  }
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  variant = 'nodata',
  title,
  message,
  actionLabel,
  onAction,
  showAction = true,
  className = '',
  size = 'md'
}) => {
  const config = emptyConfigs[variant];
  const sizeConfig = sizeClasses[size];
  const Icon = config.icon;

  const displayTitle = title || config.title;
  const displayMessage = message || config.message;
  const displayActionLabel = actionLabel || config.actionLabel;

  return (
    <div className={`flex items-center justify-center ${sizeConfig.container} ${className}`}>
      <div className="text-center max-w-md">
        <div className="flex justify-center mb-4">
          <Icon className={`${sizeConfig.icon} ${config.color}`} />
        </div>
        
        <h3 className={`font-semibold text-foreground dark:text-foreground dark:text-white mb-2 ${sizeConfig.title}`}>
          {displayTitle}
        </h3>
        
        <p className={`text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mb-6 ${sizeConfig.message}`}>
          {displayMessage}
        </p>

        {showAction && onAction && (
          <Button onClick={onAction} variant="outline">
            {displayActionLabel}
          </Button>
        )}
      </div>
    </div>
  );
};

// Componente espec�fico para listas vazias com card
export const EmptyList: React.FC<EmptyStateProps> = (props) => (
  <Card className="w-full">
    <CardContent className="p-0">
      <EmptyState {...props} />
    </CardContent>
  </Card>
);

// Hook para facilitar o uso
export const useEmptyState = (variant: EmptyStateProps['variant'] = 'nodata') => {
  return (props?: Partial<EmptyStateProps>) => (
    <EmptyState variant={variant} {...props} />
  );
};

export default EmptyState;
