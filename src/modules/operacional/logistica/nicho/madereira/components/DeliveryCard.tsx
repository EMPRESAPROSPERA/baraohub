import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  Camera,
  CheckCircle,
  Clock,
  ClipboardCheck,
  Edit,
  MapPin,
  Package,
  Phone,
  Printer,
  Trash2,
  Truck,
  User
} from "lucide-react";
import { SignaturePad } from "./SignaturePad";
import { WorkOrderDialog } from "@/modules/operacional/producao/nicho/madereira/components/WorkOrderDialog";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";
import { formatDateLocal } from "@/core/utils/formatters";
import { Card, CardContent } from "@/core/ui/library/card";
import { openMoveisPrintDocument } from "@/modules/operacional/producao/nicho/moveis/utils/printDocument";

interface DeliveryCardProps {
  delivery: any;
  onDelete?: () => void;
  triggerOnly?: boolean;
}

const toDateTimeLocalValue = (date = new Date()) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

export function getScheduleDeliveryErrorMessage(error: unknown, isMoveisDelivery: boolean): string {
  const message = error instanceof Error
    ? error.message
    : typeof error === "object" && error !== null && "message" in error
      ? String(error.message ?? "")
      : String(error ?? "");
  const isMoveisPlanningOrReleaseError = /plano|pagamento|sinal|libera(?:r|ç|c)|fulfillment/i.test(message);

  if (isMoveisDelivery && isMoveisPlanningOrReleaseError) {
    return "Entrega ainda não foi liberada pelo administrador. Solicite a liberação antes de agendar.";
  }

  return message || "Não foi possível agendar a entrega.";
}

