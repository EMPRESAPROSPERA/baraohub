import { useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { useToast } from "@/core/ui/hooks/useToast";
import { format } from 'date-fns';
import { Plus, Trash2, Search, X, Shield, Package, FileText, AlertTriangle, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { useStockProductSearch, CatalogProduct } from '../hooks/useStockProductSearch';
import { useStock } from '../hooks/useStock';
import { useSuppliers } from '../hooks/useSuppliers';
import { useProductVariations } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useProductVariations';
import { DofLoteSelector } from './dof/DofLoteSelector';
import { CreateDofLoteDialogRefactored } from './dof/CreateDofLoteDialogRefactored';

interface StockEntryItem {
  id: string;
  length: number;
  quantity: number;
  unit_price: number;
}

interface StockEntryFormProps {
  companyId: string;
  onSuccess?: () => void;
}

export const StockEntryForm = ({ companyId, onSuccess }: StockEntryFormProps) => {
  const { toast } = useToast();
  const { useCreateMovement } = useStock(companyId);
  const createMovementMutation = useCreateMovement();

  // --- Product Search (Story 2.1) ---
  const [searchTerm, setSearchTerm] = useState('');
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [dofRequired, setDofRequired] = useState(false);
  const { products, isLoading: isLoadingProducts } = useStockProductSearch(companyId, searchTerm);

  // --- Wood Variations (Bitolas) ---
  const [selectedVariation, setSelectedVariation] = useState<any | null>(null);
  const [variationComboOpen, setVariationComboOpen] = useState(false);
  const { variations, isLoading: isLoadingVariations } = useProductVariations(selectedProduct?.id);

  // --- DOF State (Story 2.2) ---
  const [dofLoteId, setDofLoteId] = useState<string | null>(null);
  const [dofNumber, setDofNumber] = useState<string | null>(null);
  const [dofSelectorOpen, setDofSelectorOpen] = useState(false);
  const [createDofOpen, setCreateDofOpen] = useState(false);

  // --- NF / Supplier State (Story 2.3) ---
  const [nfNumber, setNfNumber] = useState('');
  const [nfSerie, setNfSerie] = useState('');
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierComboOpen, setSupplierComboOpen] = useState(false);
  const { data: suppliers = [], isLoading: isLoadingSuppliers } = useSuppliers(companyId);

  // --- Confirmation Step (Story 2.4) ---
  const [showReview, setShowReview] = useState(false);

  // Header Info
  const [formData, setFormData] = useState({
    product_id: '',
    cost_center: '',
    location: '',
    reason: '',
    order_reference: '',
    movement_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  // Items List
  const [items, setItems] = useState<StockEntryItem[]>([
    { id: '1', length: 0, quantity: 0, unit_price: 0 }
  ]);

  // --- Handlers ---
  const handleSelectProduct = (product: CatalogProduct) => {
    setSelectedProduct(product);
    setFormData(prev => ({ ...prev, product_id: product.id }));
    setDofRequired(product.dof_required ?? false);
    setSelectedVariation(null); // Reset variation selection
    setComboboxOpen(false);
    setSearchTerm('');
  };

  const handleClearProduct = () => {
    setSelectedProduct(null);
    setFormData(prev => ({ ...prev, product_id: '' }));
    setDofRequired(false);
    setDofLoteId(null);
    setDofNumber(null);
    setNfNumber('');
    setNfSerie('');
    setSupplierId(null);
    setSelectedVariation(null); // Reset variation selection
  };

  const handleSelectVariation = (variation: any) => {
    setSelectedVariation(variation);
    setVariationComboOpen(false);
  };

  // Calcular total geral
  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0).toFixed(2);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  // Mutation para criar entrada
  const registerEntry = async () => {
    try {
      const promises = items.map(async (item) => {
          if (item.quantity <= 0) return;

          return createMovementMutation.mutateAsync({
             product_id: formData.product_id,
             movement_type: 'entrada',
             quantity: item.quantity,
             length: item.length,
             width: selectedVariation ? Number(selectedVariation.width) : undefined,
             thickness: selectedVariation ? Number(selectedVariation.thickness) : undefined,
             unit_price: item.unit_price,
             total_amount: item.quantity * item.unit_price,
             reason: formData.reason || 'Entrada de estoque',
             order_reference: nfNumber ? `NF ${nfNumber}${nfSerie ? `/${nfSerie}` : ''}` : formData.order_reference,
             cost_center: formData.cost_center,
             location: formData.location,
             movement_date: formData.movement_date,
             supplier_id: supplierId || undefined
          });
      });

      await Promise.all(promises);

      toast({
        title: '✓ Entrada registrada com sucesso',
        description: 'O estoque do produto foi atualizado automaticamente',
      });

      // Reset form
      setFormData({
        product_id: '',
        cost_center: '',
        location: '',
        reason: '',
        order_reference: '',
        movement_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      });
      setItems([{ id: '1', length: 0, quantity: 0, unit_price: 0 }]);
      setSelectedProduct(null);
      setDofRequired(false);
      setDofLoteId(null);
      setDofNumber(null);
      setNfNumber('');
      setNfSerie('');
      setSupplierId(null);
      setShowReview(false);

      onSuccess?.();
    } catch (error: any) {
      toast({
        title: 'Erro ao registrar entrada',
        description: error.message || 'Erro desconhecido ao processar entrada',
        variant: 'destructive',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.product_id) {
      toast({ title: 'Selecione um produto', variant: 'destructive' });
      return;
    }

    if (totalQuantity <= 0) {
      toast({ title: 'Adicione pelo menos um item com quantidade', variant: 'destructive' });
      return;
    }

    // Story 2.2: DOF validation
    if (dofRequired && !dofLoteId) {
      toast({
        title: 'DOF Obrigatório',
        description: 'Este produto requer DOF. Selecione ou crie um lote DOF para continuar.',
        variant: 'destructive',
      });
      return;
    }

    registerEntry();
  };

  // Story 2.4: go to review step instead of submitting directly
  const handleGoToReview = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.product_id) {
      toast({ title: 'Selecione um produto', variant: 'destructive' });
      return;
    }
    if (totalQuantity <= 0) {
      toast({ title: 'Adicione pelo menos um item com quantidade', variant: 'destructive' });
      return;
    }
    if (dofRequired && !dofLoteId) {
      toast({
        title: 'DOF Obrigatório',
        description: 'Este produto requer DOF. Selecione ou crie um lote DOF para continuar.',
        variant: 'destructive',
      });
      return;
    }

    setShowReview(true);
  };

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(), length: 0, quantity: 0, unit_price: 0 }]);
  };

  const removeItem = (id: string) => {
    if (items.length === 1) return;
    setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: keyof StockEntryItem, value: number) => {
    setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
  };

  return (
    <>
    {showReview ? (
      /* ═══ Etapa de Confirmação / Revisão (Story 2.4) ═══ */
      <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <span className="font-medium">Revisão da Entrada</span>
        </div>

        <div className="border rounded-lg divide-y">
          {/* Produto */}
          <div className="p-3 flex items-center gap-3">
            <Package className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium">{selectedProduct?.name}</p>
              <p className="text-xs text-muted-foreground">
                {selectedProduct?.sku && `SKU: ${selectedProduct.sku} • `}
                {selectedProduct?.unit_of_measure || 'un'}
              </p>
            </div>
          </div>

          {/* DOF */}
          {dofRequired && dofNumber && (
            <div className="p-3 flex items-center gap-3">
              <Shield className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-medium">Lote DOF: {dofNumber}</p>
              </div>
            </div>
          )}

          {/* NF */}
          {!dofRequired && nfNumber && (
            <div className="p-3 flex items-center gap-3">
              <FileText className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium">NF: {nfNumber}{nfSerie ? `/${nfSerie}` : ''}</p>
                {supplierId && (
                  <p className="text-xs text-muted-foreground">
                    Fornecedor: {suppliers.find(s => s.id === supplierId)?.name || '—'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Itens */}
          <div className="p-3">
            <p className="text-xs text-muted-foreground mb-2">Itens ({items.filter(i => i.quantity > 0).length})</p>
            <div className="space-y-1">
              {items.filter(i => i.quantity > 0).map((item, idx) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.length > 0 ? `${item.length}m` : `Item ${idx + 1}`} × {item.quantity}</span>
                  <span className="font-medium">R$ {(item.quantity * item.unit_price).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="p-3 bg-muted/30">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Qtde Total: <strong className="text-foreground">{totalQuantity}</strong></span>
              <span className="text-lg font-bold text-primary">R$ {parseFloat(totalAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" className="gap-2" onClick={() => setShowReview(false)}>
            <ChevronLeft className="h-4 w-4" /> Voltar
          </Button>
          <Button
            type="button"
            className="flex-1 gap-2"
            disabled={createMovementMutation.isPending}
            onClick={() => { handleSubmit({ preventDefault: () => {} } as React.FormEvent); }}
          >
            {createMovementMutation.isPending ? 'Registrando...' : (
              <><CheckCircle2 className="h-4 w-4" /> Confirmar Entrada</>
            )}
          </Button>
        </div>
      </div>
    ) : (
    <form onSubmit={handleGoToReview} className="space-y-4">
      {/* ═══ Produto (Combobox com Busca — Story 2.1) ═══ */}
      <div className="space-y-2">
        <Label htmlFor="product">Produto *</Label>

        {selectedProduct ? (
          <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
            <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center text-primary">
              <Package className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{selectedProduct.name}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {selectedProduct.sku && <span>SKU: {selectedProduct.sku}</span>}
                <span>•</span>
                <span>Estoque: {selectedProduct.stock_quantity ?? 0} {selectedProduct.unit_of_measure || 'un'}</span>
                {dofRequired && (
                  <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700 dark:text-amber-400 gap-1 text-[10px] px-1.5 py-0">
                    <Shield className="h-3 w-3" /> DOF
                  </Badge>
                )}
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={handleClearProduct}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={comboboxOpen}
                className="w-full justify-between font-normal text-muted-foreground"
                disabled={isLoadingProducts}
              >
                <span className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  {isLoadingProducts ? 'Carregando produtos...' : 'Buscar por nome, SKU ou código...'}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Digite para buscar..."
                  value={searchTerm}
                  onValueChange={setSearchTerm}
                />
                <CommandList>
                  <CommandEmpty>
                    {isLoadingProducts ? 'Carregando...' : 'Nenhum produto encontrado.'}
                  </CommandEmpty>
                  <CommandGroup>
                    {products.map((product) => (
                      <CommandItem
                        key={product.id}
                        value={product.id}
                        onSelect={() => handleSelectProduct(product)}
                        className="cursor-pointer"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium">{product.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {product.sku && `SKU: ${product.sku} • `}
                            Estoque: {product.stock_quantity ?? 0} {product.unit_of_measure || 'un'}
                            {product.dof_required && ' • 🛡️ DOF'}
                          </span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* ═══ Variação (Bitola) — Wood Products Only ═══ */}
      {selectedProduct && (selectedProduct as any).is_wood && (
        variations.length > 0 ? (
          <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
          <Label htmlFor="variation">Bitola (Espessura × Largura) *</Label>

          {selectedVariation ? (
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
              <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                {selectedVariation.thickness}×{selectedVariation.width}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{selectedVariation.thickness}mm × {selectedVariation.width}mm</p>
                {selectedVariation.sale_price && (
                  <p className="text-xs text-muted-foreground">
                    Venda: R$ {Number(selectedVariation.sale_price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => setSelectedVariation(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Popover open={variationComboOpen} onOpenChange={setVariationComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={variationComboOpen}
                  className="w-full justify-between font-normal text-muted-foreground"
                  disabled={isLoadingVariations}
                >
                  <span className="flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    {isLoadingVariations ? 'Carregando bitolas...' : 'Selecionar uma bitola...'}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandList>
                    <CommandEmpty>
                      {isLoadingVariations ? 'Carregando...' : 'Nenhuma bitola disponível.'}
                    </CommandEmpty>
                    <CommandGroup>
                      {variations.map((variation: any) => (
                        <CommandItem
                          key={variation.id}
                          value={variation.id}
                          onSelect={() => handleSelectVariation(variation)}
                          className="cursor-pointer"
                        >
                          <div className="flex flex-col gap-0.5 flex-1">
                            <span className="text-sm font-medium">
                              {variation.thickness}mm × {variation.width}mm
                            </span>
                            {variation.sale_price && (
                              <span className="text-xs text-muted-foreground">
                                Venda: R$ {Number(variation.sale_price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </span>
                            )}
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}
        </div>
        ) : (
          <Alert variant="warning" className="border-amber-300 bg-amber-100/50 dark:border-amber-700 dark:bg-amber-950/30">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-800 dark:text-amber-300">
              Este produto de madeira não tem bitolas cadastradas. Crie as bitolas na <strong>Etapa 2</strong> antes de registrar estoque.
            </AlertDescription>
          </Alert>
        )
      )}

      {/* ═══ Seção DOF Condicional (Story 2.2) ═══ */}
      {dofRequired && selectedProduct && (
        <div className="space-y-3 p-4 rounded-lg border border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <Label className="text-amber-800 dark:text-amber-300 font-semibold">Lote DOF Obrigatório</Label>
          </div>

          {dofLoteId ? (
            <div className="flex items-center gap-3 p-3 rounded-md border bg-background">
              <div className="h-8 w-8 rounded-md bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                <FileText className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{dofNumber || 'Lote DOF vinculado'}</p>
                <p className="text-xs text-muted-foreground">ID: {dofLoteId.slice(0, 8)}...</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => { setDofLoteId(null); setDofNumber(null); }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <>
              <Alert variant="destructive" className="border-amber-300 bg-amber-100/50 dark:border-amber-700 dark:bg-amber-950/30 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-amber-800 dark:text-amber-300 text-sm">
                  Este produto requer DOF. Selecione ou crie um lote DOF para continuar.
                </AlertDescription>
              </Alert>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setDofSelectorOpen(true)}>
                  <Search className="h-4 w-4" /> Selecionar Lote DOF
                </Button>
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setCreateDofOpen(true)}>
                  <Plus className="h-4 w-4" /> Novo Lote DOF
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ═══ NF / Fornecedor (Story 2.3 — só para não-DOF) ═══ */}
      {selectedProduct && !dofRequired && (
        <div className="space-y-3 p-4 rounded-lg border border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <Label className="text-blue-800 dark:text-blue-300 font-semibold">Nota Fiscal do Fornecedor</Label>
            <span className="text-[10px] text-muted-foreground">(opcional)</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-3 space-y-1">
              <Label className="text-xs">Fornecedor</Label>
              <Popover open={supplierComboOpen} onOpenChange={setSupplierComboOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between font-normal text-sm"
                    disabled={isLoadingSuppliers}
                  >
                    {supplierId
                      ? suppliers.find(s => s.id === supplierId)?.name || 'Fornecedor selecionado'
                      : 'Selecionar fornecedor...'}
                    <Search className="h-3 w-3 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput placeholder="Buscar fornecedor..." value={supplierSearch} onValueChange={setSupplierSearch} />
                    <CommandList>
                      <CommandEmpty>Nenhum fornecedor encontrado.</CommandEmpty>
                      <CommandGroup>
                        {suppliers
                          .filter(s => !supplierSearch || s.name.toLowerCase().includes(supplierSearch.toLowerCase()))
                          .map(s => (
                            <CommandItem
                              key={s.id}
                              value={s.id}
                              onSelect={() => { setSupplierId(s.id); setSupplierComboOpen(false); setSupplierSearch(''); }}
                              className="cursor-pointer"
                            >
                              {s.name}
                            </CommandItem>
                          ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Nº Nota Fiscal</Label>
              <Input placeholder="Ex: 12345" value={nfNumber} onChange={e => setNfNumber(e.target.value)} />
            </div>

            <div className="col-span-1 space-y-1">
              <Label className="text-xs">Série</Label>
              <Input placeholder="Ex: 1" value={nfSerie} onChange={e => setNfSerie(e.target.value)} />
            </div>
          </div>
        </div>
      )}

      {/* Lista de Itens (Grid) */}
      <div className="space-y-4 border rounded-md p-4 bg-muted/10">
        <div className="flex items-center justify-between">
          <Label>Itens da Entrada (Bitolas/Comprimentos)</Label>
          <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-2">
            <Plus className="h-4 w-4" /> Adicionar
          </Button>
        </div>

        <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground mb-2 px-2">
          <div className="col-span-3">Comprimento (m)</div>
          <div className="col-span-3">Quantidade</div>
          <div className="col-span-3">Valor Un. (R$)</div>
          <div className="col-span-2">Subtotal</div>
          <div className="col-span-1"></div>
        </div>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-3">
                <Input
                  type="number" step="0.01" min="0" placeholder="Ex: 3.00"
                  value={item.length === 0 ? '' : item.length}
                  onChange={e => updateItem(item.id, 'length', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-3">
                <Input
                  type="number" min="1" placeholder="Qtd"
                  value={item.quantity === 0 ? '' : item.quantity}
                  onChange={e => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-3">
                <Input
                  type="number" step="0.01" min="0" placeholder="R$"
                  value={item.unit_price === 0 ? '' : item.unit_price}
                  onChange={e => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="col-span-2 text-sm text-right px-2">
                R$ {(item.quantity * item.unit_price).toFixed(2)}
              </div>
              <div className="col-span-1 flex justify-end">
                {items.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => removeItem(item.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2 border-t mt-2">
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Qtde Total: <span className="font-bold text-foreground">{totalQuantity}</span></div>
            <div className="text-lg font-bold text-primary">Total: R$ {parseFloat(totalAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>
      </div>

      {/* Data/Hora */}
      <div className="space-y-2">
        <Label htmlFor="movement_date">Data e Hora da Movimentação</Label>
        <Input
          id="movement_date"
          type="datetime-local"
          value={formData.movement_date}
          onChange={(e) => setFormData({ ...formData, movement_date: e.target.value })}
        />
      </div>

      {/* Referência e Centro de Custo */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="order_reference">Referência (Nº NF, Pedido, etc.)</Label>
          <Input
            id="order_reference"
            placeholder="Ex: NF-001, PED-123"
            value={formData.order_reference}
            onChange={(e) => setFormData({ ...formData, order_reference: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cost_center">Centro de Custo</Label>
          <Input
            id="cost_center"
            placeholder="Ex: Produção, Vendas"
            value={formData.cost_center}
            onChange={(e) => setFormData({ ...formData, cost_center: e.target.value })}
          />
        </div>
      </div>

      {/* Localização */}
      <div className="space-y-2">
        <Label htmlFor="location">Localização/Almoxarifado</Label>
        <Input
          id="location"
          placeholder="Ex: Almoxarifado Principal, Setor A"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
        />
      </div>

      {/* Motivo/Observações */}
      <div className="space-y-2">
        <Label htmlFor="reason">Motivo/Observações</Label>
        <Textarea
          id="reason"
          placeholder="Ex: Compra de fornecedor, Produção interna, Devolução de cliente..."
          value={formData.reason}
          onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
          rows={3}
        />
      </div>

      {/* Botões */}
      <div className="flex gap-2 pt-4">
        <Button
          type="submit"
          className="flex-1"
          disabled={isLoadingProducts}
        >
          Revisar e Confirmar
        </Button>
      </div>

      {/* ═══ Dialogs DOF (Story 2.2) ═══ */}
      {selectedProduct && (
        <>
          <DofLoteSelector
            productId={formData.product_id}
            open={dofSelectorOpen}
            onOpenChange={setDofSelectorOpen}
            onSelect={(allocations) => {
              if (allocations.length > 0) {
                setDofLoteId(allocations[0].dof_lote_id);
                setDofNumber(allocations[0].dof_number);
              }
            }}
            requiredQuantity={totalQuantity}
            unit={selectedProduct.unit_of_measure || 'un'}
          />
          <CreateDofLoteDialogRefactored
            open={createDofOpen}
            onOpenChange={setCreateDofOpen}
            companyId={companyId}
          />
        </>
      )}
    </form>
    )}
    </>
  );
};
