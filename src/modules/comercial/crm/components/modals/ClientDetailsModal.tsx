import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { User, Building2, Mail, Phone, Calendar, DollarSign } from 'lucide-react';
import { Negocio } from '../../types';

interface ClientDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientData: Negocio | null;
}

export const ClientDetailsModal = ({
  open,
  onOpenChange,
  clientData
}: ClientDetailsModalProps) => {
  if (!clientData) return null;

  const company = clientData.companies;
  const isCompany = company?.type === 'corporate';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isCompany ? <Building2 className="h-5 w-5" /> : <User className="h-5 w-5" />}
            Detalhes do Cliente - {clientData.title}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Informações Básicas */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="font-medium">Nome/Razão Social:</span>
                <span>{company?.name || clientData.title}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="font-medium">Tipo:</span>
                <Badge variant={isCompany ? "default" : "secondary"}>
                  {isCompany ? "Pessoa Jurídica" : "Pessoa Física"}
                </Badge>
              </div>
              
              {company?.document && (
                <div className="flex justify-between">
                  <span className="font-medium">{isCompany ? "CNPJ:" : "CPF:"}</span>
                  <span className="font-mono">{company.document}</span>
                </div>
              )}
              
              <div className="flex justify-between">
                <span className="font-medium">Status:</span>
                <Badge variant="outline">{company?.status || 'Prospect'}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Informações de Contato */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contato</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company?.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                  <span>{company.email}</span>
                </div>
              )}
              
              {company?.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                  <span>{company.phone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Informações do Negócio */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Negócio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="font-medium">Stage:</span>
                <Badge>{clientData.stage}</Badge>
              </div>
              
              {clientData.value && (
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-green-600">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(clientData.value)}
                  </span>
                </div>
              )}
              
              <div className="flex justify-between">
                <span className="font-medium">Prioridade:</span>
                <Badge variant={
                  clientData.priority === 'high' ? 'destructive' :
                  clientData.priority === 'medium' ? 'default' : 'secondary'
                }>
                  {clientData.priority === 'high' ? 'Alta' :
                   clientData.priority === 'medium' ? 'Média' : 'Baixa'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Informações de Data */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Datas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {clientData.created_at && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                  <div>
                    <span className="font-medium">Criado em:</span>
                    <span className="ml-2">
                      {new Date(clientData.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
              )}
              
              {clientData.estimated_close_date && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  <div>
                    <span className="font-medium">Fechamento estimado:</span>
                    <span className="ml-2">
                      {new Date(clientData.estimated_close_date).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Descrição */}
        {clientData.description && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Descrição</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground dark:text-muted-foreground/80">{clientData.description}</p>
            </CardContent>
          </Card>
        )}

        {/* Tags */}
        {company?.tags && company.tags.length > 0 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {company.tags.map((tag, index) => (
                  <Badge key={index} variant="outline">{tag}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
};