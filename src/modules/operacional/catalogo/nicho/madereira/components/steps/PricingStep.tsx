import React from "react";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { CurrencyInput } from "@/core/ui/components/CurrencyInput";
import { MetricInput } from "@/core/ui/components/MetricInput";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { DollarSign, Archive, AlertCircle, FileText } from "lucide-react";
import { StepProps } from "@/core/registry/ModuleRegistry";

// Story 1.4 — PricingStep consolidado com StepProps canônica
// Absorveu Step3_PricingAndFiscal.tsx (pricing condicional + NCM/fornecedor) e FiscalStep.tsx (CurrencyInput + estoque)

export const PricingStep = ({ data, onChange }: StepProps) => {
    const isWood = data.is_wood || data.requires_dof;

    return (
        <div className="p-6 md:p-8 h-full overflow-y-auto space-y-6 animate-in slide-in-from-right duration-300">
            {/* Section: Precificação */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Precificação" icon={DollarSign} />
                
                {isWood ? (
                    <div className="p-4 bg-muted border-t border-dashed flex items-center gap-4">
                        <AlertCircle className="h-6 w-6 text-muted-foreground shrink-0" />
                        <div>
                            <p className="text-sm text-foreground font-medium">Produto tipo Madeira / Dimensional</p>
                            <p className="text-xs text-muted-foreground">O preço é definido por <strong>Essência</strong> e <strong>Bitola</strong> na etapa de Detalhes (Variações).</p>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label>Preço de Custo</Label>
                            <CurrencyInput
                                value={data.costPrice}
                                onChange={(val) => onChange('costPrice', val)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Preço de Venda</Label>
                            <CurrencyInput
                                value={data.sellPrice}
                                onChange={(val) => onChange('sellPrice', val)}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Section: Dados Fiscais & Fornecedor (Absorbed from Step3_PricingAndFiscal) */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Dados Fiscais & Fornecedor" icon={FileText} />
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2 md:col-span-1">
                        <Label>NCM</Label>
                        <Input 
                            value={data.ncm || ''} 
                            onChange={(e) => onChange('ncm', e.target.value)}
                            placeholder="0000.00.00"
                            className="h-9"
                        />
                    </div>
                     <div className="space-y-2 md:col-span-2">
                        <Label>Código no Fornecedor (Referência)</Label>
                        <Input 
                            value={data.supplier_code || ''} 
                            onChange={(e) => onChange('supplier_code', e.target.value)}
                            placeholder="Código de referência do fornecedor"
                            className="h-9"
                        />
                    </div>
                </div>
            </div>

            {/* Section: Controle de Estoque */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Controle de Estoque" icon={Archive} />
                <div className="p-4 grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Estoque Mínimo</Label>
                        <MetricInput
                            value={data.minStock}
                            onChange={(val) => onChange('minStock', val)}
                            unit="und"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Estoque Atual (Inicial)</Label>
                        <MetricInput
                            value={data.currentStock}
                            onChange={(val) => onChange('currentStock', val)}
                            unit="und"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
