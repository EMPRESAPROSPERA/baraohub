/**
 * Unit Conversion Utilities
 * Focuses on construction and hydraulic material standards (e.g., Nominal Pipe Sizes).
 */

export type UnitSystem = 'mm' | 'cm' | 'm' | 'pol';

export interface NominalSize {
    label: string;      // Ex: "1/2\""
    valueMM: number;    // Ex: 20 (PVC Soldável) or 21.3 (Steel)
    system: 'pvc_soldavel' | 'pvc_esgoto' | 'galvanizado'; 
}

// Tabela Baseada em Tubos PVC Soldável (Água Fria - NBR 5648)
// Referência de Mercado (Tigre/Amanco)
export const NOMINAL_PVC_SIZES: NominalSize[] = [
    { label: '1/2"', valueMM: 20, system: 'pvc_soldavel' },
    { label: '3/4"', valueMM: 25, system: 'pvc_soldavel' },
    { label: '1"', valueMM: 32, system: 'pvc_soldavel' },
    { label: '1 1/4"', valueMM: 40, system: 'pvc_soldavel' },
    { label: '1 1/2"', valueMM: 50, system: 'pvc_soldavel' },
    { label: '2"', valueMM: 60, system: 'pvc_soldavel' },
    { label: '2 1/2"', valueMM: 75, system: 'pvc_soldavel' },
    { label: '3"', valueMM: 85, system: 'pvc_soldavel' },
    { label: '4"', valueMM: 110, system: 'pvc_soldavel' },
];

// Helper to find closest nominal label for a stored MM value
export const getNominalLabel = (mmValue: number, system: NominalSize['system'] = 'pvc_soldavel'): string | null => {
    // Allow small tolerance for floating point diffs
    const match = NOMINAL_PVC_SIZES.find(n => Math.abs(n.valueMM - mmValue) < 0.5);
    return match ? `${match.label} (DN ${match.valueMM})` : null;
};

// Conversions
export const convertToMM = (value: number, unit: UnitSystem): number => {
    switch (unit) {
        case 'mm': return value;
        case 'cm': return value * 10;
        case 'm': return value * 1000;
        case 'pol': return value * 25.4; // Conversion math standard, NOT nominal
        default: return value;
    }
};

export const formatDimension = (valueMM: number, targetUnit: UnitSystem): string => {
     if (!valueMM) return '-';
     
     switch(targetUnit) {
         case 'mm': return `${valueMM.toFixed(1).replace('.0', '')}mm`;
         case 'cm': return `${(valueMM / 10).toFixed(1).replace('.0', '')}cm`;
         case 'm': return `${(valueMM / 1000).toFixed(2)}m`;
         case 'pol': 
            // Try nominal lookup first
            const nominal = getNominalLabel(valueMM);
            if (nominal) return nominal.split(' ')[0]; // Return just "3/4""
            return `${(valueMM / 25.4).toFixed(2)}"`;
         default: return `${valueMM}`;
     }
};
