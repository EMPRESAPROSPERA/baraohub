import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Users, DollarSign, FileText, Upload, Download, Search, Filter, Plus, Edit3, Eye, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

interface ManagementClient {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  contract_number: string;
  product_type: string;
  credit_value: number;
  group_info: string;
  quota: string;
  contract_status: 'em_dia' | 'quitado' | 'cancelado' | 'atrasado';
  paid_installments: number;
  late_installments: number;
  adhesion: number;
  registered_payments: number;
  sale_date: string;
  partner_name: string;
}

interface Commission {
  id: string;
  partner_name: string;
  client_name: string;
  contract_number: string;
  commission_type: 'efectivada' | 'pendente' | 'atrasada';
  amount: number;
  percentage: number;
  due_date: string;
  paid_date?: string;
  status: 'pending' | 'paid' | 'blocked' | 'cancelled';
}

// Dados simulados baseados na imagem do Power BI
const mockClients: ManagementClient[] = [
  {
    id: '1',
    name: 'MARCOS PIRES DE OLIVEIRA',
    contract_number: '1000810670',
    product_type: 'Imóvel',
    credit_value: 352594.80,
    group_info: 'I203',
    quota: '177',
    contract_status: 'cancelado',
    paid_installments: 0,
    late_installments: 0,
    adhesion: 0,
    registered_payments: 0,
    sale_date: '2023-07-01',
    partner_name: 'FILIPE'
  },
  {
    id: '2',
    name: 'Irineu Ozorio dos Santos',
    contract_number: '1000999450441',
    product_type: 'Imóvel',
    credit_value: 133781.78,
    group_info: 'I0165',
    quota: '376',
    contract_status: 'em_dia',
    paid_installments: 10,
    late_installments: 0,
    adhesion: 2,
    registered_payments: 2,
    sale_date: '2025-05-14',
    partner_name: 'FILIPE'
  },
  {
    id: '3',
    name: 'LAERTE APARECIDO BRICOLI JUNIOR',
    contract_number: '1001066009',
    product_type: 'Imóvel',
    credit_value: 376551.63,
    group_info: 'I219',
    quota: '266',
    contract_status: 'quitado',
    paid_installments: 12,
    late_installments: 0,
    adhesion: 12,
    registered_payments: 12,
    sale_date: '2024-01-01',
    partner_name: 'FILIPE'
  }
];

const mockCommissions: Commission[] = [
  {
    id: '1',
    partner_name: 'FILIPE',
    client_name: 'MARCOS PIRES DE OLIVEIRA',
    contract_number: '1000810670',
    commission_type: 'atrasada',
    amount: 8814.87,
    percentage: 2.5,
    due_date: '2023-08-01',
    status: 'blocked'
  },
  {
    id: '2',
    partner_name: 'FILIPE',
    client_name: 'Irineu Ozorio dos Santos',
    contract_number: '1000999450441',
    commission_type: 'efectivada',
    amount: 3344.54,
    percentage: 2.5,
    due_date: '2025-06-14',
    paid_date: '2025-06-14',
    status: 'paid'
  },
  {
    id: '3',
    partner_name: 'FILIPE',
    client_name: 'LAERTE APARECIDO BRICOLI JUNIOR',
    contract_number: '1001066009',
    commission_type: 'efectivada',
    amount: 9413.79,
    percentage: 2.5,
    due_date: '2024-02-01',
    paid_date: '2024-02-01',
    status: 'paid'
  }
];

const statusColors = {
  em_dia: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  quitado: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  cancelado: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  atrasado: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
};

const commissionStatusColors = {
  efectivada: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  pendente: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  atrasada: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
};

