import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { 
  Plus, 
  Building2, 
  User, 
  Edit, 
  Trash2, 
  FileText,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface Customer {
  id: string;
  name: string;
  document: string;
  email?: string;
  phone?: string;
  address?: string;
  street_type?: string;
  street_name?: string;
  number?: string;
  block?: string;
  lot?: string;
  neighborhood?: string;
  condominium?: string;
  km?: string;
  city?: string;
  customer_type: 'PF' | 'PJ';
  company_id: string;
  created_at: string;
}

interface CustomerFormData {
  name: string;
  document: string;
  email: string;
  phone: string;
  address: string;
  cep: string;
  street_type: string;
  street_name: string;
  number: string;
  block: string;
  lot: string;
  neighborhood: string;
  condominium: string;
  km: string;
  city: string;
  customer_type: 'PF' | 'PJ';
}

const CustomerManager: React.FC = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState<CustomerFormData>({
    name: '',
    document: '',
    email: '',
    phone: '',
    address: '',
    cep: '',
    street_type: '',
    street_name: '',
    number: '',
    block: '',
    lot: '',
    neighborhood: '',
    condominium: '',
    km: '',
    city: '',
    customer_type: 'PF'
  });
  const [isFetchingCep, setIsFetchingCep] = useState(false);

  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar clientes
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .select('*')
        .eq('hub_company_id', companyData.companyId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Garantir que customer_type existe em todos os registros
      return (data || []).map(customer => ({
        ...customer,
        customer_type: customer.customer_type || 'PF'
      })) as Customer[];
    },
    enabled: !!companyData?.companyId
  });

  // Criar/Atualizar cliente
  const saveMutation = useMutation({
    mutationFn: async (data: CustomerFormData) => {
      if (!companyData?.companyId) throw new Error('Empresa não encontrada');

      if (editingCustomer) {
        const { error } = await supabase
          .from(TABLES.CLIENTES)
          .update({
            name: data.name,
            document: data.document,
            email: data.email || null,
            phone: data.phone || null,
            address: data.address || null,
            cep: data.cep || null,
            street_type: data.street_type || null,
            street_name: data.street_name || null,
            number: data.number || null,
            block: data.block || null,
            lot: data.lot || null,
            neighborhood: data.neighborhood || null,
            condominium: data.condominium || null,
            km: data.km || null,
            city: data.city || null,
            customer_type: data.customer_type
          })
          .eq('id', editingCustomer.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from(TABLES.CLIENTES)
          .insert({
            hub_company_id: companyData.companyId,
            company_id: companyData.companyId,
            name: data.name,
            document: data.document,
            email: data.email || null,
            phone: data.phone || null,
            address: data.address || null,
            cep: data.cep || null,
            street_type: data.street_type || null,
            street_name: data.street_name || null,
            number: data.number || null,
            block: data.block || null,
            lot: data.lot || null,
            neighborhood: data.neighborhood || null,
            condominium: data.condominium || null,
            km: data.km || null,
            city: data.city || null,
            customer_type: data.customer_type
          });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast({
        title: editingCustomer ? "Cliente atualizado" : "Cliente cadastrado",
        description: editingCustomer ? "Cliente atualizado com sucesso!" : "Novo cliente cadastrado com sucesso!"
      });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao salvar cliente",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Deletar cliente
  const deleteMutation = useMutation({
    mutationFn: async (customerId: string) => {
      const { error } = await supabase
        .from(TABLES.CLIENTES)
        .delete()
        .eq('id', customerId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast({
        title: "Cliente removido",
        description: "Cliente removido com sucesso!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao remover cliente",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Converter cliente em lead
  const convertToLeadMutation = useMutation({
    mutationFn: async (customer: Customer) => {
      if (!companyData?.companyId) throw new Error('Empresa não encontrada');

      const { error } = await supabase
        .from('mod_comercial_vendas_imported_leads')
        .insert({
          hub_company_id: companyData.companyId,
          company_id: companyData.companyId,
          name: customer.name,
          phone: customer.phone || '',
          email: customer.email,
          document: customer.document,
          lead_type: customer.customer_type === 'PF' ? 'individual' : 'company',
          stage: 'lead',
          priority: 'medium',
          source: 'customer_conversion',
          status: 'new'
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commercial-leads'] });
      toast({
        title: "Lead criado",
        description: "Cliente convertido em lead com sucesso!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao converter em lead",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleOpenDialog = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setFormData({
        name: customer.name,
        document: customer.document,
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || '',
        cep: (customer as any).cep || '',
        street_type: customer.street_type || '',
        street_name: customer.street_name || '',
        number: customer.number || '',
        block: customer.block || '',
        lot: customer.lot || '',
        neighborhood: customer.neighborhood || '',
        condominium: customer.condominium || '',
        km: customer.km || '',
        city: customer.city || '',
        customer_type: customer.customer_type || 'PF'
      });
    } else {
      setEditingCustomer(null);
      setFormData({
        name: '',
        document: '',
        email: '',
        phone: '',
        address: '',
        cep: '',
        street_type: '',
        street_name: '',
        number: '',
        block: '',
        lot: '',
        neighborhood: '',
        condominium: '',
        km: '',
        city: '',
        customer_type: 'PF'
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingCustomer(null);
    setFormData({
      name: '',
      document: '',
      email: '',
      phone: '',
      address: '',
      cep: '',
      street_type: '',
      street_name: '',
      number: '',
      block: '',
      lot: '',
      neighborhood: '',
      condominium: '',
      km: '',
      city: '',
      customer_type: 'PF'
    });
  };

  const handleCepBlur = async () => {
    const cep = formData.cep.replace(/\D/g, '');
    
    if (cep.length !== 8) return;

    setIsFetchingCep(true);
    
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();

      if (data.erro) {
        toast({
          title: "CEP não encontrado",
          description: "Verifique o CEP digitado ou preencha o endereço manualmente.",
          variant: "destructive"
        });
        return;
      }

      // Extrair tipo de logradouro do início do campo "logradouro"
      const logradouroCompleto = data.logradouro || '';
      const palavras = logradouroCompleto.split(' ');
      const tiposComuns = ['Rua', 'Avenida', 'Travessa', 'Alameda', 'Rodovia', 'Estrada', 'Praça'];
      
      let tipo = '';
      let nome = logradouroCompleto;
      
      if (tiposComuns.includes(palavras[0])) {
        tipo = palavras[0];
        nome = palavras.slice(1).join(' ');
      }

      setFormData(prev => ({
        ...prev,
        street_type: tipo || prev.street_type,
        street_name: nome || prev.street_name,
        neighborhood: data.bairro || prev.neighborhood,
        city: data.localidade || prev.city
      }));

      toast({
        title: "Endereço preenchido",
        description: "Os campos foram preenchidos automaticamente. Você pode ajustá-los se necessário."
      });
    } catch (error) {
      toast({
        title: "Erro ao buscar CEP",
        description: "Não foi possível consultar o CEP. Preencha o endereço manualmente.",
        variant: "destructive"
      });
    } finally {
      setIsFetchingCep(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.document) {
      toast({
        title: "Campos obrigatórios",
        description: "Nome e CPF/CNPJ são obrigatórios",
        variant: "destructive"
      });
      return;
    }

    saveMutation.mutate(formData);
  };

  const formatDocument = (doc: string, type: 'PF' | 'PJ') => {
    if (!doc) return '';
    const numbers = doc.replace(/\D/g, '');
    if (type === 'PF') {
      return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }
    return numbers.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  };

  const formatPhone = (phone: string) => {
    if (!phone) return '';
    const numbers = phone.replace(/\D/g, '');
    if (numbers.length === 11) {
      return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
    return numbers.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  };

  const customersPF = customers.filter(c => c.customer_type === 'PF');
  const customersPJ = customers.filter(c => c.customer_type === 'PJ');

  return (
    <div className="h-full flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Gestão de Clientes</h2>
          <p className="text-muted-foreground">Cadastre e gerencie clientes PF e PJ</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle>
                {editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}
              </DialogTitle>
            </DialogHeader>
            <div className="overflow-y-auto flex-1 px-1">
              <form onSubmit={handleSubmit} className="space-y-4 pb-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo de Cliente *</Label>
                  <Select
                    value={formData.customer_type}
                    onValueChange={(value: 'PF' | 'PJ') => 
                      setFormData({ ...formData, customer_type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PF">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Pessoa Física
                        </div>
                      </SelectItem>
                      <SelectItem value="PJ">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          Pessoa Jurídica
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>
                    {formData.customer_type === 'PF' ? 'CPF' : 'CNPJ'} *
                  </Label>
                  <Input
                    placeholder={formData.customer_type === 'PF' ? '000.000.000-00' : '00.000.000/0000-00'}
                    value={formData.document}
                    onChange={(e) => setFormData({ ...formData, document: e.target.value })}
                    maxLength={formData.customer_type === 'PF' ? 14 : 18}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>
                  {formData.customer_type === 'PF' ? 'Nome Completo' : 'Razão Social'} *
                </Label>
                <Input
                  placeholder={formData.customer_type === 'PF' ? 'João da Silva' : 'Empresa LTDA'}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Telefone</Label>
                  <Input
                    placeholder="(00) 00000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>E-mail</Label>
                  <Input
                    type="email"
                    placeholder="email@exemplo.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>CEP</Label>
                <Input
                  placeholder="00000-000"
                  value={formData.cep}
                  onChange={(e) => setFormData({ ...formData, cep: e.target.value })}
                  onBlur={handleCepBlur}
                  maxLength={9}
                  disabled={isFetchingCep}
                />
              </div>

              <div className="space-y-2">
                <Label>Tipo de Logradouro</Label>
                <Input
                  placeholder="Rua, Avenida, Rodovia, etc."
                  value={formData.street_type}
                  onChange={(e) => setFormData({ ...formData, street_type: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome do Logradouro</Label>
                  <Input
                    placeholder="Nome da rua/avenida"
                    value={formData.street_name}
                    onChange={(e) => setFormData({ ...formData, street_name: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Número</Label>
                  <Input
                    placeholder="Número"
                    value={formData.number}
                    onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Quadra</Label>
                  <Input
                    placeholder="Quadra"
                    value={formData.block}
                    onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Lote</Label>
                  <Input
                    placeholder="Lote"
                    value={formData.lot}
                    onChange={(e) => setFormData({ ...formData, lot: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>KM</Label>
                  <Input
                    placeholder="KM"
                    value={formData.km}
                    onChange={(e) => setFormData({ ...formData, km: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Bairro</Label>
                  <Input
                    placeholder="Bairro"
                    value={formData.neighborhood}
                    onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Condomínio</Label>
                  <Input
                    placeholder="Condomínio"
                    value={formData.condominium}
                    onChange={(e) => setFormData({ ...formData, condominium: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Cidade</Label>
                <Input
                  placeholder="Cidade"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>

              </form>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={saveMutation.isPending}
                onClick={(e) => {
                  e.preventDefault();
                  handleSubmit(e as any);
                }}
              >
                {saveMutation.isPending ? 'Salvando...' : 'Salvar Cliente'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="all" className="flex-1">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="all">
            Todos ({customers.length})
          </TabsTrigger>
          <TabsTrigger value="pf">
            <User className="h-4 w-4 mr-2" />
            PF ({customersPF.length})
          </TabsTrigger>
          <TabsTrigger value="pj">
            <Building2 className="h-4 w-4 mr-2" />
            PJ ({customersPJ.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="flex-1">
          <CustomerTable 
            customers={customers}
            onEdit={handleOpenDialog}
            onDelete={(id) => deleteMutation.mutate(id)}
            onConvertToLead={(customer) => convertToLeadMutation.mutate(customer)}
            formatDocument={formatDocument}
            formatPhone={formatPhone}
            isLoading={isLoading}
          />
        </TabsContent>

        <TabsContent value="pf" className="flex-1">
          <CustomerTable 
            customers={customersPF}
            onEdit={handleOpenDialog}
            onDelete={(id) => deleteMutation.mutate(id)}
            onConvertToLead={(customer) => convertToLeadMutation.mutate(customer)}
            formatDocument={formatDocument}
            formatPhone={formatPhone}
            isLoading={isLoading}
          />
        </TabsContent>

        <TabsContent value="pj" className="flex-1">
          <CustomerTable 
            customers={customersPJ}
            onEdit={handleOpenDialog}
            onDelete={(id) => deleteMutation.mutate(id)}
            onConvertToLead={(customer) => convertToLeadMutation.mutate(customer)}
            formatDocument={formatDocument}
            formatPhone={formatPhone}
            isLoading={isLoading}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

interface CustomerTableProps {
  customers: Customer[];
  onEdit: (customer: Customer) => void;
  onDelete: (id: string) => void;
  onConvertToLead: (customer: Customer) => void;
  formatDocument: (doc: string, type: 'PF' | 'PJ') => string;
  formatPhone: (phone: string) => string;
  isLoading: boolean;
}

const CustomerTable: React.FC<CustomerTableProps> = ({
  customers,
  onEdit,
  onDelete,
  onConvertToLead,
  formatDocument,
  formatPhone,
  isLoading
}) => {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Carregando clientes...</p>
        </CardContent>
      </Card>
    );
  }

  if (customers.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Nenhum cliente cadastrado</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead>Nome/Razão Social</TableHead>
              <TableHead>CPF/CNPJ</TableHead>
              <TableHead>Contato</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <Badge variant={customer.customer_type === 'PF' ? 'default' : 'secondary'}>
                    {customer.customer_type === 'PF' ? (
                      <><User className="h-3 w-3 mr-1" /> PF</>
                    ) : (
                      <><Building2 className="h-3 w-3 mr-1" /> PJ</>
                    )}
                  </Badge>
                </TableCell>
                <TableCell className="font-medium">{customer.name}</TableCell>
                <TableCell>{formatDocument(customer.document, customer.customer_type)}</TableCell>
                <TableCell>
                  <div className="space-y-1 text-sm">
                    {customer.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {formatPhone(customer.phone)}
                      </div>
                    )}
                    {customer.email && (
                      <div className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {customer.email}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onConvertToLead(customer)}
                      title="Converter em Lead"
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(customer)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        if (confirm('Deseja realmente excluir este cliente?')) {
                          onDelete(customer.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default CustomerManager;
