import React from "react";
import { Label } from "@/core/ui/library/label";
import { CurrencyInput } from "@/core/ui/components/CurrencyInput";
import { MetricInput } from "@/core/ui/components/MetricInput";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { DollarSign, Archive } from "lucide-react";

interface FiscalStepProps {
    formData: any;
    onUpdate: (field: string, value: any) => void;
}

export const FiscalStep = ({ formData, onUpdate }: FiscalStepProps) => {
    return (
        <div className="p-6 md:p-8 h-full overflow-y-auto space-y-6 animate-in slide-in-from-right duration-300">
            <div className="border rounded-lg bg-background mb-4 overflow-hidden">
                <PanelHeader title="Precificação" icon={DollarSign} />
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Preço de Custo</Label>
                        <CurrencyInput
                            value={formData.costPrice}
                            onChange={(val) => onUpdate('costPrice', val)}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Preço de Venda</Label>
                        <CurrencyInput
                            value={formData.sellPrice}
                            onChange={(val) => onUpdate('sellPrice', val)}
                        />
                    </div>
                </div>
            </div>

            <div className="border rounded-lg bg-background mb-4 overflow-hidden">
                <PanelHeader title="Controle de Estoque" icon={Archive} />
                <div className="p-4 grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Estoque Mínimo</Label>
                        <MetricInput
                            value={formData.minStock}
                            onChange={(val) => onUpdate('minStock', val)}
                            unit="und"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Estoque Atual (Inicial)</Label>
                        <MetricInput
                            value={formData.currentStock}
                            onChange={(val) => onUpdate('currentStock', val)}
                            unit="und"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
