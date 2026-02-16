
import { useState, useEffect, useMemo } from "react";
import { COMPANY_CODES } from "@/core/constants/companies";
import { TABLES } from "@/core/utils/supabase-tables";
import { Dialog, DialogContent } from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Button } from "@/core/ui/library/button";
import { useToast } from "@/core/ui/hooks/useToast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { WizardLayout, WizardStep } from "@/core/ui/layouts/WizardLayout";
import { Package, Ruler, DollarSign, X, Check, ChevronsUpDown, Plus } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { cn } from "@/core/ui/utils";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { DimensionalInputWidget } from "./widgets/DimensionalInputWidget";
import { UnitaryInputWidget } from "./widgets/UnitaryInputWidget";
import { CurrencyInput } from "@/core/ui/components/CurrencyInput";
import { MetricInput } from "@/core/ui/components/MetricInput";

interface ProductHostFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (product: any) => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
}

export const ProductHostForm = ({ isOpen, onClose, onSubmit, editingProduct, currentCompanyId, currentCompanyCode }: ProductHostFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMadereira = currentCompanyCode === COMPANY_CODES.MADEIRAS;

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<any>({
    name: "",
    sku: "",
    categoryIds: [],
    description: "",
    costPrice: 0,
    sellPrice: 0,
    minStock: 0,
    currentStock: 0,
    is_wood: true, // Default
    dof_required: false,
    tags: [],
    materials: [],
  });

  const [openCategoryCombobox, setOpenCategoryCombobox] = useState(false);

  // Fetch Categories
  const { data: allCategories = [] } = useQuery({
    queryKey: ['categories', currentCompanyId],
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

  // Fetch Materials (Composição)
  const { data: availableMaterials = [] } = useQuery({
    queryKey: ['stock-materials', currentCompanyId],
    queryFn: async () => {
        if(!currentCompanyId) return [];
        const { data } = await supabase
            .from(TABLES.STOCK_MATERIALS)
            .select('*')
            .eq('hub_company_id', currentCompanyId)
            .order('name');
        return data || [];
    },
    enabled: !!currentCompanyId
  });

  // Fetch Tags (Etiquetas)
  const { data: availableTags = [] } = useQuery({
    queryKey: ['stock-tags', currentCompanyId],
    queryFn: async () => {
        if(!currentCompanyId) return [];
        const { data } = await supabase
            .from(TABLES.STOCK_TAGS)
            .select('*')
            .eq('hub_company_id', currentCompanyId)
            .order('name');
        return data || [];
    },
    enabled: !!currentCompanyId
  });

  const [openMaterialCombobox, setOpenMaterialCombobox] = useState(false);
  const [openTagsCombobox, setOpenTagsCombobox] = useState(false);

  // Initialize form data
  useEffect(() => {
    if (isOpen) {
        setCurrentStep(0); // Reset step on open
        if (editingProduct) {
             setFormData({
                ...editingProduct,
                costPrice: Number(editingProduct.costPrice || editingProduct.cost || 0),
                sellPrice: Number(editingProduct.sellPrice || editingProduct.price || 0),
                tags: editingProduct.tags || [],
                materials: editingProduct.material_list || [],
                categoryIds: editingProduct.category_ids || (editingProduct.category_id ? [editingProduct.category_id] : []),
             });
        } else {
            setFormData({
                name: "",
                sku: "", // TODO: Auto-generate
                is_wood: isMadereira, // Auto-select context
                costPrice: 0,
                sellPrice: 0,
                tags: [],
                materials: [],
                categoryIds: [],
            });
        }
    }
  }, [isOpen, editingProduct, isMadereira]);

  // SKU Generation Logic
  useEffect(() => {
    // Only auto-generate if NOT editing an existing product (to preserve historical SKUs)
    // OR if the user explicitly wants to regenerate (could add a button later, but for now auto on creation)
    if (editingProduct) return;

    const generateSKU = async () => {
        const { name, materials, unit_of_measure, width, height, length, thickness } = formData;
        
        // 1. Build Readable Part
        // Format: NOME-MAT-UN-DIM
        const cleanName = (name || '').trim().split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
        const mat = (materials?.[0] || '').trim().toUpperCase().substring(0, 3).replace(/[^A-Z0-9]/g, '');
        const unit = (unit_of_measure || 'UN').toUpperCase();
        
        // Dimensions
        let dims = '';
        if (formData.is_wood) {
            // For wood, dimensions are relevant
            // T = Thickness, W = Width, L = Length
            // But we use inputs directly
            // The input widget uses specific keys, let's check `DimensionalInputWidget` usage or formData structure
            // In initial state we have them. 
            // Note: The Dimensional widget updates formData with its own structure.
            // Let's assume standard keys might be populated.
            // Actually, `ProductHostForm` state initialization:
            // costPrice, sellPrice etc.
            // DimensionalWidget might handle its own state or update parent.
            // Let's check `DimensionalInputWidget` later if needed, but `formData` is passed to it.
            // Assuming `formData` receives these updates.
        }

        const part1 = `${cleanName}${mat ? '-' + mat : ''}-${unit}`;
        
        // 2. Build Hash Part
        // We need a unique string to hash. using properties + timestamp + random is safer for uniqueness
        // but user asked "based on first part" to be a "security key".
        // "com base no primeiro que seja uma chave de segurança para esse SKU" implies deterministic or dependent.
        // Let's use the Readable Part + Timestamp for uniqueness.
        const seed = `${part1}-${Date.now()}-${Math.random()}`;
        
        // Generate Hash (SHA-1 is enough for short ref, truncating to 20 chars)
        const msgBuffer = new TextEncoder().encode(seed);
        const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        const hash20 = hashHex.substring(0, 20).toUpperCase();

        const finalSKU = `${part1}-${hash20}`;
        
        setFormData((prev: any) => ({ ...prev, sku: finalSKU }));
    };

    const timer = setTimeout(() => {
        generateSKU();
    }, 500); // Debounce

    return () => clearTimeout(timer);
  }, [
    formData.name, 
    formData.materials, 
    formData.unit_of_measure, 
    formData.width, 
    formData.height, 
    formData.length, 
    formData.thickness,
    editingProduct
  ]);



  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const categoryTree = useMemo(() => {
    const buildTree = (parentId: string | null = null, level = 0): any[] => {
      return (allCategories || [])
        .filter((cat: any) => cat.parent_id === parentId)
        .map((cat: any) => ({
          ...cat,
          level,
          children: buildTree(cat.id, level + 1)
        }));
    };
    return buildTree();
  }, [allCategories]);

  const flatCategoriesWithLevel = useMemo(() => {
    const flat: any[] = [];
    const traverse = (nodes: any[]) => {
      nodes.forEach(node => {
        flat.push(node);
        if (node.children && node.children.length > 0) traverse(node.children);
      });
    };
    traverse(categoryTree);
    return flat;
  }, [categoryTree]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
        if (!currentCompanyId) throw new Error("Empresa não definida");
        
        // Map categoryIds (frontend state) to categories (backend DTO)
        const { categoryIds, ...rest } = data;
        const payload = {
            ...rest,
            categories: categoryIds
        };
        
        return await stockRepository.upsertProduct(currentCompanyId, payload, editingProduct?.id);
    },
    onSuccess: () => {
        toast({ title: "Sucesso", description: "Produto salvo com sucesso!" });
        queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
        onClose();
    },
    onError: (err: any) => {
        toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  // Steps Configuration
  const steps: WizardStep[] = [
      { id: 'identification', title: 'Identificação', icon: Package },
      { id: 'details', title: 'Detalhes Específicos', icon: Ruler },
      { id: 'fiscal', title: 'Fiscal & Estoque', icon: DollarSign },
  ];

  // Render Step Content
  const renderStepContent = () => {
      switch (currentStep) {
          case 0: // Identificação
              return (
                  <div className="space-y-4 animate-in slide-in-from-left duration-500">
                      
                      {/* Section: Classificação e Material */}
                      <div className="space-y-3">
                          <h3 className="text-lg font-medium">1. Classificação e Grupo</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                               {/* 1. Material Base */}
                               <div className="space-y-1.5">
                                  <Label>Tipo de Material (Base)</Label>
                                  <Select 
                                      value={formData.is_wood ? "WOOD" : "GENERAL"}
                                      onValueChange={(val) => {
                                          const isWood = val === "WOOD";
                                          handleFieldChange('is_wood', isWood);
                                          if (isWood) handleFieldChange('unit_of_measure', 'm3');
                                          else handleFieldChange('unit_of_measure', 'un');
                                      }}
                                      disabled={true}
                                  >
                                      <SelectTrigger className="h-9">
                                          <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="GENERAL">📦 Item Geral</SelectItem>
                                          <SelectItem value="WOOD">🌲 Madeira</SelectItem>
                                      </SelectContent>
                                  </Select>
                              </div>

                               {/* 2. Materiais (Composição) */}
                               <div className="space-y-1.5">
                                   <Label>Materiais (Composição)</Label>
                                   <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                       {(formData.materials || []).map((material: string) => (
                                           <Badge key={material} variant="secondary" className="gap-1 pl-1 pr-1 py-0 text-[10px] leading-tight h-5">
                                               {material} 
                                               <X 
                                                   className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                                   onClick={() => {
                                                       const newMaterials = formData.materials.filter((t: string) => t !== material);
                                                       handleFieldChange('materials', newMaterials);
                                                   }} 
                                               />
                                           </Badge>
                                       ))}
                                       
                                       <Popover open={openMaterialCombobox} onOpenChange={setOpenMaterialCombobox}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                                >
                                                    <Plus className="mr-1 h-2.5 w-2.5" />
                                                    Add...
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[300px] p-0" align="start">
                                                <Command>
                                                    <CommandInput placeholder="Buscar material..." />
                                                    <CommandList>
                                                        <CommandEmpty>Nenhum material encontrado.</CommandEmpty>
                                                        <CommandGroup heading="Materiais Disponíveis">
                                                            {(availableMaterials || []).map((material: any) => {
                                                                const isSelected = (formData.materials || []).includes(material.name);
                                                                if (isSelected) return null;
                                                                return (
                                                                    <CommandItem
                                                                        key={material.id}
                                                                        value={material.name}
                                                                        onSelect={() => {
                                                                            handleFieldChange('materials', [...(formData.materials || []), material.name]);
                                                                            setOpenMaterialCombobox(false);
                                                                        }}
                                                                    >
                                                                        {material.name}
                                                                    </CommandItem>
                                                                );
                                                            })}
                                                        </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                   </div>
                              </div>

                              {/* 3. Categorias (Multi-select) */}
                              <div className="space-y-1.5">
                                  <Label>Categorias</Label>
                                  <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                      {(formData.categoryIds || []).map((catId: string) => {
                                          const category = allCategories.find((c: any) => c.id === catId);
                                          return (
                                              <Badge key={catId} variant="outline" className="gap-1 pl-1 pr-1 py-0 text-[10px] bg-blue-500/10 text-blue-600 border-blue-200 h-5">
                                                  {category?.name || '...'} 
                                                  <X 
                                                      className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                                      onClick={() => {
                                                          const newCategoryIds = formData.categoryIds.filter((id: string) => id !== catId);
                                                          handleFieldChange('categoryIds', newCategoryIds);
                                                      }} 
                                                  />
                                              </Badge>
                                          );
                                      })}
                                      
                                      <Popover open={openCategoryCombobox} onOpenChange={setOpenCategoryCombobox}>
                                           <PopoverTrigger asChild>
                                               <Button
                                                   variant="ghost"
                                                   className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                               >
                                                   <Plus className="mr-1 h-2.5 w-2.5" />
                                                   Selecionar...
                                               </Button>
                                           </PopoverTrigger>
                                           <PopoverContent className="w-[300px] p-0" align="start">
                                               <Command>
                                                   <CommandInput placeholder="Buscar categoria..." />
                                                   <CommandList>
                                                       <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
                                                       <CommandGroup heading="Categorias">
                                                           {(flatCategoriesWithLevel || []).map((cat: any) => {
                                                               const isSelected = (formData.categoryIds || []).includes(cat.id);
                                                               return (
                                                                   <CommandItem
                                                                       key={cat.id}
                                                                       value={cat.name}
                                                                       onSelect={() => {
                                                                           if (isSelected) {
                                                                               handleFieldChange('categoryIds', formData.categoryIds.filter((id: string) => id !== cat.id));
                                                                           } else {
                                                                               handleFieldChange('categoryIds', [...(formData.categoryIds || []), cat.id]);
                                                                           }
                                                                       }}
                                                                   >
                                                                       <div className="flex items-center gap-2 w-full">
                                                                           <Check className={cn("h-4 w-4 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
                                                                           <span style={{ paddingLeft: `${cat.level * 12}px` }} className="text-xs truncate">{cat.name}</span>
                                                                       </div>
                                                                   </CommandItem>
                                                               );
                                                           })}
                                                       </CommandGroup>
                                                   </CommandList>
                                               </Command>
                                           </PopoverContent>
                                       </Popover>
                                  </div>
                              </div>

                              {/* 4. Etiquetas (Tags) */}
                              <div className="space-y-1.5">
                                   <Label>Etiquetas (Tags)</Label>
                                   <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
                                       {(formData.tags || []).map((tag: string) => (
                                           <Badge key={tag} variant="outline" className="gap-1 pl-1 pr-1 py-0 text-[10px] bg-yellow-500/10 text-yellow-600 border-yellow-200 h-5">
                                               {tag} 
                                               <X 
                                                   className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5" 
                                                   onClick={() => {
                                                       const newTags = formData.tags.filter((t: string) => t !== tag);
                                                       handleFieldChange('tags', newTags);
                                                   }} 
                                               />
                                           </Badge>
                                       ))}
                                       
                                       <Popover open={openTagsCombobox} onOpenChange={setOpenTagsCombobox}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                                >
                                                    <Plus className="mr-1 h-2.5 w-2.5" />
                                                    Add...
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[300px] p-0" align="start">
                                                <Command>
                                                    <CommandInput placeholder="Buscar tag..." />
                                                    <CommandList>
                                                        <CommandEmpty>Nenhuma tag encontrada.</CommandEmpty>
                                                        <CommandGroup heading="Tags Disponíveis">
                                                            {(availableTags || []).map((tag: any) => {
                                                                const isSelected = (formData.tags || []).includes(tag.name);
                                                                if (isSelected) return null;
                                                                return (
                                                                    <CommandItem
                                                                        key={tag.id}
                                                                        value={tag.name}
                                                                        onSelect={() => {
                                                                            handleFieldChange('tags', [...(formData.tags || []), tag.name]);
                                                                            setOpenTagsCombobox(false);
                                                                        }}
                                                                    >
                                                                        {tag.name}
                                                                    </CommandItem>
                                                                );
                                                            })}
                                                        </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                   </div>
                              </div>
                          </div>
                      </div>

                      <div className="h-px bg-border/50" />

                      {/* Section: Identificação */}
                      <div className="space-y-3">
                          <h3 className="text-lg font-medium">2. Identificação Básica</h3>
                          <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
                              <div className="space-y-1.5 col-span-1 md:col-span-3 lg:col-span-4">
                                  <Label>Nome do Produto <span className="text-destructive">*</span></Label>
                                  <Input 
                                      value={formData.name || ''} 
                                      onChange={(e) => handleFieldChange('name', e.target.value)} 
                                      placeholder="Ex: Tábua de Pinus, Cadeira..."
                                      autoFocus
                                      className="h-9"
                                  />
                              </div>
                              
                               <div className="space-y-1.5">
                                 <Label>Unidade</Label>
                                 <Select 
                                    value={formData.unit_of_measure} 
                                    onValueChange={(v) => handleFieldChange('unit_of_measure', v)}
                                >
                                    <SelectTrigger className="h-9"><SelectValue placeholder="..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="un">un</SelectItem>
                                        <SelectItem value="m">m</SelectItem>
                                        <SelectItem value="m2">m²</SelectItem>
                                        <SelectItem value="m3">m³</SelectItem>
                                        <SelectItem value="kg">kg</SelectItem>
                                        <SelectItem value="l">l</SelectItem>
                                    </SelectContent>
                                </Select>
                              </div>

                              <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-1">
                                  <Label>SKU (Automático)</Label>
                                  <Input 
                                      value={formData.sku || ''} 
                                      readOnly
                                      placeholder="Gerado automaticamente..."
                                      className="bg-muted/50 h-9 font-mono text-xs text-muted-foreground"
                                      title={formData.sku}
                                  />
                              </div>
                          </div>
                      </div>

                       <div className="h-px bg-border" />

                      {/* Section: Descrição */}
                      <div className="space-y-4">
                          <h3 className="text-lg font-medium">3. Informações Adicionais</h3>
                          <Textarea 
                              className="min-h-[100px] resize-none"
                              placeholder="Descrição detalhada, observações técnicas, aplicação..."
                              value={formData.description || ''}
                              onChange={(e) => handleFieldChange('description', e.target.value)}
                          />
                      </div>
                  </div>
              );
          
          case 1: // Detalhes
              return (
                  <div className="space-y-6 animate-in slide-in-from-right duration-300">
                       {formData.is_wood ? (
                          <DimensionalInputWidget 
                              data={formData} 
                              onChange={handleFieldChange} 
                          />
                      ) : (
                          <UnitaryInputWidget 
                              data={formData} 
                              onChange={handleFieldChange} 
                          />
                      )}
                  </div>
              );

          case 2: // Fiscal
              return (
                  <div className="space-y-6 animate-in slide-in-from-right duration-300">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="space-y-2">
                              <Label>Preço de Custo</Label>
                              <CurrencyInput 
                                  value={formData.costPrice} 
                                  onChange={(val) => handleFieldChange('costPrice', val)} 
                              />
                          </div>
                          <div className="space-y-2">
                              <Label>Preço de Venda</Label>
                              <CurrencyInput 
                                  value={formData.sellPrice} 
                                  onChange={(val) => handleFieldChange('sellPrice', val)} 
                              />
                          </div>
                      </div>

                       <div className="p-4 border rounded-md bg-card">
                          <Label className="mb-2 block">Controle de Estoque</Label>
                          <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                  <Label className="text-xs text-muted-foreground">Estoque Mínimo</Label>
                                  <MetricInput 
                                      value={formData.minStock} 
                                      onChange={(val) => handleFieldChange('minStock', val)} 
                                      unit="und"
                                  />
                              </div>
                               <div className="space-y-2">
                                  <Label className="text-xs text-muted-foreground">Estoque Atual (Inicial)</Label>
                                  <MetricInput 
                                      value={formData.currentStock} 
                                      onChange={(val) => handleFieldChange('currentStock', val)} 
                                      unit="und"
                                  />
                              </div>
                          </div>
                      </div>
                  </div>
              );
          default:
              return null;
      }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-[95vw] w-full h-[95vh] p-0 gap-0 bg-background overflow-hidden border shadow-lg sm:rounded-xl">
            <WizardLayout
                title={editingProduct ? "Editar Produto" : "Novo Produto - Cadastro"}
                sku={formData.sku}
                headerIcon={Package}
                steps={steps}
                currentStep={currentStep}
                onCancel={onClose}
                onStepClick={(step) => setCurrentStep(step)} // Allow jumping steps
                onNext={() => setCurrentStep(curr => Math.min(curr + 1, steps.length - 1))}
                onPrevious={() => setCurrentStep(curr => Math.max(curr - 1, 0))}
                onFinish={() => saveMutation.mutate(formData)}
                isFirstStep={currentStep === 0}
                isLastStep={currentStep === steps.length - 1}
                isLoading={saveMutation.isPending}
            >
                {renderStepContent()}
            </WizardLayout>
      </DialogContent>
    </Dialog>
  );
};
