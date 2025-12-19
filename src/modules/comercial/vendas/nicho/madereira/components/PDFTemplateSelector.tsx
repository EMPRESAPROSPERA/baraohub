import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { Settings2, Plus, Download } from "lucide-react";
import { usePDFTemplates } from "../hooks/usePDFTemplates";
import { PDFTemplateDesigner } from "./PDFTemplateDesigner";
import { getDefaultWoodTemplate, getReceiptWoodTemplate } from "../utils/DefaultTemplates";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";

interface PDFTemplateSelectorProps {
    onSelect: (templateId: string) => void;
    selectedId?: string;
}

export function PDFTemplateSelector({ onSelect, selectedId }: PDFTemplateSelectorProps) {
    const { templates, isLoading } = usePDFTemplates();
    const [designerOpen, setDesignerOpen] = useState(false);
    const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>();
    const { data: companyData } = useCompanyScope();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const handleEdit = () => {
        setEditingTemplateId(selectedId);
        setDesignerOpen(true);
    };

    const handleNew = () => {
        setEditingTemplateId(undefined);
        setDesignerOpen(true);
    };

    const handleImportTemplate = async (type: 'default' | 'receipt') => {
        if (!companyData?.companyId) {
            toast({ title: "Erro", description: "Empresa não identificada.", variant: "destructive" });
            return;
        }

        try {
            const template = type === 'receipt' ? getReceiptWoodTemplate() : getDefaultWoodTemplate();
            
            const { data, error } = await supabase
                .from('mod_comercial_pdf_templates')
                .insert([{
                    hub_company_id: companyData.companyId,
                    name: template.name,
                    content: template,
                    is_active: true
                }])
                .select()
                .single();

            if (error) throw error;

            // Invalidate cache to refresh the list
            queryClient.invalidateQueries({ queryKey: ['pdf-templates'] });

            toast({ 
                title: "Template importado!", 
                description: `O modelo "${template.name}" foi importado com sucesso.` 
            });

            // Select the newly imported template
            if (data?.id) {
                onSelect(data.id);
            }
        } catch (error: any) {
            toast({ 
                title: "Erro ao importar template", 
                description: error.message, 
                variant: "destructive" 
            });
        }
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

            <Button variant="ghost" size="icon" onClick={() => handleImportTemplate('default')} title="Importar Padrão A4">
                <Download className="h-4 w-4" />
            </Button>
            
            <Button variant="ghost" size="icon" onClick={() => handleImportTemplate('receipt')} title="Importar Modelo Recibo/Pedido">
                <FileText className="h-4 w-4" />
            </Button>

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