export const PartnerManagement = () => {
  const [clients, setClients] = useState<ManagementClient[]>(mockClients);
  const [commissions, setCommissions] = useState<Commission[]>(mockCommissions);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ManagementClient | null>(null);
  
  const [newClient, setNewClient] = useState({
    name: '',
    email: '',
    phone: '',
    contract_number: '',
    product_type: '',
    credit_value: 0,
    group_info: '',
    quota: '',
    contract_status: 'em_dia' as ManagementClient['contract_status'],
    paid_installments: 0,
    late_installments: 0,
    adhesion: 0,
    registered_payments: 0,
    sale_date: '',
    partner_name: ''
  });

  const [newCommission, setNewCommission] = useState({
    partner_name: '',
    client_name: '',
    contract_number: '',
    commission_type: 'pendente' as Commission['commission_type'],
    amount: 0,
    percentage: 2.5,
    due_date: '',
    status: 'pending' as Commission['status']
  });

  const filteredClients = clients.filter(client => {
    const matchesSearch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         client.contract_number.includes(searchTerm) ||
                         client.partner_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || client.contract_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateClient = () => {
    if (!newClient.name || !newClient.contract_number) {
      toast.error('Nome e número do contrato são obrigatórios');
      return;
    }

    const client: ManagementClient = {
      id: Date.now().toString(),
      ...newClient
    };

    setClients(prev => [client, ...prev]);
    setNewClient({
      name: '', email: '', phone: '', contract_number: '', product_type: '',
      credit_value: 0, group_info: '', quota: '', contract_status: 'em_dia',
      paid_installments: 0, late_installments: 0, adhesion: 0, registered_payments: 0,
      sale_date: '', partner_name: ''
    });
    setIsClientModalOpen(false);
    toast.success('Cliente cadastrado com sucesso!');
  };

  const handleCreateCommission = () => {
    if (!newCommission.partner_name || !newCommission.contract_number) {
      toast.error('Nome do parceiro e contrato são obrigatórios');
      return;
    }

    const commission: Commission = {
      id: Date.now().toString(),
      ...newCommission
    };

    setCommissions(prev => [commission, ...prev]);
    setNewCommission({
      partner_name: '', client_name: '', contract_number: '',
      commission_type: 'pendente', amount: 0, percentage: 2.5,
      due_date: '', status: 'pending'
    });
    setIsCommissionModalOpen(false);
    toast.success('Comissão cadastrada com sucesso!');
  };

  const exportToExcel = () => {
    // Funcionalidade de exportação seria implementada aqui
    toast.success('Dados exportados com sucesso!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Gestão de Parceiros
          </h2>
          <p className="text-muted-foreground">Área administrativa da MP Corretora</p>
        </div>
        
        <Button onClick={exportToExcel} variant="outline" className="shadow-lg">
          <Download className="h-4 w-4 mr-2" />
          Exportar Dados
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="shadow-lg border-0 bg-gradient-to-br from-blue-50 via-background to-background dark:from-blue-950/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Clientes</p>
                <p className="text-2xl font-bold text-blue-600">{clients.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-0 bg-gradient-to-br from-green-50 via-background to-background dark:from-green-950/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Volume Total</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(clients.reduce((sum, client) => sum + client.credit_value, 0))}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-0 bg-gradient-to-br from-purple-50 via-background to-background dark:from-purple-950/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Comissões</p>
                <p className="text-2xl font-bold text-purple-600">{commissions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-0 bg-gradient-to-br from-orange-50 via-background to-background dark:from-orange-950/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Comissões</p>
                <p className="text-2xl font-bold text-orange-600">
                  {formatCurrency(commissions.reduce((sum, comm) => sum + comm.amount, 0))}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="clients" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="clients">Clientes dos Parceiros</TabsTrigger>
          <TabsTrigger value="commissions">Comissões</TabsTrigger>
        </TabsList>

        <TabsContent value="clients" className="space-y-6">
          {/* Filtros e Ações - Clientes */}
          <Card className="shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-4 flex-1">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Pesquisar clientes..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Filtrar por status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os status</SelectItem>
                      <SelectItem value="em_dia">Em dia</SelectItem>
                      <SelectItem value="quitado">Quitado</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                      <SelectItem value="atrasado">Atrasado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Dialog open={isClientModalOpen} onOpenChange={setIsClientModalOpen}>
                  <DialogTrigger asChild>
                    <Button className="shadow-lg">
                      <Plus className="h-4 w-4 mr-2" />
                      Novo Cliente
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Nome do Cliente *</Label>
                        <Input
                          value={newClient.name}
                          onChange={(e) => setNewClient(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Nome completo"
                        />
                      </div>
                      
                      <div>
                        <Label>Número do Contrato *</Label>
                        <Input
                          value={newClient.contract_number}
                          onChange={(e) => setNewClient(prev => ({ ...prev, contract_number: e.target.value }))}
                          placeholder="Ex: 1000810670"
                        />
                      </div>
                      
                      <div>
                        <Label>Tipo de Produto</Label>
                        <Select 
                          value={newClient.product_type} 
                          onValueChange={(value) => setNewClient(prev => ({ ...prev, product_type: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecionar" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Imóvel">Imóvel</SelectItem>
                            <SelectItem value="Automóvel">Automóvel</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Valor do Crédito</Label>
                        <Input
                          type="number"
                          value={newClient.credit_value}
                          onChange={(e) => setNewClient(prev => ({ ...prev, credit_value: Number(e.target.value) }))}
                          placeholder="0"
                        />
                      </div>
                      
                      <div>
                        <Label>Grupo</Label>
                        <Input
                          value={newClient.group_info}
                          onChange={(e) => setNewClient(prev => ({ ...prev, group_info: e.target.value }))}
                          placeholder="Ex: I203"
                        />
                      </div>
                      
                      <div>
                        <Label>Cota</Label>
                        <Input
                          value={newClient.quota}
                          onChange={(e) => setNewClient(prev => ({ ...prev, quota: e.target.value }))}
                          placeholder="Ex: 177"
                        />
                      </div>
                      
                      <div>
                        <Label>Parceiro</Label>
                        <Input
                          value={newClient.partner_name}
                          onChange={(e) => setNewClient(prev => ({ ...prev, partner_name: e.target.value }))}
                          placeholder="Nome do parceiro"
                        />
                      </div>
                      
                      <div>
                        <Label>Status</Label>
                        <Select 
                          value={newClient.contract_status} 
                          onValueChange={(value) => setNewClient(prev => ({ ...prev, contract_status: value as ManagementClient['contract_status'] }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="em_dia">Em dia</SelectItem>
                            <SelectItem value="quitado">Quitado</SelectItem>
                            <SelectItem value="cancelado">Cancelado</SelectItem>
                            <SelectItem value="atrasado">Atrasado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Data da Venda</Label>
                        <Input
                          type="date"
                          value={newClient.sale_date}
                          onChange={(e) => setNewClient(prev => ({ ...prev, sale_date: e.target.value }))}
                        />
                      </div>
                      
                      <div>
                        <Label>Parcelas Pagas</Label>
                        <Input
                          type="number"
                          value={newClient.paid_installments}
                          onChange={(e) => setNewClient(prev => ({ ...prev, paid_installments: Number(e.target.value) }))}
                        />
                      </div>
                    </div>
                    
                    <div className="flex gap-2 pt-4">
                      <Button onClick={handleCreateClient} className="flex-1">
                        Cadastrar Cliente
                      </Button>
                      <Button variant="outline" onClick={() => setIsClientModalOpen(false)}>
                        Cancelar
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Tabela de Clientes */}
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle>Dados dos Clientes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Nome Cliente</TableHead>
                      <TableHead>Contrato</TableHead>
                      <TableHead>Grupo</TableHead>
                      <TableHead>Cota</TableHead>
                      <TableHead>Crédito</TableHead>
                      <TableHead>Adesão</TableHead>
                      <TableHead>Pgtos Registrados</TableHead>
                      <TableHead>Situação</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredClients.map((client) => (
                      <TableRow key={client.id}>
                        <TableCell>{new Date(client.sale_date).toLocaleDateString('pt-BR')}</TableCell>
                        <TableCell className="font-medium">{client.name}</TableCell>
                        <TableCell>{client.contract_number}</TableCell>
                        <TableCell>{client.group_info}</TableCell>
                        <TableCell>{client.quota}</TableCell>
                        <TableCell>{formatCurrency(client.credit_value)}</TableCell>
                        <TableCell>{client.adhesion}</TableCell>
                        <TableCell>{client.registered_payments}</TableCell>
                        <TableCell>
                          <Badge className={statusColors[client.contract_status]}>
                            {client.contract_status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Edit3 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commissions" className="space-y-6">
          {/* Filtros e Ações - Comissões */}
          <Card className="shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Pesquisar comissões..."
                    className="pl-10"
                  />
                </div>
                
                <Dialog open={isCommissionModalOpen} onOpenChange={setIsCommissionModalOpen}>
                  <DialogTrigger asChild>
                    <Button className="shadow-lg">
                      <Plus className="h-4 w-4 mr-2" />
                      Nova Comissão
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Cadastrar Comissão</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Parceiro *</Label>
                        <Input
                          value={newCommission.partner_name}
                          onChange={(e) => setNewCommission(prev => ({ ...prev, partner_name: e.target.value }))}
                          placeholder="Nome do parceiro"
                        />
                      </div>
                      
                      <div>
                        <Label>Cliente</Label>
                        <Input
                          value={newCommission.client_name}
                          onChange={(e) => setNewCommission(prev => ({ ...prev, client_name: e.target.value }))}
                          placeholder="Nome do cliente"
                        />
                      </div>
                      
                      <div>
                        <Label>Contrato *</Label>
                        <Input
                          value={newCommission.contract_number}
                          onChange={(e) => setNewCommission(prev => ({ ...prev, contract_number: e.target.value }))}
                          placeholder="Número do contrato"
                        />
                      </div>
                      
                      <div>
                        <Label>Valor da Comissão</Label>
                        <Input
                          type="number"
                          value={newCommission.amount}
                          onChange={(e) => setNewCommission(prev => ({ ...prev, amount: Number(e.target.value) }))}
                          placeholder="0"
                        />
                      </div>
                      
                      <div>
                        <Label>Percentual (%)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          value={newCommission.percentage}
                          onChange={(e) => setNewCommission(prev => ({ ...prev, percentage: Number(e.target.value) }))}
                          placeholder="2.5"
                        />
                      </div>
                      
                      <div>
                        <Label>Tipo</Label>
                        <Select 
                          value={newCommission.commission_type} 
                          onValueChange={(value) => setNewCommission(prev => ({ ...prev, commission_type: value as Commission['commission_type'] }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="efectivada">Efectivada</SelectItem>
                            <SelectItem value="pendente">Pendente</SelectItem>
                            <SelectItem value="atrasada">Atrasada</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Data de Vencimento</Label>
                        <Input
                          type="date"
                          value={newCommission.due_date}
                          onChange={(e) => setNewCommission(prev => ({ ...prev, due_date: e.target.value }))}
                        />
                      </div>
                      
                      <div className="flex gap-2 pt-4">
                        <Button onClick={handleCreateCommission} className="flex-1">
                          Cadastrar
                        </Button>
                        <Button variant="outline" onClick={() => setIsCommissionModalOpen(false)}>
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Tabela de Comissões */}
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle>Comissões dos Parceiros</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parceiro</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Contrato</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Percentual</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {commissions.map((commission) => (
                      <TableRow key={commission.id}>
                        <TableCell className="font-medium">{commission.partner_name}</TableCell>
                        <TableCell>{commission.client_name}</TableCell>
                        <TableCell>{commission.contract_number}</TableCell>
                        <TableCell>
                          <Badge className={commissionStatusColors[commission.commission_type]}>
                            {commission.commission_type.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(commission.amount)}</TableCell>
                        <TableCell>{commission.percentage}%</TableCell>
                        <TableCell>{new Date(commission.due_date).toLocaleDateString('pt-BR')}</TableCell>
                        <TableCell>
                          <Badge variant={commission.status === 'paid' ? 'default' : 'secondary'}>
                            {commission.status === 'paid' ? 'PAGO' : 'PENDENTE'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};