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
import { stockRepository } from "../repositories/StockRepository";
import { ProductProcessingType, PRODUCT_PROCESSING_TYPES } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";
import { useMadeirasParaDof } from "@/modules/operacional/estoque-erp/nicho/madereira/hooks/useMadeirasParaDof";

import { WoodStockByLengthTable } from "./WoodStockByLengthTable";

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

  const { data: madeiras = [] } = useMadeirasParaDof();
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    categoryId: "",
    description: "",

    // Prices
    sale_price: "",
    cost_price: "",
    
    // General
    material: "",
    madeira_id: "",
    processing_type: "" as ProductProcessingType | "",
    unit_of_measure: "un",
    
    // Dimensions (Numeric)
    height: "",
    width: "",
    length: "",
    
    // Commercial / Logistics
    net_weight: "",
    gross_weight: "",
    ncm: "",
    supplier_code: "",
    
    // Legacy mapping (kept for now if needed, but UI focuses on new fields)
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

  // Fetch all categories to build the cascade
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
        e.preventDefault(); // Prevent form submission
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
        sale_price: editingProduct.sellPrice?.toString() || "", // Note: hook maps to sellPrice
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
        ncm: editingProduct.ncm || "", // Note: This might need a separate fetch if joined or in extension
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

  // Effect to find macro/sub when editing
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

  // ... inside component
  const upsertMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!currentCompanyId) throw new Error("Empresa não definida");
      
      const prepareData = {
          ...data,
          planing_surcharge_percent: data.planing_surcharge_percent ? parseFloat(data.planing_surcharge_percent) : 0,
          qr_code: data.sku, // Force sync QR Code with SKU on save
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
                        {/* IDENTIFICAÇÃO */}
                        <div className="grid grid-cols-12 gap-4">
                            <div className="col-span-8">
                                <Label>Nome do Item *</Label>
                                <Input 
                                    value={formData.name} 
                                    onChange={e => setFormData({...formData, name: e.target.value})} 
                                    required 
                                />
                            </div>
                             <div className="col-span-4">
                                <Label>SKU</Label>
                                <Input 
                                    value={formData.sku} 
                                    onChange={e => setFormData({...formData, sku: e.target.value, qr_code: e.target.value})} 
                                />
                            </div>
                        </div>

                        {/* CATEGORIZAÇÃO E UNIDADE */}
                        <div className="grid grid-cols-3 gap-4">
                             <div>
                                 <Label>Macro Categoria</Label>
                                 <Select 
                                    value={macroCategory} 
                                    onValueChange={v => { setMacroCategory(v); setSubCategory(""); }}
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
                            <div>
                                <Label>Unidade</Label>
                                 <Select 
                                    value={formData.unit_of_measure} 
                                    onValueChange={v => setFormData({...formData, unit_of_measure: v})}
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
                        </div>

                        {/* CARACTERÍSTICAS FÍSICAS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label>Espécie de Madeira (Se aplicável)</Label>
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
                                 >
                                    <SelectTrigger><SelectValue placeholder="Selecione a espécie..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Nenhuma / Outro</SelectItem>
                                        {madeiras.filter(m => m.id).map((m) => (
                                            <SelectItem key={m.id} value={m.id}>{m.nome_popular}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-[10px] text-muted-foreground mt-1 italic">
                                    Vincular a uma espécie permite o controle de DOF e metros cúbicos.
                                </p>
                            </div>
                            <div>
                                <Label>Nome do Material (Customizado)</Label>
                                <Input 
                                    value={formData.material} 
                                    onChange={e => setFormData({...formData, material: e.target.value})} 
                                    placeholder="Ex: Pinus, MDF..."
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            <div>
                                <Label>Tipo de Processamento</Label>
                                <Select 
                                    value={formData.processing_type} 
                                    onValueChange={v => setFormData({...formData, processing_type: v as ProductProcessingType})}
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

                         {/* PRECIFICAÇÃO */}
                         <div className="grid grid-cols-3 gap-4 p-4 border rounded-lg bg-muted/20">
                            <div>
                                 <Label>Preço de Venda (R$)</Label>
                                 <Input 
                                     type="number" 
                                     step="0.01"
                                     value={formData.sale_price} 
                                     onChange={e => setFormData({...formData, sale_price: e.target.value})} 
                                     className="font-medium"
                                 />
                            </div>
                             <div>
                                 <Label>Custo (R$)</Label>
                                 <Input 
                                     type="number" 
                                     step="0.01"
                                     value={formData.cost_price} 
                                     onChange={e => setFormData({...formData, cost_price: e.target.value})} 
                                 />
                            </div>
                             <div>
                                 <Label>Acréscimo Emparelhado (%)</Label>
                                 <div className="relative">
                                     <Input 
                                         type="number" 
                                         step="0.01"
                                         min="0"
                                         value={formData.planing_surcharge_percent} 
                                         onChange={e => setFormData({...formData, planing_surcharge_percent: e.target.value})} 
                                         placeholder="0"
                                         className="pr-8"
                                     />
                                     <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">%</span>
                                 </div>
                            </div>
                        </div>

                        {/* TAGS E DESCRIÇÃO */}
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
                        <div>
                            <Label>Altura/Espessura (cm)</Label>
                            <Input type="number" step="0.01"
                                value={formData.height} 
                                onChange={e => setFormData({...formData, height: e.target.value})} 
                            />
                        </div>
                        <div>
                            <Label>Largura (cm)</Label>
                            <Input type="number" step="0.01"
                                value={formData.width} 
                                onChange={e => setFormData({...formData, width: e.target.value})} 
                            />
                        </div>
                        <div>
                            <Label>Comprimento (cm)</Label>
                            <Input type="number" step="0.01"
                                value={formData.length} 
                                onChange={e => setFormData({...formData, length: e.target.value})} 
                            />
                        </div>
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
                        <div>
                            <Label>NCM</Label>
                            <Input 
                                value={formData.ncm} 
                                onChange={e => setFormData({...formData, ncm: e.target.value})} 
                                placeholder="0000.00.00"
                            />
                        </div>
                        <div>
                            <Label>Código Fornecedor</Label>
                            <Input 
                                value={formData.supplier_code} 
                                onChange={e => setFormData({...formData, supplier_code: e.target.value})} 
                            />
                        </div>
                     </div>
                </TabsContent>

            </Tabs>

            {editingProduct?.id && (
               <Tabs defaultValue="estoque" className="mt-6 border-t pt-6" >
                   <div className="flex items-center gap-2 mb-4">
                       <h4 className="text-sm font-semibold">Gestão de Estoque Físico</h4>
                       <Badge variant="outline" className="text-[10px] h-5">Nível 4</Badge>
                   </div>
                   <TabsList className="grid w-full grid-cols-1 mb-4">
                        <TabsTrigger value="estoque">Estoque por Comprimento</TabsTrigger>
                   </TabsList>
                   <TabsContent value="estoque">
                        <WoodStockByLengthTable 
                            productId={editingProduct.id}
                            companyId={currentCompanyId || ""}
                        />
                   </TabsContent>
               </Tabs>
            )}

          <div className="flex justify-end gap-2 pt-4 border-t mt-4">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button type="submit" className="bg-gradient-brand text-primary-foreground border-0 hover:opacity-90">Salvar Item</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
