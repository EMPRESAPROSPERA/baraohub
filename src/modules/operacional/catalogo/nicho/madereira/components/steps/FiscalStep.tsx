import React from "react";
import { Label } from "@/core/ui/library/label";
import { CurrencyInput } from "@/core/ui/components/CurrencyInput";
import { MetricInput } from "@/core/ui/components/MetricInput";

interface FiscalStepProps {
    formData: any;
    onUpdate: (field: string, value: any) => void;
}

export const FiscalStep = ({ formData, onUpdate }: FiscalStepProps) => {
    return (
        <div className="space-y-6 animate-in slide-in-from-right duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

            <div className="p-4 border rounded-md bg-card">
                <Label className="mb-2 block">Controle de Estoque</Label>
                <div className="grid grid-cols-2 gap-4">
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
