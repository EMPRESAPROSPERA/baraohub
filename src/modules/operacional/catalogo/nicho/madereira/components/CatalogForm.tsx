
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { TABLES } from "@/core/utils/supabase-tables";
import { Badge } from "@/core/ui/library/badge";
import { X, Plus } from "lucide-react";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { ProductProcessingType, PRODUCT_PROCESSING_TYPES } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";
import { useMadeirasParaDof } from "@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasParaDof";
import { ModuleColumnConfig as ColumnConfig } from "@/core/ui/Layout/module-ui";

interface CatalogFormProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
}

export const CatalogForm = ({ isOpen, onClose, editingProduct, currentCompanyId, currentCompanyCode }: CatalogFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();

  // Fetch field configurations
  const { data: fieldSettings } = useQuery({
    queryKey: ['stock-field-settings', currentCompanyId],
    queryFn: async () => {
        if(!currentCompanyId) return null;
        const { data } = await supabase
            .from('mod_stock_field_settings')
            .select('settings')
            .eq('hub_company_id', currentCompanyId)
            .single();
        return data?.settings?.columns as ColumnConfig[] || null;
    },
    enabled: !!currentCompanyId && isOpen
  });

  const getFieldConfig = (id: string) => {
      const config = fieldSettings?.find(c => c.id === id);
      return config || { visible: true, label: '', alias: '', required: false };
  };

  const renderLabel = (id: string, defaultLabel: string) => {
      const config = getFieldConfig(id);
      const labelText = config.alias || defaultLabel;
      return (
          <Label className="flex items-center gap-1">
              {labelText}
              {config.required && <span className="text-destructive font-bold">*</span>}
          </Label>
      );
  };

  const { data: madeiras = [] } = useMadeirasParaDof();
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    categoryId: "",
    description: "",
    sale_price: "",
    cost_price: "",
    material: "",
    madeira_id: "",
    processing_type: "" as ProductProcessingType | "",
    unit_of_measure: "un",
    height: "",
    width: "",
    length: "",
    net_weight: "",
    gross_weight: "",
    ncm: "",
    supplier_code: "",
    is_active: true,
    planing_surcharge_percent: "",
    qr_code: ""
  });

  const [tags, setTags] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState("");
  const [macroCategory, setMacroCategory] = useState<string>("");
  const [subCategory, setSubCategory] = useState<string>("");

  const generateAutoSKU = () => {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    const prefix = currentCompanyCode === 'MAD' ? 'MAD' : 
                   currentCompanyCode === 'MOV' ? 'MOV' : 'PROD';
    return `${prefix}-${timestamp}-${random}`;
  };

  const { data: allCategories = [] } = useQuery({
    queryKey: ['all-categories-form', currentCompanyId],
    queryFn: async () => {
        if(!currentCompanyId) return [];
        const { data } = await supabase
            .from(TABLES.CATEGORIES)
            .select('*')
            .eq('hub_company_id', currentCompanyId)
            .eq('is_active', true);
        return data || [];
    },
    enabled: !!currentCompanyId
  });

  const macroCategories = allCategories.filter((c: any) => !c.parent_id);
  const subCategories = allCategories.filter((c: any) => c.parent_id === macroCategory);

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && currentTag.trim()) {
        e.preventDefault();
        if (!tags.includes(currentTag.trim())) {
            setTags([...tags, currentTag.trim()]);
        }
        setCurrentTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  useEffect(() => {
    if (editingProduct && isOpen) {
      setFormData({
        name: editingProduct.name || "",
        sku: editingProduct.sku || "",
        categoryId: editingProduct.category_id || "",
        description: editingProduct.description || "",
        sale_price: editingProduct.sellPrice?.toString() || "",
        cost_price: editingProduct.costPrice?.toString() || "",
        material: editingProduct.material || "",
        madeira_id: editingProduct.madeira_id || "",
        processing_type: editingProduct.processing_type || editingProduct.finish || "",
        unit_of_measure: editingProduct.unit_of_measure || "un",
        height: editingProduct.height?.toString() || "",
        width: editingProduct.width?.toString() || "",
        length: editingProduct.length?.toString() || "",
        net_weight: editingProduct.net_weight?.toString() || "",
        gross_weight: editingProduct.gross_weight?.toString() || "",
        ncm: editingProduct.ncm || "",
        supplier_code: editingProduct.supplier_code || "",
        is_active: editingProduct.is_active ?? true,
        planing_surcharge_percent: editingProduct.planing_surcharge_percent?.toString() || "",
        qr_code: editingProduct.qr_code || editingProduct.sku || ""
      });
    } else if (isOpen) {
      const autoSKU = generateAutoSKU();
      setFormData({
         name: "", sku: autoSKU, categoryId: "", description: "",
         sale_price: "", cost_price: "",
         material: "", madeira_id: "", processing_type: "", unit_of_measure: "un",
         height: "", width: "", length: "",
         net_weight: "", gross_weight: "", ncm: "", supplier_code: "",
         is_active: true, planing_surcharge_percent: "",
         qr_code: autoSKU
      });
      setTags([]);
      setMacroCategory("");
      setSubCategory("");
    }
  }, [isOpen, editingProduct]);

  useEffect(() => {
    if (editingProduct && allCategories.length > 0) {
        if (editingProduct.tags && Array.isArray(editingProduct.tags)) {
            setTags(editingProduct.tags);
        }

        const catId = editingProduct.category_id;
        if (catId) {
            const cat = allCategories.find((c: any) => c.id === catId);
            if (cat) {
                if (cat.parent_id) {
                    setMacroCategory(cat.parent_id);
                    setSubCategory(cat.id);
                } else {
                    setMacroCategory(cat.id);
                    setSubCategory("");
                }
            }
        }
    }
  }, [editingProduct, allCategories]);

  const upsertMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!currentCompanyId) throw new Error("Empresa não definida");
      
      const prepareData = {
          ...data,
          planing_surcharge_percent: data.planing_surcharge_percent ? parseFloat(data.planing_surcharge_percent) : 0,
          qr_code: data.sku,
          tags,
          category_id: subCategory || macroCategory || null,
          madeira_id: (data.madeira_id === "none" || !data.madeira_id) ? null : data.madeira_id
      };

      return await stockRepository.upsertProduct(currentCompanyId, prepareData, editingProduct?.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
      toast({ title: "Sucesso", description: "Produto salvo com sucesso." });
      onClose();
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertMutation.mutate(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingProduct ? 'Editar Item' : 'Novo Item do Catálogo'}</DialogTitle>
          <DialogDescription>Preencha os dados do novo catálogo unificado.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="geral">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="geral">Geral</TabsTrigger>
                    <TabsTrigger value="dimensoes">Dimensões & Logística</TabsTrigger>
                    <TabsTrigger value="fiscal">Fiscal & Compras</TabsTrigger>
                </TabsList>

                <TabsContent value="geral" className="space-y-4">
                    <div className="space-y-4">
                        <div className="grid grid-cols-12 gap-4">
                            <div className="col-span-8">
                                {renderLabel('name', 'Nome do Item *')}
                                <Input 
                                    value={formData.name} 
                                    onChange={e => setFormData({...formData, name: e.target.value})} 
                                    required={getFieldConfig('name').required || true} 
                                />
                            </div>
                            {getFieldConfig('sku').visible !== false && (
                                <div className="col-span-4">
                                    {renderLabel('sku', 'SKU')}
                                    <Input 
                                        value={formData.sku} 
                                        onChange={e => setFormData({...formData, sku: e.target.value, qr_code: e.target.value})} 
                                        required={getFieldConfig('sku').required}
                                    />
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                             {getFieldConfig('category').visible !== false && (
                                <>
                                    <div>
                                        {renderLabel('category', 'Macro Categoria')}
                                        <Select 
                                            value={macroCategory} 
                                            onValueChange={v => { setMacroCategory(v); setSubCategory(""); }}
                                            required={getFieldConfig('category').required}
                                        >
                                            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                            <SelectContent>
                                                {macroCategories.map((c: any) => (
                                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Sub Categoria</Label>
                                        <Select 
                                            value={subCategory} 
                                            onValueChange={v => setSubCategory(v)}
                                            disabled={!macroCategory || subCategories.length === 0}
                                        >
                                            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                            <SelectContent>
                                                {subCategories.map((c: any) => (
                                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </>
                             )}
                            {getFieldConfig('unit_of_measure').visible !== false && (
                                <div>
                                    {renderLabel('unit_of_measure', 'Unidade')}
                                    <Select 
                                        value={formData.unit_of_measure} 
                                        onValueChange={v => setFormData({...formData, unit_of_measure: v})}
                                        required={getFieldConfig('unit_of_measure').required}
                                    >
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="un">Unidade (un)</SelectItem>
                                            <SelectItem value="m">Metro (m)</SelectItem>
                                            <SelectItem value="m2">M²</SelectItem>
                                            <SelectItem value="m3">M³</SelectItem>
                                            <SelectItem value="kg">Quilo (kg)</SelectItem>
                                            <SelectItem value="l">Litro (l)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {getFieldConfig('material').visible !== false && (
                                <>
                                    <div>
                                        {renderLabel('material', 'Espécie de Madeira')}
                                        <Select 
                                            value={formData.madeira_id} 
                                            onValueChange={v => {
                                                const selected = madeiras.find(m => m.id === v);
                                                setFormData({
                                                    ...formData, 
                                                    madeira_id: v,
                                                    material: selected?.nome_popular || formData.material
                                                });
                                            }}
                                            required={getFieldConfig('material').required}
                                        >
                                            <SelectTrigger><SelectValue placeholder="Selecione a espécie..." /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">Nenhuma / Outro</SelectItem>
                                                {madeiras.filter(m => m.id).map((m) => (
                                                    <SelectItem key={m.id} value={m.id}>
                                                        <div className="flex flex-col">
                                                            <span className="font-medium uppercase">{m.nome_popular}</span>
                                                            <span className="text-xs text-muted-foreground italic">{m.nome_cientifico}</span>
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Nome do Material (Customizado)</Label>
                                        <Input 
                                            value={formData.material} 
                                            onChange={e => setFormData({...formData, material: e.target.value})} 
                                            placeholder="Ex: Pinus, MDF..."
                                        />
                                    </div>
                                </>
                            )}
                        </div>

                        {getFieldConfig('processing_type').visible !== false && (
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    {renderLabel('processing_type', 'Tipo de Processamento')}
                                    <Select 
                                        value={formData.processing_type} 
                                        onValueChange={v => setFormData({...formData, processing_type: v as ProductProcessingType})}
                                        required={getFieldConfig('processing_type').required}
                                    >
                                        <SelectTrigger><SelectValue placeholder="Selecione o processamento..." /></SelectTrigger>
                                        <SelectContent>
                                            {PRODUCT_PROCESSING_TYPES.map((t) => (
                                                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}

                         <div className="grid grid-cols-3 gap-4 p-4 border rounded-lg bg-muted/20">
                            {getFieldConfig('sellPrice').visible !== false && (
                                <div>
                                     {renderLabel('sellPrice', 'Preço de Venda (R$)')}
                                     <Input 
                                         type="number" 
                                         step="0.01"
                                         value={formData.sale_price} 
                                         onChange={e => setFormData({...formData, sale_price: e.target.value})} 
                                         className="font-medium"
                                         required={getFieldConfig('sellPrice').required}
                                     />
                                </div>
                            )}
                            {getFieldConfig('costPrice').visible !== false && (
                                <div>
                                     {renderLabel('costPrice', 'Custo (R$)')}
                                     <Input 
                                         type="number" 
                                         step="0.01"
                                         value={formData.cost_price} 
                                         onChange={e => setFormData({...formData, cost_price: e.target.value})} 
                                         required={getFieldConfig('costPrice').required}
                                     />
                                </div>
                            )}
                            {getFieldConfig('planing_surcharge_percent').visible !== false && (
                                <div>
                                     {renderLabel('planing_surcharge_percent', 'Acréscimo Emparelhado (%)')}
                                     <div className="relative">
                                         <Input 
                                             type="number" 
                                             step="0.01"
                                             min="0"
                                             value={formData.planing_surcharge_percent} 
                                             onChange={e => setFormData({...formData, planing_surcharge_percent: e.target.value})} 
                                             placeholder="0"
                                             className="pr-8"
                                             required={getFieldConfig('planing_surcharge_percent').required}
                                         />
                                         <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">%</span>
                                     </div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            <div>
                                 <Label>Tags</Label>
                                 <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-background min-h-[42px] mt-1.5">
                                    {tags.map(tag => (
                                        <Badge key={tag} variant="secondary" className="gap-1">
                                            {tag}
                                            <X className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => removeTag(tag)} />
                                        </Badge>
                                    ))}
                                    <Input 
                                        className="flex-1 bg-transparent border-none shadow-none outline-none min-w-[120px] text-sm h-auto p-0 focus-visible:ring-0"
                                        placeholder={tags.length === 0 ? "Tecle Enter para adicionar..." : ""}
                                        value={currentTag}
                                        onChange={e => setCurrentTag(e.target.value)}
                                        onKeyDown={handleAddTag}
                                    />
                                 </div>
                            </div>
                            
                            <div>
                                <Label>Descrição Detalhada</Label>
                                <Textarea 
                                    className="min-h-[80px]"
                                    value={formData.description} 
                                    onChange={e => setFormData({...formData, description: e.target.value})} 
                                />
                            </div>
                        </div>
                    </div>
                </TabsContent>
                
                <TabsContent value="dimensoes" className="space-y-4">
                     <div className="grid grid-cols-3 gap-4">
                        {getFieldConfig('height').visible !== false && (
                            <div>
                                {renderLabel('height', 'Altura/Espessura (cm)')}
                                <Input type="number" step="0.01"
                                    value={formData.height} 
                                    onChange={e => setFormData({...formData, height: e.target.value})} 
                                    required={getFieldConfig('height').required}
                                />
                            </div>
                        )}
                        {getFieldConfig('width').visible !== false && (
                            <div>
                                {renderLabel('width', 'Largura (cm)')}
                                <Input type="number" step="0.01"
                                    value={formData.width} 
                                    onChange={e => setFormData({...formData, width: e.target.value})} 
                                    required={getFieldConfig('width').required}
                                />
                            </div>
                        )}
                        {getFieldConfig('length').visible !== false && (
                            <div>
                                {renderLabel('length', 'Comprimento (cm)')}
                                <Input type="number" step="0.01"
                                    value={formData.length} 
                                    onChange={e => setFormData({...formData, length: e.target.value})} 
                                    required={getFieldConfig('length').required}
                                />
                            </div>
                        )}
                     </div>
                     <div className="grid grid-cols-2 gap-4 border-t pt-4">
                        <div>
                            <Label>Peso Líquido (kg)</Label>
                            <Input type="number" step="0.001"
                                value={formData.net_weight} 
                                onChange={e => setFormData({...formData, net_weight: e.target.value})} 
                            />
                        </div>
                        <div>
                            <Label>Peso Bruto (kg)</Label>
                            <Input type="number" step="0.001"
                                value={formData.gross_weight} 
                                onChange={e => setFormData({...formData, gross_weight: e.target.value})} 
                            />
                        </div>
                     </div>
                </TabsContent>
                
                <TabsContent value="fiscal" className="space-y-4">
                     <div className="grid grid-cols-2 gap-4">
                        {getFieldConfig('ncm').visible !== false && (
                            <div>
                                {renderLabel('ncm', 'NCM')}
                                <Input 
                                    value={formData.ncm} 
                                    onChange={e => setFormData({...formData, ncm: e.target.value})} 
                                    placeholder="0000.00.00"
                                    required={getFieldConfig('ncm').required}
                                />
                            </div>
                        )}
                        {getFieldConfig('supplier_code').visible !== false && (
                            <div>
                                {renderLabel('supplier_code', 'Código Fornecedor')}
                                <Input 
                                    value={formData.supplier_code} 
                                    onChange={e => setFormData({...formData, supplier_code: e.target.value})} 
                                    required={getFieldConfig('supplier_code').required}
                                />
                            </div>
                        )}
                     </div>
                </TabsContent>
            </Tabs>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button type="submit" className="bg-gradient-brand text-primary-foreground border-0 hover:opacity-90">Salvar Item</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

