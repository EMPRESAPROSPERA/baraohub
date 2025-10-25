// @ts-nocheck
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { useImportedLeads } from '../hooks/useImportedLeads';
import { useLeadAssignment } from '../hooks/useLeadAssignment';
import { Button } from '@/core/ui/library/button';
import { UserCheck, Phone, MapPin, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import styles from './AvailableLeadsPanel.module.css';

export const AvailableLeadsPanel: React.FC = () => {
  const { data: leads, isLoading } = useImportedLeads();
  const { assignLeadToSelf, isAssigning } = useLeadAssignment();

  // Filtrar apenas leads disponíveis (não atribuídos)
  const availableLeads = leads?.filter(lead => 
    lead.conv_status === 'aberto' && !lead.conv_assigned_to
  ) || [];

  const handleAssignLead = async (leadId: string) => {
    try {
      await assignLeadToSelf(leadId);
    } catch (error) {
      console.error('Erro ao assumir lead:', error);
    }
  };

  if (isLoading) {
    return (
      <Card className={styles.card}>
        <CardHeader>
          <CardTitle className={styles.header}>
            <Phone className={styles.icon} />
            Leads Disponíveis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={styles.loadingContainer}>
            Carregando leads...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={styles.card}>
      <CardHeader>
        <CardTitle className={styles.header}>
          <Phone className={styles.icon} />
          Leads Disponíveis
          <Badge variant="secondary" className={styles.countBadge}>{availableLeads.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.content}>
        {availableLeads.length === 0 ? (
          <div className={styles.emptyState}>
            Nenhum lead disponível no momento
          </div>
        ) : (
          availableLeads.slice(0, 10).map((lead) => (
            <div key={lead.id} className={styles.leadCard}>
              <div className={styles.leadHeader}>
                <div className={styles.leadInfo}>
                  <h4 className={styles.leadName}>{lead.nome}</h4>
                  <div className={styles.leadDetail}>
                    <Phone className={styles.leadDetailIcon} />
                    {lead.telefone}
                  </div>
                  {lead.estado && lead.cidade && (
                    <div className={styles.leadDetail}>
                      <MapPin className={styles.leadDetailIcon} />
                      {lead.cidade}, {lead.estado}
                    </div>
                  )}
                  {lead.produto && (
                    <div className={styles.leadDetail}>
                      Produto: {lead.produto}
                    </div>
                  )}
                </div>
                <Button
                  size="sm"
                  onClick={() => handleAssignLead(lead.id)}
                  disabled={isAssigning}
                  className={styles.assignButton}
                >
                  <UserCheck className="h-4 w-4 mr-1" />
                  Assumir
                </Button>
              </div>
              
              <div className={styles.timeInfo}>
                <Clock className={styles.timeIcon} />
                {formatDistanceToNow(new Date(lead.conv_created_at), {
                  addSuffix: true,
                  locale: ptBR
                })}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

