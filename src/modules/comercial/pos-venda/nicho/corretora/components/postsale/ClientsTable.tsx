/**
 * Tabela de Clientes Pós-venda - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/core/ui/library/table';
import { Badge } from '@/core/ui/library/badge';
import { PostSaleClient } from '../../hooks/usePostSaleClients';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface ClientsTableProps {
  clients: PostSaleClient[];
  isLoading?: boolean;
}

export const ClientsTable: React.FC<ClientsTableProps> = ({
  clients,
  isLoading,
}) => {
  const getSituacaoColor = (situacao?: string) => {
    if (!situacao) return 'bg-[--color-muted] text-[--color-muted-foreground]';
    
    const lower = situacao.toLowerCase();
    if (lower.includes('ativo') || lower.includes('normal')) return 'bg-[--color-success]/20 text-[--color-success]';
    if (lower.includes('atraso') || lower.includes('risco')) return 'bg-[--color-warning]/20 text-[--color-warning]';
    if (lower.includes('perdido') || lower.includes('cancelado')) return 'bg-[--color-destructive]/20 text-[--color-destructive]';
    return 'bg-[--color-primary]/20 text-[--color-primary]';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse">
          <div className="h-10 bg-[--color-muted] rounded mb-4"></div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-[--color-muted] rounded mb-2"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-[--color-border]">
      <Table>
        <TableHeader>
          <TableRow className="bg-[--color-muted]/50">
            <TableHead className="text-[--color-foreground]">Cliente</TableHead>
            <TableHead className="text-[--color-foreground]">Produto</TableHead>
            <TableHead className="text-[--color-foreground]">Situação</TableHead>
            <TableHead className="text-[--color-foreground]">Crédito</TableHead>
            <TableHead className="text-[--color-foreground]">Parcelas Atraso</TableHead>
            <TableHead className="text-[--color-foreground]">Data Venda</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-[--color-muted-foreground]">
                Nenhum cliente encontrado
              </TableCell>
            </TableRow>
          ) : (
            clients.map((client) => (
              <TableRow key={client.id} className="hover:bg-[--color-muted]/30">
                <TableCell className="font-medium text-[--color-foreground]">
                  {client.pessoa}
                </TableCell>
                <TableCell className="text-[--color-muted-foreground]">
                  {client.produto}
                </TableCell>
                <TableCell>
                  {client.situacao_atual && (
                    <Badge className={getSituacaoColor(client.situacao_atual)} variant="secondary">
                      {client.situacao_atual}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-[--color-foreground]">
                  {client.credito ? formatCurrency(client.credito) : '-'}
                </TableCell>
                <TableCell className="text-[--color-foreground]">
                  {client.parcelas_atraso || 0}
                </TableCell>
                <TableCell className="text-[--color-muted-foreground]">
                  {client.data_venda ? formatDate(client.data_venda) : '-'}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

