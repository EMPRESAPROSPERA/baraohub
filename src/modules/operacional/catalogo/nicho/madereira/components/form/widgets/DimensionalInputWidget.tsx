
import React, { useEffect } from 'react';
import { Label } from "@/core/ui/library/label";
import { MetricInput } from "@/core/ui/components/MetricInput";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Input } from "@/core/ui/library/input";
import { PanelHeader } from "@/core/ui/Layout/module-ui";
import { Ruler } from "lucide-react";
import { useMadeirasAll } from "@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasAll";

interface DimensionalInputWidgetProps {
    data: unknown;
    onChange: (field: string, value: unknown) => void;
    readOnly?: boolean;
}

export const DimensionalInputWidget: React.FC<DimensionalInputWidgetProps> = ({ data, onChange, readOnly }) => {
    const { data: madeirasAll = [] } = useMadeirasAll();

    // Auto-calculate woodCaliber
    useEffect(() => {
        const width = parseFloat(data.width_cm);
        const thickness = parseFloat(data.thickness_cm);

        if (!isNaN(width) && width > 0 && !isNaN(thickness) && thickness > 0) {
            const newCaliber = `${width}x${thickness}`;
            if (data.woodCaliber !== newCaliber) {
                onChange('woodCaliber', newCaliber);
            }
        }
    }, [data.width_cm, data.thickness_cm]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-4 rounded-md bg-muted/20">
            <div className="col-span-1 md:col-span-2">
                <PanelHeader title="Dimensões e Especificações (Madeira)" icon={Ruler} className="mb-4 bg-background" />
            </div>

            <div className="space-y-2">
                <Label>Espessura (cm)</Label>
                <MetricInput 
                    value={data.thickness_cm} 
                    onChange={(val) => onChange('thickness_cm', val)} 
                    unit="cm" 
                    readOnly={readOnly}
                />
            </div>

            <div className="space-y-2">
                <Label>Largura (cm)</Label>
                <MetricInput 
                    value={data.width_cm} 
                    onChange={(val) => onChange('width_cm', val)} 
                    unit="cm" 
                    readOnly={readOnly}
                />
            </div>

            <div className="space-y-2">
                <Label>Comprimento Padrão (m)</Label>
                <MetricInput 
                    value={data.wood_length} 
                    onChange={(val) => onChange('wood_length', val)} 
                    unit="m" 
                    readOnly={readOnly}
                />
            </div>

            <div className="space-y-2">
                <Label>Essência / Madeira</Label>
                <Select 
                    value={data.madeiraId} 
                    onValueChange={(val) => onChange('madeiraId', val)}
                    disabled={readOnly}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Selecione a madeira" />
                    </SelectTrigger>
                    <SelectContent>
                        {madeirasAll.map((m: unknown) => (
                            <SelectItem key={m.id} value={m.id}>
                                {m.nome_popular}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <Label>Taxa de Beneficiamento (%)</Label>
                <MetricInput 
                    value={data.planing_surcharge_percent} 
                    onChange={(val) => onChange('planing_surcharge_percent', val)} 
                    unit="%" 
                    readOnly={readOnly}
                />
            </div>

            <div className="col-span-2 flex items-center space-x-2 pt-2">
                <Checkbox 
                    id="dof_required" 
                    checked={data.dof_required} 
                    onCheckedChange={(checked) => onChange('dof_required', checked)}
                    disabled={readOnly}
                />
                <Label htmlFor="dof_required" className="cursor-pointer">Exigir DOF para este produto</Label>
            </div>

            {data.dof_required && (
                <div className="col-span-2 space-y-2 animate-in fade-in slide-in-from-top-2">
                    <Label>NCM (Nomenclatura Comum do Mercosul)</Label>
                    <Input 
                        value={data.ncm || ''} 
                        onChange={(e) => onChange('ncm', e.target.value)} 
                        placeholder="Ex: 4407.11.00"
                        readOnly={readOnly}
                    />
                </div>
            )}
        </div>
    );
};
