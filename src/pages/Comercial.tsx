import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Users, FileText, DollarSign, Target, ArrowLeft } from "lucide-react";

interface LeadForm {
  name: string;
  email?: string;
  phone?: string;
  source?: string;
  interest?: string;
  budget_range?: string;
  notes?: string;
}

interface QuoteForm {
  customer_id: string;
  items: { name: string; quantity: number; price: number }[];
  notes?: string;
}

const Comercial = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register: registerLead, handleSubmit: handleSubmitLead, reset: resetLead } = useForm<LeadForm>();
  const [leads] = useState([
    {
      id: 1,
      name: "Maria Silva",
      phone: "(11) 99999-9999",
      email: "maria@email.com",
      source: "Google Ads",
      stage: "Novo",
      interest: "Móveis Planejados",
      value: 15000,
      createdAt: "2024-01-15"
    },
    {
      id: 2,
      name: "João Santos",
      phone: "(11) 88888-8888",
      email: "joao@email.com",
      source: "Meta Ads",
      stage: "Qualificado",
      interest: "Móveis de Escritório",
      value: 8500,
      createdAt: "2024-01-14"
    }
  ]);

  const [orders] = useState([
    {
      id: 1,
      customerName: "Ana Costa",
      type: "Pronta Entrega",
      status: "Confirmado",
      total: 12500,
      dueDate: "2024-02-15"
    },
    {
      id: 2,
      customerName: "Carlos Lima",
      type: "Sob Fabricação",
      status: "Em Produção",
      total: 22000,
      dueDate: "2024-03-01"
    }
  ]);

  const getStageColor = (stage: string) => {
    switch (stage) {
      case "Novo": return "default";
      case "Qualificado": return "secondary";
      case "Proposta": return "outline";
      case "Fechado": return "destructive";
      default: return "default";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Confirmado": return "default";
      case "Em Produção": return "secondary";
      case "Finalizado": return "outline";
      default: return "default";
    }
  };

  // Create lead mutation
  const createLeadMutation = useMutation({
    mutationFn: async (data: LeadForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('leads')
        .insert([{
          ...data,
          company_id: profile?.company_id,
          status: 'new'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lead criado",
        description: "O lead foi adicionado com sucesso.",
      });
      resetLead();
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar lead",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmitLead = (data: LeadForm) => {
    createLeadMutation.mutate(data);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Comercial & Vendas</h1>
            <p className="text-muted-foreground">Gerencie leads, orçamentos e pedidos</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Novo Orçamento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Orçamento</DialogTitle>
                <DialogDescription>
                  Funcionalidade de orçamentos será implementada em breve.
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
          
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Novo Lead
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Lead</DialogTitle>
                <DialogDescription>
                  Cadastre um novo lead no sistema.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitLead(onSubmitLead)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Nome *</Label>
                    <Input {...registerLead("name", { required: true })} placeholder="Nome do lead" />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input {...registerLead("email")} type="email" placeholder="email@exemplo.com" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Telefone</Label>
                    <Input {...registerLead("phone")} placeholder="(11) 99999-9999" />
                  </div>
                  <div>
                    <Label htmlFor="source">Origem</Label>
                    <Select onValueChange={(value) => registerLead("source").onChange({ target: { value } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a origem" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="google">Google Ads</SelectItem>
                        <SelectItem value="facebook">Facebook</SelectItem>
                        <SelectItem value="instagram">Instagram</SelectItem>
                        <SelectItem value="indicacao">Indicação</SelectItem>
                        <SelectItem value="outros">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="interest">Interesse</Label>
                  <Input {...registerLead("interest")} placeholder="Produto ou serviço de interesse" />
                </div>
                <div>
                  <Label htmlFor="notes">Observações</Label>
                  <Textarea {...registerLead("notes")} placeholder="Observações adicionais" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="submit" disabled={createLeadMutation.isPending}>
                    {createLeadMutation.isPending ? "Salvando..." : "Salvar Lead"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">47</div>
            <p className="text-xs text-muted-foreground">
              +12 novos esta semana
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa Conversão</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23%</div>
            <p className="text-xs text-muted-foreground">
              +3% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faturamento</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ 145.2k</div>
            <p className="text-xs text-muted-foreground">
              Meta: R$ 180k
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ 12.5k</div>
            <p className="text-xs text-muted-foreground">
              +8% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="leads" className="space-y-4">
        <TabsList>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="orcamentos">Orçamentos</TabsTrigger>
          <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
          <TabsTrigger value="crm">CRM</TabsTrigger>
        </TabsList>

        <TabsContent value="leads" className="space-y-4">
          <div className="grid gap-4">
            {leads.map((lead) => (
              <Card key={lead.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{lead.name}</CardTitle>
                      <CardDescription>{lead.email} • {lead.phone}</CardDescription>
                    </div>
                    <Badge variant={getStageColor(lead.stage)}>
                      {lead.stage}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Origem</p>
                      <p className="font-semibold">{lead.source}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Interesse</p>
                      <p className="font-semibold">{lead.interest}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Valor Estimado</p>
                      <p className="font-semibold">R$ {lead.value.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Criado em</p>
                      <p className="font-semibold">{new Date(lead.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="orcamentos" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Orçamentos</CardTitle>
              <CardDescription>
                Gerencie orçamentos e propostas comerciais
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Lista de orçamentos será implementada aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pedidos" className="space-y-4">
          <div className="grid gap-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">Pedido #{order.id}</CardTitle>
                      <CardDescription>{order.customerName}</CardDescription>
                    </div>
                    <Badge variant={getStatusColor(order.status)}>
                      {order.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Tipo</p>
                      <p className="font-semibold">{order.type}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total</p>
                      <p className="font-semibold">R$ {order.total.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Entrega</p>
                      <p className="font-semibold">{new Date(order.dueDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="crm" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>CRM & Atendimento</CardTitle>
              <CardDescription>
                Sistema de atendimento e relacionamento com clientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Sistema de CRM será implementado aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Comercial;