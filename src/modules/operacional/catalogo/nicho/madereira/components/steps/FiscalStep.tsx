import React from "react";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { FileText, Truck } from "lucide-react";
import { StepProps } from "@/core/registry/ModuleRegistry";

export const FiscalStep = ({ data, onChange }: StepProps) => {
    return (
        <div className="p-6 md:p-8 h-full overflow-y-auto space-y-6 animate-in slide-in-from-right duration-300">
            {/* Section: Dados Fiscais */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Dados Fiscais" icon={FileText} />
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>NCM</Label>
                        <Input 
                            value={data.ncm || ''} 
                            onChange={(e) => onChange('ncm', e.target.value)}
                            placeholder="0000.00.00"
                            className="h-9"
                        />
                        <p className="text-[10px] text-muted-foreground italic">Nomenclatura Comum do Mercosul.</p>
                    </div>
                </div>
            </div>

            {/* Section: Fornecedor */}
            <div className="border rounded-lg bg-background overflow-hidden">
                <PanelHeader title="Informações de Fornecedor" icon={Truck} />
                <div className="p-4 grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                        <Label>Código no Fornecedor (Referência)</Label>
                        <Input 
                            value={data.supplier_code || ''} 
                            onChange={(e) => onChange('supplier_code', e.target.value)}
                            placeholder="Código de referência do fornecedor"
                            className="h-9"
                        />
                        <p className="text-[10px] text-muted-foreground italic">Referência interna do seu fornecedor para este produto.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};
