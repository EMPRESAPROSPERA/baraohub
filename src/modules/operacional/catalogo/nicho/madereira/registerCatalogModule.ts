import { ModuleRegistry, FeatureDefinition } from "@/core/registry/ModuleRegistry";
import { StandardProfile } from '@/core/registry/DesignProfiles';
import { Package, Ruler, DollarSign } from "lucide-react";
import { IdentificationStep } from "./components/steps/IdentificationStep";
import { DetailsStep } from "./components/steps/DetailsStep";
import { FiscalStep } from "./components/steps/FiscalStep";

export const registerCatalogModule = () => {
    // 1. Register Design Profile
    ModuleRegistry.registerDesignProfile(StandardProfile);

    // 2. Register Features (Steps)
    const identificationStep: FeatureDefinition = {
        id: 'madereira_step_identification',
        name: 'Identificação',
        type: 'component',
        component: IdentificationStep,
        defaultConfig: { icon: Package }
    };

    const detailsStep: FeatureDefinition = {
        id: 'madereira_step_details',
        name: 'Detalhes',
        type: 'component',
        component: DetailsStep,
        defaultConfig: { icon: Ruler }
    };

    const fiscalStep: FeatureDefinition = {
         id: 'madereira_step_fiscal',
         name: 'Fiscal',
         type: 'component',
         component: FiscalStep,
         defaultConfig: { icon: DollarSign }
    };

    ModuleRegistry.registerFeature(identificationStep);
    ModuleRegistry.registerFeature(detailsStep);
    ModuleRegistry.registerFeature(fiscalStep);

    console.log('[Catalog] Madereira module registered.');
};
