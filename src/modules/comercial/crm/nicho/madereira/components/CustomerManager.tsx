/**
 * Customer Manager - Gerenciamento de Clientes
 */

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { useContacts, type Contact } from '@/modules/comercial/_base/hooks';
import { User, Phone, Mail, MapPin, Search, Loader2, Building2, Edit, X, Save } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from "@/core/ui/library/use-toast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useUpdateContact } from '@/modules/comercial/_base/hooks';

export const CustomerManager = () => {
  // Usar hook unificado de contatos, filtrando apenas clientes
  const { data: contacts, isLoading, error } = useContacts({
    status: 'customer',
  });
  const { data: companyData } = useCompanyScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Contact | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedCustomer, setEditedCustomer] = useState<Contact | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateContact = useUpdateContact();
  
  // Mapear contacts para customers (compatibilidade)
  const customers = contacts || [];
  
  // Mapear entity_type para customer_type (compatibilidade)
  const customersWithType = customers.map(c => ({
    ...c,
    customer_type: c.entity_type === 'PJ' ? 'PJ' : (c.entity_type === 'PF' ? 'PF' : 'PF') as 'PF' | 'PJ'
  }));

  // Filtrar clientes por termo de busca
  const filteredCustomers = customersWithType?.filter(customer => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      customer.name?.toLowerCase().includes(search) ||
      customer.email?.toLowerCase().includes(search) ||
      customer.phone?.includes(search) ||
      customer.document?.includes(search)
    );
  }) || [];

  // Abrir modal com detalhes do cliente
  const handleCustomerClick = (customer: Contact) => {
    setSelectedCustomer(customer);
    setEditedCustomer(customer);
    setIsEditing(false);
    setIsDialogOpen(true);
  };

  // Fechar modal
  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedCustomer(null);
    setEditedCustomer(null);
    setIsEditing(false);
  };

  // Salvar alterações
  const handleSaveCustomer = async () => {
    if (!editedCustomer || !companyData?.companyId) return;

    setIsSaving(true);
    try {
      await updateContact.mutateAsync({
        id: editedCustomer.id,
        name: editedCustomer.name,
        email: editedCustomer.email,
        phone: editedCustomer.phone,
        document: editedCustomer.document,
        address: editedCustomer.address,
        entity_type: editedCustomer.entity_type,
      });

      setIsEditing(false);
      handleCloseDialog();
    } catch (error) {
      console.error('Erro ao salvar cliente:', error);
      // Toast já é tratado pelo hook
    } finally {
      setIsSaving(false);
    }
  };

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
                <Card 
                  key={customer.id} 
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handleCustomerClick(customer)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {(customer as any).customer_type === 'PJ' ? (
                          <Building2 className="h-5 w-5 text-purple-500" />
                        ) : (
                          <User className="h-5 w-5 text-blue-500" />
                        )}
                        <Badge variant={(customer as any).customer_type === 'PJ' ? 'secondary' : 'default'}>
                          {(customer as any).customer_type === 'PJ' ? 'PJ' : 'PF'}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-lg mt-2">{customer.name}</CardTitle>
                    {customer.document && (
                      <CardDescription>
                        {(customer as any).customer_type === 'PJ' ? 'CNPJ' : 'CPF'}: {customer.document}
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

      {/* Dialog de Detalhes/Edição do Cliente */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Detalhes do Cliente</span>
              {!isEditing && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Editar
                </Button>
              )}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? 'Edite as informações do cliente' : 'Visualize as informações do cliente'}
            </DialogDescription>
          </DialogHeader>

          {editedCustomer && (
            <div className="space-y-4 py-4">
              {/* Tipo de Cliente */}
              <div className="flex items-center gap-2">
                {editedCustomer.entity_type === 'PJ' ? (
                  <Building2 className="h-5 w-5 text-purple-500" />
                ) : (
                  <User className="h-5 w-5 text-blue-500" />
                )}
                <Badge variant={editedCustomer.entity_type === 'PJ' ? 'secondary' : 'default'}>
                  {editedCustomer.entity_type === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'}
                </Badge>
              </div>

              {/* Nome */}
              <div className="space-y-2">
                <Label htmlFor="name">Nome {editedCustomer.entity_type === 'PJ' ? 'da Empresa' : 'Completo'}</Label>
                {isEditing ? (
                  <Input
                    id="name"
                    value={editedCustomer.name || ''}
                    onChange={(e) => setEditedCustomer({ ...editedCustomer, name: e.target.value })}
                  />
                ) : (
                  <p className="text-lg font-semibold">{editedCustomer.name}</p>
                )}
              </div>

              {/* Documento */}
              <div className="space-y-2">
                <Label htmlFor="document">
                  {editedCustomer.entity_type === 'PJ' ? 'CNPJ' : 'CPF'}
                </Label>
                {isEditing ? (
                  <Input
                    id="document"
                    value={editedCustomer.document || ''}
                    onChange={(e) => setEditedCustomer({ ...editedCustomer, document: e.target.value })}
                  />
                ) : (
                  <p className="flex items-center gap-2">
                    {editedCustomer.document || 'Não informado'}
                  </p>
                )}
              </div>

              {/* Telefone */}
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone</Label>
                {isEditing ? (
                  <Input
                    id="phone"
                    value={editedCustomer.phone || ''}
                    onChange={(e) => setEditedCustomer({ ...editedCustomer, phone: e.target.value })}
                    placeholder="(00) 00000-0000"
                  />
                ) : (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    {editedCustomer.phone || 'Não informado'}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                {isEditing ? (
                  <Input
                    id="email"
                    type="email"
                    value={editedCustomer.email || ''}
                    onChange={(e) => setEditedCustomer({ ...editedCustomer, email: e.target.value })}
                    placeholder="email@exemplo.com"
                  />
                ) : (
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    {editedCustomer.email || 'Não informado'}
                  </p>
                )}
              </div>

              {/* Endereço */}
              <div className="space-y-2">
                <Label htmlFor="address">Endereço</Label>
                {isEditing ? (
                  <Input
                    id="address"
                    value={editedCustomer.address || ''}
                    onChange={(e) => setEditedCustomer({ ...editedCustomer, address: e.target.value })}
                    placeholder="Rua, número, bairro, cidade - UF"
                  />
                ) : (
                  <p className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    {editedCustomer.address || 'Não informado'}
                  </p>
                )}
              </div>

              {/* Data de Cadastro */}
              {editedCustomer.created_at && (
                <div className="pt-4 border-t">
                  <Label>Data de Cadastro</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {format(new Date(editedCustomer.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", {
                      locale: ptBR
                    })}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditedCustomer(selectedCustomer);
                    setIsEditing(false);
                  }}
                  disabled={isSaving}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button
                  onClick={handleSaveCustomer}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button onClick={handleCloseDialog}>Fechar</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerManager;
