import { useEffect, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle, Factory, History, Package } from "lucide-react";
import { ProductionOrderCard } from "@/modules/operacional/producao/nicho/madereira/components/ProductionOrderCard";
import { QualityControlCard } from "@/modules/operacional/producao/nicho/madereira/components/QualityControlCard";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { TABLES } from "@/core/utils/supabase-tables";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import ProducaoMoveis from "@/modules/operacional/producao/nicho/moveis/pages/ProducaoMoveis";

type CompanyScopeData = ReturnType<typeof useCompanyScope>["data"];

/**
 * Keeps company-niche routing isolated from the Madeiras production hooks.
 * Switching the company can therefore mount a different page without changing
 * the hook sequence of the currently mounted component.
 */
const Producao = () => {
  const { data: companyData, isLoading: isCompanyScopeLoading } = useCompanyScope();

  if (isCompanyScopeLoading) {
    return <ProducaoLoading />;
  }

  if (companyData?.companyCode?.toUpperCase() === "MOVEIS") {
    return <ProducaoMoveis />;
  }

  return <ProducaoMadeiras companyData={companyData} />;
};

const ProducaoLoading = () => (
  <ModularLayout>
    <div className="flex h-[calc(100vh-7rem)] items-center justify-center text-muted-foreground">
      Carregando produção…
    </div>
  </ModularLayout>
);

