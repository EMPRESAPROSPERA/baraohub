import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { DBTemplate, usePDFTemplates } from "../hooks/usePDFTemplates";
import { useDefaultTemplates } from "../hooks/useDefaultTemplates";
import { Eye, FileText, Pencil, Plus, Trash2, Check, Star, Settings2 } from "lucide-react";
import { 
    DropdownMenu, 
    DropdownMenuContent, 
    DropdownMenuItem, 
    DropdownMenuTrigger,
    DropdownMenuLabel,
    DropdownMenuSeparator
} from "@/core/ui/library/dropdown-menu";
import { type PDFTemplate, generatePDFFromTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";
import { useToast } from "@/core/ui/hooks/useToast";
import { pdf } from '@react-pdf/renderer';
import { SmartPDFDocument } from "@/core/modules/document-editor/pdf-generator/SmartPDFRenderer";
import type { SmartTemplateContent } from "../hooks/usePDFTemplates";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/core/ui/library/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/core/ui/library/dialog";

import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';

export function PDFTemplatesManager() {
    const { templates, isLoading: templatesLoading, deleteTemplate } = usePDFTemplates();
    const { defaultTemplates, updateDefault, isLoading: defaultsLoading } = useDefaultTemplates();
    const isLoading = templatesLoading || defaultsLoading;
    const { toast } = useToast();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);
    const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [activeTemplate, setActiveTemplate] = useState<DBTemplate | null>(null);

    const handleEdit = (templateId: string) => {
        const tmpl = templates.find(t => t.id === templateId);
        if (tmpl?.type === 'smart') {
            window.open(`/comercial/document-editor/${templateId}`, '_blank');
        } else {
            window.open(`/comercial/pdf-designer/${templateId}`, '_blank');
        }
    };

    const handleDelete = (templateId: string) => {
        setTemplateToDelete(templateId);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (!templateToDelete) return;

        try {
            await deleteTemplate.mutateAsync(templateToDelete);
            toast({
                title: "Template excluído",
                description: "O template foi removido com sucesso.",
            });
        } catch (error) {
            toast({
                title: "Erro ao excluir",
                description: (error as Error).message,
                variant: "destructive",
            });
        } finally {
            setDeleteDialogOpen(false);
            setTemplateToDelete(null);
        }
    };

    const handleSetDefault = async (templateId: string, type: 'system' | 'quote' | 'order', isCurrentlyDefault: boolean) => {
        try {
            await updateDefault.mutateAsync({ 
                type, 
                templateId: isCurrentlyDefault ? null : templateId 
            });
            toast({
                title: isCurrentlyDefault ? "Padrão removido" : "Padrão definido",
                description: `O template foi ${isCurrentlyDefault ? 'removido como' : 'definido como'} padrão para ${type === 'system' ? 'o sistema' : type === 'quote' ? 'orçamentos' : 'pedidos'}.`,
            });
        } catch (error) {
            toast({
                title: "Erro ao atualizar padrão",
                description: (error as Error).message,
                variant: "destructive",
            });
        }
    };

    const handleNew = () => {
        // Default to Smart Editor for new templates
        window.open(`/comercial/document-editor`, '_blank'); 
    };
    const imageUrlToBase64 = async (url: string): Promise<string> => {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error('[PDFTemplatesManager] Error converting image to base64:', e);
            return url;
        }
    };

    const handlePreview = async (template: DBTemplate) => {
        console.log('[PDFTemplatesManager] handlePreview:', template);
        
        // Pre-convert logo to base64 to avoid react-pdf Buffer issues
        const logoBase64 = await imageUrlToBase64(baraoMadeirasLogo);

        // Mock data defined here to be shared
        const mockData = {
            customer: {
                name: "CONSTRUTORA ALTO NÍVEL LTDA",
                document: "12.345.678/0001-90",
                address: "Av. Industrial, 450 - Bairro Campestre, Santo André - SP"
            },
            quote: {
                number: "2026-0042",
                date: new Date().toLocaleDateString('pt-BR'),
                total: "R$ 3.850,00",
                observations: "Este orçamento é válido por 5 dias. Entrega prevista para logo após a confirmação do pagamento. Madeiras de primeira linha selecionadas para sua obra."
            },
            items: [
                { code: '0055', description: "CAIBRO 5 X 5 X 1.50 METRO CAMBARA ROSA B RUTA", qty: 20, unitPrice: 15.35, m3: 0.076 },
                { code: '0056', description: "VIGA 5 X 15 X 3.00 METRO GARAPEIRA APARELHADA", qty: 5, unitPrice: 85.00, m3: 0.112 },
                { code: '0054', description: "SARRAFO 2.5 X 10 X 2.00 METRO PINUS TRATADO", qty: 50, unitPrice: 12.50, m3: 0.250 },
                { code: '0102', description: "VERNIZ MARITIMO BRILHANTE 3.6L - SUVINIL", qty: 2, unitPrice: 145.00, m3: 0.000 }
            ],
            logo_url: logoBase64,
            paymentMethod: 'Transferência Bancária / PIX'
        };

        if (template.type === 'smart') {
             try {
                toast({ title: "Gerando PDF...", description: "Aguarde um momento." });
                const content = template.content as any;
                
                // Ensure we are passing the correct content to SmartPDFDocument
                // It expects { type: 'doc', content: [...] }
                const docContent = content.content ? content : { type: 'doc', content: [] };
                
                console.log('[PDFTemplatesManager] Generating Smart PDF with content:', docContent);

                const blob = await pdf(
                    <SmartPDFDocument 
                        content={docContent as SmartTemplateContent} 
                        data={mockData} 
                    />
                ).toBlob();
                const url = URL.createObjectURL(blob);
                
                setPreviewUrl(url);
                setActiveTemplate(template);
                setPreviewDialogOpen(true);
             } catch (e) {
                 console.error('[PDFTemplatesManager] Error generating Smart PDF:', e);
                 toast({ title: "Erro na geração", description: "Falha ao gerar o PDF.", variant: "destructive" });
             }
             return;
        }

        try {
            const pdfBytes = await generatePDFFromTemplate(template.content as PDFTemplate, mockData);
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setPreviewUrl(url);
            setActiveTemplate(template);
            setPreviewDialogOpen(true);
        } catch (error) {
            console.error('Erro ao gerar preview:', error);
            toast({
                title: "Erro ao visualizar",
                description: "Não foi possível gerar a visualização deste template.",
                variant: "destructive",
            });
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-muted-foreground">Carregando templates...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Templates de PDF
                    </CardTitle>
                    <Button onClick={handleNew} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Novo Template
                    </Button>
                </CardHeader>
                <CardContent>
                    {templates.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground mb-4">
                                Nenhum template personalizado criado ainda.
                            </p>
                            <Button onClick={handleNew} variant="outline" className="gap-2">
                                <Plus className="h-4 w-4" />
                                Criar Primeiro Template
                            </Button>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nome</TableHead>
                                    <TableHead>Criado em</TableHead>
                                    <TableHead>Configurações</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Ações</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {templates.map((template) => (
                                    <TableRow key={template.id}>
                                        <TableCell className="font-medium">{template.name}</TableCell>
                                        <TableCell>
                                            {new Date(template.created_at || '').toLocaleDateString('pt-BR')}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {defaultTemplates.system === template.id && (
                                                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px]">Sistema</Badge>
                                                )}
                                                {defaultTemplates.quote === template.id && (
                                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px]">Orçamento</Badge>
                                                )}
                                                {defaultTemplates.order === template.id && (
                                                    <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px]">Pedido</Badge>
                                                )}
                                                {!(defaultTemplates.system === template.id || defaultTemplates.quote === template.id || defaultTemplates.order === template.id) && (
                                                    <span className="text-muted-foreground text-[10px] italic">Personalizado</span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                                template.is_active 
                                                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                                                    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                                            }`}>
                                                {template.is_active ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex gap-2 justify-end">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" title="Configurar Padrões">
                                                            <Settings2 className="h-4 w-4 text-primary" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-56">
                                                        <DropdownMenuLabel>Definir como Padrão</DropdownMenuLabel>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={() => handleSetDefault(template.id, 'system', defaultTemplates.system === template.id)}>
                                                            <div className="flex items-center justify-between w-full">
                                                                <span>Sistema</span>
                                                                {defaultTemplates.system === template.id && <Check className="h-4 w-4 text-green-600" />}
                                                            </div>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleSetDefault(template.id, 'quote', defaultTemplates.quote === template.id)}>
                                                            <div className="flex items-center justify-between w-full">
                                                                <span>Orçamento</span>
                                                                {defaultTemplates.quote === template.id && <Check className="h-4 w-4 text-amber-600" />}
                                                            </div>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleSetDefault(template.id, 'order', defaultTemplates.order === template.id)}>
                                                            <div className="flex items-center justify-between w-full">
                                                                <span>Pedido</span>
                                                                {defaultTemplates.order === template.id && <Check className="h-4 w-4 text-indigo-600" />}
                                                            </div>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handlePreview(template)}
                                                    title="Visualizar Template (Preview)"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(template.id)}
                                                    title="Editar Template"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(template.id)}
                                                    title="Excluir Template"
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tem certeza que deseja excluir este template? Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Dialog open={previewDialogOpen} onOpenChange={(open) => {
                setPreviewDialogOpen(open);
                if (!open && previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                }
            }}>
                <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="p-4 border-b">
                        <DialogTitle>Visualização do Template</DialogTitle>
                    </DialogHeader>
                    <div className="flex-1 bg-muted relative">
                        {previewUrl && (
                            <iframe 
                                src={previewUrl} 
                                className="w-full h-full border-none"
                                title="PDF Preview"
                            />
                        )}
                    </div>
                    {activeTemplate && (
                        <DialogFooter className="p-4 border-t gap-2 flex-row justify-end">
                            <Button
                                variant="outline"
                                onClick={() => handleEdit(activeTemplate.id)}
                                className="gap-2"
                            >
                                <Pencil className="h-4 w-4" />
                                Editar
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={() => {
                                    handleDelete(activeTemplate.id);
                                    // Fecha o preview ao abrir o modal de exclusão
                                    setPreviewDialogOpen(false);
                                }}
                                className="gap-2"
                            >
                                <Trash2 className="h-4 w-4" />
                                Excluir
                            </Button>
                        </DialogFooter>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
