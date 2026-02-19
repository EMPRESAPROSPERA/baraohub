import { DimensionalInputWidget } from "../form/widgets/DimensionalInputWidget";
import { UnitaryInputWidget } from "../form/widgets/UnitaryInputWidget";
import { Step2_Attributes } from "../ProductWizard/steps/Step2_Attributes";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface DetailsStepProps {
    formData: any;
    onUpdate: (field: string, value: any) => void;
}

export const DetailsStep = ({ formData, onUpdate }: DetailsStepProps) => {
    const { data: companyData } = useCompanyScope();
    const currentCompanyId = companyData?.companyId;

    // A product is considered wood if explicitly marked or if it's a wood-based material
    const isWood = formData.is_wood || formData.requires_dof;

    return (
        <div className="h-full overflow-hidden animate-in slide-in-from-right duration-300 relative">
            <div className="absolute inset-4 overflow-hidden rounded-xl">
            {isWood ? (
                <Step2_Attributes 
                    data={formData} 
                    updateData={onUpdate}
                    currentCompanyId={currentCompanyId}
                />
            ) : (
                <UnitaryInputWidget 
                    data={formData} 
                    onChange={onUpdate} 
                />
            )}
            </div>
        </div>
    );
};
