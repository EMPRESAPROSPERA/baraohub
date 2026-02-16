import { DimensionalInputWidget } from "../form/widgets/DimensionalInputWidget";
import { UnitaryInputWidget } from "../form/widgets/UnitaryInputWidget";

interface DetailsStepProps {
    formData: any;
    onUpdate: (field: string, value: any) => void;
}

export const DetailsStep = ({ formData, onUpdate }: DetailsStepProps) => {
    return (
        <div className="space-y-6 animate-in slide-in-from-right duration-300">
            {formData.is_wood ? (
                <DimensionalInputWidget 
                    data={formData} 
                    onChange={onUpdate} 
                />
            ) : (
                <UnitaryInputWidget 
                    data={formData} 
                    onChange={onUpdate} 
                />
            )}
        </div>
    );
};
