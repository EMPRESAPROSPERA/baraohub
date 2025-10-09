import { useState, useEffect } from "react";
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

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (product: any) => void;
}

const ProductForm = ({ isOpen, onClose, onSubmit }: ProductFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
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
    qr_code: ""
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");

  // Gerar QR Code único ao abrir formulário
  useEffect(() => {
    if (isOpen && !formData.qr_code) {
      const uniqueCode = `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      setFormData(prev => ({ ...prev, qr_code: uniqueCode }));
    }
  }, [isOpen]);

  // Fetch categories
  const { data: categories, refetch: refetchCategories } = useQuery({
    queryKey: ['product-categories'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('product_categories')
        .select('*')
        .eq('company_id', profile?.company_id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    }
  });

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('product_categories')
        .insert([{
          name: newCategoryName,
          description: newCategoryDescription,
          company_id: profile?.company_id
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

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      let imageUrl = null;
      
      // Upload image if exists
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${profile?.company_id}/${fileName}`;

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
          company_id: profile?.company_id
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
        qr_code: ""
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
    
    if (!formData.name || !formData.sku) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos obrigatórios.",
        variant: "destructive"
      });
      return;
    }

    const productData = {
      name: formData.name,
      sku: formData.sku,
      categoryId: formData.categoryId,
      description: formData.description,
      costPrice: parseFloat(formData.costPrice) || 0,
      sellPrice: parseFloat(formData.sellPrice) || 0,
      contributionMargin: parseFloat(formData.contributionMargin) || 0,
      profitMargin: parseFloat(formData.profitMargin) || 0,
      minStock: parseInt(formData.minStock) || 0,
      currentStock: parseInt(formData.currentStock) || 0,
      qr_code: formData.qr_code
    };

    createProductMutation.mutate(productData);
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
          <DialogTitle>Cadastrar Novo Produto</DialogTitle>
          <DialogDescription>
            Preencha as informações do produto para adicionar ao estoque.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="minStock">Estoque Mínimo</Label>
              <Input
                id="minStock"
                type="number"
                value={formData.minStock}
                onChange={(e) => handleInputChange("minStock", e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentStock">Estoque Atual</Label>
              <Input
                id="currentStock"
                type="number"
                value={formData.currentStock}
                onChange={(e) => handleInputChange("currentStock", e.target.value)}
                placeholder="0"
              />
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

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createProductMutation.isPending}>
              {createProductMutation.isPending ? "Cadastrando..." : "Cadastrar Produto"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ProductForm;
