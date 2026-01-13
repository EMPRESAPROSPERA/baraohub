import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { TABLES } from "@/core/utils/supabase-tables";

interface CatalogFormProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
}

export const CatalogForm = ({ isOpen, onClose, editingProduct, currentCompanyId }: CatalogFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();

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
    finish: "",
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
    is_active: true
  });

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
        finish: editingProduct.finish || "",
        unit_of_measure: editingProduct.unit_of_measure || "un",
        height: editingProduct.height?.toString() || "",
        width: editingProduct.width?.toString() || "",
        length: editingProduct.length?.toString() || "",
        net_weight: editingProduct.net_weight?.toString() || "",
        gross_weight: editingProduct.gross_weight?.toString() || "",
        ncm: editingProduct.ncm || "", // Note: This might need a separate fetch if joined or in extension
        supplier_code: editingProduct.supplier_code || "",
        is_active: editingProduct.is_active ?? true
      });
    } else if (isOpen) {
      setFormData({
         name: "", sku: "", categoryId: "", description: "",
         sale_price: "", cost_price: "",
         material: "", finish: "", unit_of_measure: "un",
         height: "", width: "", length: "",
         net_weight: "", gross_weight: "", ncm: "", supplier_code: "",
         is_active: true
      });
    }
  }, [isOpen, editingProduct]);

  const upsertMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!currentCompanyId) throw new Error("Empresa não definida");

      const payload: any = {
        hub_company_id: currentCompanyId,
        name: data.name,
        sku: data.sku,
        category_id: data.categoryId || null,
        description: data.description,
        sale_price: data.sale_price ? parseFloat(data.sale_price) : 0,
        cost_price: data.cost_price ? parseFloat(data.cost_price) : 0,
        material: data.material,
        finish: data.finish,
        unit_of_measure: data.unit_of_measure,
        height: data.height ? parseFloat(data.height) : null,
        width: data.width ? parseFloat(data.width) : null,
        length: data.length ? parseFloat(data.length) : null,
        net_weight: data.net_weight ? parseFloat(data.net_weight) : null,
        gross_weight: data.gross_weight ? parseFloat(data.gross_weight) : null,
        supplier_code: data.supplier_code,
        is_active: data.is_active
      };

      let result;
      if (editingProduct?.id) {
         // Update
         const { data: updateRes, error: updateError } = await supabase
           
           .from(TABLES.CATALOG_ITEMS)
           .update(payload)
           .eq('id', editingProduct.id)
           .select()
           .single();
         if (updateError) throw updateError;
         result = updateRes;
      } else {
         // Insert
         const { data: insertRes, error: insertError } = await supabase
           
           .from(TABLES.CATALOG_ITEMS)
           .insert([payload])
           .select()
           .single();
         if (insertError) throw insertError;
         result = insertRes;
      }
      
      // Update Fiscal Extension
      if (data.ncm) { // Only if NCM provided for now
          const { error: fiscalError } = await supabase
            
            .from(TABLES.CATALOG_FISCAL)
            .upsert({ 
                id: result.id, 
                ncm: data.ncm 
            });
          if (fiscalError) console.error("Erro ao salvar dados fiscais", fiscalError);
      }

      return result;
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
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <Label>Nome do Item *</Label>
                            <Input 
                                value={formData.name} 
                                onChange={e => setFormData({...formData, name: e.target.value})} 
                                required 
                            />
                        </div>
                        <div>
                            <Label>SKU</Label>
                            <Input 
                                value={formData.sku} 
                                onChange={e => setFormData({...formData, sku: e.target.value})} 
                            />
                        </div>
                        
                        <div>
                             <Label>Preço de Venda (R$)</Label>
                             <Input 
                                 type="number" 
                                 step="0.01"
                                 value={formData.sale_price} 
                                 onChange={e => setFormData({...formData, sale_price: e.target.value})} 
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
                         
                        <div>
                            <Label>Material (Ex: Pinus, Aço)</Label>
                            <Input 
                                value={formData.material} 
                                onChange={e => setFormData({...formData, material: e.target.value})} 
                            />
                        </div>
                        <div>
                            <Label>Acabamento (Ex: Aparelhado)</Label>
                            <Input 
                                value={formData.finish} 
                                onChange={e => setFormData({...formData, finish: e.target.value})} 
                            />
                        </div>
                        
                        <div className="col-span-2">
                            <Label>Descrição</Label>
                            <Textarea 
                                value={formData.description} 
                                onChange={e => setFormData({...formData, description: e.target.value})} 
                            />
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

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button type="submit">Salvar Item</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
