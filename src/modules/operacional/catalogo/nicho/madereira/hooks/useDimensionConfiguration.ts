import { useMemo } from "react";

interface DimensionConfigProps {
    categoryId?: string;
    materialId?: string;
    unitId?: string;
    categories: unknown[];
    units: unknown[];
    materials?: unknown[]; 
}

export const useDimensionConfiguration = ({ 
    categoryId, 
    materialId, 
    unitId, 
    categories, 
    units,
    materials = []
}: DimensionConfigProps) => {

    return useMemo(() => {
        // 1. Resolve UNIT (Strongest Rule)
        // If the selected unit has a schema, it overrides everything.
        const selectedUnit = units.find(u => u.code === unitId);
        if (selectedUnit?.dimension_schema_id) {
            return {
                schemaId: selectedUnit.dimension_schema_id,
                source: 'unit',
                isDimensional: true
            };
        }

        // 2. Resolve MATERIAL (Override)
        // If material has a default unit, we might use that unit's rule, 
        // but the hook input `unitId` should already reflect the material's default 
        // if the form logic is correct. 
        // However, if we want to infer schema from material directly (future proofing), we could.
        // For now, let's stick to the plan: Material -> Unit -> Schema.
        
        // 3. Resolve CATEGORY (Fallback / Default)
        // Iterate up the category tree to find a schema
        if (categoryId) {
            const currentId = categoryId;
            // Simple loop to find schema in current or parents (assuming flattened list or similar structure)
            // For now, let's assume `categories` is a flat list and we check the selected one.
            // If you have a tree hook, use that. Here we do a simple find.
            const category = categories.find(c => c.id === currentId);
            
            if (category?.dimension_schema_id) {
                return {
                    schemaId: category.dimension_schema_id,
                    source: 'category',
                    isDimensional: true
                };
            }
        }

        // 4. Default to General (or Non-Dimensional)
        return {
            schemaId: 'general', // Or null if you want "No Dimensions"
            source: 'default',
            isDimensional: false
        };

    }, [categoryId, materialId, unitId, categories, units, materials]);
};
