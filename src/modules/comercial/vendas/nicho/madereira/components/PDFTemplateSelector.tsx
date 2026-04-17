
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { 
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { Copy, Download, FileText, LayoutTemplate, MoreVertical, Pencil, Plus } from "lucide-react";
import { usePDFTemplates } from "../hooks/usePDFTemplates";
import { useNavigate } from "react-router-dom";
import { getDefaultWoodTemplate, getPedidoTemplate, getDefaultMoveisTemplate } from "../utils/DefaultTemplates";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";
import { useQueryClient } from "@tanstack/react-query";

interface PDFTemplateSelectorProps {
    onSelect: (templateId: string) => void;
    selectedId?: string;
}

export function PDFTemplateSelector({ onSelect, selectedId }: PDFTemplateSelectorProps) {
    const { templates, isLoading } = usePDFTemplates();
    const { data: companyData } = useCompanyScope();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const handleEdit = () => {
        if (selectedId && selectedId !== 'default') {
            // Open in new tab to prevent losing form data in the parent component
            window.open(`/comercial/pdf-designer/${selectedId}`, '_blank');
        } else if (selectedId === 'default') {
            handleCustomizeDefault();
        }
    };


    const handleCustomizeDefault = async () => {
        if (!companyData?.companyId) {
             toast({ title: "Erro", description: "Empresa não identificada.", variant: "destructive" });
             return;
        }

        try {
            const template = getDefaultWoodTemplate();
            const { data, error } = await supabase
                .from('mod_comercial_pdf_templates')
                .insert([{
                    hub_company_id: companyData.companyId,
                    name: `Personalizado - ${template.name}`,
                    content: template,
                    is_active: true
                }])
                .select()
                .single();

            if (error) throw error;

            queryClient.invalidateQueries({ queryKey: ['pdf-templates'] });
            
            toast({ title: "Template criado!", description: "Redirecionando para edição..." });

            if (data?.id) {
                onSelect(data.id); // Select the new template
                // Open in new tab
                window.open(`/comercial/pdf-designer/${data.id}`, '_blank');
            }

        } catch (error) {
             toast({ title: "Erro", description: (error as Error).message, variant: "destructive" });
        }
    };

    const handleNew = () => {
        window.open(`/comercial/pdf-designer/new`, '_blank');
    };

    const handleImportTemplate = async (type: 'default' | 'receipt' | 'moveis') => {
        if (!companyData?.companyId) {
            toast({ title: "Erro", description: "Empresa não identificada.", variant: "destructive" });
            return;
        }

        try {
            const template =
                type === 'receipt' ? getPedidoTemplate()
                : type === 'moveis' ? getDefaultMoveisTemplate()
                : getDefaultWoodTemplate();
            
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
        } catch (error) {
            toast({ 
                title: "Erro ao importar template", 
                description: (error as Error).message, 
                variant: "destructive" 
            });
        }
    };


    const isDefault = selectedId === 'default' || !selectedId;

    return (
        <div className="flex items-center gap-2">
            <Select value={selectedId} onValueChange={onSelect} disabled={isLoading}>
                <SelectTrigger className="w-[240px]">
                    <SelectValue placeholder="Template do PDF" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="default">
                        <span className="flex items-center gap-2">
                            <LayoutTemplate className="h-3 w-3 text-muted-foreground" />
                            Padrão do Sistema
                        </span>
                    </SelectItem>
                    {templates.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Primary Action Button */}
            <Button 
                variant={isDefault ? "outline" : "secondary"}
                size="sm" 
                onClick={handleEdit} 
                className="gap-2 transition-all min-w-[140px]"
            >
                {isDefault ? (
                    <>
                        <Copy className="h-3.5 w-3.5" />
                        Personalizar Padrão
                    </>
                ) : (
                    <>
                        <Pencil className="h-3.5 w-3.5" />
                        Editar Template
                    </>
                )}
            </Button>

            {/* More Actions Dropdown */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Ações</DropdownMenuLabel>
                    <DropdownMenuItem onClick={handleNew} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Criar Novo em Branco
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleImportTemplate('moveis')} className="gap-2">
                        <Download className="h-4 w-4" />
                        Importar Padrão Móveis (Bordô)
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleImportTemplate('default')} className="gap-2">
                        <Download className="h-4 w-4" />
                        Importar Padrão Madeiras (Verde)
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleImportTemplate('receipt')} className="gap-2">
                        <FileText className="h-4 w-4" />
                        Modelo Pedido
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );

}