const ProducaoMadeiras = ({ companyData }: { companyData: CompanyScopeData }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("orders");

  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    if (tab === 'quality' || tab === 'history' || tab === 'orders') {
      setActiveTab(tab);
    }
  }, [location.search]);

  const companyId = companyData?.companyId;

  // Buscar ordens de produção COM DADOS DO CLIENTE
  const { data: productionOrders, isLoading, error } = useQuery({
    queryKey: ['production-orders', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Buscar controles de qualidade
  const { data: qualityChecks = [] } = useQuery({
    queryKey: ['quality-checks', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_QUALITY_CONTROL)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Buscar histórico de produção
  const { data: productionHistory = [] } = useQuery({
    queryKey: ['production-history', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_ORDER_HISTORY)
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Mutation para atualizar status da ordem
  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, status, notes }: { orderId: string; status: string; notes?: string }) => {
      const updateData: unknown = { 
        status,
        updated_at: new Date().toISOString()
      };
      
      if (notes) {
        updateData.issue_notes = notes;
      }

      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .update(updateData)
        .eq('id', orderId)
        .select();

      if (error) throw error;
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
        .from(TABLES.PRODUCTION_ORDERS)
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

      const { data: productionOrder, error: orderLookupError } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .select('*')
        .eq('id', orderId)
        .single();

      if (orderLookupError) throw new Error(`Não foi possível buscar dados da ordem: ${orderLookupError.message}`);
      if (!productionOrder) throw new Error('Ordem de produção não encontrada');

      const qualityPayload = {
          production_order_id: orderId,
          hub_company_id: companyId,
          customer_id: productionOrder.customer_id,
          inspector_id: user?.id,
          status: action === 'approve' ? 'approved' : action === 'revision' ? 'revision' : 'rejected',
          inspection_notes: inspectionNotes,
          issues_found: issuesFound,
          inspected_at: new Date().toISOString(),
      };

      const { data: existingQualityCheck, error: existingQualityError } = await supabase
        .from(TABLES.PRODUCTION_QUALITY_CONTROL)
        .select('id')
        .eq('production_order_id', orderId)
        .maybeSingle();

      if (existingQualityError) throw existingQualityError;

      const { error: qcError } = existingQualityCheck?.id
        ? await supabase
            .from(TABLES.PRODUCTION_QUALITY_CONTROL)
            .update(qualityPayload)
            .eq('id', existingQualityCheck.id)
        : await supabase
            .from(TABLES.PRODUCTION_QUALITY_CONTROL)
            .insert({
              id: crypto.randomUUID(),
              ...qualityPayload,
            });

      if (qcError) throw qcError;

      if (action === 'approve') {
        // P0 G3 - Se for Móveis, usamos o FurniturePDFService para formatar o endereço correto
        const isMoveis = companyData?.companyCode?.toUpperCase() === 'MOVEIS';
        let formattedAddress = productionOrder.delivery_address || 'Endereço a definir';
        
        if (isMoveis && (productionOrder as any).mod_crm_customers) {
          const { formatCustomerAddress } = await import('@/modules/comercial/vendas/nicho/moveis/services/FurniturePDFService');
          formattedAddress = formatCustomerAddress((productionOrder as any).mod_crm_customers);
        }

        const quoteIdFromNotes = String(productionOrder.issue_notes || '').match(/\[CRM_QUOTE:([^\]]+)\]/)?.[1] || null;
        let quoteReference = productionOrder.order_number || productionOrder.quote_number || null;
        if (!quoteReference && quoteIdFromNotes) {
          const { data: quoteRef } = await supabase
            .from(TABLES.QUOTES)
            .select('quote_number, order_number')
            .eq('id', quoteIdFromNotes)
            .maybeSingle();
          quoteReference = quoteRef?.order_number || quoteRef?.quote_number || null;
        }

        const { error: deliveryError } = await supabase
          .from(TABLES.LOGISTICS_DELIVERIES)
          .insert({
            id: crypto.randomUUID(),
            hub_company_id: companyId!,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            order_id: productionOrder.order_id || null,
            customer_id: productionOrder.customer_id,
            mod_customer_id: productionOrder.mod_customer_id,
            delivery_address: formattedAddress,
            customer_phone: productionOrder.customer_phone || '',
            payment_terms: productionOrder.payment_terms,
            status: 'pending',
            notes: `Aprovado no Controle de Qualidade\nProduto: ${productionOrder.product_name}\nQuantidade: ${productionOrder.quantity}\nOrdem de Produção: ${orderId}\nPedido/Orçamento: ${quoteReference || 'S/N'}`,
            dof_number: productionOrder.dof_number || null,
            dof_color_tag: productionOrder.dof_color_tag || null,
          });

        if (deliveryError) throw new Error(`Não foi possível criar a entrega na logística: ${deliveryError.message}`);

        const { error: finalizeError } = await supabase
          .from(TABLES.PRODUCTION_ORDERS)
          .update({ 
            status: 'finalizado',
          })
          .eq('id', orderId);

        if (finalizeError) console.error('[Producao] ❌ Erro ao finalizar ordem:', finalizeError);
      }

      if (action === 'reject') {
        const { error: updateError } = await supabase
          .from(TABLES.PRODUCTION_ORDERS)
          .update({
            status: 'produzindo',
            issue_notes: `❌ Reprovado no controle de qualidade: ${issuesFound}`
          })
          .eq('id', orderId);

        if (updateError) throw updateError;
      } else if (action === 'revision') {
        const { error: updateError } = await supabase
          .from(TABLES.PRODUCTION_ORDERS)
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

  const ordersInQualityCheck = productionOrders?.filter(o => o.status === 'quality_check') || [];

  const tabTriggerClass = "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex items-center gap-2";

  return (
    <ModularLayout>
      <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
            
            {/* Header Sticky */}
            <div className="flex-shrink-0 px-4 pt-3 pb-0 border-b border-border bg-muted/40 backdrop-blur-sm relative min-h-[60px] flex items-end justify-center z-10">
              
              {/* Left: Title */}
              <div className="absolute left-4 top-1/2 -translate-y-[calc(50%-1px)] flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-8 w-8 hover:bg-muted/50"
                  onClick={() => navigate('/home')}
                  title="Voltar"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                
                <div className="h-8 w-px bg-border/50 hidden md:block" />
                
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-orange-500/10 rounded-lg">
                    <Factory className="h-5 w-5 text-orange-500" />
                  </div>
                  <div className="flex flex-col">
                    <h1 className="text-sm font-semibold text-foreground leading-none">Produção</h1>
                    <span className="text-xs text-muted-foreground mt-0.5">Gestão Fabril</span>
                  </div>
                </div>
              </div>

              {/* Center: Tabs */}
              <TabsList className="bg-transparent h-auto p-0 gap-4">
                <TabsTrigger value="orders" className={tabTriggerClass}>
                  <Package className="h-4 w-4" />
                  <span>Ordens</span>
                </TabsTrigger>
                <TabsTrigger value="quality" className={tabTriggerClass}>
                  <CheckCircle className="h-4 w-4" />
                  <span>Qualidade</span>
                  {ordersInQualityCheck.length > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 bg-amber-500 text-white text-[10px] rounded-full">
                      {ordersInQualityCheck.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="history" className={tabTriggerClass}>
                  <History className="h-4 w-4" />
                  <span>Histórico</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden relative">
              <TabsContent value="orders" className="h-full m-0 data-[state=inactive]:hidden">
                <div className="h-full overflow-y-auto p-4 md:p-6 space-y-6">
                  <div className="flex items-center space-x-4 mb-4">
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
                </div>
              </TabsContent>

              <TabsContent value="quality" className="h-full m-0 data-[state=inactive]:hidden">
                <div className="h-full overflow-y-auto p-4 md:p-6 space-y-6">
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
                </div>
              </TabsContent>

              <TabsContent value="history" className="h-full m-0 data-[state=inactive]:hidden">
                <div className="h-full overflow-y-auto p-4 md:p-6 space-y-6">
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
                          {productionHistory.map((entry: unknown) => {
                            const order = productionOrders?.find((o: unknown) => o.id === entry.production_order_id);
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
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </ModularLayout>
  );
};

export default Producao;
