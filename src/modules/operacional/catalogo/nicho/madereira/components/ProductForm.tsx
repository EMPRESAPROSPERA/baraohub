import { useState, useEffect, useMemo } from "react";
import { TABLES } from "@/core/utils/supabase-tables";
import { WOOD_ESSENCES } from "../constants/wood";
import { UNITS_OF_MEASURE, UNIT_LABELS, type UnitOfMeasure } from "../constants/units";
import { useMadeirasAll } from "../hooks/useMadeirasAll";
import { COMPANY_CODES } from "@/core/constants/companies";
import { COLOR_TAGS } from "@/modules/operacional/estoque/nicho/madereira/types/dof.types";
import { PRODUCT_PROCESSING_TYPES, type ProductProcessingType } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Upload, X, Download, QrCode as QrCodeIcon, Settings, Check, ChevronsUpDown } from "lucide-react";
import { QRCodeSVG } from 'qrcode.react';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useWoodCalibers } from "../hooks/useWoodCalibers";
import { CategoryManager } from "./CategoryManager";
import { WoodStockByLengthTable } from "./WoodStockByLengthTable";
import { cn } from "@/core/ui/utils";

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (product: any) => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
  dofNumber?: string;
  dofColorTag?: string;
}

const ProductForm = ({ isOpen, onClose, onSubmit, editingProduct, currentCompanyId, currentCompanyCode, dofNumber, dofColorTag }: ProductFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMadereira = currentCompanyCode === COMPANY_CODES.MADEIRAS;
  const isMoveis = currentCompanyCode === COMPANY_CODES.MOVEIS;
  
  // Buscar TODAS as madeiras cadastradas (sem filtrar)
  const { data: madeirasAll = [] } = useMadeirasAll();
  
  // Filtrar apenas madeiras que a empresa trabalha (trabalhamos_com = true)
  const madeirasTrabalhamos = useMemo(() => {
    return madeirasAll.filter(m => m.trabalhamos_com ?? true);
  }, [madeirasAll]);
  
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
    madeiraId: "", // ID da madeira (FK para mod_estoque_produto_madeira)
    woodEssence: "", // Mantido para compatibilidade (legado)
    woodCaliber: "",
    wood_length: "",
    unit_of_measure: "un", // un (peça), m2 (metro quadrado), m3 (metro cúbico), m (metro linear)
    // Campos específicos para móveis
    furniture_type: "",
    dimensions: "",
    finish: "",
    doors: "",
    accessories: "",
    // Campos de DOF
    dof_number: dofNumber || "",
    dof_color_tag: dofColorTag || "",
    // Tipo de processamento
    processing_type: "" as ProductProcessingType | "",
    // Acabamento extra
    planing_surcharge_percent: "",
    tags: [] as string[]
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [caliberComboOpen, setCaliberComboOpen] = useState(false);

  // Buscar bitolas existentes
  const { data: existingCalibers = [] } = useWoodCalibers(currentCompanyId);

  // Fetch categories
  const { data: categories, refetch: refetchCategories, isLoading: isLoadingCategories, error: categoriesError } = useQuery({
    queryKey: ['product-categories', currentCompanyId],
    queryFn: async () => {
      if (!currentCompanyId) {
        console.log('[ProductForm] Sem companyId, retornando array vazio');
        return [];
      }

      console.log('[ProductForm] Buscando categorias para companyId:', currentCompanyId);
      
      // Buscar categorias apenas por hub_company_id (sistema novo)
      const { data, error } = await supabase
        .from(TABLES.CATEGORIES)
        .select('*')
        .eq('hub_company_id', currentCompanyId)
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('[ProductForm] Erro ao buscar categorias:', error);
        throw error;
      }
      
      console.log('[ProductForm] Categorias encontradas:', data?.length || 0, data);
      return data || [];
    },
    enabled: !!currentCompanyId && isOpen
  });

  // Log quando categorias mudarem
  useEffect(() => {
    if (isOpen) {
      console.log('[ProductForm] Estado das categorias:', {
        categories,
        isLoadingCategories,
        categoriesError,
        currentCompanyId,
        categoriesLength: categories?.length || 0
      });
    }
  }, [categories, isLoadingCategories, categoriesError, currentCompanyId, isOpen]);

  // Subscription para atualização em tempo real das categorias
  useEffect(() => {
    if (!currentCompanyId || !isOpen) return;

    console.log('[ProductForm] Configurando subscription Realtime para categorias, companyId:', currentCompanyId);

    // Criar subscription para escutar mudanças na tabela de categorias
    const channel = supabase
      .channel(`product-form-categories-${currentCompanyId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // Escutar todos os eventos (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: TABLES.CATEGORIES,
          filter: `hub_company_id=eq.${currentCompanyId}`, // Apenas categorias da empresa atual
        },
        (payload) => {
          console.log('[ProductForm] Mudança detectada via Realtime nas categorias:', payload);
          
          // Invalidar e refetch automaticamente quando houver mudanças
          queryClient.invalidateQueries({ queryKey: ['product-categories', currentCompanyId] });
          queryClient.invalidateQueries({ queryKey: ['product-categories'] });
          
          // Refetch imediato
          queryClient.refetchQueries({ queryKey: ['product-categories', currentCompanyId] });
        }
      )
      .subscribe((status) => {
        console.log('[ProductForm] Status da subscription de categorias:', status);
      });

    // Cleanup: remover subscription quando o componente desmontar, dialog fechar ou companyId mudar
    return () => {
      console.log('[ProductForm] Removendo subscription Realtime de categorias');
      supabase.removeChannel(channel);
    };
  }, [currentCompanyId, isOpen, queryClient]);

  // Função para gerar SKU automaticamente
  const generateAutoSKU = () => {
    const timestamp = Date.now().toString().slice(-6); // Últimos 6 dígitos do timestamp
    const random = Math.random().toString(36).substr(2, 4).toUpperCase(); // 4 caracteres aleatórios
    const prefix = currentCompanyCode === COMPANY_CODES.MADEIRAS ? 'MAD' : 
                   currentCompanyCode === COMPANY_CODES.MOVEIS ? 'MOV' : 'PROD';
    return `${prefix}-${timestamp}-${random}`;
  };

  // Preencher formulário quando estiver editando
  useEffect(() => {
    if (editingProduct && isOpen) {
      // Gerar QR code se não existir
      const qrCode = editingProduct.qr_code || `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Unidade de medida do produto
      let unitOfMeasure = editingProduct.unit_of_measure || "un";
      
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
        madeiraId: editingProduct.madeira_id || editingProduct.madeiraId || "",
        woodEssence: editingProduct.woodEssence || "", // Mantido para compatibilidade
        woodCaliber: editingProduct.woodCaliber || "",
        wood_length: editingProduct.wood_length?.toString() || "",
        unit_of_measure: unitOfMeasure,
        furniture_type: editingProduct.furniture_type || "",
        dimensions: editingProduct.dimensions || "",
        // finish: editingProduct.finish || "", // Removed in favor of processing_type
        doors: editingProduct.doors?.toString() || "",
        accessories: editingProduct.accessories || "",
        processing_type: editingProduct.processing_type || "",
        dof_number: editingProduct.dof_number || "",
        dof_number: editingProduct.dof_number || "",
        dof_color_tag: editingProduct.dof_color_tag || "",
        planing_surcharge_percent: editingProduct.planing_surcharge_percent?.toString() || "",
        tags: editingProduct.tags || []
      });
      if (editingProduct.imageUrl) {
        setImagePreview(editingProduct.imageUrl);
      }
    } else if (isOpen && !editingProduct) {
      // Gerar QR Code e SKU únicos ao abrir formulário para novo produto
      const uniqueCode = `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const autoSKU = generateAutoSKU();
      setFormData(prev => ({ 
        ...prev, 
        qr_code: uniqueCode,
        sku: autoSKU
      }));
    }
  }, [isOpen, editingProduct]);

  // Atualizar SKU quando categoria mudar (opcional)
  useEffect(() => {
    if (!editingProduct && isOpen && formData.categoryId && categories) {
      const category = categories.find(c => c.id === formData.categoryId);
      if (category) {
        const categoryPrefix = category.name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.random().toString(36).substr(2, 4).toUpperCase();
        const companyPrefix = currentCompanyCode === COMPANY_CODES.MADEIRAS ? 'MAD' : 
                             currentCompanyCode === COMPANY_CODES.MOVEIS ? 'MOV' : 'PROD';
        const newSKU = `${companyPrefix}-${categoryPrefix}-${timestamp}-${random}`;
        setFormData(prev => ({ ...prev, sku: newSKU }));
      }
    }
  }, [formData.categoryId, editingProduct, isOpen, categories, currentCompanyCode]);

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async () => {
      if (!currentCompanyId) throw new Error('Empresa não selecionada');

      const { data, error } = await supabase
        .from(TABLES.CATEGORIES)
        .insert([{
          name: newCategoryName,
          description: newCategoryDescription,
          hub_company_id: currentCompanyId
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
        
        .from(TABLES.CATALOG_ITEMS)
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
          madeira_id: productData.madeiraId || null,
          wood_essence: productData.woodEssence || null, // Mantido para compatibilidade (legado)
          wood_caliber: productData.woodCaliber || null,
          wood_length: productData.wood_length ? parseFloat(productData.wood_length) : null,
          unit_of_measure: productData.unit_of_measure,
          furniture_type: productData.furniture_type || null,
          dimensions: productData.dimensions || null,
          finish: productData.finish || null,
          doors: productData.doors ? parseInt(productData.doors) : null,
          accessories: productData.accessories || null,
          processing_type: productData.processing_type || null,
          qr_code: productData.qr_code,
          qr_code_generated_at: editingProduct.qr_code ? undefined : new Date().toISOString(),
          dof_number: productData.dof_number || null,
          dof_number: productData.dof_number || null,
          dof_color_tag: productData.dof_color_tag || null,
          planing_surcharge_percent: productData.planing_surcharge_percent ? parseFloat(productData.planing_surcharge_percent) : 0,
          tags: productData.tags,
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
        madeiraId: "",
        woodEssence: "",
        woodCaliber: "",
        wood_length: "",
        unit_of_measure: "un",
        furniture_type: "",
        dimensions: "",
        // finish: "",
        doors: "",
        accessories: "",
        processing_type: "",
        dof_number: "",
        dof_number: "",
        dof_color_tag: "",
        planing_surcharge_percent: "",
        tags: []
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

      // ✅ VALIDAÇÃO: Verificar se já existe produto com mesma categoria + madeira
      if (productData.categoryId && productData.madeiraId) {
        const { data: existingProducts, error: checkError } = await supabase
          
          .from(TABLES.CATALOG_ITEMS)
          .select('id, name')
          .eq('hub_company_id', currentCompanyId)
          .eq('category_id', productData.categoryId)
          .eq('madeira_id', productData.madeiraId)
          .eq('is_active', true);
        
        // Se estiver editando, excluir o próprio produto da verificação
        if (editingProduct?.id) {
          // Filtrar o produto atual
          if (existingProducts && existingProducts.length > 0) {
            const filtered = existingProducts.filter(p => p.id !== editingProduct.id);
            if (filtered.length > 0) {
              throw new Error(`Já existe um produto cadastrado com esta Categoria + Madeira: "${filtered[0].name}". Por favor, edite o produto existente ou escolha outra combinação.`);
            }
          }
        } else {
          // Criando novo produto
          if (checkError) throw checkError;

          if (existingProducts && existingProducts.length > 0) {
            throw new Error(`Já existe um produto cadastrado com esta Categoria + Madeira: "${existingProducts[0].name}". Por favor, edite o produto existente ou escolha outra combinação.`);
          }
        }
      }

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
        
        .from(TABLES.CATALOG_ITEMS)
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
          hub_company_id: currentCompanyId, // ✅ RLS requer este campo (sistema novo)
          madeira_id: productData.madeiraId || null,
          wood_essence: productData.woodEssence || null, // Mantido para compatibilidade (legado)
          wood_caliber: productData.woodCaliber || null,
          wood_length: productData.wood_length ? parseFloat(productData.wood_length) : null,
          unit_of_measure: productData.unit_of_measure,
          dof_number: productData.dof_number || null,
          dof_color_tag: productData.dof_color_tag || null,
          planing_surcharge_percent: productData.planing_surcharge_percent ? parseFloat(productData.planing_surcharge_percent) : 0,
          furniture_type: productData.furniture_type || null,
          dimensions: productData.dimensions || null,
          doors: productData.doors ? parseInt(productData.doors) : null,
          accessories: productData.accessories || null,
          processing_type: productData.processing_type || null,
          tags: productData.tags,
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
        madeiraId: "",
        woodEssence: "",
        woodCaliber: "",
        wood_length: "",
        unit_of_measure: "un",
        furniture_type: "",
        dimensions: "",
        doors: "",
        accessories: "",
        processing_type: "",
        dof_number: "",
        dof_number: "",
        dof_color_tag: "",
        planing_surcharge_percent: "",
        tags: []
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
        
        .from(TABLES.CATALOG_ITEMS)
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
      madeiraId: formData.madeiraId,
      woodEssence: formData.woodEssence,
      woodCaliber: formData.woodCaliber,
      wood_length: formData.wood_length,
      unit_of_measure: formData.unit_of_measure,
      furniture_type: formData.furniture_type,
      dimensions: formData.dimensions,
      // finish: formData.finish,
      doors: formData.doors,
      accessories: formData.accessories,
      processing_type: formData.processing_type,
      planing_surcharge_percent: formData.planing_surcharge_percent,
      tags: formData.tags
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
          {/* Seção DOF - Mostrar quando vem do fluxo DOF */}
          {(dofNumber || dofColorTag) && (
            <div className="p-4 border-2 border-[hsl(var(--barao-madeiras))] rounded-lg bg-[hsl(var(--barao-madeiras))]/5 space-y-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-[hsl(var(--barao-madeiras))]">Origem DOF</Badge>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {dofNumber && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Número DOF</Label>
                    <p className="font-semibold">{dofNumber}</p>
                  </div>
                )}
                {dofColorTag && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Etiqueta de Cor</Label>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded-full border border-border"
                        style={{ 
                          backgroundColor: COLOR_TAGS.find(c => c.value === dofColorTag)?.color || '#999'
                        }}
                      />
                      <p className="font-semibold capitalize">{dofColorTag}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Campos para empresa de MÓVEIS */}
          {isMoveis ? (
            <>
              {/* SECTION: BASIC INFO */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
                   <div className="h-6 w-0.5 bg-primary/40 rounded-full"></div>
                   <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80">Informações Básicas</h3>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="furniture_type" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Tipo de Móvel *</Label>
                    <Input
                      id="furniture_type"
                      value={formData.furniture_type}
                      onChange={(e) => handleInputChange("furniture_type", e.target.value)}
                      placeholder="Ex: Guarda-roupa, Cozinha Planejada"
                      required
                      className="h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sku" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">SKU/Código *</Label>
                    <div className="relative">
                      <Input
                        id="sku"
                        value={formData.sku}
                        onChange={(e) => handleInputChange("sku", e.target.value)}
                        placeholder="Gerado automaticamente"
                        required
                        className="h-9 text-sm pr-20 font-mono"
                      />
                      <Badge variant="secondary" className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] h-6 px-2">
                        AUTO
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="category" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Categoria</Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] uppercase px-2"
                        onClick={() => setShowCategoryManager(true)}
                      >
                        <Settings className="h-3 w-3 mr-1" />
                        Gerenciar
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] uppercase px-2"
                        onClick={() => setShowNewCategory(!showNewCategory)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Nova
                      </Button>
                    </div>
                  </div>
                  
                  {showNewCategory ? (
                    <div className="space-y-3 p-3 border border-border/50 rounded-lg bg-muted/20">
                      <Input
                        placeholder="Nome da categoria"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="h-8 text-sm"
                      />
                      <Textarea
                        placeholder="Descrição (opcional)"
                        value={newCategoryDescription}
                        onChange={(e) => setNewCategoryDescription(e.target.value)}
                        rows={2}
                        className="resize-none"
                      />
                      <div className="flex gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={handleCreateCategory}
                          disabled={createCategoryMutation.isPending}
                        >
                          {createCategoryMutation.isPending ? "Criando..." : "Criar"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => setShowNewCategory(false)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Select value={formData.categoryId} onValueChange={(value) => handleInputChange("categoryId", value)}>
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="Selecione uma categoria">
                          {formData.categoryId && categories?.find(c => c.id === formData.categoryId)?.name}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {categories && categories.length > 0 ? (
                          categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-categories" disabled>
                            Nenhuma categoria disponível
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="doors" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Portas/Gavetas</Label>
                    <Input
                      id="doors"
                      type="number"
                      min="0"
                      value={formData.doors}
                      onChange={(e) => handleInputChange("doors", e.target.value)}
                      placeholder="0"
                      className="h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                      <Label htmlFor="processing_type" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Acabamento</Label>
                      <Select 
                        value={formData.processing_type} 
                        onValueChange={(value) => handleInputChange("processing_type", value)}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Selecione o tipo">
                            {formData.processing_type && PRODUCT_PROCESSING_TYPES.find(t => t.value === formData.processing_type)?.label}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {PRODUCT_PROCESSING_TYPES.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="accessories" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Acessórios</Label>
                  <Input
                    id="accessories"
                    value={formData.accessories}
                    onChange={(e) => handleInputChange("accessories", e.target.value)}
                    placeholder="Ex: Puxadores cromados, LED interno"
                    className="h-9 text-sm"
                  />
                </div>
              </div>
            </>
          ) : (
            /* Campos padrão para outras empresas / Madereira Generic */
            <>
              {/* SECTION: IDENTIFICATION */}
              <div className="space-y-4">
                 <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
                   <div className="h-6 w-0.5 bg-primary/40 rounded-full"></div>
                   <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80">Identificação</h3>
                </div>

                <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5 relative col-span-2 sm:col-span-1">
                      <Label htmlFor="name" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Nome do Produto *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        placeholder="Digite o nome do produto"
                        required
                        className="h-9 text-sm font-medium"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-1">
                      <Label htmlFor="sku" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">SKU/Código *</Label>
                      <div className="relative">
                        <Input
                          id="sku"
                          value={formData.sku}
                          onChange={(e) => handleInputChange("sku", e.target.value)}
                          placeholder="Gerado automaticamente"
                          required
                          className="h-9 text-sm pr-20 font-mono"
                        />
                        <Badge variant="secondary" className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] h-6 px-2 opacity-80">
                          AUTO
                        </Badge>
                      </div>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="category" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Categoria</Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[10px] uppercase px-2 text-muted-foreground hover:text-primary"
                          onClick={() => setShowCategoryManager(true)}
                        >
                          Gerenciar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[10px] uppercase px-2 text-primary hover:bg-primary/10"
                          onClick={() => setShowNewCategory(!showNewCategory)}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Nova
                        </Button>
                      </div>
                    </div>
                    
                    {showNewCategory ? (
                      <div className="space-y-3 p-3 border border-border/50 rounded-lg bg-muted/20">
                        <Input
                          placeholder="Nome da categoria"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          className="h-8 text-sm"
                        />
                        <Textarea
                          placeholder="Descrição (opcional)"
                          value={newCategoryDescription}
                          onChange={(e) => setNewCategoryDescription(e.target.value)}
                          rows={2}
                          className="resize-none"
                        />
                        <div className="flex gap-2 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={handleCreateCategory}
                            disabled={createCategoryMutation.isPending}
                          >
                            {createCategoryMutation.isPending ? "Criando..." : "Criar"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setShowNewCategory(false)}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Select value={formData.categoryId} onValueChange={(value) => handleInputChange("categoryId", value)}>
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Selecione uma categoria">
                            {formData.categoryId && categories?.find(c => c.id === formData.categoryId)?.name}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {categories && categories.length > 0 ? (
                            categories.map((category) => (
                              <SelectItem key={category.id} value={category.id}>
                                {category.name}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-categories" disabled>
                              Nenhuma categoria disponível
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    )}
                </div>
              </div>
            </>
          )}

          {/* Wood-specific fields for Madereira */}
          {isMadereira && (
            <>
               {/* SECTION: WOOD DETAILS */}
              <div className="space-y-4 pt-4 mt-4 border-t border-border/40">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
                   <div className="h-6 w-0.5 bg-amber-600/40 rounded-full"></div>
                   <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80">Especificações da Madeira</h3>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="unit_of_measure" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Unidade de Medida *</Label>
                    <Select 
                      value={formData.unit_of_measure} 
                      onValueChange={(value) => handleInputChange("unit_of_measure", value)}
                      required
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="Selecione a unidade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="un">Unidade/Peça (un)</SelectItem>
                        <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                        <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                        <SelectItem value="m">Metro Linear (m)</SelectItem>
                        <SelectItem value="kg">Quilograma (kg)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="wood_length" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Comprimento (metros)</Label>
                    <Input
                      id="wood_length"
                      type="number"
                      step="0.10"
                      min="0"
                      value={formData.wood_length}
                      onChange={(e) => handleInputChange("wood_length", e.target.value)}
                      placeholder="Ex: 2.5"
                      className="h-9 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="madeiraId" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Essência *</Label>
                    <Select 
                      value={formData.madeiraId} 
                      onValueChange={(value) => {
                        handleInputChange("madeiraId", value);
                        // Buscar a madeira selecionada (primeiro em madeirasTrabalhamos, depois em madeirasAll caso não encontre)
                        const madeiraSelecionada = madeirasTrabalhamos.find(m => m.id === value) || madeirasAll.find(m => m.id === value);
                        if (madeiraSelecionada) {
                          handleInputChange("woodEssence", madeiraSelecionada.nome_popular.toUpperCase());
                          handleInputChange("finish", "Bruto");
                        }
                      }}
                    >
                      <SelectTrigger className="h-9 text-sm font-medium">
                        <SelectValue placeholder="Selecione a essência">
                          {formData.madeiraId && (madeirasTrabalhamos.length > 0 || madeirasAll.length > 0) ? (() => {
                            const madeiraSelecionada = madeirasTrabalhamos.find(m => m.id === formData.madeiraId) || madeirasAll.find(m => m.id === formData.madeiraId);
                            if (madeiraSelecionada) {
                              return madeiraSelecionada.nome_cientifico 
                                ? `${madeiraSelecionada.nome_popular} (${madeiraSelecionada.nome_cientifico})`
                                : madeiraSelecionada.nome_popular;
                            }
                            return "Selecione a essência";
                          })() : "Selecione a essência"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {madeirasTrabalhamos.length > 0 ? (
                          madeirasTrabalhamos.map(madeira => (
                            <SelectItem 
                              key={madeira.id} 
                              value={madeira.id}
                            >
                              <div className="flex flex-col">
                                <span className="font-medium">{madeira.nome_popular}</span>
                                {madeira.nome_cientifico && (
                                  <span className="text-xs text-muted-foreground italic truncate max-w-[200px]">
                                    {madeira.nome_cientifico}
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))
                        ) : (
                          // Fallback para WOOD_ESSENCES caso não haja dados no banco ainda
                          WOOD_ESSENCES.map(essence => (
                            <SelectItem key={essence} value={essence}>
                              {essence}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="woodCaliber" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Shape / Bitola *</Label>
                    <div className="relative">
                      <Input
                        id="woodCaliber"
                        value={formData.woodCaliber}
                        onChange={(e) => handleInputChange("woodCaliber", e.target.value)}
                        placeholder="Ex: 5x10, 10x20"
                        list="caliber-suggestions"
                        className="h-9 text-sm font-medium border-primary/20 focus:border-primary/50"
                      />
                      <datalist id="caliber-suggestions">
                        {existingCalibers.map((caliber) => (
                          <option key={caliber} value={caliber} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                     <Label htmlFor="processing_type" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Tipo de Processamento *</Label>
                    <Select 
                      value={formData.processing_type} 
                      onValueChange={(value) => handleInputChange("processing_type", value)}
                      required
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="Selecione o tipo">
                          {formData.processing_type && PRODUCT_PROCESSING_TYPES.find(t => t.value === formData.processing_type)?.label}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {PRODUCT_PROCESSING_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                   {/* Acréscimo para Emparelhamento (Sempre visível para madeiras) */}
                   <div className="space-y-1.5">
                     <Label htmlFor="planing_surcharge_percent" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                       Extra Emparelhado (%) *
                     </Label>
                     <div className="relative">
                        <Input
                          id="planing_surcharge_percent"
                          type="number"
                          step="0.01"
                          min="0"
                          value={formData.planing_surcharge_percent}
                          onChange={(e) => handleInputChange("planing_surcharge_percent", e.target.value)}
                          placeholder="0"
                          required
                          className="h-9 text-sm pr-8"
                        />
                         <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">%</span>
                     </div>
                   </div>
                </div>
              </div>
            </>
          )}

          {/* Tabela de estoque por tamanho - SOMENTE para produtos de madeira */}
          {isMadereira && editingProduct && (
            formData.name?.toLowerCase().includes('viga') ||
            formData.name?.toLowerCase().includes('tabua') ||
            formData.name?.toLowerCase().includes('tábua') ||
            formData.name?.toLowerCase().includes('sarrafo') ||
            formData.name?.toLowerCase().includes('caibro') ||
            formData.name?.toLowerCase().includes('ripa') ||
            formData.name?.toLowerCase().includes('coluna') ||
            formData.name?.toLowerCase().includes('cordao') ||
            formData.name?.toLowerCase().includes('cordão') ||
            formData.name?.toLowerCase().includes('deck') ||
            formData.name?.toLowerCase().includes('forro') ||
            formData.name?.toLowerCase().includes('prancha') ||
            formData.name?.toLowerCase().includes('ripao') ||
            formData.name?.toLowerCase().includes('ripão') ||
            formData.name?.toLowerCase().includes('rodape') ||
            formData.name?.toLowerCase().includes('rodapé')
          ) ? (
            <div className="space-y-2 pt-4 mt-4 border-t border-border/40">
               <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
                   <div className="h-6 w-0.5 bg-blue-500/40 rounded-full"></div>
                   <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80">Estoque por Tamanho</h3>
                </div>
              <WoodStockByLengthTable 
                productId={editingProduct.id}
                companyId={currentCompanyId!}
                readonly={false}
              />
            </div>
          ) : (
            /* Campo de descrição - para produtos que NÃO usam tabela de tamanho */
            <div className="space-y-1.5 pt-4">
              <Label htmlFor="description" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Descrição / Detalhes</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Descrição do produto (opcional)"
                rows={3}
                className="resize-none text-sm"
              />
            </div>
          )}

           {/* SECTION: FINANCIALS */}
          <div className="space-y-4 pt-4 mt-4 border-t border-border/40">
             <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
               <div className="h-6 w-0.5 bg-green-500/40 rounded-full"></div>
               <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80">Precificação & Estoque</h3>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <Label htmlFor="costPrice" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  Preço de Custo * 
                  {formData.unit_of_measure && (
                    <span className="text-[10px] font-normal text-muted-foreground opacity-70 ml-1">
                      (/{formData.unit_of_measure})
                    </span>
                  )}
                </Label>
                <div className="relative">
                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">R$</span>
                   <Input
                    id="costPrice"
                    type="number"
                    step="0.01"
                    value={formData.costPrice}
                    onChange={(e) => handleInputChange("costPrice", e.target.value)}
                    placeholder="0,00"
                    className="h-9 pl-8 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sellPrice" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  Preço de Venda * 
                  {formData.unit_of_measure && (
                    <span className="text-[10px] font-normal text-muted-foreground opacity-70 ml-1">
                      (/{formData.unit_of_measure})
                    </span>
                  )}
                </Label>
                 <div className="relative">
                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-emerald-600 font-bold font-mono">R$</span>
                   <Input
                    id="sellPrice"
                    type="number"
                    step="0.01"
                    value={formData.sellPrice}
                    onChange={(e) => handleInputChange("sellPrice", e.target.value)}
                    placeholder="0,00"
                    className="h-9 pl-8 text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400 border-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <Label htmlFor="contributionMargin" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Margem de Contribuição</Label>
                <div className="relative">
                   <Input
                    id="contributionMargin"
                    type="number"
                    step="0.01"
                    value={formData.contributionMargin}
                    readOnly
                    placeholder="Auto"
                    className="h-9 text-sm bg-muted/50 font-mono text-muted-foreground pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">%</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profitMargin" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Margem de Lucro</Label>
                <div className="relative">
                   <Input
                    id="profitMargin"
                    type="number"
                    step="0.01"
                    value={formData.profitMargin}
                    readOnly
                    placeholder="Auto"
                    className="h-9 text-sm bg-muted/50 font-mono text-muted-foreground pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="minStock" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  Estoque Mín.
                </Label>
                <Input
                  id="minStock"
                  type="number"
                  step={formData.unit_of_measure === "m2" || formData.unit_of_measure === "m3" ? "0.01" : "1"}
                  min="0"
                  value={formData.minStock}
                  onChange={(e) => handleInputChange("minStock", e.target.value)}
                  placeholder="0"
                  className="h-9 text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currentStock" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                  Estoque Atual
                </Label>
                <Input
                  id="currentStock"
                  type="number"
                  step={formData.unit_of_measure === "m2" || formData.unit_of_measure === "m3" ? "0.01" : "1"}
                  min="0"
                  value={formData.currentStock}
                  onChange={(e) => handleInputChange("currentStock", e.target.value)}
                  placeholder="0"
                  className="h-9 text-sm font-bold font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Valor Total</Label>
                <div className="h-9 px-3 flex items-center bg-muted/40 rounded-md border border-border/30">
                  <span className="text-xs font-mono font-medium truncate">
                     {parseFloat(formData.currentStock || "0") > 0 && parseFloat(formData.sellPrice || "0") > 0 
                       ? `R$ ${(parseFloat(formData.currentStock) * parseFloat(formData.sellPrice)).toFixed(2)}`
                       : "-"
                     }
                  </span>
                </div>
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
                disabled={updateProductMutation.isPending || createProductMutation.isPending}
              >
                {editingProduct 
                  ? (updateProductMutation.isPending ? "Atualizando..." : "Atualizar Produto")
                  : (createProductMutation.isPending ? "Cadastrando..." : "Cadastrar Produto")
                }
              </Button>
            </div>
          </div>
        </form>

        {/* Category Manager Dialog */}
        {currentCompanyId && (
          <CategoryManager
            isOpen={showCategoryManager}
            onClose={() => setShowCategoryManager(false)}
            categories={categories || []}
            companyId={currentCompanyId}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ProductForm;
