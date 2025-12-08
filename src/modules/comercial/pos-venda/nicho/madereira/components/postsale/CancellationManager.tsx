
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { FileText, DollarSign, Calendar, User } from 'lucide-react';
import { useCancellationRequests } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSale';
import { formatCurrency } from '../../utils/formatters';
import { CancellationRequestModal } from './CancellationRequestModal';
import { CancellationDetailModal } from './CancellationDetailModal';
import { ProcessCancellationModal } from './ProcessCancellationModal';
import type { CancellationRequest } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSale';

const statusLabels = {
  pending: 'Pendente',
  reviewing: 'Em Análise',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
  completed: 'Concluído',
};

const statusColors = {
  pending: 'bg-yellow-500',
  reviewing: 'bg-blue-500',
  approved: 'bg-green-500',
  rejected: 'bg-red-500',
  completed: 'bg-gray-500',
};

export const CancellationManager = () => {
  const { data: requests, isLoading } = useCancellationRequests();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CancellationRequest | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);

  const handleViewRequest = (request: CancellationRequest) => {
    setSelectedRequest(request);
    setIsDetailModalOpen(true);
  };

  const handleProcessRequest = (request: CancellationRequest) => {
    setSelectedRequest(request);
    setIsProcessModalOpen(true);
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Carregando solicitações...</div>;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Solicitações de Cancelamento
            </CardTitle>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              Nova Solicitação
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {requests?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Contrato</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                        {request.client_name}
                      </div>
                    </TableCell>
                    <TableCell>{request.contract_number || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                        {new Date(request.request_date).toLocaleDateString('pt-BR')}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs truncate" title={request.reason}>
                      {request.reason}
                    </TableCell>
                    <TableCell>
                      {request.refund_amount > 0 ? (
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                          {formatCurrency(request.refund_amount)}
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        className={`${statusColors[request.status]} text-white`}
                      >
                        {statusLabels[request.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleViewRequest(request)}
                        >
                          Ver
                        </Button>
                        {request.status === 'pending' && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleProcessRequest(request)}
                          >
                            Processar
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
              <p className="text-muted-foreground dark:text-muted-foreground/70 mb-4">Nenhuma solicitação de cancelamento encontrada</p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                Criar Primeira Solicitação
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <CancellationRequestModal 
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />

      <CancellationDetailModal
        open={isDetailModalOpen}
        onOpenChange={setIsDetailModalOpen}
        request={selectedRequest}
      />

      <ProcessCancellationModal
        open={isProcessModalOpen}
        onOpenChange={setIsProcessModalOpen}
        request={selectedRequest}
      />
    </>
  );
};
