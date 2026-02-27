import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCostProfiles } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/useCostProfiles";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const CHANNELS = [
  { value: 'balcao', label: 'Balcão' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'cartao', label: 'Cartão' }
];

export const CostProfilesManager = () => {
  const { data: companyData } = useCompanyScope();
  const { costProfiles, isLoading, createCostProfile, updateCostProfile, deleteCostProfile } = useCostProfiles(companyData?.companyId || null);
  
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    product_id: "",
    channel: "balcao",
    purchase_unit: "",
    purchase_cost: 0,
    freight_cost: 0,
    loss_percent: 0,
    tax_out_percent: 0,
    card_fee_percent: 0,
    marketplace_fee_percent: 0,
    commission_percent: 0,
    logistics_out_cost: 0
  });

  const { data: products } = useQuery({
    queryKey: ['products', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      const { data } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku, cost')
        .eq('hub_company_id', companyData.companyId)
        .order('name');
      return data || [];
    },
    enabled: !!companyData?.companyId
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyData?.companyId) return;

    const payload = {
      ...formData,
      company_id: companyData.companyId
    };

    if (editingId) {
      await updateCostProfile.mutateAsync({ id: editingId, ...payload });
    } else {
      await createCostProfile.mutateAsync(payload);
    }

    setIsOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      product_id: "",
      channel: "balcao",
      purchase_unit: "",
      purchase_cost: 0,
      freight_cost: 0,
      loss_percent: 0,
      tax_out_percent: 0,
      card_fee_percent: 0,
      marketplace_fee_percent: 0,
      commission_percent: 0,
      logistics_out_cost: 0
    });
    setEditingId(null);
  };

  const handleEdit = (profile: unknown) => {
    setFormData({
      product_id: profile.product_id,
      channel: profile.channel,
      purchase_unit: profile.purchase_unit || "",
      purchase_cost: profile.purchase_cost,
      freight_cost: profile.freight_cost,
      loss_percent: profile.loss_percent,
      tax_out_percent: profile.tax_out_percent,
      card_fee_percent: profile.card_fee_percent,
      marketplace_fee_percent: profile.marketplace_fee_percent,
      commission_percent: profile.commission_percent,
      logistics_out_cost: profile.logistics_out_cost
    });
    setEditingId(profile.id);
    setIsOpen(true);
  };

  const filteredProfiles = costProfiles?.filter((p: unknown) =>
    p.products?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.products?.sku?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Perfis de Custo</CardTitle>
            <CardDescription>
              Gerenciamento de custos por produto e canal
            </CardDescription>
          </div>
          <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Novo Perfil
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? 'Editar' : 'Novo'} Perfil de Custo</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Produto *
                      <span className="text-xs text-muted-foreground font-normal">(Qual produto)</span>
                    </Label>
                    <Select 
                      value={formData.product_id} 
                      onValueChange={(v) => {
                        const selectedProduct = products?.find((p: unknown) => p.id === v);
                        setFormData({ 
                          ...formData, 
                          product_id: v,
                          purchase_cost: selectedProduct?.cost || 0
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.map((p: unknown) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.sku} - {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Canal *
                      <span className="text-xs text-muted-foreground font-normal">(Onde vender)</span>
                    </Label>
                    <Select value={formData.channel} onValueChange={(v) => setFormData({ ...formData, channel: v })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CHANNELS.map(ch => (
                          <SelectItem key={ch.value} value={ch.value}>{ch.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Custo de Compra (R$) *
                      <span className="text-xs text-muted-foreground font-normal">(Preço do fornecedor)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.purchase_cost} onChange={(e) => setFormData({ ...formData, purchase_cost: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Frete (R$)
                      <span className="text-xs text-muted-foreground font-normal">(Transporte entrada)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.freight_cost} onChange={(e) => setFormData({ ...formData, freight_cost: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Perda (%)
                      <span className="text-xs text-muted-foreground font-normal">(Quebra/desperdício)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.loss_percent} onChange={(e) => setFormData({ ...formData, loss_percent: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Impostos Saída (%)
                      <span className="text-xs text-muted-foreground font-normal">(ICMS, PIS, COFINS)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.tax_out_percent} onChange={(e) => setFormData({ ...formData, tax_out_percent: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Taxa Cartão (%)
                      <span className="text-xs text-muted-foreground font-normal">(Máquina/adquirente)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.card_fee_percent} onChange={(e) => setFormData({ ...formData, card_fee_percent: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Taxa Marketplace (%)
                      <span className="text-xs text-muted-foreground font-normal">(Comissão plataforma)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.marketplace_fee_percent} onChange={(e) => setFormData({ ...formData, marketplace_fee_percent: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Comissão (%)
                      <span className="text-xs text-muted-foreground font-normal">(Vendedor/representante)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.commission_percent} onChange={(e) => setFormData({ ...formData, commission_percent: parseFloat(e.target.value) || 0 })} />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Logística Saída (R$)
                      <span className="text-xs text-muted-foreground font-normal">(Entrega ao cliente)</span>
                    </Label>
                    <Input type="number" step="0.01" value={formData.logistics_out_cost} onChange={(e) => setFormData({ ...formData, logistics_out_cost: parseFloat(e.target.value) || 0 })} />
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => { setIsOpen(false); resetForm(); }}>Cancelar</Button>
                  <Button type="submit">Salvar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por produto ou SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Carregando...</p>
        ) : filteredProfiles.length === 0 ? (
          <p className="text-muted-foreground">Nenhum perfil de custo cadastrado.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Canal</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="text-right">Frete</TableHead>
                <TableHead className="text-right">MC%</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProfiles.map((profile: unknown) => (
                <TableRow key={profile.id}>
                  <TableCell>{profile.products?.name || profile.product_id}</TableCell>
                  <TableCell>{CHANNELS.find(c => c.value === profile.channel)?.label || profile.channel}</TableCell>
                  <TableCell className="text-right">R$ {profile.purchase_cost.toFixed(2)}</TableCell>
                  <TableCell className="text-right">R$ {profile.freight_cost.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{profile.commission_percent.toFixed(2)}%</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => handleEdit(profile)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteCostProfile.mutate(profile.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
