import React from "react";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { X, Box, Ruler, LayoutGrid, Scale, Pipette } from "lucide-react";
import { WallSection } from "@/core/ui/Layout/WallFormLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export const Step1_Identification = ({ data, updateData, currentCompanyId }: any) => {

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

    const [currentTag, setCurrentTag] = React.useState("");
    const handleAddTag = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && currentTag.trim()) {
            e.preventDefault();
            if (!data.tags.includes(currentTag.trim())) {
                updateData('tags', [...data.tags, currentTag.trim()]);
            }
            setCurrentTag("");
        }
    };
    const removeTag = (tag: string) => {
        updateData('tags', data.tags.filter((t: string) => t !== tag));
    };

    const handleCategoryChange = (val: string, level: number) => {
        let newPath = [...(data.categoryPath || [])];
        if (val === "none") {
            newPath = newPath.slice(0, level);
        } else {
            newPath = [...newPath.slice(0, level), val];
        }
        updateData('categoryPath', newPath);
    };

    const units = [
        { value: 'un', label: 'Unidade (un)', type: 'UNITARY' },
        { value: 'm', label: 'Metro Linear (m)', type: 'UNITARY' },
        { value: 'm2', label: 'Metro Quadrado (m²)', type: 'DIMENSIONAL' },
        { value: 'm3', label: 'Metro Cúbico (m³)', type: 'DIMENSIONAL' },
        { value: 'kg', label: 'Quilograma (kg)', type: 'UNITARY' },
        { value: 'l', label: 'Litro (l)', type: 'UNITARY' },
    ];

    return (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
             
             {/* 1. Classificação */}
             <WallSection title="1. Classificação">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Tipo de Material</Label>
                        <Select 
                            value={data.is_wood ? "WOOD" : "GENERAL"}
                            onValueChange={(val) => {
                                const isWood = val === "WOOD";
                                updateData('is_wood', isWood);
                                // Default logic: Wood -> m3/Dimensional, General -> un/Unitary usually
                                if (isWood) {
                                    updateData('inventory_type', 'DIMENSIONAL');
                                    updateData('unit_of_measure', 'm3');
                                    updateData('material', 'Madeira');
                                } else {
                                    updateData('inventory_type', 'UNITARY');
                                    updateData('unit_of_measure', 'un');
                                }
                            }}
                        >
                            <SelectTrigger className="bg-background h-11">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="GENERAL">📦 Item Geral / Construção</SelectItem>
                                <SelectItem value="WOOD">🌲 Madeira / Dimensional</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
             </WallSection>

             {/* 2. Identificação */}
             <WallSection title="2. Identificação">
                <div className="grid grid-cols-12 gap-6">
                    <div className="col-span-12 md:col-span-6 space-y-2">
                        <Label>Nome do Item <span className="text-red-500">*</span></Label>
                        <Input 
                            value={data.name} 
                            onChange={(e) => updateData('name', e.target.value)}
                            placeholder="Ex: Tábua de Pinus, Cimento CP II..."
                            className="bg-background h-11"
                        />
                    </div>
                     <div className="col-span-6 md:col-span-3 space-y-2">
                        <Label>SKU (Automático)</Label>
                        <Input 
                            value={data.sku} 
                            onChange={(e) => updateData('sku', e.target.value)}
                            className="font-mono bg-muted/50 h-11"
                            readOnly
                        />
                    </div>
                    <div className="col-span-6 md:col-span-3 space-y-2">
                         <Label>Unidade Base</Label>
                         <Select 
                            value={data.unit_of_measure} 
                            onValueChange={(v) => {
                                const u = units.find(u => u.value === v);
                                if (u) {
                                    updateData('unit_of_measure', v);
                                    // Only update type if not wood, as wood is strictly dimensional usually
                                    if (!data.is_wood) updateData('inventory_type', u.type);
                                }
                            }}
                        >
                            <SelectTrigger className="bg-background h-11"><SelectValue placeholder="UN" /></SelectTrigger>
                            <SelectContent>
                                {units.map(u => (
                                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
             </WallSection>

             {/* 3. Categorização */}
             <WallSection title="3. Categorização">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <Label>Categoria Principal</Label>
                        <Select 
                             value={data.categoryPath?.[0] || ""} 
                             onValueChange={(v) => handleCategoryChange(v, 0)}
                        >
                            <SelectTrigger className="bg-background h-11"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                            <SelectContent>
                                {allCategories.filter((c: any) => !c.parent_id).map((c: any) => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {/* SubCategory */}
                        {data.categoryPath?.length > 0 && (() => {
                             const parentId = data.categoryPath[0];
                             const subs = allCategories.filter((c: any) => c.parent_id === parentId);
                             if (subs.length === 0) return null;
                             return (
                                <Select 
                                    value={data.categoryPath?.[1] || ""} 
                                    onValueChange={(v) => handleCategoryChange(v, 1)}
                                >
                                    <SelectTrigger className="mt-2 bg-background h-11"><SelectValue placeholder="Sub-categoria..." /></SelectTrigger>
                                    <SelectContent>
                                        {subs.map((c: any) => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             );
                        })()}
                    </div>

                    <div className="space-y-2">
                        <Label>Tags de Busca</Label>
                        <div className="flex flex-wrap gap-2 p-2 px-3 border rounded-md bg-background min-h-[44px] focus-within:ring-1 focus-within:ring-primary/30 items-center">
                            {data.tags.map((tag: string) => (
                                <Badge key={tag} variant="secondary" className="gap-1 px-2 py-1">
                                    {tag} <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                                </Badge>
                            ))}
                            <Input 
                                className="flex-1 bg-transparent border-none shadow-none outline-none min-w-[100px] h-auto p-0 focus-visible:ring-0 text-sm"
                                placeholder={data.tags.length === 0 ? "Digite tags..." : ""}
                                value={currentTag}
                                onChange={(e) => setCurrentTag(e.target.value)}
                                onKeyDown={handleAddTag}
                            />
                        </div>
                    </div>
                </div>
             </WallSection>

             {/* 4. Informações Adicionais */}
             <WallSection title="4. Informações Adicionais">
                <Textarea 
                    className="min-h-[100px] bg-background resize-none"
                    placeholder="Descrição detalhada do produto..."
                    value={data.description}
                    onChange={(e) => updateData('description', e.target.value)}
                />
             </WallSection>
        </div>
    );
};
