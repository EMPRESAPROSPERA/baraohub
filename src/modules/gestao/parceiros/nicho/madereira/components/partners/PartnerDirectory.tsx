
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Avatar, AvatarFallback } from "@/core/ui/library/avatar";
import { Building2, Calendar, Mail, Percent, Phone, Plus } from 'lucide-react';
import { usePartners } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartners';

const typeLabels = {
  commercial: 'Comercial',
  technical: 'Técnico',
  strategic: 'Estratégico',
  supplier: 'Fornecedor',
};

const typeColors = {
  commercial: 'mp-bg-primary',
  technical: 'mp-bg-success',
  strategic: 'mp-bg-secondary',
  supplier: 'mp-bg-warning',
};

const statusLabels = {
  active: 'Ativo',
  inactive: 'Inativo',
  pending: 'Pendente',
  suspended: 'Suspenso',
};

const statusColors = {
  active: 'mp-bg-success',
  inactive: 'mp-bg-muted',
  pending: 'mp-bg-warning',
  suspended: 'mp-bg-destructive',
};

export const PartnerDirectory = () => {
  const { data: partners, isLoading } = usePartners();

  if (isLoading) {
    return <div className="flex justify-center p-8">Carregando parceiros...</div>;
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold mp-text-gradient">Diretório de Parceiros</h2>
        <Button className="mp-gradient-button">
          <Plus className="h-4 w-4 mr-2" />
          Novo Parceiro
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {partners?.map((partner) => (
          <Card key={partner.id} className="relative">
            <div className={`absolute top-0 left-0 right-0 h-1 ${typeColors[partner.partnership_type]} rounded-t`} />
            
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{getInitials(partner.name)}</AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{partner.name}</h3>
                  {partner.company_name && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground dark:text-muted-foreground/70">
                      <Building2 className="h-3 w-3" />
                      <span className="truncate">{partner.company_name}</span>
                    </div>
                  )}
                </div>

                <Badge className={`${statusColors[partner.status]} text-white`}>
                  {statusLabels[partner.status]}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                {partner.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                    <span>{partner.phone}</span>
                  </div>
                )}
                
                {partner.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                    <span className="truncate">{partner.email}</span>
                  </div>
                )}

                {partner.commission_rate > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <Percent className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                    <span>Comissão: {partner.commission_rate}%</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <Badge variant="outline">
                  {typeLabels[partner.partnership_type]}
                </Badge>

                {partner.contract_start_date && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground dark:text-muted-foreground/70">
                    <Calendar className="h-3 w-3" />
                    <span>
                      Desde {new Date(partner.contract_start_date).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>

              {partner.notes && (
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 line-clamp-2">
                  {partner.notes}
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <Button size="sm" variant="outline" className="flex-1">
                  Ver Detalhes
                </Button>
                <Button size="sm" variant="outline">
                  Contatar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!partners?.length && (
        <Card>
          <CardContent className="text-center py-12">
            <Building2 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum parceiro cadastrado</h3>
            <p className="text-muted-foreground dark:text-muted-foreground/70 mb-4">
              Adicione parceiros para expandir sua rede de negócios
            </p>
            <Button>Adicionar Primeiro Parceiro</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
