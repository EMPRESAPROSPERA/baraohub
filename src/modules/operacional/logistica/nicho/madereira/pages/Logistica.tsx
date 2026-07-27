import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpDown, LayoutGrid, List, Package, Printer, Trash2, Truck } from "lucide-react";
import { DeliveryCard } from "@/modules/operacional/logistica/nicho/madereira/components/DeliveryCard";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { TABLES } from "@/core/utils/supabase-tables";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/core/ui/library/table";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/core/ui/library/badge";
import { openMoveisPrintDocument } from "@/modules/operacional/producao/nicho/moveis/utils/printDocument";

const Logistica = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"card" | "table">("table");
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "created_at",
    direction: "desc"
  });

  // Usar useCompanyScope para garantir consistência com resto da aplicação
  const { data: companyData, isLoading: isScopeLoading } = useCompanyScope();
  const companyId = companyData?.companyId;
  const isMoveis = companyData?.companyCode?.toUpperCase() === "MOVEIS";

  // Buscar entregas e enriquecer com dados completos
  const { data: deliveries, isLoading: isDeliveriesLoading, refetch } = useQuery({
    queryKey: ['deliveries', companyId, companyData?.companyCode],
    queryFn: async () => {
      console.log('🚚 Buscando entregas para company:', companyId, companyData?.companyCode);
      
      const { data: deliveriesData, error } = await supabase
        .from(TABLES.DELIVERIES)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Erro ao buscar entregas:', error);
        throw error;
      }

      // ✅ DEDUPLICAÇÃO: Remover duplicatas por ID antes de enriquecer
      const uniqueDeliveries = Array.from(
        new Map((deliveriesData || []).map(d => [d.id, d])).values()
      );
      
      console.log(`[Logística] 📦 ${deliveriesData?.length || 0} entregas encontradas, ${uniqueDeliveries.length} únicas após deduplicação`);

      // Enriquecer com dados completos
      const enrichedDeliveries = await Promise.all(
        uniqueDeliveries.map(async (delivery) => {
          const enrichedDelivery: any = { ...delivery };

          // A tela já está limitada à empresa selecionada. Em Móveis, toda
          // entrega desta lista pode emitir a OE, inclusive os registros
          // históricos que ainda não trazem o marcador da OS em observações.
          enrichedDelivery.is_moveis_delivery = isMoveis;

          try {
            // Buscar dados do cliente (priorizar mod_customer_id, depois customer_id legado)
            const customerId = delivery.mod_customer_id || delivery.customer_id;
            if (customerId) {
              // Buscar de mod_comercial_clientes
              let { data: customer, error } = await supabase
                .from(TABLES.CLIENTES)
                .select('id, name, phone, email, street_type, street_name, number, complement, neighborhood, city, state, zip_code, full_address')
                .eq('id', customerId)
                .maybeSingle();
              
              // Buscar também de mod_comercial_contacts para mesclar dados (phone/email)
              const { data: contact } = await supabase
                .from(TABLES.ATTENDANCE_CONTACTS)
                .select('*')
                .eq('id', customerId)
                .maybeSingle();
              
              // Compor endereço a partir das colunas reais da view
              const composeAddress = (c: any) => {
                if (!c) return null;
                if (c.full_address) return c.full_address;
                const parts = [
                  [c.street_type, c.street_name].filter(Boolean).join(' '),
                  c.number,
                  c.complement,
                  c.neighborhood,
                  c.city,
                  c.state,
                  c.zip_code,
                ].filter(Boolean);
                return parts.length ? parts.join(', ') : null;
              };
              const customerAddress = composeAddress(customer);
              
              // Mesclar dados
              if (customer && contact) {
                customer = {
                  ...customer,
                  address: customerAddress || (contact as any).address || null,
                  phone: customer.phone || (contact as any).phone || null,
                  email: customer.email || (contact as any).email || null,
                };
              } else if (contact && !customer) {
                customer = contact;
              } else if (customer) {
                (customer as any).address = customerAddress;
              }
              
              if (customer) {
                enrichedDelivery.customer = customer;
                
                // ✅ Usar endereço do cliente se delivery_address estiver vazio ou genérico
                const addr = (customer as any).address;
                if (addr && 
                    (!delivery.delivery_address || 
                     delivery.delivery_address === "Endereço a definir" ||
                     delivery.delivery_address === "Endereço a ser definido" ||
                     delivery.delivery_address === customer.name)) {
                  enrichedDelivery.delivery_address = addr;
                }
              }
            }

            // Móveis uses the structured relation first. Legacy notes remain a
            // compatibility fallback only for deliveries created before the FK.
            const legacyOrderMatch = delivery.notes?.match(/(?:ID OP:|da OS)\s*([a-f0-9-]{36})/i);
            const productionOrderId = delivery.production_order_id || legacyOrderMatch?.[1];

            if (isMoveis && productionOrderId) {
                const { data: moveisOrder } = await supabase
                  .from('vw_mod_production_orders_moveis' as any)
                  .select('*')
                  .eq('id', productionOrderId)
                  .maybeSingle();

                const { data: moveisItems } = await supabase
                  .from('vw_mod_production_order_items_moveis' as any)
                  .select('product_name, quantity')
                  .eq('production_order_id', productionOrderId)
                  .order('created_at', { ascending: true });

                const moveisOrderData = moveisOrder as any;
                const cleanProductName = (value: unknown) => {
                  const name = typeof value === 'string' ? value.trim() : '';
                  return name && !name.toUpperCase().startsWith('ORC-') ? name : null;
                };
                const firstItem = Array.isArray(moveisItems) ? moveisItems[0] : null;
                const firstValidItemName = Array.isArray(moveisItems)
                  ? moveisItems
                      .map((item: any) => cleanProductName(item?.product_name))
                      .find(Boolean)
                  : null;
                const productName =
                  cleanProductName(moveisOrderData?.item_principal) ||
                  firstValidItemName ||
                  'Produto não identificado';

                enrichedDelivery.moveis_product_name = productName;
                enrichedDelivery.moveis_order_items = moveisItems || [];
                enrichedDelivery.production_order = moveisOrder
                  ? {
                      ...moveisOrderData,
                      product_name: productName,
                      quantity: moveisOrderData.quantidade_total || firstItem?.quantity || null,
                    }
                  : null;
            } else if (!isMoveis && legacyOrderMatch) {
                const { data: productionOrder } = await supabase
                  .from(TABLES.PRODUCTION_ORDERS)
                  .select('*')
                  .eq('id', legacyOrderMatch[1])
                  .maybeSingle();

                enrichedDelivery.production_order = productionOrder;
            }
          } catch (err) {
            console.error('[Logística] ❌ Erro ao enriquecer entrega:', delivery.id, err);
          }

          return enrichedDelivery;
        })
      );
      
      console.log('✅ Entregas enriquecidas:', enrichedDeliveries.length, 'para', companyData?.companyCode);
      return enrichedDeliveries;
    },
    enabled: !!companyId
  });

  // Filtrar e Ordenar entregas
  const filteredDeliveries = deliveries
    ?.filter(delivery => 
      selectedStatus === "all" || delivery.status === selectedStatus
    )
    // Deduplicar por ID para garantir que não há duplicatas
    ?.filter((delivery, index, self) => 
      index === self.findIndex(d => d.id === delivery.id)
    )
    // Ordenar
    ?.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (!aValue) return 1;
      if (!bValue) return -1;
      
      if (sortConfig.direction === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  const toggleSort = (key: string) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc"
    }));
  };

  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: "Agendar", color: "bg-yellow-500" },
    separacao: { label: "Separação", color: "bg-blue-500" },
    carregado: { label: "Carregado", color: "bg-purple-500" },
    in_transit: { label: "Em Trânsito", color: "bg-orange-500" },
    delivered: { label: "Entregue", color: "bg-green-500" },
  };

  const handleDeleteDelivery = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja excluir esta entrega? Isso não afetará a Ordem de Produção original.")) return;

    try {
      const { error } = await supabase
        .from(TABLES.DELIVERIES)
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Entrega excluída",
        description: "A entrega foi removida da logística com sucesso.",
      });

      // Recarregar dados
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    } catch (error: unknown) {
      console.error('Erro ao excluir entrega:', error);
      toast({
        title: "Erro ao excluir",
        description: error.message || "Não foi possível excluir a entrega.",
        variant: "destructive",
      });
    }
  };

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
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-red-500 to-pink-500 flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Logística & Entregas</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie entregas aprovadas no controle de qualidade com rastreio, fotos e assinatura digital
        </p>
      </div>

      {/* Filtros e Controles */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Label>Filtrar por status:</Label>
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="pending">Aguardando Agendamento</SelectItem>
              <SelectItem value="separacao">Em Separação</SelectItem>
              <SelectItem value="carregado">Carregado</SelectItem>
              <SelectItem value="in_transit">Em Trânsito</SelectItem>
              <SelectItem value="delivered">Entregue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
          <Button 
            variant={viewMode === "table" ? "secondary" : "ghost"} 
            size="sm" 
            onClick={() => setViewMode("table")}
          >
            <List className="h-4 w-4 mr-2" />
            Tabela
          </Button>
          <Button 
            variant={viewMode === "card" ? "secondary" : "ghost"} 
            size="sm" 
            onClick={() => setViewMode("card")}
          >
            <LayoutGrid className="h-4 w-4 mr-2" />
            Cards
          </Button>
        </div>
      </div>

      {/* Lista de Entregas */}
      <div className="space-y-4">
        {isScopeLoading || isDeliveriesLoading ? (
          <div className="text-center py-12">
            <Truck className="w-12 h-12 mx-auto text-muted-foreground mb-4 animate-pulse" />
            <p className="text-muted-foreground">
              {isScopeLoading ? "Verificando permissões..." : "Carregando entregas..."}
            </p>
            {!isScopeLoading && isDeliveriesLoading && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="mt-4" 
                onClick={() => refetch()}
              >
                Demorando muito? Tentar novamente
              </Button>
            )}
          </div>
        ) : filteredDeliveries?.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma entrega encontrada</h3>
              <p className="text-sm text-muted-foreground">
                As entregas aprovadas no controle de qualidade aparecerão aqui automaticamente
              </p>
            </CardContent>
          </Card>
                ) : viewMode === "table" ? (
          <Card>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="cursor-pointer" onClick={() => toggleSort('created_at')}>
                      Criado em <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </TableHead>
                    <TableHead>Cliente</TableHead>
                    {isMoveis && <TableHead>Produto</TableHead>}
                    <TableHead>Endereço</TableHead>
                    <TableHead className="cursor-pointer" onClick={() => toggleSort('scheduled_date')}>
                      Agendado <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => toggleSort('status')}>
                      Status <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDeliveries?.map((delivery) => (
                    <TableRow key={delivery.id}>
                      <TableCell className="font-medium">
                        {format(new Date(delivery.created_at), 'dd/MM/yy HH:mm')}
                      </TableCell>
                      <TableCell>{delivery.customer?.name || 'Cliente não identificado'}</TableCell>
                      {isMoveis && (
                        <TableCell className="max-w-[180px] truncate">
                          {delivery.moveis_product_name || delivery.production_order?.item_principal || 'Produto não identificado'}
                        </TableCell>
                      )}
                      <TableCell className="max-w-[200px] truncate">{delivery.delivery_address || 'Não informado'}</TableCell>
                      <TableCell>
                        {delivery.scheduled_date ? format(new Date(delivery.scheduled_date), 'dd/MM/yyyy') : 'Não agendado'}
                      </TableCell>
                      <TableCell>
                        <Badge className={`${statusMap[delivery.status]?.color || 'bg-gray-500'}`}>
                          {statusMap[delivery.status]?.label || delivery.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {delivery.is_moveis_delivery === true && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                openMoveisPrintDocument("delivery", delivery.id);
                              }}
                            >
                              <Printer className="h-4 w-4 mr-2" />
                              Imprimir OE
                            </Button>
                          )}
                          <DeliveryCard delivery={delivery} triggerOnly={true} />
                          <Button 
                            variant="destructive" 
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteDelivery(delivery.id);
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
            </div>
          </Card>
        ) : (
          filteredDeliveries?.map((delivery) => (
            <DeliveryCard key={delivery.id} delivery={delivery} onDelete={() => handleDeleteDelivery(delivery.id)} />
          ))
        )}
      </div>
    </div>
  );
};

export default Logistica;
