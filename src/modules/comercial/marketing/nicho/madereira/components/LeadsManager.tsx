import { useCallback, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Textarea } from "@/core/ui/library/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { useToast } from "@/core/ui/hooks/useToast";
import { useModalState } from "@/core/ui/hooks";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit, Eye, Mail, Phone, Plus } from "lucide-react";

interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  source: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  conversion_value: number;
  status: string;
  notes?: string;
  created_at: string;
  campaign_id?: string;
  landing_page_id?: string;
}

interface LeadForm {
  name: string;
  email: string;
  phone?: string;
  source: string;
  notes?: string;
  status: string;
}

const LeadsManager = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isOpen, open, close } = useModalState();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [leadForm, setLeadForm] = useState<LeadForm>({
    name: "",
    email: "",
    phone: "",
    source: "",
    notes: "",
    status: "new"
  });

  // Fetch leads
  const { data: leads, isLoading } = useQuery({
    queryKey: ['marketing-leads'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('marketing_leads')
        .select('*')
        .eq('hub_company_id', profile?.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Create lead mutation
  const createLeadMutation = useMutation({
    mutationFn: async (data: LeadForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_leads')
        .insert([{
          ...data,
          company_id: profile?.company_id
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lead criado",
        description: "O lead foi registrado com sucesso.",
      });
      close();
      setLeadForm({
        name: "",
        email: "",
        phone: "",
        source: "",
        notes: "",
        status: "new"
      });
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar lead",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update lead status mutation
  const updateLeadMutation = useMutation({
    mutationFn: async ({ leadId, status, notes }: { leadId: string; status: string; notes?: string }) => {
      const updateData: unknown = { status };
      if (notes !== undefined) updateData.notes = notes;

      const { error } = await supabase
        .from('marketing_leads')
        .update(updateData)
        .eq('id', leadId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lead atualizado",
        description: "O status do lead foi atualizado com sucesso.",
      });
      setSelectedLead(null);
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar lead",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleCreateLead = useCallback(() => {
    if (!leadForm.name || !leadForm.email || !leadForm.source) {
      toast({
        title: "Campos obrigatórios",
        description: "Nome, email e fonte são obrigatórios.",
        variant: "destructive",
      });
      return;
    }
    createLeadMutation.mutate(leadForm);
  }, [leadForm, toast, createLeadMutation]);

  const getStatusBadgeVariant = useCallback((status: string) => {
    switch (status) {
      case 'new': return 'default';
      case 'contacted': return 'secondary';
      case 'qualified': return 'outline';
      case 'converted': return 'default';
      case 'lost': return 'destructive';
      default: return 'default';
    }
  }, []);

  const getStatusLabel = useCallback((status: string) => {
    switch (status) {
      case 'new': return 'Novo';
      case 'contacted': return 'Contatado';
      case 'qualified': return 'Qualificado';
      case 'converted': return 'Convertido';
      case 'lost': return 'Perdido';
      default: return status;
    }
  }, []);

  const leadStats = useMemo(() => [
    { label: "Total", status: null, count: leads?.length || 0 },
    { label: "Novos", status: "new", count: leads?.filter(l => l.status === 'new').length || 0 },
    { label: "Contatados", status: "contacted", count: leads?.filter(l => l.status === 'contacted').length || 0 },
    { label: "Qualificados", status: "qualified", count: leads?.filter(l => l.status === 'qualified').length || 0 },
    { label: "Convertidos", status: "converted", count: leads?.filter(l => l.status === 'converted').length || 0 }
  ], [leads]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Leads de Marketing</h2>
          <p className="text-muted-foreground">Gerencie e acompanhe seus leads capturados</p>
        </div>
        <Dialog open={isOpen} onOpenChange={(newOpen) => newOpen ? open() : close()}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Lead
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Novo Lead</DialogTitle>
              <DialogDescription>
                Registre um novo lead manualmente no sistema
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={leadForm.name}
                  onChange={(e) => setLeadForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Nome completo do lead"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={leadForm.email}
                  onChange={(e) => setLeadForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="email@exemplo.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Telefone</Label>
                <Input
                  id="phone"
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="(11) 99999-9999"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="source">Fonte *</Label>
                <Select onValueChange={(value) => setLeadForm(prev => ({ ...prev, source: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a fonte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Meta Ads">Meta Ads</SelectItem>
                    <SelectItem value="Google Ads">Google Ads</SelectItem>
                    <SelectItem value="Landing Page">Landing Page</SelectItem>
                    <SelectItem value="Organic">Orgânico</SelectItem>
                    <SelectItem value="Email Marketing">Email Marketing</SelectItem>
                    <SelectItem value="Referral">Indicação</SelectItem>
                    <SelectItem value="Other">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Observações</Label>
                <Textarea
                  id="notes"
                  value={leadForm.notes}
                  onChange={(e) => setLeadForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Informações adicionais sobre o lead"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={close}>
                  Cancelar
                </Button>
                <Button onClick={handleCreateLead} disabled={createLeadMutation.isPending}>
                  {createLeadMutation.isPending ? "Salvando..." : "Salvar Lead"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lead Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {leadStats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stat.count}</div>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Leads Table */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Leads</CardTitle>
          <CardDescription>Todos os leads capturados pelas campanhas de marketing</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Carregando leads...</div>
          ) : leads?.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Nenhum lead encontrado</p>
              <p className="text-sm text-muted-foreground mt-2">Leads serão registrados automaticamente quando as campanhas estiverem ativas</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Fonte</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads?.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>{lead.email}</TableCell>
                    <TableCell>{lead.phone || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{lead.source}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(lead.status)}>
                        {getStatusLabel(lead.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(lead.created_at).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLead(lead)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {lead.email && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(`mailto:${lead.email}`, '_blank')}
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        )}
                        {lead.phone && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(`tel:${lead.phone}`, '_blank')}
                          >
                            <Phone className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Lead Details Dialog */}
      {selectedLead && (
        <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Detalhes do Lead</DialogTitle>
              <DialogDescription>
                Informações completas e ações para este lead
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nome</Label>
                  <p className="font-semibold">{selectedLead.name}</p>
                </div>
                <div>
                  <Label>Email</Label>
                  <p className="font-semibold">{selectedLead.email}</p>
                </div>
                <div>
                  <Label>Telefone</Label>
                  <p className="font-semibold">{selectedLead.phone || '-'}</p>
                </div>
                <div>
                  <Label>Fonte</Label>
                  <p className="font-semibold">{selectedLead.source}</p>
                </div>
                <div>
                  <Label>Status Atual</Label>
                  <Badge variant={getStatusBadgeVariant(selectedLead.status)}>
                    {getStatusLabel(selectedLead.status)}
                  </Badge>
                </div>
                <div>
                  <Label>Data de Cadastro</Label>
                  <p className="font-semibold">
                    {new Date(selectedLead.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>

              {(selectedLead.utm_source || selectedLead.utm_medium || selectedLead.utm_campaign) && (
                <div>
                  <Label>Dados UTM</Label>
                  <div className="text-sm space-y-1">
                    {selectedLead.utm_source && <p>Source: {selectedLead.utm_source}</p>}
                    {selectedLead.utm_medium && <p>Medium: {selectedLead.utm_medium}</p>}
                    {selectedLead.utm_campaign && <p>Campaign: {selectedLead.utm_campaign}</p>}
                  </div>
                </div>
              )}

              {selectedLead.notes && (
                <div>
                  <Label>Observações</Label>
                  <p className="text-sm">{selectedLead.notes}</p>
                </div>
              )}

              <div>
                <Label>Alterar Status</Label>
                <Select
                  value={selectedLead.status}
                  onValueChange={(status) => {
                    updateLeadMutation.mutate({
                      leadId: selectedLead.id,
                      status
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Novo</SelectItem>
                    <SelectItem value="contacted">Contatado</SelectItem>
                    <SelectItem value="qualified">Qualificado</SelectItem>
                    <SelectItem value="converted">Convertido</SelectItem>
                    <SelectItem value="lost">Perdido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default LeadsManager;