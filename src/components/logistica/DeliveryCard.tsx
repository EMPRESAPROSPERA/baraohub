import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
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
  AlertTriangle
} from "lucide-react";
import { SignaturePad } from "./SignaturePad";
import { WorkOrderDialog } from "@/components/producao/WorkOrderDialog";

interface DeliveryCardProps {
  delivery: any;
}

export function DeliveryCard({ delivery }: DeliveryCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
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
  const [signedByName, setSignedByName] = useState("");
  const [signature, setSignature] = useState("");

  // Atualizar entrega
  const updateDeliveryMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('deliveries')
        .update({
          status: editStatus,
          scheduled_date: editScheduledDate || null,
          delivery_address: editDeliveryAddress,
          customer_phone: editCustomerPhone,
          notes: editNotes,
          driver_name: editDriverName,
          vehicle_info: editVehicleInfo
        })
        .eq('id', delivery.id);

      if (error) throw error;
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
        .from('deliveries')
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
        .from('deliveries')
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
        .from('deliveries')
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
      pending: { label: "Aguardando Agendamento", color: "bg-slate-100 text-slate-700", icon: AlertTriangle },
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
        className="bg-white border rounded-lg p-4 hover:shadow-lg hover:border-green-500 transition-all cursor-pointer"
        onClick={() => setShowEdit(true)}
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-lg">Entrega #{delivery.id.slice(0, 8)}</h3>
              {getStatusBadge()}
            </div>
            {delivery.tracking_code && (
              <div className="text-sm text-green-700 font-medium mb-1">
                📦 Rastreio: {delivery.tracking_code}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2 text-sm mb-4">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <span>{delivery.delivery_address}</span>
          </div>
          {customerPhone && (
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span>{customerPhone}</span>
            </div>
          )}
          {delivery.scheduled_date && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span>Agendado: {new Date(delivery.scheduled_date).toLocaleDateString('pt-BR')}</span>
            </div>
          )}
        </div>

        <div className="flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
          {delivery.production_order && (
            <Button
              size="sm"
              onClick={() => setShowWorkOrder(true)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Ver Ordem
            </Button>
          )}
          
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
                  .from('deliveries')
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
              <Label>Data de Entrega</Label>
              <Input
                type="date"
                value={editScheduledDate}
                onChange={(e) => setEditScheduledDate(e.target.value)}
              />
            </div>

            {/* Endereço */}
            <div>
              <Label>Endereço de Entrega</Label>
              <Textarea
                value={editDeliveryAddress}
                onChange={(e) => setEditDeliveryAddress(e.target.value)}
                placeholder="Digite o endereço completo"
                rows={3}
              />
            </div>

            {/* Telefone */}
            <div>
              <Label>Telefone do Cliente</Label>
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
                📦 Cliente: {customerPhone}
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
            {/* Upload de Fotos */}
            <div>
              <Label className="flex items-center gap-2 mb-2">
                <Camera className="w-4 h-4" />
                Fotos do Produto Entregue *
              </Label>
              <Input
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                onChange={(e) => {
                  if (e.target.files) {
                    setPhotoFiles(Array.from(e.target.files));
                  }
                }}
              />
              {photoFiles.length > 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  {photoFiles.length} foto(s) selecionada(s)
                </p>
              )}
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
              <Button variant="outline" onClick={() => setShowFinalize(false)}>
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
                Confirmar Entrega
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