export function DeliveryCard({ delivery, onDelete, triggerOnly }: DeliveryCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDetails, setShowDetails] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showWorkOrder, setShowWorkOrder] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showTracking, setShowTracking] = useState(false);
  const [showFinalize, setShowFinalize] = useState(false);
  const [showPaperConfirmation, setShowPaperConfirmation] = useState(false);
  
  // Estados de edição
  const [editStatus, setEditStatus] = useState(delivery.status);
  const [editScheduledDate, setEditScheduledDate] = useState(delivery.scheduled_date || "");
  const [editDeliveryAddress, setEditDeliveryAddress] = useState(delivery.delivery_address || "");
  const [editCustomerPhone, setEditCustomerPhone] = useState(delivery.customer_phone || "");
  const [editNotes, setEditNotes] = useState(delivery.notes || "");
  const [editDriverName, setEditDriverName] = useState(delivery.driver_name || "");
  const [editVehicleInfo, setEditVehicleInfo] = useState(delivery.vehicle_info || "");
  
  const [scheduledDate, setScheduledDate] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState(delivery.delivery_address || "");
  const [customerPhone, setCustomerPhone] = useState(delivery.customer_phone || "");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [signedByName, setSignedByName] = useState("");
  const [signature, setSignature] = useState("");
  const [paperSignedByName, setPaperSignedByName] = useState("");
  const [paperSignedAt, setPaperSignedAt] = useState(() => toDateTimeLocalValue());
  const [paperDriverNotes, setPaperDriverNotes] = useState("");
  const isMoveisDelivery = delivery.is_moveis_delivery === true;

  // Capturar foto da câmera
  const handleTakePhoto = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    
    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files[0]) {
        const file = target.files[0];
        setPhotoFiles(prev => [...prev, file]);
        
        // Criar URL para preview
        const url = URL.createObjectURL(file);
        setPhotoUrls(prev => [...prev, url]);
        
        toast({
          title: "📸 Foto Capturada!",
          description: `Total de ${photoFiles.length + 1} foto(s)`,
        });
      }
    };
    
    input.click();
  };

  // Remover foto
  const handleRemovePhoto = (index: number) => {
    setPhotoFiles(prev => prev.filter((_, i) => i !== index));
    setPhotoUrls(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  // Atualizar entrega
  const updateDeliveryMutation = useMutation({
    mutationFn: async () => {
      console.log('📝 Atualizando entrega:', delivery.id);
      
      const { data, error } = await supabase
        .from(TABLES.LOGISTICS_DELIVERIES)
        .update({
          status: editStatus,
          scheduled_date: editScheduledDate || null,
          delivery_address: editDeliveryAddress,
          customer_phone: editCustomerPhone,
          notes: editNotes,
          driver_name: editDriverName,
          vehicle_info: editVehicleInfo,
          updated_at: new Date().toISOString()
        })
        .eq('id', delivery.id)
        .select();

      if (error) {
        console.error('❌ Erro ao atualizar entrega:', error);
        throw error;
      }
      
      console.log('✅ Entrega atualizada:', data);
      return data;
    },
    onSuccess: () => {
      toast({
        title: "✅ Entrega Atualizada!",
        description: "As informações foram atualizadas com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setShowEdit(false);
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao atualizar entrega",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Agendar entrega
  const scheduleDeliveryMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from(TABLES.LOGISTICS_DELIVERIES)
        .update({
          status: 'separacao',
          scheduled_date: scheduledDate,
          delivery_address: deliveryAddress,
          customer_phone: customerPhone
        })
        .eq('id', delivery.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "✅ Entrega Agendada!",
        description: `Entrega agendada para ${new Date(scheduledDate).toLocaleDateString('pt-BR')}`,
      });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setShowSchedule(false);
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao agendar entrega",
        description: getScheduleDeliveryErrorMessage(error, isMoveisDelivery),
        variant: "destructive",
      });
    }
  });

  // Gerar código de rastreio
  const generateTrackingMutation = useMutation({
    mutationFn: async () => {
      const trackingCode = `BR${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      
      const { error } = await supabase
        .from(TABLES.LOGISTICS_DELIVERIES)
        .update({
          status: 'carregado',
          tracking_code: trackingCode,
          tracking_sent_at: new Date().toISOString()
        })
        .eq('id', delivery.id);

      if (error) throw error;

      // TODO: Enviar WhatsApp com código de rastreio
      
      return trackingCode;
    },
    onSuccess: (trackingCode) => {
      toast({
        title: "✅ Código de Rastreio Gerado!",
        description: `Código ${trackingCode} será enviado para ${customerPhone}`,
      });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setShowTracking(false);
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao gerar código",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Finalizar entrega
  const finalizeDeliveryMutation = useMutation({
    mutationFn: async () => {
      // Upload das fotos
      const photoUrls: string[] = [];
      for (const file of photoFiles) {
        const fileName = `${delivery.id}/${Date.now()}-${file.name}`;
        const { data, error } = await supabase.storage
          .from('delivery-photos')
          .upload(fileName, file);

        if (error) throw error;
        
        const { data: urlData } = supabase.storage
          .from('delivery-photos')
          .getPublicUrl(fileName);
        
        photoUrls.push(urlData.publicUrl);
      }

      const { error } = await supabase
        .from(TABLES.LOGISTICS_DELIVERIES)
        .update({
          status: 'delivered',
          delivery_date: new Date().toISOString().split('T')[0],
          delivery_photos: photoUrls,
          signature_data: signature,
          signed_by_name: signedByName,
          signed_at: new Date().toISOString()
        })
        .eq('id', delivery.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "✅ Entrega Finalizada!",
        description: "Entrega concluída com sucesso com fotos e assinatura.",
      });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setShowFinalize(false);
      setPhotoFiles([]);
      setSignature("");
      setSignedByName("");
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao finalizar entrega",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Baixa simples para entregas de Moveis feitas em ordem impressa.
  const confirmPaperDeliveryMutation = useMutation({
    mutationFn: async () => {
      if (!isMoveisDelivery) {
        throw new Error("Baixa em papel disponivel apenas para entregas de Moveis.");
      }

      const signedAtIso = new Date(paperSignedAt).toISOString();
      const deliveryDate = signedAtIso.split("T")[0];
      const paperNote = [
        "",
        "--- Baixa de entrega em papel ---",
        `Recebido por: ${paperSignedByName}`,
        `Data/hora: ${new Date(signedAtIso).toLocaleString("pt-BR")}`,
        paperDriverNotes ? `Observacoes do entregador: ${paperDriverNotes}` : null,
      ].filter(Boolean).join("\n");

      const { error } = await supabase
        .from(TABLES.LOGISTICS_DELIVERIES)
        .update({
          status: 'delivered',
          delivery_date: deliveryDate,
          signed_by_name: paperSignedByName,
          signed_at: signedAtIso,
          notes: `${delivery.notes || ""}${paperNote}`,
          updated_at: new Date().toISOString()
        })
        .eq('id', delivery.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "✅ Entrega baixada!",
        description: "A baixa em papel foi registrada com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setShowPaperConfirmation(false);
      setPaperSignedByName("");
      setPaperSignedAt(toDateTimeLocalValue());
      setPaperDriverNotes("");
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao baixar entrega",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: "Agendando", color: "bg-yellow-500" },
    separacao: { label: "Em Separação", color: "bg-blue-500" },
    carregado: { label: "Carregado", color: "bg-orange-500" },
    in_transit: { label: "Em Trânsito", color: "bg-purple-500" },
    delivered: { label: "Entregue", color: "bg-green-500" },
  };

  const handlePrintMoveisDeliveryOrder = () => {
    if (!isMoveisDelivery) return;
    openMoveisPrintDocument("delivery", delivery.id);
  };
  const productionProductName = isMoveisDelivery
    ? delivery.moveis_product_name || delivery.production_order?.item_principal || delivery.production_order?.product_name
    : delivery.production_order?.product_name;
  const safeProductName = isMoveisDelivery && typeof productionProductName === 'string' && productionProductName.startsWith('ORC-')
    ? delivery.moveis_order_items?.find((item: any) => item?.product_name && !String(item.product_name).startsWith('ORC-'))?.product_name
    : productionProductName;

  return (
    <>
      {triggerOnly ? (
        <Button variant="outline" size="sm" onClick={() => setShowDetails(true)}>
          Detalhes
        </Button>
      ) : (
      <Card className={`overflow-hidden transition-all duration-300 hover:shadow-lg border-l-4 ${statusMap[delivery.status]?.color || 'border-gray-500'}`}>

        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${statusMap[delivery.status]?.color || 'bg-gray-500'} text-white`}>
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">
                    {delivery.customer?.name || 'Cliente não identificado'}
                  </h3>
                  <div className="flex items-center gap-4 mt-1">
                    <Badge variant="outline" className="text-xs">
                      ID: {delivery.id.substring(0, 8)}
                    </Badge>
                    <Badge className={`${statusMap[delivery.status]?.color || 'bg-gray-500'}`}>
                      {statusMap[delivery.status]?.label || delivery.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div className="flex items-start gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-1 flex-shrink-0" />
                  <span className="line-clamp-2">{delivery.delivery_address || 'Endereço a definir'}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Agendado: {delivery.scheduled_date ? format(new Date(delivery.scheduled_date), 'dd/MM/yyyy') : 'Aguardando'}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{delivery.customer_phone || 'Telefone não informado'}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Package className="h-4 w-4" />
                  <span>Ordem: {delivery.production_order?.order_number || 'Sem OP vinculada'}</span>
                </div>
                {isMoveisDelivery && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Package className="h-4 w-4" />
                    <span>Produto: {safeProductName || 'Produto não identificado'}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap md:flex-nowrap items-center gap-2 justify-end">
              {isMoveisDelivery && (
                <Button variant="outline" size="sm" onClick={handlePrintMoveisDeliveryOrder}>
                  <Printer className="h-4 w-4 mr-2" />
                  Imprimir OE
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setShowDetails(true)}>
                Detalhes
              </Button>
              {onDelete && (
                <Button variant="destructive" size="icon" onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      )}



      {/* Modal de Detalhes Completo */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex justify-between items-center pr-8">
              <div>
                <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                  <Truck className="h-6 w-6 text-primary" />
                  Detalhes da Entrega
                </DialogTitle>
                <DialogDescription>
                  Visualize todas as informações e gerencie o fluxo logístico
                </DialogDescription>
              </div>
              <Badge className={statusMap[delivery.status]?.color}>
                {statusMap[delivery.status]?.label}
              </Badge>
            </div>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Informações Básicas */}
              <div className="space-y-6">
                <div className="bg-muted/30 p-4 rounded-xl space-y-4">
                  <h3 className="font-semibold flex items-center gap-2 border-b pb-2">
                    <MapPin className="h-4 w-4" /> Dados de Destino
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Cliente</Label>
                      <p className="font-medium text-lg">{delivery.customer?.name}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Endereço de Entrega</Label>
                      <p className="text-sm">{delivery.delivery_address}</p>
                    </div>
                    {isMoveisDelivery && (
                      <div>
                        <Label className="text-xs text-muted-foreground">Produto</Label>
                        <p className="text-sm font-medium">{safeProductName || 'Produto não identificado'}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-muted-foreground">Telefone</Label>
                        <p className="text-sm flex items-center gap-2">
                          <Phone className="h-3 w-3 text-primary" />
                          {delivery.customer_phone || 'Não informado'}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Data Agendada</Label>
                        <p className="text-sm flex items-center gap-2">
                          <Calendar className="h-3 w-3 text-primary" />
                          {delivery.scheduled_date ? format(new Date(delivery.scheduled_date), 'dd/MM/yyyy') : 'Não agendado'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botões de Ação Rápida */}
                <div className="grid grid-cols-2 gap-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start h-auto py-3 px-4"
                    onClick={() => setShowEdit(true)}
                  >
                    <div className="text-left">
                      <p className="text-xs opacity-70">Ações</p>
                      <p className="font-semibold">Editar Entrega</p>
                    </div>
                  </Button>

                  {delivery.status === 'pending' && (
                    <Button 
                      variant="default"
                      className="w-full justify-start h-auto py-3 px-4 bg-yellow-600 hover:bg-yellow-700"
                      onClick={() => setShowSchedule(true)}
                    >
                      <div className="text-left">
                        <p className="text-xs opacity-70">Logística</p>
                        <p className="font-semibold">Agendar Entrega</p>
                      </div>
                    </Button>
                  )}

                  {delivery.status === 'separacao' && (
                    <Button 
                      className="w-full justify-start h-auto py-3 px-4 bg-blue-600 hover:bg-blue-700"
                      onClick={() => setShowEdit(true)} // No editar você muda o status
                    >
                      <div className="text-left">
                        <p className="text-xs opacity-70">Fluxo</p>
                        <p className="font-semibold">Carregado</p>
                      </div>
                    </Button>
                  )}

                  {delivery.status === 'carregado' && (
                    <Button 
                      className="w-full justify-start h-auto py-3 px-4 bg-orange-600 hover:bg-orange-700"
                      onClick={() => setShowTracking(true)}
                    >
                      <div className="text-left">
                        <p className="text-xs opacity-70">Cliente</p>
                        <p className="font-semibold">Enviar Rastreio</p>
                      </div>
                    </Button>
                  )}

                  {delivery.status === 'in_transit' && (
                    <Button 
                      className="w-full justify-start h-auto py-3 px-4 bg-green-600 hover:bg-green-700"
                      onClick={() => setShowFinalize(true)}
                    >
                      <div className="text-left">
                        <p className="text-xs opacity-70">Finalização</p>
                        <p className="font-semibold">Confirmar Entrega</p>
                      </div>
                    </Button>
                  )}

                  {isMoveisDelivery && delivery.status !== 'delivered' && (
                    <Button
                      className="w-full justify-start h-auto py-3 px-4 bg-green-700 hover:bg-green-800"
                      onClick={() => setShowPaperConfirmation(true)}
                    >
                      <div className="text-left">
                        <p className="text-xs opacity-70">Papel</p>
                        <p className="font-semibold">Baixar Entrega</p>
                      </div>
                    </Button>
                  )}

                  {isMoveisDelivery && (
                    <Button
                      variant="outline"
                      className="w-full justify-start h-auto py-3 px-4"
                      onClick={handlePrintMoveisDeliveryOrder}
                    >
                      <div className="text-left">
                        <p className="text-xs opacity-70">Documento</p>
                        <p className="font-semibold">Imprimir OE</p>
                      </div>
                    </Button>
                  )}
                </div>
              </div>

              {/* Segunda Coluna - Detalhes Adicionais */}
              <div className="space-y-6">
                <div className="bg-muted/30 p-4 rounded-xl space-y-4">
                  <h3 className="font-semibold flex items-center gap-2 border-b pb-2">
                    <Truck className="h-4 w-4" /> Informações de Transporte
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Motorista</Label>
                      <p className="text-sm">{delivery.driver_name || 'Não atribuído'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Veículo</Label>
                      <p className="text-sm">{delivery.vehicle_info || 'Não informado'}</p>
                    </div>
                  </div>
                  {delivery.tracking_code && (
                    <div className="mt-2 p-2 bg-primary/10 rounded border border-primary/20">
                      <Label className="text-xs text-primary">Código de Rastreio</Label>
                      <p className="font-mono text-sm tracking-widest">{delivery.tracking_code}</p>
                    </div>
                  )}
                </div>

                {/* Notas e Observações */}
                <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                  <h3 className="font-semibold text-sm">Observações</h3>
                  <div className="text-sm text-muted-foreground bg-background p-3 rounded border min-h-[60px]">
                    {delivery.notes || 'Sem observações adicionais.'}
                  </div>
                </div>

                {/* OP Vinculada */}
                {delivery.production_order && (
                  <Button 
                    variant="outline" 
                    className="w-full flex items-center justify-between group"
                    onClick={() => setShowWorkOrder(true)}
                  >
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-primary" />
                      <span>
                        {isMoveisDelivery
                          ? `OS ${delivery.production_order.quote_number || delivery.production_order.id?.substring(0, 8) || ''}`
                          : `Ordem de Produção #${delivery.production_order.order_number}`}
                      </span>
                    </div>
                    <ArrowUpDown className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Button>
                )}
              </div>
            </div>

            {/* Fotos da Entrega */}
            {delivery.delivery_photos && delivery.delivery_photos.length > 0 && (
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-blue-500" />
                  Fotos da Entrega
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {delivery.delivery_photos.map((url: string, index: number) => (
                    <img 
                      key={index}
                      src={url} 
                      alt={`Foto ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => window.open(url, '_blank')}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Assinatura Digital */}
            {delivery.signature_data && (
              <div className="border rounded-lg p-4 bg-blue-50 dark:bg-blue-950/30">
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                  Assinatura Digital
                </h3>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Recebido por</Label>
                    <p className="font-medium">{delivery.signed_by_name}</p>
                  </div>
                  {delivery.signed_at && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Data/Hora</Label>
                      <p className="font-medium">{new Date(delivery.signed_at).toLocaleString('pt-BR')}</p>
                    </div>
                  )}
                  <div className="bg-white dark:bg-background rounded-lg border p-2">
                    <img 
                      src={delivery.signature_data} 
                      alt="Assinatura"
                      className="max-h-32 mx-auto"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* DOF Integration */}
            {delivery.dof_lote_id && (
              <div className="border rounded-lg p-4 bg-amber-50 dark:bg-amber-950/30">
                <h3 className="font-semibold text-lg mb-3">Rastreamento DOF</h3>
                <DofIntegrationBadge 
                  lote={{ 
                    dof_number: delivery.dof_number, 
                    color_tag: delivery.dof_color_tag 
                  }} 
                />
                <p className="text-sm text-muted-foreground mt-2">
                  Este produto está vinculado a um lote DOF para rastreabilidade de madeira nativa.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end gap-3 pt-4 border-t">
            <Button variant="ghost" onClick={() => setShowDetails(false)}>
              Fechar Documento
            </Button>
            {onDelete && (
              <Button 
                size="icon"
                variant="destructive"
                className="ml-auto"
                onClick={() => {
                  setShowDetails(false);
                  onDelete();
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Editar Entrega */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Entrega</DialogTitle>
            <DialogDescription>
              Atualize as informações da entrega e altere o status conforme necessário
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Status */}
            <div>
              <Label>Status da Entrega</Label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className={isMoveisDelivery
                  ? "w-full rounded-md border border-input bg-background p-2 text-foreground"
                  : "w-full p-2 border rounded-md"}
              >
                <option className={isMoveisDelivery ? "bg-background text-foreground" : undefined} value="pending">Aguardando Agendamento</option>
                <option className={isMoveisDelivery ? "bg-background text-foreground" : undefined} value="separacao">Em Separação</option>
                <option className={isMoveisDelivery ? "bg-background text-foreground" : undefined} value="carregado">Carregado</option>
                <option className={isMoveisDelivery ? "bg-background text-foreground" : undefined} value="in_transit">Em Trânsito</option>
                <option className={isMoveisDelivery ? "bg-background text-foreground" : undefined} value="delivered">Entregue</option>
              </select>
            </div>

            {/* Data Agendada */}
            <div>
              <Label>Data de Entrega *</Label>
              <Input
                type="date"
                value={editScheduledDate}
                onChange={(e) => setEditScheduledDate(e.target.value)}
              />
            </div>

            {/* Endereço */}
            <div>
              <Label>Endereço de Entrega *</Label>
              <Textarea
                value={editDeliveryAddress}
                onChange={(e) => setEditDeliveryAddress(e.target.value)}
                placeholder="Digite o endereço completo"
                rows={3}
              />
            </div>

            {/* Telefone */}
            <div>
              <Label>Telefone do Cliente *</Label>
              <Input
                type="tel"
                value={editCustomerPhone}
                onChange={(e) => setEditCustomerPhone(e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>

            {/* Motorista */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nome do Motorista</Label>
                <Input
                  value={editDriverName}
                  onChange={(e) => setEditDriverName(e.target.value)}
                  placeholder="Nome do motorista"
                />
              </div>
              <div>
                <Label>Veículo / Placa</Label>
                <Input
                  value={editVehicleInfo}
                  onChange={(e) => setEditVehicleInfo(e.target.value)}
                  placeholder="Ex: Caminhão ABC-1234"
                />
              </div>
            </div>

            {/* Notas */}
            <div>
              <Label>Observações</Label>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Observações sobre a entrega"
                rows={3}
              />
            </div>

            {/* Código de Rastreio (somente leitura) */}
            {delivery.tracking_code && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <Label className="text-green-700">Código de Rastreio</Label>
                <p className="font-mono font-semibold text-green-900">{delivery.tracking_code}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowEdit(false)}>
                Cancelar
              </Button>
              <Button
                onClick={() => updateDeliveryMutation.mutate()}
                disabled={updateDeliveryMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                Salvar Alterações
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Ordem de Serviço */}
      {delivery.production_order && (
        <WorkOrderDialog
          order={delivery.production_order}
          open={showWorkOrder}
          onOpenChange={setShowWorkOrder}
        />
      )}

      {/* Dialog Agendar Entrega */}
      <Dialog open={showSchedule} onOpenChange={setShowSchedule}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agendar Entrega</DialogTitle>
            <DialogDescription>
              Defina a data de entrega e confirme os dados do cliente
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Data de Entrega *</Label>
              <Input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Endereço de Entrega *</Label>
              <Textarea
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Digite o endereço completo"
                rows={3}
              />
            </div>
            <div>
              <Label>Telefone do Cliente *</Label>
              <Input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSchedule(false)}>
                Cancelar
              </Button>
              <Button
                onClick={() => scheduleDeliveryMutation.mutate()}
                disabled={!scheduledDate || !deliveryAddress || !customerPhone || scheduleDeliveryMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                Confirmar Agendamento
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Gerar Rastreio */}
      <Dialog open={showTracking} onOpenChange={setShowTracking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gerar Código de Rastreio</DialogTitle>
            <DialogDescription>
              O código será enviado automaticamente para o cliente via WhatsApp
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm text-green-800">
                📞 Cliente: {customerPhone}
              </p>
              <p className="text-sm text-green-800">
                📍 Endereço: {deliveryAddress}
              </p>
              <p className="text-sm text-green-800">
                📅 Data: {scheduledDate && new Date(scheduledDate).toLocaleDateString('pt-BR')}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowTracking(false)}>
                Cancelar
              </Button>
              <Button
                onClick={() => generateTrackingMutation.mutate()}
                disabled={generateTrackingMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                Gerar e Enviar Código
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Finalizar Entrega */}
      <Dialog open={showFinalize} onOpenChange={setShowFinalize}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Finalizar Entrega</DialogTitle>
            <DialogDescription>
              Faça upload das fotos do produto entregue e capture a assinatura digital
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Fotos do Produto Entregue */}
            <div>
              <Label className="flex items-center gap-2 mb-3">
                <Camera className="w-4 h-4" />
                Fotos do Produto Entregue *
              </Label>
              
              <div className="space-y-3">
                {/* Preview das fotos */}
                {photoUrls.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {photoUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img 
                          src={url} 
                          alt={`Foto ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg border-2 border-green-200"
                        />
                        <button
                          onClick={() => handleRemovePhoto(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Botões de ação */}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={handleTakePhoto}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Tirar Foto
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.multiple = true;
                      input.onchange = (e: Event) => {
                        const target = e.target as HTMLInputElement;
                        if (target.files) {
                          const newFiles = Array.from(target.files);
                          setPhotoFiles(prev => [...prev, ...newFiles]);
                          
                          newFiles.forEach(file => {
                            const url = URL.createObjectURL(file);
                            setPhotoUrls(prev => [...prev, url]);
                          });
                          
                          toast({
                            title: "📸 Fotos Adicionadas!",
                            description: `Total de ${photoFiles.length + newFiles.length} foto(s)`,
                          });
                        }
                      };
                      input.click();
                    }}
                  >
                    Galeria
                  </Button>
                </div>

                {photoFiles.length > 0 && (
                  <p className="text-sm text-green-700 font-medium">
                    ✓ {photoFiles.length} foto(s) selecionada(s)
                  </p>
                )}
              </div>
            </div>

            {/* Nome do Responsável */}
            <div>
              <Label>Nome do Responsável pela Obra / Cliente *</Label>
              <Input
                value={signedByName}
                onChange={(e) => setSignedByName(e.target.value)}
                placeholder="Nome completo de quem recebeu"
              />
            </div>

            {/* Assinatura Digital */}
            <SignaturePad
              onSave={(data) => setSignature(data)}
              onClear={() => setSignature("")}
            />

            {signature && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Assinatura confirmada
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowFinalize(false);
                  setPhotoFiles([]);
                  setPhotoUrls([]);
                  setSignature("");
                  setSignedByName("");
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={() => finalizeDeliveryMutation.mutate()}
                disabled={
                  !photoFiles.length ||
                  !signedByName ||
                  !signature ||
                  finalizeDeliveryMutation.isPending
                }
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {finalizeDeliveryMutation.isPending ? "Finalizando..." : "Confirmar Entrega"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Baixa em Papel - Somente Moveis */}
      {isMoveisDelivery && (
        <Dialog open={showPaperConfirmation} onOpenChange={setShowPaperConfirmation}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Baixar entrega em papel</DialogTitle>
              <DialogDescription>
                Registre a entrega realizada a partir da Ordem de Entrega impressa.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Recebido por *</Label>
                <Input
                  value={paperSignedByName}
                  onChange={(e) => setPaperSignedByName(e.target.value)}
                  placeholder="Nome de quem recebeu"
                />
              </div>
              <div>
                <Label>Data/hora da entrega *</Label>
                <Input
                  type="datetime-local"
                  value={paperSignedAt}
                  onChange={(e) => setPaperSignedAt(e.target.value)}
                />
              </div>
              <div>
                <Label>Observacoes do entregador</Label>
                <Textarea
                  value={paperDriverNotes}
                  onChange={(e) => setPaperDriverNotes(e.target.value)}
                  placeholder="Anotacoes feitas na ordem impressa"
                  rows={4}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowPaperConfirmation(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => confirmPaperDeliveryMutation.mutate()}
                  disabled={!paperSignedByName || !paperSignedAt || confirmPaperDeliveryMutation.isPending}
                  className="bg-green-700 hover:bg-green-800"
                >
                  <ClipboardCheck className="w-4 h-4 mr-2" />
                  {confirmPaperDeliveryMutation.isPending ? "Baixando..." : "Confirmar baixa"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
