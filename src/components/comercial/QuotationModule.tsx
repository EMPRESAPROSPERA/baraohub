import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Plus, 
  FileText, 
  Edit, 
  Send, 
  Copy,
  Eye,
  Trash2,
  Calculator,
  User
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompany } from '@/contexts/CompanyContext';

interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

interface Quotation {
  id: string;
  number: string;
  lead_name: string;
  lead_phone: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  items: QuotationItem[];
  subtotal: number;
  discount: number;
  total: number;
  observations: string;
  created_at: string;
  valid_until: string;
}

const QuotationModule: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [quotationForm, setQuotationForm] = useState({
    lead_name: '',
    lead_phone: '',
    observations: '',
    valid_until: '',
    discount: 0
  });
  const [items, setItems] = useState<QuotationItem[]>([
    { id: '1', description: '', quantity: 1, unit_price: 0, total: 0 }
  ]);

  const { company } = useCompany();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Mock data - em produção seria uma query real ao Supabase
  const { data: quotations = [] } = useQuery({
    queryKey: ['quotations', company?.id],
    queryFn: async () => {
      // Simulando dados enquanto não temos a tabela
      return [
        {
          id: '1',
          number: 'ORC-2024-001',
          lead_name: 'João Silva',
          lead_phone: '(11) 99999-9999',
          status: 'sent',
          items: [
            { id: '1', description: 'Produto A', quantity: 2, unit_price: 100, total: 200 },
            { id: '2', description: 'Produto B', quantity: 1, unit_price: 150, total: 150 }
          ],
          subtotal: 350,
          discount: 10,
          total: 340,
          observations: 'Prazo de entrega: 7 dias úteis',
          created_at: new Date().toISOString(),
          valid_until: '2024-12-31'
        },
        {
          id: '2',
          number: 'ORC-2024-002',
          lead_name: 'Maria Santos',
          lead_phone: '(11) 88888-8888',
          status: 'draft',
          items: [
            { id: '1', description: 'Serviço X', quantity: 1, unit_price: 500, total: 500 }
          ],
          subtotal: 500,
          discount: 0,
          total: 500,
          observations: '',
          created_at: new Date().toISOString(),
          valid_until: '2024-11-30'
        }
      ] as Quotation[];
    }
  });

  const createQuotationMutation = useMutation({
    mutationFn: async (quotationData: any) => {
      // Em produção seria uma inserção real no Supabase
      console.log('Criando orçamento:', quotationData);
      return quotationData;
    },
    onSuccess: () => {
      toast({
        title: "Orçamento criado!",
        description: "O orçamento foi criado com sucesso."
      });
      setIsCreateDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    }
  });

  const addItem = () => {
    const newItem: QuotationItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      unit_price: 0,
      total: 0
    };
    setItems([...items, newItem]);
  };

  const updateItem = (id: string, field: keyof QuotationItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unit_price') {
          updatedItem.total = updatedItem.quantity * updatedItem.unit_price;
        }
        return updatedItem;
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + item.total, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    return subtotal - quotationForm.discount;
  };

  const resetForm = () => {
    setQuotationForm({
      lead_name: '',
      lead_phone: '',
      observations: '',
      valid_until: '',
      discount: 0
    });
    setItems([{ id: '1', description: '', quantity: 1, unit_price: 0, total: 0 }]);
  };

  const handleCreateQuotation = () => {
    if (!quotationForm.lead_name || items.every(item => !item.description)) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha ao menos o nome do cliente e um item.",
        variant: "destructive"
      });
      return;
    }

    const quotationData = {
      ...quotationForm,
      items: items.filter(item => item.description),
      subtotal: calculateSubtotal(),
      total: calculateTotal(),
      number: `ORC-${new Date().getFullYear()}-${String(quotations.length + 1).padStart(3, '0')}`
    };

    createQuotationMutation.mutate(quotationData);
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      draft: { label: 'Rascunho', variant: 'secondary' as const },
      sent: { label: 'Enviado', variant: 'default' as const },
      approved: { label: 'Aprovado', variant: 'default' as const },
      rejected: { label: 'Rejeitado', variant: 'destructive' as const }
    };
    return statusMap[status as keyof typeof statusMap] || statusMap.draft;
  };

  return (
    <div className="h-full p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Sistema de Orçamentos</h2>
          <p className="text-muted-foreground">Gerencie seus orçamentos e propostas comerciais</p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Orçamento
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Criar Novo Orçamento</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Dados do Cliente */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Dados do Cliente
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="lead_name">Nome do Cliente *</Label>
                      <Input
                        id="lead_name"
                        value={quotationForm.lead_name}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, lead_name: e.target.value }))}
                        placeholder="Nome completo"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lead_phone">Telefone</Label>
                      <Input
                        id="lead_phone"
                        value={quotationForm.lead_phone}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, lead_phone: e.target.value }))}
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="valid_until">Válido até</Label>
                    <Input
                      id="valid_until"
                      type="date"
                      value={quotationForm.valid_until}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, valid_until: e.target.value }))}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Itens do Orçamento */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calculator className="h-5 w-5" />
                      Itens do Orçamento
                    </div>
                    <Button variant="outline" size="sm" onClick={addItem}>
                      <Plus className="h-4 w-4 mr-1" />
                      Adicionar Item
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {items.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-5">
                          <Label>Descrição *</Label>
                          <Input
                            value={item.description}
                            onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                            placeholder="Descrição do produto/serviço"
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Qtd</Label>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Valor Unit.</Label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unit_price}
                            onChange={(e) => updateItem(item.id, 'unit_price', Number(e.target.value))}
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Total</Label>
                          <Input
                            value={`R$ ${item.total.toFixed(2)}`}
                            disabled
                          />
                        </div>
                        <div className="col-span-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeItem(item.id)}
                            disabled={items.length === 1}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Totais */}
                  <div className="mt-6 space-y-2 border-t pt-4">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>R$ {calculateSubtotal().toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Desconto:</span>
                      <div className="flex items-center gap-2">
                        <span>R$</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={quotationForm.discount}
                          onChange={(e) => setQuotationForm(prev => ({ ...prev, discount: Number(e.target.value) }))}
                          className="w-24"
                        />
                      </div>
                    </div>
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total:</span>
                      <span>R$ {calculateTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Observações */}
              <Card>
                <CardContent className="pt-6">
                  <Label htmlFor="observations">Observações</Label>
                  <Textarea
                    id="observations"
                    value={quotationForm.observations}
                    onChange={(e) => setQuotationForm(prev => ({ ...prev, observations: e.target.value }))}
                    placeholder="Informações adicionais, condições de pagamento, prazos..."
                    rows={3}
                  />
                </CardContent>
              </Card>

              {/* Ações */}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleCreateQuotation}>
                  Criar Orçamento
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lista de Orçamentos */}
      <div className="grid gap-4">
        {quotations.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum orçamento ainda</h3>
              <p className="text-muted-foreground mb-4">
                Crie seu primeiro orçamento para começar a gerenciar suas propostas comerciais.
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Orçamento
              </Button>
            </CardContent>
          </Card>
        ) : (
          quotations.map((quotation) => (
            <Card key={quotation.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div>
                      <h3 className="font-semibold">{quotation.number}</h3>
                      <p className="text-sm text-muted-foreground">{quotation.lead_name}</p>
                      <p className="text-xs text-muted-foreground">{quotation.lead_phone}</p>
                    </div>
                    <Badge {...getStatusBadge(quotation.status)}>
                      {getStatusBadge(quotation.status).label}
                    </Badge>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-lg font-bold">R$ {quotation.total.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">
                      {quotation.items.length} item{quotation.items.length > 1 ? 's' : ''}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Send className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default QuotationModule;