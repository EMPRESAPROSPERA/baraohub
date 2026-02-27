
export type DimensionSchema = 'general' | 'furniture' | 'openings' | 'timber' | 'pipes';

export interface DimensionConfig {
    labels: {
        width: string;
        height: string; // Or thickness for some
        length: string;
    };
    placeholders: {
        width: string;
        height: string;
        length: string;
    };
    order: ('width' | 'height' | 'length')[];
}

export const getDimensionConfig = (schema: string, customSchemas: unknown[] = []): DimensionConfig => {
    const normalizedSearch = schema.toLowerCase();
    
    // Map legacy keys to seeded names
    const legacyMap: Record<string, string> = {
        'general': 'geral',
        'furniture': 'mobiliário',
        'openings': 'esquadrias',
        'timber': 'madeiras',
        'pipes': 'tubos / canos'
    };
    
    const searchName = legacyMap[normalizedSearch] || normalizedSearch;

    const config = customSchemas.find(s => 
        s.id === schema || 
        s.name?.toLowerCase() === searchName
    );

    if (config) {
        return {
            labels: { 
                width: config.label_width || 'Largura', 
                height: config.label_height || 'Altura', 
                length: config.label_length || 'Comprimento' 
            },
            placeholders: { 
                width: 'Ex: 10', 
                height: 'Ex: 10', 
                length: 'Ex: 10' 
            },
            order: (config.order_sequence || ['width', 'height', 'length']) as ('width' | 'height' | 'length')[]
        };
    }

    // Absolute fallback (Default/General)
    return {
        labels: { width: 'Largura', height: 'Altura/Espessura', length: 'Comprimento' },
        placeholders: { width: 'Ex: 20', height: 'Ex: 30', length: 'Ex: 50' },
        order: ['length', 'width', 'height']
    };
};

export const formatDimensionsString = (
    height: number | undefined, 
    width: number | undefined, 
    length: number | undefined, 
    schema: string = 'general'
): string | null => {
    if (!height && !width && !length) return null;
    
    const config = getDimensionConfig(schema);
    const format = (v: number | undefined) => v ? v.toFixed(1).replace('.', ',') : '0';

    const values = {
        width: format(width),
        height: format(height),
        length: format(length)
    };

    // Returns ordered string like "20 x 30 x 40" based on schema order
    return config.order.map(key => values[key]).join(' x ');
};

export const getDimensionAbbreviation = (key: string, schema: string = 'general'): string => {
    const abbreviations: Record<string, string> = {
        width: 'L',
        height: 'A',
        length: 'C' 
    };

    // Customize abbreviations for specific schemas
    if (schema === 'furniture' && key === 'length') return 'P'; // Profundidade
    if (schema === 'openings' && key === 'length') return 'E'; // Espessura
    
    // For timber/general in Madereira context, Height = Thickness = Espessura
    if ((schema === 'timber' || schema === 'general') && key === 'height') {
        return 'E';
    }

    if (schema === 'pipes') {
        if (key === 'width') return 'DN';
        if (key === 'length') return 'C';
        if (key === 'height') return 'EP'; 
    }

    return abbreviations[key] || key.charAt(0).toUpperCase();
};

export const getDimensionLabelString = (schema: string = 'general'): string => {
    const config = getDimensionConfig(schema);
    return config.order.map(key => getDimensionAbbreviation(key, schema)).join('x');
};
