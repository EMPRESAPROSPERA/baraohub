import React from "react";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { WallSection } from "@/core/ui/Layout/WallFormLayout";
import { AlertCircle, DollarSign } from "lucide-react";

export const Step3_PricingAndFiscal = ({ data, updateData }: any) => {

    return (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
             {data.is_wood ? (
                 <WallSection title="Precificação Dinâmica">
                    <div className="p-4 bg-muted border border-dashed rounded-lg flex items-center gap-4">
                        <AlertCircle className="h-6 w-6 text-muted-foreground" />
                        <div>
                            <p className="text-sm text-foreground font-medium">Produto tipo Madeira / Dimensional</p>
                            <p className="text-xs text-muted-foreground">O preço é definido por <strong>Essência</strong> e <strong>Tabela de Preços</strong> na próxima etapa (Variações).</p>
                        </div>
                    </div>
                 </WallSection>
             ) : (
                <WallSection title="Precificação Padrão">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                             <Label>Preço de Custo</Label>
                             <div className="relative">
                                <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">R$</span>
                                <Input 
                                    className="pl-9 bg-background"
                                    type="number"
                                    step="0.01"
                                    value={data.cost_price}
                                    onChange={(e) => updateData('cost_price', e.target.value)}
                                    placeholder="0,00"
                                />
                             </div>
                        </div>
                        <div className="space-y-2">
                             <Label className="text-primary font-bold">Preço de Venda</Label>
                             <div className="relative">
                                <span className="absolute left-3 top-2.5 text-primary text-sm font-bold">R$</span>
                                <Input 
                                    className="pl-9 bg-background border-primary/30 font-bold text-lg"
                                    type="number"
                                    step="0.01"
                                    value={data.sale_price}
                                    onChange={(e) => updateData('sale_price', e.target.value)}
                                    placeholder="0,00"
                                />
                             </div>
                        </div>
                    </div>
                </WallSection>
             )}

             <WallSection title="Dados Fiscais & Fornecedor">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2 md:col-span-1">
                        <Label>NCM</Label>
                        <Input 
                            value={data.ncm} 
                            onChange={(e) => updateData('ncm', e.target.value)}
                            className="bg-background"
                            placeholder="0000.00.00"
                        />
                    </div>
                     <div className="space-y-2 md:col-span-2">
                        <Label>Código no Fornecedor (Referência)</Label>
                        <Input 
                            value={data.supplier_code} 
                            onChange={(e) => updateData('supplier_code', e.target.value)}
                            className="bg-background"
                        />
                    </div>
                </div>
             </WallSection>
        </div>
    );
};
