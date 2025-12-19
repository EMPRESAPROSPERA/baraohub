import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { Settings2, Plus } from "lucide-react";
import { usePDFTemplates } from "../hooks/usePDFTemplates";
import { PDFTemplateDesigner } from "./PDFTemplateDesigner";

interface PDFTemplateSelectorProps {
    onSelect: (templateId: string) => void;
    selectedId?: string;
}

export function PDFTemplateSelector({ onSelect, selectedId }: PDFTemplateSelectorProps) {
    const { templates, isLoading } = usePDFTemplates();
    const [designerOpen, setDesignerOpen] = useState(false);
    const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>();

    const handleEdit = () => {
        setEditingTemplateId(selectedId);
        setDesignerOpen(true);
    };

    const handleNew = () => {
        setEditingTemplateId(undefined);
        setDesignerOpen(true);
    };

    return (
        <div className="flex items-center gap-2">
            <Select value={selectedId} onValueChange={onSelect} disabled={isLoading}>
                <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Template do PDF" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="default">Padrão do Sistema</SelectItem>
                    {templates.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {selectedId && selectedId !== 'default' && (
                <Button variant="ghost" size="icon" onClick={handleEdit} title="Editar Template">
                    <Settings2 className="h-4 w-4" />
                </Button>
            )}

            <Button variant="ghost" size="icon" onClick={handleNew} title="Criar Novo Template">
                <Plus className="h-4 w-4" />
            </Button>

            <PDFTemplateDesigner 
                isOpen={designerOpen} 
                onClose={() => setDesignerOpen(false)} 
                templateId={editingTemplateId}
                onSave={(id) => onSelect(id)}
            />
        </div>
    );
}
