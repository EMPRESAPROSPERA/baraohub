
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { DollarSign, Mail, Phone, TrendingUp, Users } from 'lucide-react';
import { useReferrals, useUpdateReferralStatus } from '@/modules/comercial/indicacoes/_base/hooks/useReferrals';
import { formatCurrency } from '../../utils/formatters';

const statusLabels = {
  pending: 'Pendente',
  contacted: 'Contatado',
  qualified: 'Qualificado',
  converted: 'Convertido',
  rejected: 'Rejeitado',
};

const statusColors = {
  pending: 'bg-yellow-500',
  contacted: 'bg-blue-500',
  qualified: 'bg-purple-500',
  converted: 'bg-green-500',
  rejected: 'bg-red-500',
};

const sourceLabels = {
  client: 'Cliente',
  partner: 'Parceiro',
  employee: 'Funcionário',
  campaign: 'Campanha',
};

export const ReferralTable = () => {
  const { data: referrals, isLoading } = useReferrals();
  const updateStatus = useUpdateReferralStatus();

  const handleStatusUpdate = (id: string, status: unknown) => {
    const conversionDate = status === 'converted' ? new Date().toISOString().split('T')[0] : undefined;
    updateStatus.mutate({ id, status, conversionDate });
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Carregando indicações...</div>;
  }

  const totalValue = referrals?.reduce((sum, ref) => sum + ref.estimated_value, 0) || 0;
  const convertedCount = referrals?.filter(ref => ref.status === 'converted').length || 0;
  const conversionRate = referrals?.length ? (convertedCount / referrals.length) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Total</p>
                <p className="text-2xl font-bold">{referrals?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Convertidos</p>
                <p className="text-2xl font-bold">{convertedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Valor Total</p>
                <p className="text-2xl font-bold">{formatCurrency(totalValue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Taxa Conversão</p>
                <p className="text-2xl font-bold">{conversionRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabela */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Indicações
            </CardTitle>
            <Button>Nova Indicação</Button>
          </div>
        </CardHeader>
        <CardContent>
          {referrals?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Indicador</TableHead>
                  <TableHead>Indicado</TableHead>
                  <TableHead>Fonte</TableHead>
                  <TableHead>Valor Est.</TableHead>
                  <TableHead>Comissão</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map((referral) => (
                  <TableRow key={referral.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{referral.referrer_name}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground dark:text-muted-foreground/70">
                          {referral.referrer_phone && (
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {referral.referrer_phone}
                            </div>
                          )}
                          {referral.referrer_email && (
                            <div className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {referral.referrer_email}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{referral.referred_name}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground dark:text-muted-foreground/70">
                          {referral.referred_phone && (
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {referral.referred_phone}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {sourceLabels[referral.referral_source]}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatCurrency(referral.estimated_value)}</TableCell>
                    <TableCell>{referral.commission_percentage}%</TableCell>
                    <TableCell>
                      <Badge className={`${statusColors[referral.status]} text-white`}>
                        {statusLabels[referral.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {referral.status === 'pending' && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleStatusUpdate(referral.id, 'contacted')}
                          >
                            Contatar
                          </Button>
                        )}
                        {referral.status === 'contacted' && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleStatusUpdate(referral.id, 'qualified')}
                          >
                            Qualificar
                          </Button>
                        )}
                        {referral.status === 'qualified' && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleStatusUpdate(referral.id, 'converted')}
                          >
                            Converter
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-muted-foreground dark:text-muted-foreground/70">Nenhuma indicação encontrada</p>
              <Button className="mt-4">Criar Primeira Indicação</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
