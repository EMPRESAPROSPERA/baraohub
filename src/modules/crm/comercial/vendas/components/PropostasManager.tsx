import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Eye, User, Calendar } from 'lucide-react';
import { usePropostasCliente, PropostaCliente } from '@/modules/crm/comercial/crm/hooks/usePropostaCliente';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const PropostasManager = () => {
  const { data: companyScope } = useCompanyScope();
  const { data: propostas, isLoading } = usePropostasCliente(companyScope?.companyId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Carregando propostas...</p>
      </div>
    );
  }

  if (!propostas || propostas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-2">Nenhuma proposta encontrada</h3>
          <p className="text-muted-foreground">
            As propostas criadas aparecerão aqui automaticamente
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Propostas de Cliente</h2>
          <p className="text-muted-foreground">
            {propostas.length} proposta{propostas.length !== 1 ? 's' : ''} encontrada{propostas.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {propostas.map((proposta: PropostaCliente) => (
          <Card key={proposta.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-500" />
                  <Badge variant="default">
                    {proposta.status || 'Novo'}
                  </Badge>
                </div>
                <Button size="sm" variant="ghost">
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
              
              <CardTitle className="text-lg">
                {proposta.nome || proposta.razao_social || 'Cliente'}
              </CardTitle>
              
              {proposta.cpf && (
                <CardDescription>CPF: {proposta.cpf}</CardDescription>
              )}
              
              {proposta.cnpj && (
                <CardDescription>CNPJ: {proposta.cnpj}</CardDescription>
              )}
            </CardHeader>

            <CardContent className="space-y-3">
              {proposta.telefone && (
                <div className="text-sm text-muted-foreground">
                  <strong>Telefone:</strong> {proposta.telefone}
                </div>
              )}
              
              {proposta.email && (
                <div className="text-sm text-muted-foreground">
                  <strong>Email:</strong> {proposta.email}
                </div>
              )}
              
              {proposta.created_at && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {format(new Date(proposta.created_at), "dd/MM/yyyy 'às' HH:mm", {
                      locale: ptBR
                    })}
                  </span>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button size="sm" variant="outline" className="flex-1">
                  Ver Detalhes
                </Button>
                <Button size="sm" className="flex-1">
                  Converter em Negócio
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
