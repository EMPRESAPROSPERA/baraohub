import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Building, Calendar, Eye, Mail, Phone, User } from 'lucide-react';
import { usePropostaCliente } from '@/modules/comercial/crm/nicho/madereira/hooks/usePropostaCliente';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export const PropostasManager = () => {
  const { data: companyScopeData } = useCompanyScope();
  const isMoveis = companyScopeData?.companyCode?.toUpperCase() === 'MOVEIS';

  // P0 GO-LIVE MOVEIS — depende da tabela CONGELADA `dados_proposta_cliente` e do CRM interno.
  // Para o Barão dos Móveis, este painel fica oculto até que o fluxo seja substituído pela fonte oficial.
  if (isMoveis) {
    return null;
  }

  const { data: propostas, isLoading } = usePropostaCliente();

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
        {propostas.map((proposta) => (
          <Card key={proposta.id} className="mp-glass-card hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {proposta.tipo_pessoa === 'fisica' ? (
                    <User className="h-5 w-5 text-primary" />
                  ) : (
                    <Building className="h-5 w-5 text-purple-500" />
                  )}
                  <Badge variant={proposta.tipo_pessoa === 'fisica' ? 'default' : 'secondary'}>
                    {proposta.tipo_pessoa === 'fisica' ? 'Pessoa Física' : 'Pessoa Jurídica'}
                  </Badge>
                </div>
                <Button size="sm" variant="ghost">
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
              
              <CardTitle className="text-lg">
                {proposta.tipo_pessoa === 'fisica' ? proposta.nome : proposta.razao_social}
              </CardTitle>
              
              {proposta.tipo_pessoa === 'fisica' && proposta.cpf && (
                <CardDescription>CPF: {proposta.cpf}</CardDescription>
              )}
              
              {proposta.tipo_pessoa === 'juridica' && proposta.cnpj && (
                <CardDescription>CNPJ: {proposta.cnpj}</CardDescription>
              )}
            </CardHeader>

            <CardContent className="space-y-3">
              {/* Informações de Contato */}
              <div className="space-y-2">
                {(proposta.cel || proposta.telefone_comercial) && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>{proposta.cel || proposta.telefone_comercial}</span>
                  </div>
                )}
                
                {(proposta.email || proposta.email_empresa) && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{proposta.email || proposta.email_empresa}</span>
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
              </div>

              {/* Endereço */}
              {proposta.cidade && (
                <div className="text-sm text-muted-foreground">
                  <strong>Cidade:</strong> {proposta.cidade}
                </div>
              )}

              {/* Informações específicas */}
              {proposta.tipo_pessoa === 'fisica' && proposta.profissao && (
                <div className="text-sm text-muted-foreground">
                  <strong>Profissão:</strong> {proposta.profissao}
                </div>
              )}

              {proposta.tipo_pessoa === 'juridica' && proposta.ramo_atividade && (
                <div className="text-sm text-muted-foreground">
                  <strong>Ramo:</strong> {proposta.ramo_atividade}
                </div>
              )}

              {/* Dados bancários */}
              {proposta.banco && (
                <div className="text-sm text-muted-foreground">
                  <strong>Banco:</strong> {proposta.banco}
                </div>
              )}

              {/* Nome do consultor */}
              {proposta.ultima_saida_consultor && (
                <div className="text-sm text-muted-foreground">
                  <strong>Consultor:</strong> {proposta.ultima_saida_consultor}
                </div>
              )}

              {/* Sócios para PJ */}
              {proposta.tipo_pessoa === 'juridica' && proposta.socios && Array.isArray(proposta.socios) && proposta.socios.length > 0 && (
                <div className="text-sm text-muted-foreground">
                  <strong>Sócios:</strong> {proposta.socios.length} cadastrado{proposta.socios.length !== 1 ? 's' : ''}
                </div>
              )}

              {/* Ações */}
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