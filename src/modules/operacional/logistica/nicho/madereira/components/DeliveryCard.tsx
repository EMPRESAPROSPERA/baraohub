import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Truck, 
  MapPin, 
  Calendar, 
  Phone, 
  Send,
  Camera,
  CheckCircle,
  AlertTriangle,
  User,
  Package
} from "lucide-react";
import { SignaturePad } from "./SignaturePad";
import { WorkOrderDialog } from "@/modules/operacional/producao/nicho/madereira/components/WorkOrderDialog";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";

/**
 * Formata uma data no formato YYYY-MM-DD para DD/MM/YYYY
 * Evita problemas de fuso horário ao parsear como data local
 */
function formatDateLocal(dateString: string | null | undefined): string {
  if (!dateString) return '';
  
  // Se já está no formato YYYY-MM-DD, parsear como local
  if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    const [year, month, day] = dateString.split('-');
    // Criar data local (não UTC) para evitar problemas de fuso horário
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return date.toLocaleDateString('pt-BR');
  }
  
  // Fallback para outras formatos
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR');
}

interface DeliveryCardProps {
  delivery: any;
}

export function DeliveryCard({ delivery }: DeliveryCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDetails, setShowDetails] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showWorkOrder, setShowWorkOrder] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showTracking, setShowTracking] = useState(false);
  const [showFinalize, setShowFinalize] = useState(false);
  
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
        .from('mod_logistica_entregas')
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
    onError: (error: any) => {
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
        .from('mod_logistica_entregas')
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
    onError: (error: any) => {
      toast({
        title: "Erro ao agendar entrega",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Gerar código de rastreio
  const generateTrackingMutation = useMutation({
    mutationFn: async () => {
      const trackingCode = `BR${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      
      const { error } = await supabase
        .from('mod_logistica_entregas')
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
    onError: (error: any) => {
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
        .from('mod_logistica_entregas')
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
    onError: (error: any) => {
      toast({
        title: "Erro ao finalizar entrega",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const getStatusBadge = () => {
    const configs: Record<string, { label: string; color: string; icon: any }> = {
      pending: { label: "Aguardando Agendamento", color: "bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground", icon: AlertTriangle },
      separacao: { label: "Em Separação", color: "bg-blue-100 text-blue-700", icon: Calendar },
      carregado: { label: "Carregado", color: "bg-purple-100 text-purple-700", icon: Truck },
      in_transit: { label: "Em Trânsito", color: "bg-orange-100 text-orange-700", icon: Truck },
      delivered: { label: "Entregue", color: "bg-green-100 text-green-700", icon: CheckCircle },
    };
    const config = configs[delivery.status] || configs.pending;
    const Icon = config.icon;
    return (
      <Badge className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  return (
    <>
      <div 
        className="bg-background dark:bg-background border rounded-lg p-4 hover:shadow-lg hover:border-green-500 transition-all cursor-pointer"
        onClick={() => setShowDetails(true)}
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-lg">Entrega #{delivery.id.slice(0, 8)}</h3>
              {getStatusBadge()}
              {delivery.dof_lote_id && (
                <DofIntegrationBadge 
                  lote={{ 
                    dof_number: delivery.dof_number, 
                    color_tag: delivery.dof_color_tag 
                  }} 
                />
              )}
            </div>
            {/* Mostrar endereço específico da entrega apenas se for válido */}
            {delivery.delivery_address && 
             delivery.delivery_address !== delivery.customer?.name && 
             delivery.delivery_address !== "Endereço a definir" && (
              <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span className="font-medium text-foreground">
                  {delivery.delivery_address}
                </span>
              </div>
            )}
            {delivery.tracking_code && (
              <div className="text-sm text-green-700 font-medium mb-1">
                📦 Rastreio: {delivery.tracking_code}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2 text-sm mb-4">
          {delivery.customer && (
            <div className="flex items-start gap-2 p-2 bg-green-50 rounded border border-green-200">
              <User className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-semibold text-green-900">{delivery.customer.name}</p>
                {/* Mostrar telefone do cliente apenas se não houver telefone específico da entrega */}
                {!delivery.customer_phone && delivery.customer.phone && (
                  <p className="text-xs text-green-700">{delivery.customer.phone}</p>
                )}
              </div>
            </div>
          )}
          
          {delivery.payment_terms && (
            <div className="flex items-center gap-2 text-green-700">
              <span className="text-xs font-medium">💰 Pagamento:</span>
              <span className="text-xs">{delivery.payment_terms}</span>
            </div>
          )}

          {/* Endereço de entrega - só mostrar se for um endereço válido (não o nome do cliente) */}
          {delivery.delivery_address && 
           delivery.delivery_address !== delivery.customer?.name && 
           delivery.delivery_address !== "Endereço a definir" && (
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <span>{delivery.delivery_address}</span>
            </div>
          )}
          
          {/* Mostrar aviso se endereço não foi definido */}
          {(!delivery.delivery_address || 
            delivery.delivery_address === "Endereço a definir" || 
            delivery.delivery_address === delivery.customer?.name) && (
            <div className="flex items-start gap-2 p-2 bg-amber-50 dark:bg-amber-950/30 rounded border border-amber-200 dark:border-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              <span className="text-xs text-amber-800 dark:text-amber-200">
                {delivery.delivery_address === delivery.customer?.name 
                  ? "⚠️ Endereço não informado (mostrando nome do cliente)" 
                  : "⚠️ Endereço a definir"}
              </span>
            </div>
          )}

          {/* Telefone específico da entrega (se diferente do cliente) */}
          {delivery.customer_phone && (
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span>{delivery.customer_phone}</span>
              {delivery.customer_phone !== delivery.customer?.phone && (
                <span className="text-xs text-muted-foreground">(contato da entrega)</span>
              )}
            </div>
          )}
          {delivery.scheduled_date && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span>Agendado: {formatDateLocal(delivery.scheduled_date)}</span>
            </div>
          )}
        </div>

        <div className="flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
          {delivery.status === 'pending' && (
            <Button
              size="sm"
              onClick={() => setShowSchedule(true)}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Agendar Entrega
            </Button>
          )}

          {delivery.status === 'separacao' && (
            <Button
              size="sm"
              onClick={() => setShowTracking(true)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Send className="w-4 h-4 mr-2" />
              Gerar Rastreio
            </Button>
          )}

          {delivery.status === 'carregado' && (
            <Button
              size="sm"
              onClick={() => {
                supabase
                  .from('mod_logistica_entregas')
                  .update({ status: 'in_transit' })
                  .eq('id', delivery.id)
                  .then(() => queryClient.invalidateQueries({ queryKey: ['deliveries'] }));
              }}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <Truck className="w-4 h-4 mr-2" />
              Iniciar Entrega
            </Button>
          )}

          {delivery.status === 'in_transit' && (
            <Button
              size="sm"
              onClick={() => setShowFinalize(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Finalizar Entrega
            </Button>
          )}
        </div>
      </div>

      {/* Dialog Detalhes Completos da Entrega */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Truck className="w-6 h-6 text-pink-500" />
              Detalhes da Entrega #{delivery.id.slice(0, 8)}
            </DialogTitle>
            <DialogDescription>
              Informações completas do pedido, cliente e entrega
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Status */}
            <div className="flex items-center gap-3">
              <Label>Status Atual:</Label>
              {getStatusBadge()}
            </div>

            {/* Código de Rastreio */}
            {delivery.tracking_code && (
              <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <Label className="text-green-700 dark:text-green-300 mb-2 block">Código de Rastreio</Label>
                <p className="font-mono font-bold text-xl text-green-900 dark:text-green-100">{delivery.tracking_code}</p>
                {delivery.tracking_sent_at && (
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    Enviado em {new Date(delivery.tracking_sent_at).toLocaleString('pt-BR')}
                  </p>
                )}
              </div>
            )}

            {/* Informações do Cliente */}
            {delivery.customer && (
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-green-600" />
                  Dados do Cliente
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Nome</Label>
                    <p className="font-medium">{delivery.customer.name}</p>
                  </div>
                  {delivery.customer.document && (
                    <div>
                      <Label className="text-xs text-muted-foreground">CPF/CNPJ</Label>
                      <p className="font-medium">{delivery.customer.document}</p>
                    </div>
                  )}
                  {delivery.customer.phone && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Telefone</Label>
                      <p className="font-medium">{delivery.customer.phone}</p>
                    </div>
                  )}
                  {delivery.customer.email && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Email</Label>
                      <p className="font-medium">{delivery.customer.email}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Dados da Ordem de Produção */}
            {delivery.production_order && (
              <div className="border rounded-lg p-4 bg-green-50 dark:bg-green-950/30">
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <Package className="w-5 h-5 text-green-600" />
                  Ordem de Produção
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Produto</Label>
                    <p className="font-medium text-green-900 dark:text-green-100">{delivery.production_order.product_name}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Quantidade</Label>
                    <p className="font-medium">{delivery.production_order.quantity} unidades</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Status Produção</Label>
                    <p className="font-medium">{delivery.production_order.status}</p>
                  </div>
                  {delivery.production_order.created_at && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Criado em</Label>
                      <p className="font-medium">{new Date(delivery.production_order.created_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                  )}
                </div>
                {delivery.production_order.execution_process && (
                  <div className="mt-3 pt-3 border-t">
                    <Label className="text-xs text-muted-foreground">Observações</Label>
                    <p className="text-sm mt-1">{delivery.production_order.execution_process}</p>
                  </div>
                )}
                <Button
                  size="sm"
                  onClick={() => setShowWorkOrder(true)}
                  className="mt-3 bg-green-600 hover:bg-green-700"
                >
                  Ver Ordem Completa
                </Button>
              </div>
            )}

            {/* Informações de Entrega */}
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-pink-500" />
                Informações de Entrega
              </h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Endereço de Entrega</Label>
                  <p className="font-medium">{delivery.delivery_address}</p>
                </div>
                {delivery.customer_phone && (
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Telefone
                    </Label>
                    <p className="font-medium">{delivery.customer_phone}</p>
                  </div>
                )}
                {delivery.scheduled_date && (
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Data Agendada
                    </Label>
                    <p className="font-medium">{formatDateLocal(delivery.scheduled_date)}</p>
                  </div>
                )}
                {delivery.payment_terms && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Condições de Pagamento</Label>
                    <p className="font-medium">{delivery.payment_terms}</p>
                  </div>
                )}
                {delivery.driver_name && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Motorista</Label>
                    <p className="font-medium">{delivery.driver_name}</p>
                  </div>
                )}
                {delivery.vehicle_info && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Veículo</Label>
                    <p className="font-medium">{delivery.vehicle_info}</p>
                  </div>
                )}
                {delivery.notes && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Observações</Label>
                    <p className="text-sm whitespace-pre-wrap">{delivery.notes}</p>
                  </div>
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

            {/* Botões de Ação */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowDetails(false)}>
                Fechar
              </Button>
              <Button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDetails(false);
                  setShowEdit(true);
                }}
                className="bg-green-600 hover:bg-green-700"
              >
                Editar Entrega
              </Button>
            </div>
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
                className="w-full p-2 border rounded-md"
              >
                <option value="pending">Aguardando Agendamento</option>
                <option value="separacao">Em Separação</option>
                <option value="carregado">Carregado</option>
                <option value="in_transit">Em Trânsito</option>
                <option value="delivered">Entregue</option>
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
    </>
  );
}
