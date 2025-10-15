import { useState, useEffect } from "react";
import { WOOD_ESSENCES, WOOD_TYPES, WOOD_CALIBERS } from "@/lib/constants/wood";
import { COMPANY_CODES } from "@/lib/constants/companies";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Upload, X, Download, QrCode as QrCodeIcon } from "lucide-react";
import { QRCodeSVG } from 'qrcode.react';
import { useUserCompany } from "@/hooks/useUserCompany";

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (product: any) => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
}

const ProductForm = ({ isOpen, onClose, onSubmit, editingProduct, currentCompanyId, currentCompanyCode }: ProductFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMadereira = currentCompanyCode === COMPANY_CODES.MADEIRAS;
  const isMoveis = currentCompanyCode === COMPANY_CODES.MOVEIS;
  
  // Debug log para verificar empresa
  useEffect(() => {
    if (isOpen) {
      console.log('[ProductForm] Empresa:', { currentCompanyCode, isMadereira, isMoveis });
    }
  }, [isOpen, currentCompanyCode, isMadereira, isMoveis]);
  
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    categoryId: "",
    description: "",
    costPrice: "",
    sellPrice: "",
    contributionMargin: "",
    profitMargin: "",
    minStock: "",
    currentStock: "",
    qr_code: "",
    woodEssence: "",
    woodType: "",
    woodCaliber: "",
    wood_length: "",
    unit_of_measure: "un", // un (peça), m2 (metro quadrado), m3 (metro cúbico), m (metro linear)
    // Campos específicos para móveis
    furniture_type: "",
    dimensions: "",
    finish: "",
    doors: "",
    accessories: ""
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");

  // Preencher formulário quando estiver editando
  useEffect(() => {
    if (editingProduct && isOpen) {
      // Gerar QR code se não existir
      const qrCode = editingProduct.qr_code || `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Determinar unidade de medida automaticamente baseado no tipo
      let unitOfMeasure = editingProduct.unit_of_measure || "un";
      if (!editingProduct.unit_of_measure) {
        if (editingProduct.woodType === "Deck" || editingProduct.woodType === "Forro") {
          unitOfMeasure = "m2";
        } else if (editingProduct.woodType === "Prancha" || editingProduct.woodType === "Viga" || editingProduct.woodType === "Caibro") {
          unitOfMeasure = "m3";
        }
      }
      
      setFormData({
        name: editingProduct.name || "",
        sku: editingProduct.sku || "",
        categoryId: editingProduct.category || "",
        description: editingProduct.description || "",
        costPrice: editingProduct.costPrice?.toString() || "",
        sellPrice: editingProduct.sellPrice?.toString() || "",
        contributionMargin: "",
        profitMargin: "",
        minStock: editingProduct.minStock?.toString() || "",
        currentStock: editingProduct.currentStock?.toString() || "",
        qr_code: qrCode,
        woodEssence: editingProduct.woodEssence || "",
        woodType: editingProduct.woodType || "",
        woodCaliber: editingProduct.woodCaliber || "",
        wood_length: editingProduct.wood_length?.toString() || "",
        unit_of_measure: unitOfMeasure,
        furniture_type: editingProduct.furniture_type || "",
        dimensions: editingProduct.dimensions || "",
        finish: editingProduct.finish || "",
        doors: editingProduct.doors?.toString() || "",
        accessories: editingProduct.accessories || ""
      });
      if (editingProduct.imageUrl) {
        setImagePreview(editingProduct.imageUrl);
      }
    } else if (isOpen && !editingProduct && !formData.qr_code) {
      // Gerar QR Code único ao abrir formulário para novo produto
      const uniqueCode = `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      setFormData(prev => ({ ...prev, qr_code: uniqueCode }));
    }
  }, [isOpen, editingProduct]);

  // Fetch categories
  const { data: categories, refetch: refetchCategories } = useQuery({
    queryKey: ['product-categories', currentCompanyId],
    queryFn: async () => {
      if (!currentCompanyId) return [];

      const { data, error } = await supabase
        .from('product_categories')
        .select('*')
        .eq('company_id', currentCompanyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!currentCompanyId
  });

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async () => {
      if (!currentCompanyId) throw new Error('Empresa não selecionada');

      const { data, error } = await supabase
        .from('product_categories')
        .insert([{
          name: newCategoryName,
          description: newCategoryDescription,
          company_id: currentCompanyId
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Sucesso",
        description: "Categoria criada com sucesso!"
      });
      setNewCategoryName("");
      setNewCategoryDescription("");
      setShowNewCategory(false);
      setFormData(prev => ({ ...prev, categoryId: data.id }));
      refetchCategories();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar categoria",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      if (!currentCompanyId) throw new Error('Empresa não selecionada');

      let imageUrl = editingProduct?.imageUrl || null;
      
      // Upload image if exists
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${currentCompanyId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        imageUrl = publicUrl;
      }

      const { data, error } = await supabase
        .from('products')
        .update({
          name: productData.name,
          sku: productData.sku,
          category_id: productData.categoryId || null,
          description: productData.description,
          cost: productData.costPrice,
          price: productData.sellPrice,
          contribution_margin: productData.contributionMargin,
          profit_margin: productData.profitMargin,
          min_stock_quantity: productData.minStock,
          stock_quantity: productData.currentStock,
          image_url: imageUrl,
          wood_essence: productData.woodEssence || null,
          wood_type: productData.woodType || null,
          wood_caliber: productData.woodCaliber || null,
          wood_length: productData.wood_length ? parseFloat(productData.wood_length) : null,
          unit_of_measure: productData.unit_of_measure,
          furniture_type: productData.furniture_type || null,
          dimensions: productData.dimensions || null,
          finish: productData.finish || null,
          doors: productData.doors ? parseInt(productData.doors) : null,
          accessories: productData.accessories || null,
          qr_code: productData.qr_code,
          qr_code_generated_at: editingProduct.qr_code ? undefined : new Date().toISOString(),
        })
        .eq('id', editingProduct.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['company-products'] });
      
      toast({
        title: "Sucesso",
        description: "Produto atualizado com sucesso!"
      });

      setFormData({
        name: "",
        sku: "",
        categoryId: "",
        description: "",
        costPrice: "",
        sellPrice: "",
        contributionMargin: "",
        profitMargin: "",
        minStock: "",
        currentStock: "",
        qr_code: "",
        woodEssence: "",
        woodType: "",
        woodCaliber: "",
        wood_length: "",
        unit_of_measure: "un",
        furniture_type: "",
        dimensions: "",
        finish: "",
        doors: "",
        accessories: ""
      });
      setImageFile(null);
      setImagePreview(null);

      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar produto",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      if (!currentCompanyId) throw new Error('Empresa não selecionada');

      let imageUrl = null;
      
      // Upload image if exists
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${currentCompanyId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        imageUrl = publicUrl;
      }

      const { data, error } = await supabase
        .from('products')
        .insert([{
          name: productData.name,
          sku: productData.sku,
          category_id: productData.categoryId || null,
          description: productData.description,
          cost: productData.costPrice,
          price: productData.sellPrice,
          contribution_margin: productData.contributionMargin,
          profit_margin: productData.profitMargin,
          min_stock_quantity: productData.minStock,
          stock_quantity: productData.currentStock,
          image_url: imageUrl,
          qr_code: productData.qr_code,
          qr_code_generated_at: new Date().toISOString(),
          is_active: true,
          company_id: currentCompanyId,
          wood_essence: productData.woodEssence || null,
          wood_type: productData.woodType || null,
          wood_caliber: productData.woodCaliber || null,
          wood_length: productData.wood_length ? parseFloat(productData.wood_length) : null,
          unit_of_measure: productData.unit_of_measure,
          furniture_type: productData.furniture_type || null,
          dimensions: productData.dimensions || null,
          finish: productData.finish || null,
          doors: productData.doors ? parseInt(productData.doors) : null,
          accessories: productData.accessories || null,
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      const product = {
        id: data.id,
        name: data.name,
        sku: data.sku,
        category: data.category,
        description: data.description,
        costPrice: data.cost || 0,
        sellPrice: data.price || 0,
        minStock: data.min_stock_quantity || 0,
        currentStock: data.stock_quantity || 0,
        isActive: data.is_active,
        createdAt: data.created_at
      };
      
      onSubmit?.(product);
      
      // Invalidar queries para atualizar a lista de produtos
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['company-products'] });
      
      toast({
        title: "Sucesso",
        description: "Produto cadastrado com sucesso!"
      });

      // Reset form
      setFormData({
        name: "",
        sku: "",
        categoryId: "",
        description: "",
        costPrice: "",
        sellPrice: "",
        contributionMargin: "",
        profitMargin: "",
        minStock: "",
        currentStock: "",
        qr_code: "",
        woodEssence: "",
        woodType: "",
        woodCaliber: "",
        wood_length: "",
        unit_of_measure: "un",
        furniture_type: "",
        dimensions: "",
        finish: "",
        doors: "",
        accessories: ""
      });
      setImageFile(null);
      setImagePreview(null);

      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao cadastrar produto",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (productId: string) => {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['company-products'] });
      
      toast({
        title: "Sucesso",
        description: "Produto excluído com sucesso!"
      });

      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir produto",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Calculate margins when prices change
  useEffect(() => {
    const cost = parseFloat(formData.costPrice) || 0;
    const sell = parseFloat(formData.sellPrice) || 0;
    
    if (cost > 0 && sell > 0) {
      const contribution = ((sell - cost) / sell) * 100;
      const profit = ((sell - cost) / cost) * 100;
      
      setFormData(prev => ({
        ...prev,
        contributionMargin: contribution.toFixed(2),
        profitMargin: profit.toFixed(2)
      }));
    }
  }, [formData.costPrice, formData.sellPrice]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação específica para móveis
    if (isMoveis) {
      if (!formData.furniture_type || !formData.sku) {
        toast({
          title: "Erro",
          description: "Por favor, preencha Tipo de Móvel e SKU.",
          variant: "destructive"
        });
        return;
      }
    } else {
      if (!formData.name || !formData.sku) {
        toast({
          title: "Erro",
          description: "Por favor, preencha todos os campos obrigatórios.",
          variant: "destructive"
        });
        return;
      }
    }

    const productData = {
      name: isMoveis ? formData.furniture_type : formData.name,
      sku: formData.sku,
      categoryId: formData.categoryId,
      description: formData.description,
      costPrice: parseFloat(formData.costPrice) || 0,
      sellPrice: parseFloat(formData.sellPrice) || 0,
      contributionMargin: parseFloat(formData.contributionMargin) || 0,
      profitMargin: parseFloat(formData.profitMargin) || 0,
      minStock: parseFloat(formData.minStock) || 0,
      currentStock: parseFloat(formData.currentStock) || 0,
      qr_code: formData.qr_code,
      woodEssence: formData.woodEssence,
      woodType: formData.woodType,
      woodCaliber: formData.woodCaliber,
      wood_length: formData.wood_length,
      unit_of_measure: formData.unit_of_measure,
      furniture_type: formData.furniture_type,
      dimensions: formData.dimensions,
      finish: formData.finish,
      doors: formData.doors,
      accessories: formData.accessories
    };

    if (editingProduct) {
      updateProductMutation.mutate(productData);
    } else {
      createProductMutation.mutate(productData);
    }
  };

  const handleDelete = () => {
    if (!editingProduct) return;
    
    if (window.confirm('Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.')) {
      deleteProductMutation.mutate(editingProduct.id);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast({
        title: "Erro",
        description: "Digite o nome da categoria",
        variant: "destructive"
      });
      return;
    }
    createCategoryMutation.mutate();
  };

  const downloadQRCode = () => {
    const svg = document.getElementById('product-qr-code');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `QR-${formData.name || 'produto'}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingProduct ? 'Editar Produto' : 'Cadastrar Novo Produto'}</DialogTitle>
          <DialogDescription>
            {editingProduct 
              ? 'Atualize as informações do produto.'
              : 'Preencha as informações do produto para adicionar ao estoque.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campos para empresa de MÓVEIS */}
          {isMoveis ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="furniture_type">Tipo de Móvel *</Label>
                  <Input
                    id="furniture_type"
                    value={formData.furniture_type}
                    onChange={(e) => handleInputChange("furniture_type", e.target.value)}
                    placeholder="Ex: Guarda-roupa, Cozinha Planejada"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sku">SKU/Código *</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => handleInputChange("sku", e.target.value)}
                    placeholder="Digite o SKU"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="category">Categoria</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowNewCategory(!showNewCategory)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Nova Categoria
                  </Button>
                </div>
                
                {showNewCategory ? (
                  <div className="space-y-2 p-3 border rounded-md bg-muted/50">
                    <Input
                      placeholder="Nome da categoria"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <Textarea
                      placeholder="Descrição (opcional)"
                      value={newCategoryDescription}
                      onChange={(e) => setNewCategoryDescription(e.target.value)}
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleCreateCategory}
                        disabled={createCategoryMutation.isPending}
                      >
                        {createCategoryMutation.isPending ? "Criando..." : "Criar"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setShowNewCategory(false)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Select value={formData.categoryId} onValueChange={(value) => handleInputChange("categoryId", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Descrição do produto (opcional)"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dimensions">Dimensões *</Label>
                  <Input
                    id="dimensions"
                    value={formData.dimensions}
                    onChange={(e) => handleInputChange("dimensions", e.target.value)}
                    placeholder="Ex: 2.50m x 2.20m x 0.60m"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="finish">Acabamento *</Label>
                  <Input
                    id="finish"
                    value={formData.finish}
                    onChange={(e) => handleInputChange("finish", e.target.value)}
                    placeholder="Ex: MDF Branco, Madeira Natural"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="doors">Portas/Gavetas</Label>
                  <Input
                    id="doors"
                    type="number"
                    min="0"
                    value={formData.doors}
                    onChange={(e) => handleInputChange("doors", e.target.value)}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accessories">Acessórios</Label>
                  <Input
                    id="accessories"
                    value={formData.accessories}
                    onChange={(e) => handleInputChange("accessories", e.target.value)}
                    placeholder="Ex: Puxadores cromados, LED interno"
                  />
                </div>
              </div>
            </>
          ) : (
            /* Campos padrão para outras empresas */
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome do Produto *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    placeholder="Digite o nome do produto"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sku">SKU/Código *</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => handleInputChange("sku", e.target.value)}
                    placeholder="Digite o SKU"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="category">Categoria</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowNewCategory(!showNewCategory)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Nova Categoria
                  </Button>
                </div>
                
                {showNewCategory ? (
                  <div className="space-y-2 p-3 border rounded-md bg-muted/50">
                    <Input
                      placeholder="Nome da categoria"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <Textarea
                      placeholder="Descrição (opcional)"
                      value={newCategoryDescription}
                      onChange={(e) => setNewCategoryDescription(e.target.value)}
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleCreateCategory}
                        disabled={createCategoryMutation.isPending}
                      >
                        {createCategoryMutation.isPending ? "Criando..." : "Criar"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setShowNewCategory(false)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Select value={formData.categoryId} onValueChange={(value) => handleInputChange("categoryId", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Descrição do produto (opcional)"
                  rows={3}
                />
              </div>
            </>
          )}

          {/* Furniture-specific fields for Móveis */}
          {isMoveis && (
            <></>
          )}

          {/* Wood-specific fields for Madereira */}
          {isMadereira && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="woodEssence">Essência *</Label>
                  <Input
                    id="woodEssence"
                    value={formData.woodEssence}
                    onChange={(e) => handleInputChange("woodEssence", e.target.value)}
                    placeholder="Digite a essência"
                    list="essence-options"
                  />
                  <datalist id="essence-options">
                    {WOOD_ESSENCES.map(essence => (
                      <option key={essence} value={essence} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="woodType">Tipo *</Label>
                  <Input
                    id="woodType"
                    value={formData.woodType}
                    onChange={(e) => handleInputChange("woodType", e.target.value)}
                    placeholder="Digite o tipo"
                    list="type-options"
                  />
                  <datalist id="type-options">
                    {WOOD_TYPES.map(type => (
                      <option key={type} value={type} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="woodCaliber">Bitola *</Label>
                  <Input
                    id="woodCaliber"
                    value={formData.woodCaliber}
                    onChange={(e) => handleInputChange("woodCaliber", e.target.value)}
                    placeholder="Digite a bitola"
                    list="caliber-options"
                  />
                  <datalist id="caliber-options">
                    {WOOD_CALIBERS.map(caliber => (
                      <option key={caliber} value={caliber} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="wood_length">Comprimento (metros)</Label>
                  <Input
                    id="wood_length"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.wood_length}
                    onChange={(e) => handleInputChange("wood_length", e.target.value)}
                    placeholder="Ex: 2.50, 3.00, 5.25"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="unit_of_measure">Unidade de Medida *</Label>
                  <Select 
                    value={formData.unit_of_measure} 
                    onValueChange={(value) => {
                      handleInputChange("unit_of_measure", value);
                      // Auto-ajustar baseado no tipo de madeira
                      if (formData.woodType === "Deck" || formData.woodType === "Forro") {
                        handleInputChange("unit_of_measure", "m2");
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a unidade" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="un">Peça (un)</SelectItem>
                      <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                      <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                      <SelectItem value="m">Metro Linear (m)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {formData.unit_of_measure === "m2" && "Deck e Forro são vendidos por m²"}
                    {formData.unit_of_measure === "m3" && "Vigas e Caibros são vendidos por m³"}
                    {formData.unit_of_measure === "un" && "Peças individuais"}
                    {formData.unit_of_measure === "m" && "Comprimento em metros"}
                  </p>
                </div>
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Descrição do produto (opcional)"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Foto do Produto</Label>
            <div className="flex items-center gap-4">
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-32 h-32 object-cover rounded-md border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6"
                    onClick={handleRemoveImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed rounded-md cursor-pointer hover:bg-muted/50">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground mt-1">Upload</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="costPrice">Preço de Custo *</Label>
              <Input
                id="costPrice"
                type="number"
                step="0.01"
                value={formData.costPrice}
                onChange={(e) => handleInputChange("costPrice", e.target.value)}
                placeholder="0,00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sellPrice">Preço de Venda *</Label>
              <Input
                id="sellPrice"
                type="number"
                step="0.01"
                value={formData.sellPrice}
                onChange={(e) => handleInputChange("sellPrice", e.target.value)}
                placeholder="0,00"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contributionMargin">Margem de Contribuição (%)</Label>
              <Input
                id="contributionMargin"
                type="number"
                step="0.01"
                value={formData.contributionMargin}
                readOnly
                placeholder="Calculado automaticamente"
                className="bg-muted"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profitMargin">Margem de Lucro (%)</Label>
              <Input
                id="profitMargin"
                type="number"
                step="0.01"
                value={formData.profitMargin}
                readOnly
                placeholder="Calculado automaticamente"
                className="bg-muted"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="minStock">
                Estoque Mínimo
                {formData.unit_of_measure !== "un" && ` (${formData.unit_of_measure})`}
              </Label>
              <Input
                id="minStock"
                type="number"
                step={formData.unit_of_measure === "m2" || formData.unit_of_measure === "m3" ? "0.01" : "1"}
                min="0"
                value={formData.minStock}
                onChange={(e) => handleInputChange("minStock", e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentStock">
                Estoque Atual *
                {formData.unit_of_measure !== "un" && ` (${formData.unit_of_measure})`}
              </Label>
              <Input
                id="currentStock"
                type="number"
                step={formData.unit_of_measure === "m2" || formData.unit_of_measure === "m3" ? "0.01" : "1"}
                min="0"
                value={formData.currentStock}
                onChange={(e) => handleInputChange("currentStock", e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label>Valor Total em Estoque</Label>
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">
                  {parseFloat(formData.currentStock || "0") > 0 && parseFloat(formData.sellPrice || "0") > 0 ? (
                    <>
                      <span className="font-semibold text-foreground">
                        R$ {(parseFloat(formData.currentStock) * parseFloat(formData.sellPrice)).toFixed(2)}
                      </span>
                      {" "}({formData.currentStock} {formData.unit_of_measure} × R$ {parseFloat(formData.sellPrice).toFixed(2)})
                    </>
                  ) : (
                    "Preencha estoque e preço"
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* QR Code Section */}
          {formData.qr_code && (
            <div className="space-y-3 pt-4 border-t">
              <div className="flex items-center gap-2">
                <QrCodeIcon className="h-5 w-5 text-muted-foreground" />
                <Label>QR Code do Produto</Label>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-muted rounded-lg">
                <QRCodeSVG
                  id="product-qr-code"
                  value={formData.qr_code}
                  size={200}
                  level="H"
                  includeMargin
                />
                <p className="text-xs text-muted-foreground text-center">
                  Código: {formData.qr_code}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadQRCode}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Baixar QR Code
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Imprima e cole este QR code no produto
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-between gap-2 pt-4">
            {editingProduct && (
              <Button 
                type="button" 
                variant="destructive"
                onClick={handleDelete}
                disabled={deleteProductMutation.isPending}
              >
                {deleteProductMutation.isPending ? "Excluindo..." : "Excluir Produto"}
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={editingProduct ? updateProductMutation.isPending : createProductMutation.isPending}
              >
                {editingProduct 
                  ? (updateProductMutation.isPending ? "Atualizando..." : "Atualizar Produto")
                  : (createProductMutation.isPending ? "Cadastrando..." : "Cadastrar Produto")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ProductForm;
