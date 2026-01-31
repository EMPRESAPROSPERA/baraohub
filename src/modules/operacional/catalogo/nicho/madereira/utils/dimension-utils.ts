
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

export const getDimensionConfig = (schema: string, customSchemas: any[] = []): DimensionConfig => {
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

export const getDimensionLabelString = (schema: string = 'general'): string => {
    const config = getDimensionConfig(schema);
    // General: C x L x A (Length x Width x Height)
    // We can verify the order in config.order
    
    const abbreviations: Record<string, string> = {
        width: 'L',
        height: 'A',
        length: 'C' 
    };

    // Customize abbreviations for specific schemas if needed
    if (schema === 'furniture') abbreviations.length = 'P'; // Profundidade
    if (schema === 'openings') abbreviations.length = 'E'; // Espessura
    if (schema === 'pipes') {
        abbreviations.width = 'DN';
        abbreviations.length = 'C';
        abbreviations.height = 'EP'; // Espessura Parede
    }

    return config.order.map(key => abbreviations[key]).join('x');
};
