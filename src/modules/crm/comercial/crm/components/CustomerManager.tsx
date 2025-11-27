/**
 * Customer Manager - Gerenciamento de Clientes
 */

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { useCustomers } from '../hooks/useCustomers';
import { User, Phone, Mail, MapPin, Search, Loader2, Building2 } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const CustomerManager = () => {
  const { data: customers, isLoading, error } = useCustomers();
  const [searchTerm, setSearchTerm] = useState('');

  // Filtrar clientes por termo de busca
  const filteredCustomers = customers?.filter(customer => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      customer.name?.toLowerCase().includes(search) ||
      customer.email?.toLowerCase().includes(search) ||
      customer.phone?.includes(search) ||
      customer.document?.includes(search)
    );
  }) || [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Gerenciador de Clientes</CardTitle>
          <CardDescription>Carregando clientes...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Gerenciador de Clientes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <p className="text-destructive">Erro ao carregar clientes</p>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : 'Erro desconhecido'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>Gerenciador de Clientes</CardTitle>
              <CardDescription>
                {customers?.length || 0} cliente{(customers?.length || 0) !== 1 ? 's' : ''} cadastrado{(customers?.length || 0) !== 1 ? 's' : ''}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Barra de busca */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, email, telefone ou documento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Lista de clientes */}
          {filteredCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <User className="h-12 w-12 text-muted-foreground" />
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">
                  {searchTerm ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
                </h3>
                <p className="text-muted-foreground">
                  {searchTerm 
                    ? 'Tente ajustar os termos de busca'
                    : 'Os clientes cadastrados aparecerão aqui automaticamente'}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.map((customer) => (
                <Card key={customer.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {customer.customer_type === 'juridica' ? (
                          <Building2 className="h-5 w-5 text-purple-500" />
                        ) : (
                          <User className="h-5 w-5 text-blue-500" />
                        )}
                        <Badge variant={customer.customer_type === 'juridica' ? 'secondary' : 'default'}>
                          {customer.customer_type === 'juridica' ? 'PJ' : 'PF'}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-lg mt-2">{customer.name}</CardTitle>
                    {customer.document && (
                      <CardDescription>
                        {customer.customer_type === 'juridica' ? 'CNPJ' : 'CPF'}: {customer.document}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {customer.phone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-4 w-4" />
                        <span>{customer.phone}</span>
                      </div>
                    )}
                    {customer.email && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="h-4 w-4" />
                        <span className="truncate">{customer.email}</span>
                      </div>
                    )}
                    {customer.address && (
                      <div className="flex items-start gap-2 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 mt-0.5" />
                        <span className="line-clamp-2">{customer.address}</span>
                      </div>
                    )}
                    {customer.created_at && (
                      <div className="pt-2 mt-2 border-t text-xs text-muted-foreground">
                        Cadastrado em {format(new Date(customer.created_at), "dd 'de' MMM 'de' yyyy", {
                          locale: ptBR
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CustomerManager;
