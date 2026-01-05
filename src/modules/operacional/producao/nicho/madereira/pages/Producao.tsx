import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Factory, ArrowLeft, CheckCircle, AlertTriangle } from "lucide-react";
import { ProductionOrderCard } from "@/modules/operacional/producao/nicho/madereira/components/ProductionOrderCard";
import { QualityControlCard } from "@/modules/operacional/producao/nicho/madereira/components/QualityControlCard";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

const Producao = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Usar useCompanyScope para garantir consistência com resto da aplicação
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  // Buscar ordens de produção COM DADOS DO CLIENTE
  const { data: productionOrders, isLoading, error } = useQuery({
    queryKey: ['production-orders', companyId],
    queryFn: async () => {
      console.log('[Producao] 🏭 Buscando ordens para company:', companyId);
      
      if (!companyId) {
        console.log('[Producao] ❌ companyId está vazio!');
        return [];
      }
      
      const { data, error } = await supabase
        .from('mod_production_orders')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[Producao] ❌ Erro ao buscar ordens:', error);
        throw error;
      }
      
      console.log('[Producao] ✅ Ordens encontradas:', data?.length || 0);
      console.log('[Producao] 📋 Primeira ordem:', data?.[0]);
      return data;
    },
    enabled: !!companyId
  });

  // Buscar controles de qualidade
  const { data: qualityChecks = [] } = useQuery({
    queryKey: ['quality-checks', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      console.log('[Producao] 🔍 Buscando quality_control para company:', companyId);
      
      // ✅ CORRIGIDO: quality_control usa company_id (sem join com production_orders)
      const { data, error } = await supabase
        .from('mod_production_quality_control')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[Producao] ❌ Erro quality_control:', error);
        throw error;
      }
      
      console.log('[Producao] ✅ Quality checks encontrados:', data?.length || 0);
      return data;
    },
    enabled: !!companyId
  });

  // Buscar histórico de produção
  const { data: productionHistory = [] } = useQuery({
    queryKey: ['production-history', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      console.log('[Producao] 📜 Buscando histórico para company:', companyId);
      
      // ✅ CORRIGIDO: production_history sem join com production_orders (tabela não existe)
      const { data, error } = await supabase
        .from('mod_production_order_history')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('[Producao] ❌ Erro histórico:', error);
        throw error;
      }
      
      console.log('[Producao] ✅ Histórico encontrado:', data?.length || 0);
      return data;
    },
    enabled: !!companyId
  });

  // Mutation para atualizar status da ordem
  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, status, notes }: { orderId: string; status: string; notes?: string }) => {
      const updateData: any = { 
        status,
        updated_at: new Date().toISOString()
      };
      
      if (notes) {
        updateData.issue_notes = notes;
      }

      console.log('🔄 Atualizando ordem:', orderId, 'para status:', status);
      
      const { data, error } = await supabase
        .from('mod_production_orders')
        .update(updateData)
        .eq('id', orderId)
        .select();

      if (error) {
        console.error('❌ Erro ao atualizar ordem:', error);
        throw error;
      }
      
      console.log('✅ Ordem atualizada:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', companyId] });
      queryClient.invalidateQueries({ queryKey: ['production-history', companyId] });
      toast({
        title: "Status atualizado!",
        description: "A ordem de produção foi atualizada com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para deletar ordem de produção
  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const { error } = await supabase
        .schema('mod_production')
        .from('mod_production_orders')
        .delete()
        .eq('id', orderId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', companyId] });
      toast({
        title: "Ordem excluída!",
        description: "A ordem de produção foi excluída com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Mutation para ações de qualidade
  const qualityActionMutation = useMutation({
    mutationFn: async ({ 
      orderId, 
      action, 
      inspectionNotes, 
      issuesFound 
    }: { 
      orderId: string; 
      action: 'approve' | 'reject' | 'revision';
      inspectionNotes: string;
      issuesFound?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();

      // Criar/atualizar registro de controle de qualidade
      const { error: qcError } = await supabase
        .from('mod_production_quality_control')
        .upsert({
          production_order_id: orderId,
          company_id: companyId,
          inspector_id: user?.id,
          status: action === 'approve' ? 'approved' : action === 'revision' ? 'revision' : 'rejected',
          inspection_notes: inspectionNotes,
          issues_found: issuesFound,
          inspected_at: new Date().toISOString(),
        });

      if (qcError) throw qcError;

      // ✅ SE APROVADO, CRIAR ENTREGA EM LOGÍSTICA
      if (action === 'approve') {
        // Buscar dados da ordem de produção
        const { data: productionOrder, error: orderError } = await supabase
          .schema('mod_production')
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .single();

        if (orderError) {
          console.error('[Producao] ❌ Erro ao buscar ordem de produção:', orderError);
          throw new Error(`Não foi possível buscar dados da ordem: ${orderError.message}`);
        }

        if (!productionOrder) {
          throw new Error('Ordem de produção não encontrada');
        }

        // Criar registro em deliveries (logística)
        const { error: deliveryError } = await supabase
          .schema('mod_logistics')
          .from('deliveries')
          .insert({
            company_id: companyId!,
            hub_company_id: companyId!,
            order_id: productionOrder.order_id,
            customer_id: productionOrder.customer_id,
            mod_customer_id: productionOrder.mod_customer_id,
            delivery_address: productionOrder.delivery_address || 'Endereço a definir',
            customer_phone: productionOrder.customer_phone || '',
            payment_terms: productionOrder.payment_terms,
            status: 'pending',
            notes: `✅ Aprovado no Controle de Qualidade\nProduto: ${productionOrder.product_name}\nQuantidade: ${productionOrder.quantity}\nOrdem de Produção: ${orderId}`,
            // ✅ Propagar DOF para rastreabilidade na entrega
            dof_lote_id: productionOrder.dof_lote_id || null,
            dof_number: productionOrder.dof_number || null,
            dof_color_tag: productionOrder.dof_color_tag || null,
          });

        if (deliveryError) {
          console.error('[Producao] ❌ Erro ao criar entrega:', deliveryError);
          throw new Error(`Não foi possível criar a entrega na logística: ${deliveryError.message}`);
        }

        console.log('[Producao] ✅ Entrega criada em logística para ordem:', orderId);

        // Atualizar status da ordem de produção para finalizado
        const { error: finalizeError } = await supabase
          .schema('mod_production')
          .from('orders')
          .update({ 
            status: 'finalizado',
          })
          .eq('id', orderId);

        if (finalizeError) {
          console.error('[Producao] ❌ Erro ao finalizar ordem:', finalizeError);
          // Não lançar erro aqui pois a entrega já foi criada
        }
      }

      // Se reprovado ou em revisão, retornar para produção
      if (action === 'reject') {
        const { error: updateError } = await supabase
          .schema('mod_production')
          .from('orders')
          .update({
            status: 'produzindo',
            issue_notes: `❌ Reprovado no controle de qualidade: ${issuesFound}`
          })
          .eq('id', orderId);

        if (updateError) throw updateError;
      } else if (action === 'revision') {
        const { error: updateError } = await supabase
          .schema('mod_production')
          .from('orders')
          .update({ 
            status: 'produzindo',
            issue_notes: `⚠️ Em revisão - Ajustes solicitados: ${issuesFound}`
          })
          .eq('id', orderId);

        if (updateError) throw updateError;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', companyId] });
      queryClient.invalidateQueries({ queryKey: ['quality-checks', companyId] });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      
      const messages = {
        approve: "Produto aprovado! Uma entrega foi criada automaticamente.",
        reject: "Produto reprovado e retornado para produção.",
        revision: "Produto enviado para revisão na produção."
      };
      
      const titles = {
        approve: "Aprovado!",
        reject: "Reprovado",
        revision: "Em Revisão"
      };
      
      toast({
        title: titles[variables.action],
        description: messages[variables.action],
      });
    },
  });

  const filteredOrders = productionOrders?.filter(order => 
    selectedStatus === "all" || order.status === selectedStatus
  );

  // Ordens aguardando qualidade
  const ordersInQualityCheck = productionOrders?.filter(o => o.status === 'quality_check') || [];

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 flex items-center justify-center">
              <Factory className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Produção</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie ordens de produção, controle de qualidade e cronogramas
        </p>
      </div>

      <Tabs defaultValue="orders" className="space-y-6">
        <TabsList>
          <TabsTrigger value="orders">Ordens de Produção</TabsTrigger>
          <TabsTrigger value="quality">
            Controle de Qualidade
            {ordersInQualityCheck.length > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-amber-500 text-white text-xs rounded-full">
                {ordersInQualityCheck.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>

        {/* Ordens de Produção */}
        <TabsContent value="orders" className="space-y-6">
          <div className="flex items-center space-x-4">
            <Label>Filtrar por status:</Label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="aguardando">Aguardando</SelectItem>
                <SelectItem value="separacao">Separação</SelectItem>
                <SelectItem value="produzindo">Produzindo</SelectItem>
                <SelectItem value="finalizado">Finalizado</SelectItem>
                <SelectItem value="quality_check">Controle Qualidade</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4">
            {isLoading ? (
              <div className="text-center py-8">Carregando ordens de produção...</div>
            ) : error ? (
              <Card>
                <CardContent className="text-center py-8">
                  <AlertTriangle className="w-12 h-12 mx-auto text-destructive mb-4" />
                  <p className="text-destructive">Erro ao carregar ordens: {error.message}</p>
                </CardContent>
              </Card>
            ) : filteredOrders?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Factory className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma ordem de produção encontrada</p>
                </CardContent>
              </Card>
            ) : (
              filteredOrders?.map((order) => (
                <ProductionOrderCard
                  key={order.id}
                  order={order}
                  onStatusUpdate={(orderId, status, notes) => 
                    updateOrderStatusMutation.mutate({ orderId, status, notes })
                  }
                  onQualityAction={(orderId, action, notes) => 
                    qualityActionMutation.mutate({ 
                      orderId, 
                      action, 
                      inspectionNotes: notes,
                      issuesFound: action === 'reject' ? notes : undefined
                    })
                  }
                  onDelete={(orderId) => deleteOrderMutation.mutate(orderId)}
                  onRefresh={() => queryClient.invalidateQueries({ queryKey: ['production-orders'] })}
                  isPending={updateOrderStatusMutation.isPending}
                  isDeleting={deleteOrderMutation.isPending}
                />
              ))
            )}
          </div>
        </TabsContent>

        {/* Controle de Qualidade */}
        <TabsContent value="quality">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Controle de Qualidade
              </CardTitle>
              <CardDescription>
                Ordens aguardando inspeção de qualidade
              </CardDescription>
            </CardHeader>
            <CardContent>
              {ordersInQualityCheck.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma ordem aguardando controle de qualidade</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {ordersInQualityCheck.map((order) => {
                    const qc = qualityChecks.find(q => q.production_order_id === order.id);
                    return (
                      <QualityControlCard
                        key={order.id}
                        productionOrder={order}
                        qualityCheck={qc}
                        onApprove={(notes) => 
                          qualityActionMutation.mutate({
                            orderId: order.id,
                            action: 'approve',
                            inspectionNotes: notes
                          })
                        }
                        onReject={(notes, issues) => 
                          qualityActionMutation.mutate({
                            orderId: order.id,
                            action: 'reject',
                            inspectionNotes: notes,
                            issuesFound: issues
                          })
                        }
                        onRevision={(notes, issues) => 
                          qualityActionMutation.mutate({
                            orderId: order.id,
                            action: 'revision',
                            inspectionNotes: notes,
                            issuesFound: issues
                          })
                        }
                        isPending={qualityActionMutation.isPending}
                      />
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Histórico */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Produção</CardTitle>
              <CardDescription>
                Últimas 50 mudanças de status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {productionHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum histórico disponível
                </div>
              ) : (
                <div className="space-y-3">
                  {productionHistory.map((entry: any) => {
                    // Buscar o nome do produto da ordem de produção correspondente
                    const order = productionOrders?.find((o: any) => o.id === entry.production_order_id);
                    const productName = order?.product_name || 'Produto removido';
                    
                    return (
                    <div key={entry.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">
                          {productName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {entry.previous_status || 'Início'} → {entry.new_status}
                        </p>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground mt-1">{entry.notes}</p>
                        )}
                      </div>
                      <div className="text-right text-sm text-muted-foreground">
                        {new Date(entry.created_at).toLocaleString('pt-BR')}
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Producao;
