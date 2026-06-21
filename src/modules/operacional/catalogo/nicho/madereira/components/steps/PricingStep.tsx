import React from "react";
import { Label } from "@/core/ui/library/label";
import { CurrencyInput } from "@/core/ui/components/CurrencyInput";
import { MetricInput } from "@/core/ui/components/MetricInput";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { AlertCircle, Archive, DollarSign, Info } from "lucide-react";
import { StepProps } from "@/core/registry/ModuleRegistry";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ProductVariationsManager } from "../ProductVariationsManager";

// Story 1.4 — PricingStep consolidado com StepProps canônica
// Absorveu Step3_PricingAndFiscal.tsx (pricing condicional + NCM/fornecedor) e FiscalStep.tsx (CurrencyInput + estoque)

export const PricingStep = ({ data, onChange }: StepProps) => {
    const usesDimensionalWoodPricing = data.dof_required || data.requires_dof;
    const productId = data.id;
    const { data: companyData } = useCompanyScope();
    // P0 — MOVEIS: gravar exclusivamente em chaves snake_case canônicas.
    const isMoveis =
        (companyData as unknown as { companyCode?: string })?.companyCode?.toUpperCase() === 'MOVEIS';
    const handleChange = (key: string, value: unknown) => {
        if (!isMoveis) return onChange(key, value);
        const allowed = new Set([
            'cost_price',
            'sale_price',
            'min_stock',
            'uom_code',
            'stock_quantity',
        ]);
        // Bloqueia aliases camelCase silenciosamente — força chaves canônicas.
        if (!allowed.has(key)) {
            const map: Record<string, string> = {
                costPrice: 'cost_price',
                sellPrice: 'sale_price',
                sale_price: 'sale_price',
                minStock: 'min_stock',
                currentStock: 'stock_quantity',
                unit: 'uom_code',
                uom: 'uom_code',
            };
            const mapped = map[key];
            if (!mapped) return; // ignora chave fora do contrato canônico MOVEIS
            return onChange(mapped, value);
        }
        return onChange(key, value);
    };

    return (
        <div className="p-6 md:p-8 h-full overflow-y-auto space-y-6 animate-in slide-in-from-right duration-300">
            {/* Section: Precificação */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Precificação" icon={DollarSign} />
                
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Preço de Custo</Label>
                        <CurrencyInput
                            value={data.cost_price ?? data.costPrice}
                            onChange={(val) => handleChange('cost_price', val)}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Preço de Venda</Label>
                        <CurrencyInput
                            value={data.sale_price ?? data.sellPrice}
                            onChange={(val) => handleChange('sale_price', val)}
                        />
                    </div>
                </div>
                {usesDimensionalWoodPricing && (
                    <div className="p-4 bg-muted border-t border-dashed flex items-center gap-4">
                        <AlertCircle className="h-6 w-6 text-muted-foreground shrink-0" />
                        <div>
                            <p className="text-sm text-foreground font-medium">Madeira com DOF</p>
                            <p className="text-xs text-muted-foreground">O preço acima é o preço base de venda. Variações por essência/bitola podem complementar o cadastro quando necessário.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Section: Controle de Preços por Variação */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Preços por Variação" icon={Archive} />
                
                {usesDimensionalWoodPricing ? (
                    <div className="flex flex-col h-[500px]">
                        <ProductVariationsManager 
                            productId={productId} 
                            isWoodMode={true} 
                            editableColumns={['prices']} 
                        />
                        <div className="p-3 bg-blue-50/50 border-t border-dashed flex items-center gap-2 shrink-0">
                            <Info className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                            <p className="text-[10px] text-blue-800">
                                Os preços das variações podem ser ajustados individualmente habilitando a edição manual acima.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Estoque Mínimo</Label>
                            <MetricInput
                                value={data.min_stock ?? data.minStock}
                                onChange={(val) => handleChange('min_stock', val)}
                                unit="und"
                            />
                        </div>
                        {/* Estoque Atual (Inicial) removido do save: deve ser ajustado via movimentação de estoque */}
                    </div>
                )}
            </div>
        </div>
    );
};
