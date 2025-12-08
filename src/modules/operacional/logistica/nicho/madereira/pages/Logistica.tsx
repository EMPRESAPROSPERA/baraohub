import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Truck, ArrowLeft, Package } from "lucide-react";
import { DeliveryCard } from "@/modules/operacional/logistica/nicho/madereira/components/DeliveryCard";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { TABLES } from "@/core/utils/supabase-tables";

const Logistica = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Usar useCompanyScope para garantir consistência com resto da aplicação
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  // Buscar entregas e enriquecer com dados completos
  const { data: deliveries, isLoading } = useQuery({
    queryKey: ['deliveries', companyId],
    queryFn: async () => {
      console.log('🚚 Buscando entregas para company:', companyId, companyData?.companyCode);
      
      const { data: deliveriesData, error } = await supabase
        .from('mod_logistica_entregas')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Erro ao buscar entregas:', error);
        throw error;
      }

      // Enriquecer com dados completos
      const enrichedDeliveries = await Promise.all(
        (deliveriesData || []).map(async (delivery) => {
          let enrichedDelivery: any = { ...delivery };

          // Buscar dados do cliente (priorizar mod_customer_id, depois customer_id legado)
          const customerId = delivery.mod_customer_id || delivery.customer_id;
          if (customerId) {
            console.log('[Logística] 🔍 Buscando cliente:', customerId);
            const { data: customer, error } = await supabase
              .from(TABLES.CLIENTES)
              .select('*')
              .eq('id', customerId)
              .maybeSingle();
            
            if (error) {
              console.error('[Logística] ❌ Erro ao buscar cliente:', error);
            } else {
              enrichedDelivery.customer = customer;
              console.log('[Logística] ✅ Cliente carregado:', customer?.name);
            }
          }

          // Extrair production_order_id das notes e buscar ordem de produção
          const match = delivery.notes?.match(/ID OP: ([a-f0-9-]+)/);
          if (match) {
            const { data: productionOrder } = await supabase
              .from('mod_producao_ordens')
              .select('*')
              .eq('id', match[1])
              .single();
            
            enrichedDelivery.production_order = productionOrder;
          }

          return enrichedDelivery;
        })
      );
      
      console.log('✅ Entregas enriquecidas:', enrichedDeliveries, 'para', companyData?.companyCode);
      return enrichedDeliveries;
    },
    enabled: !!companyId
  });

  const filteredDeliveries = deliveries?.filter(delivery => 
    selectedStatus === "all" || delivery.status === selectedStatus
  );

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

      {/* Filtro de Status */}
      <div className="flex items-center gap-4 mb-6">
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

      {/* Lista de Entregas */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12">
            <Truck className="w-12 h-12 mx-auto text-muted-foreground mb-4 animate-pulse" />
            <p className="text-muted-foreground">Carregando entregas...</p>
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
        ) : (
          filteredDeliveries?.map((delivery) => (
            <DeliveryCard key={delivery.id} delivery={delivery} />
          ))
        )}
      </div>
    </div>
  );
};

export default Logistica;

