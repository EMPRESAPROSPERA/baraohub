import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Calculator, Download, Pencil, Plus, Trash2 } from "lucide-react";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { usePriceListItems, usePriceLists } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/usePriceLists";
import { usePricingCalculation } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/usePricingCalculation";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const CHANNELS = [
  { value: 'balcao', label: 'Balcão' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'cartao', label: 'Cartão' }
];

export const PriceListsManager = () => {
  const { data: companyData } = useCompanyScope();
  const { priceLists, isLoading, createPriceList, updatePriceList, deletePriceList } = usePriceLists(companyData?.companyId || null);
  
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [isListDialogOpen, setIsListDialogOpen] = useState(false);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [listFormData, setListFormData] = useState({
    name: "",
    channel: "balcao",
    rounding_rule: "99/9,90"
  });

  const handleListSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyData?.companyId) return;

    const payload = {
      ...listFormData,
      company_id: companyData.companyId
    };

    if (editingListId) {
      await updatePriceList.mutateAsync({ id: editingListId, ...payload });
    } else {
      const result = await createPriceList.mutateAsync(payload);
      if (result) setSelectedListId(result.id);
    }

    setIsListDialogOpen(false);
    resetListForm();
  };

  const resetListForm = () => {
    setListFormData({ name: "", channel: "balcao", rounding_rule: "99/9,90" });
    setEditingListId(null);
  };

  const handleEditList = (list: unknown) => {
    setListFormData({
      name: list.name,
      channel: list.channel,
      rounding_rule: list.rounding_rule
    });
    setEditingListId(list.id);
    setIsListDialogOpen(true);
  };

  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Listas de Preços</CardTitle>
            <CardDescription>
              Gerenciamento de listas de preço por canal
            </CardDescription>
          </div>
          <Dialog open={isListDialogOpen} onOpenChange={(open) => { setIsListDialogOpen(open); if (!open) resetListForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Nova Lista
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingListId ? 'Editar' : 'Nova'} Lista de Preços</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleListSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome da Lista *</Label>
                  <Input 
                    value={listFormData.name} 
                    onChange={(e) => setListFormData({ ...listFormData, name: e.target.value })}
                    placeholder="Ex: Tabela Balcão 2025"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Canal *</Label>
                  <Select value={listFormData.channel} onValueChange={(v) => setListFormData({ ...listFormData, channel: v })}>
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
                  <Label>Regra de Arredondamento</Label>
                  <Input 
                    value={listFormData.rounding_rule} 
                    onChange={(e) => setListFormData({ ...listFormData, rounding_rule: e.target.value })}
                    placeholder="99/9,90"
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => { setIsListDialogOpen(false); resetListForm(); }}>
                    Cancelar
                  </Button>
                  <Button type="submit">Salvar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground">Carregando...</p>
        ) : !priceLists || priceLists.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma lista criada. Clique em "Nova Lista" para começar.</p>
        ) : (
          <Tabs value={selectedListId || priceLists[0]?.id} onValueChange={setSelectedListId}>
            <TabsList className="mb-4">
              {priceLists.map((list: unknown) => (
                <TabsTrigger key={list.id} value={list.id}>
                  {list.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {priceLists.map((list: unknown) => (
              <TabsContent key={list.id} value={list.id}>
                <PriceListItemsGrid 
                  priceListId={list.id} 
                  channel={list.channel}
                  onEditList={() => handleEditList(list)}
                  onDeleteList={() => deletePriceList.mutate(list.id)}
                />
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
};

interface PriceListItemsGridProps {
  priceListId: string;
  channel: string;
  onEditList: () => void;
  onDeleteList: () => void;
}

const PriceListItemsGrid = ({ priceListId, channel, onEditList, onDeleteList }: PriceListItemsGridProps) => {
  const { data: companyData } = useCompanyScope();
  const { items, isLoading, savePriceSnapshot, deleteItem } = usePriceListItems(priceListId);
  const { calculatePrice } = usePricingCalculation(companyData?.companyId || '');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [sellUnit, setSellUnit] = useState("pc");

  const { data: products } = useQuery({
    queryKey: ['products', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      const { data } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku, unit_of_measure')
        .eq('hub_company_id', companyData.companyId)
        .order('name');
      return data || [];
    },
    enabled: !!companyData?.companyId
  });

  const handleCalculatePrice = async (productId: string, unit: string) => {
    try {
      const result = await calculatePrice({
        productId,
        quantity: 1,
        sellUnit: unit,
        channel,
        targetMargin: 25,
        discount: 0
      });

      const snapshot = {
        ...result,
        channel,
        unit,
        timestamp: new Date().toISOString()
      };

      await savePriceSnapshot.mutateAsync({
        priceListId,
        productId,
        sellUnit: unit,
        snapshot
      });
    } catch (error: unknown) {
      toast.error(`Erro ao calcular: ${error.message}`);
    }
  };

  const handleAddProduct = async () => {
    if (!selectedProductId) return;
    await handleCalculatePrice(selectedProductId, sellUnit);
    setIsAddDialogOpen(false);
    setSelectedProductId("");
    setSellUnit("pc");
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 justify-end">
        <Button size="sm" variant="outline" onClick={onEditList}>
          <Pencil className="h-4 w-4 mr-2" />
          Editar Lista
        </Button>
        <Button size="sm" variant="outline" onClick={onDeleteList}>
          <Trash2 className="h-4 w-4 mr-2 text-destructive" />
          Excluir Lista
        </Button>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Produto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Produto à Lista</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Produto *</Label>
                <Select value={selectedProductId} onValueChange={setSelectedProductId}>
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
                <Label>Unidade de Venda *</Label>
                <Select value={sellUnit} onValueChange={setSellUnit}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pc">Peça (pc)</SelectItem>
                    <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                    <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                    <SelectItem value="ml">Metro Linear (ml)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancelar</Button>
                <Button onClick={handleAddProduct}>Adicionar e Calcular</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando itens...</p>
      ) : !items || items.length === 0 ? (
        <p className="text-muted-foreground">Nenhum produto na lista. Adicione produtos para começar.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produto</TableHead>
              <TableHead>Unidade</TableHead>
              <TableHead className="text-right">Custo</TableHead>
              <TableHead className="text-right">Preço Sugerido</TableHead>
              <TableHead className="text-right">MC%</TableHead>
              <TableHead className="text-right">Markup</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item: unknown) => {
              const snapshot = item.calc_snapshot || {};
              return (
                <TableRow key={item.id}>
                  <TableCell>{item.products?.name || item.product_id}</TableCell>
                  <TableCell>{item.sell_unit}</TableCell>
                  <TableCell className="text-right">
                    {snapshot.directCost ? formatCurrency(snapshot.directCost) : '-'}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(item.suggested_price)}
                  </TableCell>
                  <TableCell className="text-right">
                    {snapshot.mcPercent ? `${snapshot.mcPercent.toFixed(2)}%` : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    {snapshot.markup ? `${snapshot.markup.toFixed(2)}x` : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => handleCalculatePrice(item.product_id, item.sell_unit)}
                      >
                        <Calculator className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => deleteItem.mutate(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
};
