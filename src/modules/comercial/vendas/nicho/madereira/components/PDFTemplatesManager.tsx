import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Pencil, Trash2, Plus, FileText, Eye } from "lucide-react";
import { usePDFTemplates, DBTemplate } from "../hooks/usePDFTemplates";
import { generatePDFFromTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";
import { useToast } from "@/core/ui/hooks/useToast";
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
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/core/ui/library/dialog";

export function PDFTemplatesManager() {
    const { templates, isLoading, deleteTemplate } = usePDFTemplates();
    const { toast } = useToast();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);
    const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [activeTemplate, setActiveTemplate] = useState<DBTemplate | null>(null);

    const handleEdit = (templateId: string) => {
        window.open(`/comercial/pdf-designer/${templateId}`, '_blank');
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

    const handleNew = () => {
        window.open(`/comercial/pdf-designer/new`, '_blank');
    };

    const handlePreview = async (template: DBTemplate) => {
        const mockData = {
            customer: {
                name: "Cliente Demonstração",
                phone: "(11) 98888-7777",
                email: "contato@exemplo.com",
                address: "Rua das Madeiras, 123",
                city: "São Paulo",
                state: "SP"
            },
            quote: {
                number: "2025-0001",
                date: new Date().toLocaleDateString('pt-BR'),
                total: "R$ 2.500,00",
                observations: "Este é um orçamento de exemplo para visualização do template."
            },
            items: [
                { product_name: "Tábua de Pinus 3m", quantity: "10", price: "R$ 50,00", total_price: "R$ 500,00" },
                { product_name: "Viga de Cambará 4m", quantity: "5", price: "R$ 200,00", total_price: "R$ 1.000,00" },
                { product_name: "Ripa de Angelim 2m", quantity: "50", price: "R$ 20,00", total_price: "R$ 1.000,00" }
            ]
        };

        try {
            const pdfBytes = await generatePDFFromTemplate(template.content, mockData);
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
