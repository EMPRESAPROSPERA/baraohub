/**
 * Tabela de Indicações - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { DollarSign, Mail, Phone, TrendingUp, Users } from 'lucide-react';
import { useReferrals, useUpdateReferralStatus } from '../../hooks/useReferrals';
import { formatCurrency } from '../../utils/formatters';

const statusLabels = {
  pending: 'Pendente',
  contacted: 'Contatado',
  qualified: 'Qualificado',
  converted: 'Convertido',
  rejected: 'Rejeitado',
};

const statusColors = {
  pending: 'bg-[--color-warning]',
  contacted: 'bg-[--color-primary]',
  qualified: 'bg-[--color-primary]/70',
  converted: 'bg-[--color-success]',
  rejected: 'bg-[--color-destructive]',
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
    return <div className="flex justify-center p-8 text-[--color-muted-foreground]">Carregando indicações...</div>;
  }

  const totalValue = referrals?.reduce((sum, ref) => sum + (ref.estimated_value || 0), 0) || 0;
  const convertedCount = referrals?.filter(ref => ref.status === 'converted').length || 0;
  const conversionRate = referrals?.length ? (convertedCount / referrals.length) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-[--color-card] border-[--color-border]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[--color-primary]" />
              <div>
                <p className="text-sm text-[--color-muted-foreground]">Total</p>
                <p className="text-2xl font-bold text-[--color-foreground]">{referrals?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[--color-success]" />
              <div>
                <p className="text-sm text-[--color-muted-foreground]">Convertidos</p>
                <p className="text-2xl font-bold text-[--color-foreground]">{convertedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-[--color-success]" />
              <div>
                <p className="text-sm text-[--color-muted-foreground]">Valor Total</p>
                <p className="text-2xl font-bold text-[--color-foreground]">{formatCurrency(totalValue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[--color-primary]" />
              <div>
                <p className="text-sm text-[--color-muted-foreground]">Taxa Conversão</p>
                <p className="text-2xl font-bold text-[--color-foreground]">{conversionRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabela */}
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[--color-muted]/50">
                <TableHead className="text-[--color-foreground]">Indicador</TableHead>
                <TableHead className="text-[--color-foreground]">Indicado</TableHead>
                <TableHead className="text-[--color-foreground]">Fonte</TableHead>
                <TableHead className="text-[--color-foreground]">Status</TableHead>
                <TableHead className="text-[--color-foreground]">Valor Estimado</TableHead>
                <TableHead className="text-[--color-foreground]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {referrals?.map((referral) => (
                <TableRow key={referral.id} className="border-[--color-border]">
                  <TableCell className="text-[--color-foreground]">
                    <div>
                      <p className="font-medium">{referral.referrer_name}</p>
                      {referral.referrer_email && (
                        <p className="text-sm text-[--color-muted-foreground] flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {referral.referrer_email}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-[--color-foreground]">
                    <div>
                      <p className="font-medium">{referral.referred_name}</p>
                      {referral.referred_phone && (
                        <p className="text-sm text-[--color-muted-foreground] flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {referral.referred_phone}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-[--color-foreground]">
                    <Badge variant="outline" className="bg-[--color-muted]">
                      {sourceLabels[referral.referral_source] || referral.referral_source}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[referral.status]}>
                      {statusLabels[referral.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[--color-foreground]">
                    {formatCurrency(referral.estimated_value)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {referral.status !== 'converted' && referral.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusUpdate(referral.id, 'converted')}
                          className="bg-[--color-success]/10 border-[--color-success] text-[--color-success] hover:bg-[--color-success]/20"
                        >
                          Marcar como Convertido
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {(!referrals || referrals.length === 0) && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-[--color-muted-foreground]">
                    Nenhuma indicação encontrada
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

