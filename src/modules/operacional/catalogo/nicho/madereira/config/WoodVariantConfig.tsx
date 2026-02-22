import React from "react";
import { VariantStepConfig } from "../../comum/types/VariantStepConfig";

// Interface simplificada para o Master Item (Espécie)
interface Species {
  id: string;
  popular_name: string;
}

// Interface simplificada para o Dimension Item (Bitola)
interface Bitola {
  id: string;
  thickness: number;
  width: number;
}

export const WoodVariantConfig: VariantStepConfig<Species> = {
  masterEntityLabel: "Espécie",
  masterKey: "species_id",
  dimensionLabel: "Bitola",
  defaultUnit: "m³",
  stockPerVariation: true,
  allowDynamicDimensions: true,

  renderDimensionChip: (dim: Bitola, unit: string) => {
    const displayValue = (val: number | undefined) => {
        if (!val) return '0.0';
        return val.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    };

    return (
        <div className="flex flex-col items-center">
            <span className="font-bold">
                {displayValue(dim.thickness)} × {displayValue(dim.width)}
            </span>
            <span className="text-[8px] font-medium opacity-40 lowercase">{unit}</span>
        </div>
    );
  },

  generateVariationPayload: (species, dim, prices) => {
    return {
        species_id: species.id,
        dimension_id: dim.id,
        thickness: dim.thickness,
        width: dim.width,
        cost_price: prices.cost,
        sale_price: prices.sale,
        stock: 0,
        min_stock: 0,
        allow_dynamic_lengths: true,
        // UI Helpers
        _species_name: species.popular_name,
        _dim_label: `${dim.thickness} × ${dim.width}`,
        _active: true
    };
  }
};
