import { useModalState } from '@/core/ui/hooks';
/**
 * Customer Manager - Gerenciamento de Clientes (Base Unificada)
 */

import { useModalState } from '@/core/ui/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { type Contact, useContacts, useCreateContact, useDeleteContact, useUpdateContact } from '@/modules/comercial/_base/hooks';
import { Archive, Building2, Edit, Loader2, Mail, MapPin, Phone, Plus, Save, Search, Share2, User, X } from 'lucide-react';
import { DynamicAttributeManager } from '@/modules/comercial/_base/components/DynamicAttributeManager';
import { EntityRelationSelector } from '@/modules/comercial/_base/components/EntityRelationSelector';
import type { ContactAttribute } from '@/modules/comercial/_base/types/Contact';
import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from "@/core/ui/library/use-toast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export const CustomerManager = () => {
  // Usar hook unificado de contatos, filtrando apenas clientes
  const { data: contacts, isLoading, error } = useContacts({
    status: 'customer',
  });
  const { data: companyData } = useCompanyScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Contact | null>(null);
  const { isOpen, open, close } = useModalState();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedCustomer, setEditedCustomer] = useState<Contact | null>(null);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    entity_type: 'PF' as 'PF' | 'PJ',
    document: '',
    phone: '',
    email: '',
    street_type: '',
    street_name: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    zip_code: '',
    block: '',
    lot: '',
    condominium: '',
    km: '',
    reference: '',
    related_pj_id: null as string | null,
    attributes: [] as Partial<ContactAttribute>[],
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateContact = useUpdateContact();
  const createContact = useCreateContact();
  const deleteContact = useDeleteContact();
  const isMoveisCompany = companyData?.companyCode?.toUpperCase() === 'MOVEIS';
  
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
    open();
  };

  // Fechar modal
  const handleCloseDialog = () => {
    close();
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
        related_pj_id: editedCustomer.related_pj_id || undefined,
        attributes: editedCustomer.attributes as unknown,
      });

      setIsEditing(false);
      handleCloseDialog();
    } catch (error) {
      console.error('Erro ao salvar cliente:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Criar novo cliente
  const handleCreateCustomer = async () => {
    if (!newCustomer.name.trim() || !companyData?.companyId) {
      toast({
        title: "Erro ao criar cliente",
        description: "Nome é obrigatório",
        variant: "destructive",
      });
      return;
    }

    try {
      await createContact.mutateAsync({
        name: newCustomer.name.trim(),
        entity_type: newCustomer.entity_type,
        document: newCustomer.document?.trim() || undefined,
        phone: newCustomer.phone?.trim() || undefined,
        email: newCustomer.email?.trim() || undefined,
        street_type: newCustomer.street_type?.trim() || undefined,
        street_name: newCustomer.street_name?.trim() || undefined,
        number: newCustomer.number?.trim() || undefined,
        complement: newCustomer.complement?.trim() || undefined,
        neighborhood: newCustomer.neighborhood?.trim() || undefined,
        city: newCustomer.city?.trim() || undefined,
        state: newCustomer.state?.trim() || undefined,
        zip_code: newCustomer.zip_code?.trim() || undefined,
        block: newCustomer.block?.trim() || undefined,
        lot: newCustomer.lot?.trim() || undefined,
        condominium: newCustomer.condominium?.trim() || undefined,
        km: newCustomer.km?.trim() || undefined,
        status: 'customer',
        source: 'manual',
        related_pj_id: newCustomer.related_pj_id || undefined,
        attributes: newCustomer.attributes as unknown,
      });

      // Resetar formulário
      setNewCustomer({
        name: '',
        entity_type: 'PF',
        document: '',
        phone: '',
        email: '',
        street_type: '',
        street_name: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        state: '',
        zip_code: '',
        block: '',
        lot: '',
        condominium: '',
        km: '',
        reference: '',
        related_pj_id: null,
        attributes: [],
      });
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
    }
  };

  const handleCloseCreateDialog = () => {
    setIsCreateDialogOpen(false);
    setNewCustomer({
      name: '',
      entity_type: 'PF',
      document: '',
      phone: '',
      email: '',
      street_type: '',
      street_name: '',
      number: '',
      complement: '',
      neighborhood: '',
      city: '',
      state: '',
      zip_code: '',
      block: '',
      lot: '',
      condominium: '',
      km: '',
      reference: '',
      related_pj_id: null,
      attributes: [],
    });
  };

  const handleInactivateCustomer = async () => {
    if (!selectedCustomer) return;

    const confirmed = window.confirm("O cliente será arquivado/inativado e deixará de aparecer na listagem.");
    if (!confirmed) return;

    await deleteContact.mutateAsync(selectedCustomer.id);
    handleCloseDialog();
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
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Adicionar Cliente
            </Button>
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
                        {(customer as unknown).customer_type === 'PJ' ? (
                          <Building2 className="h-5 w-5 text-purple-500" />
                        ) : (
                          <User className="h-5 w-5 text-blue-500" />
                        )}
                        <Badge variant={(customer as unknown).customer_type === 'PJ' ? 'secondary' : 'default'}>
                          {(customer as unknown).customer_type === 'PJ' ? 'PJ' : 'PF'}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-lg mt-2">{customer.name}</CardTitle>
                    {customer.document && (
                      <CardDescription>
                        {(customer as unknown).customer_type === 'PJ' ? 'CNPJ' : 'CPF'}: {customer.document}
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
      <Dialog open={isOpen} onOpenChange={handleCloseDialog}>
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

              {/* Correlação de Entidades - Enterprise Gold */}
              {editedCustomer.entity_type === 'PF' && (
                <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2 text-purple-700">
                    <Building2 className="h-4 w-4" />
                    Vínculo Corporativo
                  </h3>
                  <EntityRelationSelector
                    selectedPjId={editedCustomer.related_pj_id}
                    onSelect={(id) => setEditedCustomer({ ...editedCustomer, related_pj_id: id })}
                    disabled={!isEditing}
                  />
                </div>
              )}

              {/* Atributos Dinâmicos - Enterprise Gold */}
              <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                <DynamicAttributeManager
                  attributes={editedCustomer.attributes || []}
                  onChange={(attr) => setEditedCustomer({ ...editedCustomer, attributes: attr as unknown })}
                  disabled={!isEditing}
                />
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

          <DialogFooter className={!isEditing && isMoveisCompany ? "sm:justify-between" : undefined}>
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
              <>
                {isMoveisCompany && (
                  <Button
                    variant="destructive"
                    onClick={handleInactivateCustomer}
                    disabled={deleteContact.isPending}
                  >
                    {deleteContact.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Archive className="h-4 w-4 mr-2" />
                    )}
                    Inativar cliente
                  </Button>
                )}
                <Button onClick={handleCloseDialog} disabled={deleteContact.isPending}>Fechar</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Criação de Cliente */}
      <Dialog open={isCreateDialogOpen} onOpenChange={handleCloseCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Adicionar Novo Cliente
            </DialogTitle>
            <DialogDescription>
              Preencha os dados para cadastrar um novo cliente
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Tipo de Cliente */}
            <div className="space-y-2">
              <Label htmlFor="entity_type">Tipo de Cliente</Label>
              <Select
                value={newCustomer.entity_type}
                onValueChange={(value: 'PF' | 'PJ') => setNewCustomer({ ...newCustomer, entity_type: value })}
              >
                <SelectTrigger id="entity_type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PF">Pessoa Física (PF)</SelectItem>
                  <SelectItem value="PJ">Pessoa Jurídica (PJ)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Nome */}
            <div className="space-y-2">
              <Label htmlFor="new_name">
                Nome {newCustomer.entity_type === 'PJ' ? 'da Empresa' : 'Completo'} *
              </Label>
              <Input
                id="new_name"
                value={newCustomer.name}
                onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                placeholder={newCustomer.entity_type === 'PJ' ? 'Nome da empresa' : 'Nome completo'}
                required
              />
            </div>

            {/* Documento */}
            <div className="space-y-2">
              <Label htmlFor="new_document">
                {newCustomer.entity_type === 'PJ' ? 'CNPJ' : 'CPF'}
              </Label>
              <Input
                id="new_document"
                value={newCustomer.document}
                onChange={(e) => setNewCustomer({ ...newCustomer, document: e.target.value })}
                placeholder={newCustomer.entity_type === 'PJ' ? '00.000.000/0000-00' : '000.000.000-00'}
              />
            </div>

            {/* Telefone */}
            <div className="space-y-2">
              <Label htmlFor="new_phone">Telefone</Label>
              <Input
                id="new_phone"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                placeholder="(00) 00000-0000"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="new_email">Email</Label>
              <Input
                id="new_email"
                type="email"
                value={newCustomer.email}
                onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                placeholder="email@exemplo.com"
              />
            </div>

            {/* Seção de Endereço */}
            <div className="pt-4 border-t mt-4">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
                <MapPin className="h-4 w-4" />
                Endereço
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                {/* Tipo de Logradouro */}
                <div className="space-y-2">
                  <Label htmlFor="new_street_type">Tipo</Label>
                  <Select
                    value={newCustomer.street_type || ''}
                    onValueChange={(value) => setNewCustomer({ ...newCustomer, street_type: value })}
                  >
                    <SelectTrigger id="new_street_type">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Rua">Rua</SelectItem>
                      <SelectItem value="Avenida">Avenida</SelectItem>
                      <SelectItem value="Alameda">Alameda</SelectItem>
                      <SelectItem value="Travessa">Travessa</SelectItem>
                      <SelectItem value="Rodovia">Rodovia</SelectItem>
                      <SelectItem value="Estrada">Estrada</SelectItem>
                      <SelectItem value="Chácara">Chácara</SelectItem>
                      <SelectItem value="Fazenda">Fazenda</SelectItem>
                      <SelectItem value="Outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Nome do Logradouro */}
                <div className="space-y-2">
                  <Label htmlFor="new_street_name">Logradouro</Label>
                  <Input
                    id="new_street_name"
                    value={newCustomer.street_name || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, street_name: e.target.value })}
                    placeholder="Nome da rua/avenida"
                  />
                </div>
                
                {/* Número */}
                <div className="space-y-2">
                  <Label htmlFor="new_number">Número</Label>
                  <Input
                    id="new_number"
                    value={newCustomer.number || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, number: e.target.value })}
                    placeholder="Nº"
                  />
                </div>
                
                {/* Complemento */}
                <div className="space-y-2">
                  <Label htmlFor="new_complement">Complemento</Label>
                  <Input
                    id="new_complement"
                    value={newCustomer.complement || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, complement: e.target.value })}
                    placeholder="Apto, Sala, etc."
                  />
                </div>
                
                {/* Bairro */}
                <div className="space-y-2">
                  <Label htmlFor="new_neighborhood">Bairro</Label>
                  <Input
                    id="new_neighborhood"
                    value={newCustomer.neighborhood || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, neighborhood: e.target.value })}
                    placeholder="Bairro"
                  />
                </div>
                
                {/* Cidade */}
                <div className="space-y-2">
                  <Label htmlFor="new_city">Cidade</Label>
                  <Input
                    id="new_city"
                    value={newCustomer.city || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
                    placeholder="Cidade"
                  />
                </div>
                
                {/* Estado */}
                <div className="space-y-2">
                  <Label htmlFor="new_state">Estado</Label>
                  <Input
                    id="new_state"
                    value={newCustomer.state || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, state: e.target.value })}
                    placeholder="UF"
                    maxLength={2}
                  />
                </div>
                
                {/* CEP */}
                <div className="space-y-2">
                  <Label htmlFor="new_zip_code">CEP</Label>
                  <Input
                    id="new_zip_code"
                    value={newCustomer.zip_code || ''}
                    onChange={(e) => setNewCustomer({ ...newCustomer, zip_code: e.target.value })}
                    placeholder="00000-000"
                  />
                </div>
              </div>
              
              {/* Campos adicionais para contexto Madereira */}
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-3">Campos adicionais</p>
                <div className="grid grid-cols-2 gap-4">
                  {/* Quadra */}
                  <div className="space-y-2">
                    <Label htmlFor="new_block">Quadra</Label>
                    <Input
                      id="new_block"
                      value={newCustomer.block || ''}
                      onChange={(e) => setNewCustomer({ ...newCustomer, block: e.target.value })}
                      placeholder="Quadra"
                    />
                  </div>
                  
                  {/* Lote */}
                  <div className="space-y-2">
                    <Label htmlFor="new_lot">Lote</Label>
                    <Input
                      id="new_lot"
                      value={newCustomer.lot || ''}
                      onChange={(e) => setNewCustomer({ ...newCustomer, lot: e.target.value })}
                      placeholder="Lote"
                    />
                  </div>
                  
                  {/* Condomínio */}
                  <div className="space-y-2">
                    <Label htmlFor="new_condominium">Condomínio</Label>
                    <Input
                      id="new_condominium"
                      value={newCustomer.condominium || ''}
                      onChange={(e) => setNewCustomer({ ...newCustomer, condominium: e.target.value })}
                      placeholder="Nome do condomínio"
                    />
                  </div>
                  
                  {/* km */}
                  <div className="space-y-2">
                    <Label htmlFor="new_km">Km</Label>
                    <Input
                      id="new_km"
                      value={newCustomer.km || ''}
                      onChange={(e) => setNewCustomer({ ...newCustomer, km: e.target.value })}
                      placeholder="km"
                    />
                  </div>
                  
                  {/* Referência */}
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="new_reference">Ponto de Referência</Label>
                    <Input
                      id="new_reference"
                      value={newCustomer.reference || ''}
                      onChange={(e) => setNewCustomer({ ...newCustomer, reference: e.target.value })}
                      placeholder="Próximo a..."
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Correlação de Entidades - Enterprise Gold */}
            {newCustomer.entity_type === 'PF' && (
              <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-purple-700">
                  <Building2 className="h-4 w-4" />
                  Vínculo Corporativo
                </h3>
                <EntityRelationSelector
                  selectedPjId={newCustomer.related_pj_id}
                  onSelect={(id) => setNewCustomer({ ...newCustomer, related_pj_id: id })}
                />
              </div>
            )}

            {/* Atributos Dinâmicos - Enterprise Gold */}
            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <DynamicAttributeManager
                attributes={newCustomer.attributes || []}
                onChange={(attr) => setNewCustomer({ ...newCustomer, attributes: attr as unknown })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCloseCreateDialog}
              disabled={createContact.isPending}
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button
              onClick={handleCreateCustomer}
              disabled={createContact.isPending || !newCustomer.name.trim()}
            >
              {createContact.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Criando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Cliente
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerManager;
