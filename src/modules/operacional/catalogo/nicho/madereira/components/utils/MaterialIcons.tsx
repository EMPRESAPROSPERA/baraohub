import React from 'react';
import { 
    Box, 
    FlaskConical, 
    Gem, 
    Layers, 
    LucideIcon, 
    Package, 
    Paintbrush, 
    Scissors,
    Settings,
    Trees
} from 'lucide-react';

export type MaterialType = 'wood' | 'board' | 'metal' | 'glass' | 'fabric' | 'finish' | 'chemical' | 'other';

export const getMaterialIcon = (type: string | null | undefined): LucideIcon => {
    const normalizedType = (type?.toLowerCase() || 'other') as MaterialType;

    switch (normalizedType) {
        case 'wood':
            return Trees;
        case 'board':
            return Layers;
        case 'metal':
            return Settings; // User suggested "engrenagem"
        case 'glass':
            return Gem; // User suggested "losango"
        case 'fabric':
            return Scissors;
        case 'finish':
            return Paintbrush;
        case 'chemical':
            return FlaskConical;
        case 'other':
        default:
            return Box;
    }
};

interface MaterialIconProps {
    type: string | null | undefined;
    className?: string;
}

export const MaterialIcon: React.FC<MaterialIconProps> = ({ type, className }) => {
    const Icon = getMaterialIcon(type);
    return <Icon className={className} />;
};
