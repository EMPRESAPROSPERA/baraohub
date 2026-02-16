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
import { Checkbox } from "@/core/ui/library/checkbox";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Upload, X, Download, QrCode as QrCodeIcon, Settings, Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { QRCodeSVG } from 'qrcode.react';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useWoodCalibers } from "../hooks/useWoodCalibers";
import { CategoryManager } from "./CategoryManager";
import { WoodStockByLengthTable } from "./WoodStockByLengthTable";
import { ProductVariationsManager } from "./ProductVariationsManager";
import { cn } from "@/core/ui/utils";
import { ProductPricingSection } from "./shared/ProductPricingSection";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { WallSection, WallFooter } from "@/core/ui/Layout/WallFormLayout";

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
    width_cm: "", // NEW: Largura em cm
    thickness_cm: "", // NEW: Espessura em cm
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
    tags: [] as string[],
    // Campos de controle
    is_wood: true, // Default to true for Madereira context
    dof_required: false,
    ncm: "",
    is_finished_product: false,
    content_uom_value: "",
    content_uom_unit: ""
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
        width_cm: editingProduct.width_cm?.toString() || "", // NEW
        thickness_cm: editingProduct.thickness_cm?.toString() || "", // NEW
        unit_of_measure: unitOfMeasure,
        furniture_type: editingProduct.furniture_type || "",
        dimensions: editingProduct.dimensions || "",
        finish: editingProduct.finish || "",
        doors: editingProduct.doors?.toString() || "",
        accessories: editingProduct.accessories || "",
        processing_type: editingProduct.processing_type || "",
        dof_number: dofNumber || "", // Mantém do prop para exibição
        dof_color_tag: dofColorTag || "", // Mantém do prop para exibição
        planing_surcharge_percent: editingProduct.planing_surcharge_percent?.toString() || "",
        tags: editingProduct.tags || [],
        is_wood: editingProduct.is_wood ?? true,
        dof_required: editingProduct.dof_required ?? false,
        ncm: editingProduct.ncm || "",
        is_finished_product: editingProduct.is_finished_product ?? false,
        content_uom_value: editingProduct.content_uom_value?.toString() || "",
        content_uom_unit: editingProduct.content_uom_unit || ""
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

  // NEW: Update woodCaliber based on width_cm and thickness_cm for Madereira
  useEffect(() => {
    if (isMadereira) {
      const width = parseFloat(formData.width_cm);
      const thickness = parseFloat(formData.thickness_cm);

      if (!isNaN(width) && width > 0 && !isNaN(thickness) && thickness > 0) {
        setFormData(prev => ({ ...prev, woodCaliber: `${width}x${thickness}` }));
      } else {
        setFormData(prev => ({ ...prev, woodCaliber: "" }));
      }
    }
  }, [formData.width_cm, formData.thickness_cm, isMadereira]);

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
          width_cm: productData.width_cm ? parseFloat(productData.width_cm) : null, // NEW
          thickness_cm: productData.thickness_cm ? parseFloat(productData.thickness_cm) : null, // NEW
          uom_code: productData.unit_of_measure || null,
          furniture_type: productData.furniture_type || null,
          dimensions: productData.dimensions || null,
          finish: productData.finish || null,
          doors: productData.doors ? parseInt(productData.doors) : null,
          accessories: productData.accessories || null,
          processing_type: productData.processing_type || null,
          qr_code: productData.qr_code,
          qr_code_generated_at: editingProduct.qr_code ? undefined : new Date().toISOString(),
          planing_surcharge_percent: productData.planing_surcharge_percent ? parseFloat(productData.planing_surcharge_percent) : 0,
          tags: productData.tags,
          is_wood: productData.is_wood,
          dof_required: productData.dof_required,
          ncm: productData.ncm,
          is_finished_product: productData.is_finished_product,
          content_uom_value: productData.content_uom_value ? parseFloat(productData.content_uom_value) : null,
          content_uom_unit: productData.content_uom_unit || null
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
        width_cm: "", // NEW
        thickness_cm: "", // NEW
        unit_of_measure: "un",
        furniture_type: "",
        dimensions: "",
        // finish: "",
        doors: "",
        accessories: "",
        processing_type: "",
        dof_number: "",
        dof_color_tag: "",
        planing_surcharge_percent: "",
        finish: "",
        tags: [],
        is_wood: true,
        dof_required: false,
        ncm: "",
        is_finished_product: false,
        content_uom_value: "",
        content_uom_unit: ""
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
          width_cm: productData.width_cm ? parseFloat(productData.width_cm) : null, // NEW
          thickness_cm: productData.thickness_cm ? parseFloat(productData.thickness_cm) : null, // NEW
          uom_code: productData.unit_of_measure || null,
          planing_surcharge_percent: productData.planing_surcharge_percent ? parseFloat(productData.planing_surcharge_percent) : 0,
          furniture_type: productData.furniture_type || null,
          dimensions: productData.dimensions || null,
          doors: productData.doors ? parseInt(productData.doors) : null,
          accessories: productData.accessories || null,
          processing_type: productData.processing_type || null,
          tags: productData.tags,
          is_wood: productData.is_wood,
          dof_required: productData.dof_required,
          ncm: productData.ncm,
          is_finished_product: productData.is_finished_product,
          content_uom_value: productData.content_uom_value ? parseFloat(productData.content_uom_value) : null,
          content_uom_unit: productData.content_uom_unit || null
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
        width_cm: "", // NEW
        thickness_cm: "", // NEW
        unit_of_measure: "un",
        furniture_type: "",
        dimensions: "",
        doors: "",
        accessories: "",
        processing_type: "",
        dof_number: "",
        dof_color_tag: "",
        planing_surcharge_percent: "",
        finish: "",
        tags: [],
        is_wood: true,
        dof_required: false,
        ncm: "",
        is_finished_product: false,
        content_uom_value: "",
        content_uom_unit: ""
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
      width_cm: formData.width_cm, // NEW
      thickness_cm: formData.thickness_cm, // NEW
      unit_of_measure: formData.unit_of_measure,
      furniture_type: formData.furniture_type,
      dimensions: formData.dimensions,
      // finish: formData.finish,
      doors: formData.doors,
      accessories: formData.accessories,
      processing_type: formData.processing_type,
      planing_surcharge_percent: formData.planing_surcharge_percent,
      tags: formData.tags,
      is_wood: formData.is_wood,
      dof_required: formData.dof_required,
      ncm: formData.ncm,
      is_finished_product: formData.is_finished_product,
      content_uom_value: formData.content_uom_value,
      content_uom_unit: formData.content_uom_unit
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
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle>{editingProduct ? 'Editar Produto' : 'Cadastrar Novo Produto'}</DialogTitle>
          <DialogDescription>
            {editingProduct 
              ? 'Atualize as informações e variações do produto.'
              : 'Preencha as informações básicas para criar o produto.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 bg-muted/10">
          <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <Tabs defaultValue="geral" className="space-y-6 flex-1">
                <TabsList className="grid w-full grid-cols-1 md:grid-cols-3">
                    <TabsTrigger value="geral">Geral</TabsTrigger>
                    {formData.is_wood && !isMoveis ? (
                        <TabsTrigger value="variacoes">Essências & Precificação</TabsTrigger>
                    ) : !isMoveis ? (
                         <TabsTrigger value="dimensoes">Dimensões & Logística</TabsTrigger>
                    ) : null}
                    {!isMoveis && <TabsTrigger value="fiscal">Fiscal & Compras</TabsTrigger>}
                </TabsList>

                <TabsContent value="geral" className="space-y-4">
                     {/* Seção DOF */}
                    {(dofNumber || dofColorTag) && (
                        <div className="p-4 border-2 border-[hsl(var(--barao-madeiras))] rounded-lg bg-[hsl(var(--barao-madeiras))]/5 space-y-2 mb-4">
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

                    <WallSection title="Informações do Produto">
                        {isMoveis ? (
                             <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-5">
                                <div className="space-y-1.5">
                                    <Label htmlFor="furniture_type" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Tipo de Móvel *</Label>
                                    <Input
                                    id="furniture_type"
                                    value={formData.furniture_type}
                                    onChange={(e) => handleInputChange("furniture_type", e.target.value)}
                                    placeholder="Ex: Guarda-roupa"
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
                                {/* ... Other Moveis fields ... */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="category" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Categoria</Label>
                                    <Select value={formData.categoryId} onValueChange={(value) => handleInputChange("categoryId", value)}>
                                        <SelectTrigger className="h-9 text-sm">
                                            <SelectValue placeholder="Selecione..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories && categories.length > 0 ? (
                                                categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)
                                            ) : <SelectItem value="none" disabled>Nenhuma</SelectItem>}
                                        </SelectContent>
                                    </Select>
                                </div>
                             </div>
                        ) : (
                            /* Generic / Madereira Basic Info in Tab */
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-5">
                                    <div className="space-y-1.5 col-span-2 sm:col-span-1">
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
                                
                                <div className="grid grid-cols-2 gap-5">
                                    <div className="space-y-1.5 col-span-2 sm:col-span-1">
                                        <Label htmlFor="category" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Categoria</Label>
                                        <div className="flex gap-2">
                                            <Select value={formData.categoryId} onValueChange={(value) => handleInputChange("categoryId", value)}>
                                                <SelectTrigger className="h-9 text-sm">
                                                    <SelectValue placeholder="Selecione..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {categories && categories.length > 0 ? (
                                                        categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)
                                                    ) : <SelectItem value="none" disabled>Nenhuma</SelectItem>}
                                                </SelectContent>
                                            </Select>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => setShowNewCategory(!showNewCategory)}>
                                                <Plus className="h-4 w-4" />
                                            </Button>
                                        </div>
                                        {/* New Category Input Logic (simplified) */}
                                        {showNewCategory && (
                                            <div className="flex gap-2 mt-2">
                                                <Input value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="Nova Categoria" className="h-8 text-xs" />
                                                <Button type="button" size="sm" onClick={handleCreateCategory} className="h-8">Criar</Button>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="space-y-1.5 sm:col-span-1">
                                        <Label htmlFor="processing_type" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Processamento</Label>
                                        <Select 
                                            value={formData.processing_type} 
                                            onValueChange={(value) => handleInputChange("processing_type", value)}
                                            >
                                            <SelectTrigger className="h-9 text-sm">
                                                <SelectValue placeholder="Selecione..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {PRODUCT_PROCESSING_TYPES.map((type) => (
                                                <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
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
                            </div>
                        )}
                    </WallSection>

                    {/* Stock Section - Always visible in General for now */}
                    <WallSection title="Estoque" className="gap-4">
                        <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <Label htmlFor="minStock" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Estoque Mínimo</Label>
                                <Input
                                    id="minStock"
                                    type="number"
                                    value={formData.minStock}
                                    onChange={(e) => handleInputChange("minStock", e.target.value)}
                                    className="h-9 text-sm font-mono"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="currentStock" className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Estoque Atual</Label>
                                <Input
                                    id="currentStock"
                                    type="number"
                                    value={formData.currentStock}
                                    onChange={(e) => handleInputChange("currentStock", e.target.value)}
                                    className="h-9 text-sm font-mono font-bold"
                                />
                            </div>
                        </div>
                    </WallSection>
                    
                    {/* Only show simple pricing here if NOT wood, because wood uses variations tab */}
                    {!formData.is_wood && !isMoveis && (
                         <WallSection title="Precificação Básica">
                             <div className="grid grid-cols-3 gap-5">
                                <div className="space-y-1.5">
                                    <Label>Custo</Label>
                                    <Input 
                                        type="number" 
                                        value={formData.costPrice} 
                                        onChange={e => handleInputChange("costPrice", e.target.value)} 
                                        className="h-9 font-mono"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Venda</Label>
                                    <Input 
                                        type="number" 
                                        value={formData.sellPrice} 
                                        onChange={e => handleInputChange("sellPrice", e.target.value)} 
                                        className="h-9 font-mono font-bold border-emerald-500/50 text-emerald-700"
                                    />
                                </div>
                             </div>
                         </WallSection>
                    )}
                </TabsContent>

                {/* Tab: Variations / Wood Logic */}
                {formData.is_wood && !isMoveis && (
                    <TabsContent value="variacoes">
                        {editingProduct?.id ? (
                            <div className="space-y-4">
                                <WallSection title="Gerenciador de Variações" className="border-amber-200 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/10">
                                    <div className="p-1">
                                        <ProductVariationsManager productId={editingProduct.id} />
                                    </div>
                                </WallSection>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed rounded-lg bg-muted/10">
                                <p className="text-muted-foreground font-medium mb-4">Salve o produto básico primeiro para adicionar variações.</p>
                                <Button type="submit" variant="default">Salvar e Continuar</Button>
                            </div>
                        )}
                    </TabsContent>
                )}

                {/* Tab: Generic Dimensions */}
                {!formData.is_wood && !isMoveis && (
                    <TabsContent value="dimensoes">
                        <WallSection title="Dimensões e Logística">
                             <div className="space-y-1.5">
                                <Label htmlFor="dimensions">Dimensões (Texto Livre)</Label>
                                <Input
                                    id="dimensions"
                                    value={formData.dimensions || ""}
                                    onChange={(e) => handleInputChange("dimensions", e.target.value)}
                                    placeholder="Ex: 10x10x20"
                                />
                             </div>
                        </WallSection>
                    </TabsContent>
                )}
                
                {/* Tab: Fiscal (Placeholder) */}
                <TabsContent value="fiscal">
                    <WallSection title="Fiscal e Tributário">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="ncm">NCM</Label>
                                <Input
                                    id="ncm"
                                    value={formData.ncm || ""}
                                    onChange={(e) => handleInputChange("ncm", e.target.value)}
                                    placeholder="0000.00.00"
                                    className="font-mono"
                                />
                            </div>
                        </div>
                    </WallSection>
                    
                    <div className="mt-4">
                        <div className="flex items-center gap-2">
                             <QrCodeIcon className="h-4 w-4" />
                             <Label>QR Code</Label>
                        </div>
                         <div className="flex items-center gap-4 mt-2">
                            {formData.qr_code && (
                                <QRCodeSVG value={formData.qr_code} size={100} level="M" />
                            )}
                            <div className="text-xs text-muted-foreground">
                                {formData.qr_code}
                            </div>
                         </div>
                    </div>
                </TabsContent>

            </Tabs>

            <WallFooter>
               <div className="flex justify-between items-center w-full">
                    <div>
                        {editingProduct && (
                            <Button type="button" variant="destructive" size="sm" onClick={handleDelete} disabled={deleteProductMutation.isPending}>
                                <X className="h-4 w-4 mr-2" /> Excluir
                            </Button>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                        <Button type="submit" disabled={createProductMutation.isPending || updateProductMutation.isPending} className="px-8 font-bold">
                            {createProductMutation.isPending || updateProductMutation.isPending ? (
                                <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Salvando...
                                </>
                            ) : editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                        </Button>
                    </div>
               </div>
            </WallFooter>
          </form>
          
           {currentCompanyId && (
            <CategoryManager
                isOpen={showCategoryManager}
                onClose={() => setShowCategoryManager(false)}
                categories={categories || []}
                companyId={currentCompanyId}
            />
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProductForm;
