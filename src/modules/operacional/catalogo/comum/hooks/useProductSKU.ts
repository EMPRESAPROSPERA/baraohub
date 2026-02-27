import { useEffect } from "react";

interface SKUGeneratorProps {
    formData: unknown;
    setFormData: React.Dispatch<React.SetStateAction<unknown>>;
    enabled?: boolean;
}

export const useProductSKU = ({ formData, setFormData, enabled = true }: SKUGeneratorProps) => {
    useEffect(() => {
        if (!enabled) return;

        const generateSKU = async () => {
            const { name, materials, uom_code } = formData;
            
            // 1. Build Readable Part
            // Format: NOME-MAT-UN
            // Limits: Name (10), Material (3), Unit (2)
            const cleanName = (name || '').trim().split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 10);
            const mat = (materials?.[0] || '').trim().toUpperCase().substring(0, 3).replace(/[^A-Z0-9]/g, '');
            const unit = (uom_code || 'UN').toUpperCase().substring(0, 2);
            
            
            const part1 = `${cleanName}-${mat}-${unit}`;
            
            // 2. Build Hash Part
            // Only if all parts are present and valid length (Material must be at least 1 char - though in reality we want 3, but let's just check existence)
            let hash20 = '';
            
            if (cleanName.length >= 2 && mat.length >= 1 && unit.length >= 1) {
                 const seed = `${part1}-${Date.now()}-${Math.random()}`;
                 const msgBuffer = new TextEncoder().encode(seed);
                 const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
                 const hashArray = Array.from(new Uint8Array(hashBuffer));
                 const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                 hash20 = hashHex.substring(0, 20).toUpperCase();
            }

            const finalSKU = hash20 ? `${part1}-${hash20}` : part1;
            
            setFormData((prev: unknown) => {
                return { 
                    ...prev, 
                    sku: finalSKU,
                    sku_readable: part1,
                    sku_hash: hash20
                };
            });
        };

        const timer = setTimeout(() => {
            generateSKU();
        }, 500); // Debounce

        return () => clearTimeout(timer);
    }, [
        formData.name, 
        formData.materials, 
        formData.uom_code, 
        formData.width, 
        formData.height, 
        formData.length, 
        formData.thickness,
        enabled
    ]);
};
