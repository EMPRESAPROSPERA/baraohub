
import React from 'react';
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { MetricInput } from "@/core/ui/components/MetricInput";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { Armchair } from "lucide-react";

interface UnitaryInputWidgetProps {
    data: unknown;
    onChange: (field: string, value: unknown) => void;
    readOnly?: boolean;
}

export const UnitaryInputWidget: React.FC<UnitaryInputWidgetProps> = ({ data, onChange, readOnly }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-4 rounded-md bg-muted/20">
            <div className="col-span-1 md:col-span-2">
                <PanelHeader title="Detalhes do Produto (Unitário/Móvel)" icon={Armchair} className="mb-4 bg-background" />
            </div>

            <div className="space-y-2">
                <Label>Tipo de Móvel / Especificação</Label>
                <Input 
                    value={data.furniture_type || ''} 
                    onChange={(e) => onChange('furniture_type', e.target.value)} 
                    placeholder="Ex: Guarda-Roupa Casal"
                    readOnly={readOnly}
                />
            </div>

            <div className="space-y-2">
                <Label>Acabamento</Label>
                <Input 
                    value={data.finish || ''} 
                    onChange={(e) => onChange('finish', e.target.value)} 
                    placeholder="Ex: Laca Branca"
                    readOnly={readOnly}
                />
            </div>

            <div className="space-y-2">
                <Label>Dimensões Gerais (Descritivo)</Label>
                <Input 
                    value={data.dimensions || ''} 
                    onChange={(e) => onChange('dimensions', e.target.value)} 
                    placeholder="Ex: 220x240x60"
                    readOnly={readOnly}
                />
            </div>

            <div className="space-y-2">
                <Label>Quantidade de Portas</Label>
                <Input 
                    type="number"
                    value={data.doors || ''} 
                    onChange={(e) => onChange('doors', e.target.value)} 
                    placeholder="0"
                    readOnly={readOnly}
                />
            </div>

            <div className="col-span-2 space-y-2">
                <Label>Acessórios / Observações</Label>
                <Textarea 
                    value={data.accessories || ''} 
                    onChange={(e) => onChange('accessories', e.target.value)} 
                    placeholder="Ex: Puxadores dourados, Dobradiças com amortecedor..."
                    className="min-h-[80px]"
                    readOnly={readOnly}
                />
            </div>
            
            <div className="space-y-2">
                <Label>Peso Aproximado (kg)</Label>
                 <MetricInput 
                    value={data.weight_kg} 
                    onChange={(val) => onChange('weight_kg', val)} 
                    unit="kg" 
                    readOnly={readOnly}
                />
            </div>
        </div>
    );
};
