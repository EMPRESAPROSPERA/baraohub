import { DesignTokenProfile } from "./ModuleRegistry";

export const StandardProfile: DesignTokenProfile = {
    id: 'standard_profile',
    name: 'Standard (Clean)',
    tokens: {
        radius: 'rounded-2xl',
        border: 'border border-border',
        shadow: 'shadow-sm',
        spacing: 'p-4',
        inputVariant: 'default'
    }
};

export const IndustrialProfile: DesignTokenProfile = {
    id: 'industrial_profile',
    name: 'Industrial (Robust)',
    tokens: {
        radius: 'rounded-none',
        border: 'border-2 border-slate-400',
        shadow: 'shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]',
        spacing: 'p-6',
        inputVariant: 'filled'
    }
};
