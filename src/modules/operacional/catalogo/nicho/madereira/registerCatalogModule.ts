import { FeatureDefinition, ModuleRegistry } from "@/core/registry/ModuleRegistry";
import { StandardProfile } from '@/core/registry/DesignProfiles';
import { DollarSign, FileText, Layers, Package, Ruler } from "lucide-react";
import { IdentificationStep } from "./components/steps/IdentificationStep";
import { AttributesStep } from "./components/steps/AttributesStep";
import { PricingStep } from "./components/steps/PricingStep";
import { VariationsStep } from "./components/steps/VariationsStep";
import { FiscalStep } from "./components/steps/FiscalStep";

export const registerCatalogModule = () => {
    // 1. Register Design Profile
    ModuleRegistry.registerDesignProfile(StandardProfile);

    // 2. Register Features (Steps) — Story 1.6: 4 steps canônicos
    const steps: FeatureDefinition[] = [
        {
            id: 'madereira_step_identification',
            name: 'Identificação',
            type: 'component',
            component: IdentificationStep,
            defaultConfig: { icon: Package }
        },
        {
            id: 'madereira_step_attributes',
            name: 'Atributos',
            type: 'component',
            component: AttributesStep,
            defaultConfig: { icon: Ruler }
        },
        {
            id: 'madereira_step_pricing',
            name: 'Precificação',
            type: 'component',
            component: PricingStep,
            defaultConfig: { icon: DollarSign }
        },
        {
            id: 'madereira_step_variations',
            name: 'Estoque Inicial',
            type: 'component',
            component: VariationsStep,
            defaultConfig: { icon: Layers }
        },
        {
            id: 'madereira_step_fiscal',
            name: 'Dados Fiscais',
            type: 'component',
            component: FiscalStep,
            defaultConfig: { icon: FileText }
        }
    ];

    steps.forEach(step => ModuleRegistry.registerFeature(step));

    console.log('[Catalog] Madereira module registered with', steps.length, 'steps.');
};
