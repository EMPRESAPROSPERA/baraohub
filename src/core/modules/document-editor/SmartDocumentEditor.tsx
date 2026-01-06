import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Dropcursor from '@tiptap/extension-dropcursor';
import { 
    Bold, Italic, Strikethrough, Save, Printer, 
    Eye, ArrowLeft, FileText, Settings, Settings2, MousePointer,
    Tag, Download, Loader2, SaveAll
} from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { useToast } from "@/core/ui/library/use-toast";
import { 
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription 
} from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";

// Theme Switcher
import { ModeToggle } from "@/core/ui/library/ModeToggle";

// Custom Nodes imports 
import { WoodCompanyLogoExtension } from './extensions/WoodCompanyLogoExtension';
import { WoodCompanyDetailsExtension } from './extensions/WoodCompanyDetailsExtension';
import { WoodCustomerInfoExtension } from './extensions/WoodCustomerInfoExtension';
import { WoodItemsTableExtension } from './extensions/WoodItemsTableExtension';
import { WoodDocumentExtension } from './extensions/WoodDocumentExtension';
import { WoodSectionExtension } from './extensions/WoodSectionExtension';
import { WoodMultiColumnRowExtension } from './extensions/WoodMultiColumnRowExtension';
import { WoodColumnExtension } from './extensions/WoodColumnExtension';
import { WoodPageBreakExtension } from './extensions/WoodPageBreakExtension';
import { WoodTextExtension } from './extensions/WoodTextExtension';
import { WoodOrderNumberExtension } from './extensions/WoodOrderNumberExtension';
import { WoodOrderDateExtension } from './extensions/WoodOrderDateExtension';
import { WoodDeliveryForecastExtension } from './extensions/WoodDeliveryForecastExtension';
import { WoodSalespersonExtension } from './extensions/WoodSalespersonExtension';

// Components
import { WoodEditorSidebar } from './components/layout/WoodEditorSidebar';
import { WoodPropertiesPanel } from './components/layout/WoodPropertiesPanel';
import { WoodEditorUtils } from './utils/WoodEditorUtils';
import { usePDFTemplates, type SmartTemplateContent, type DBTemplate } from '@/modules/comercial/vendas/nicho/madereira/hooks/usePDFTemplates';

export const SmartDocumentEditor = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { templates, saveTemplate, isLoading: templatesLoading } = usePDFTemplates();
    
    const [previewMode, setPreviewMode] = useState(false);
    const [saveDialogOpen, setSaveDialogOpen] = useState(false);
    const [templateName, setTemplateName] = useState("");
    const [currentTemplate, setCurrentTemplate] = useState<DBTemplate | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(!!id);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        document: false, // Disable default document since we're providing WoodDocumentExtension
        dropcursor: false, // Disable default Dropcursor to use our custom configuration below
      }),
      WoodDocumentExtension,
      WoodSectionExtension,
      WoodMultiColumnRowExtension,
      WoodColumnExtension,
      WoodCompanyLogoExtension,
      WoodCompanyDetailsExtension,
      WoodCustomerInfoExtension,
      WoodItemsTableExtension,
      WoodPageBreakExtension,
      WoodTextExtension,
      WoodOrderNumberExtension,
      WoodOrderDateExtension,
      WoodDeliveryForecastExtension,
      WoodSalespersonExtension,
      Dropcursor.configure({
        color: '#059669', // Emerald-600
        width: 4,
        class: 'wood-drop-preview'
      })
    ],
    content: `
      <wood-section>
        <wood-multi-column-row columns="['100%']">
            <wood-column>
                <wood-company-logo></wood-company-logo>
            </wood-column>
        </wood-multi-column-row>
        <wood-multi-column-row columns="['70%', '30%']">
            <wood-column>
                <wood-company-details></wood-company-details>
            </wood-column>
            <wood-column>
                <wood-order-number></wood-order-number>
                <wood-order-date></wood-order-date>
            </wood-column>
        </wood-multi-column-row>
      </wood-section>
      
      <wood-section>
         <wood-multi-column-row columns="['100%']">
            <wood-column>
                <wood-customer-info></wood-customer-info>
            </wood-column>
        </wood-multi-column-row>
         <wood-multi-column-row columns="['100%']">
            <wood-column>
                 <wood-items-table></wood-items-table>
            </wood-column>
        </wood-multi-column-row>
      </wood-section>
    `,
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none min-h-[1056px] print:p-0 print:shadow-none print:border-none mx-auto text-slate-900',
      },
    },
  });

  const [activePropertyPanel, setActivePropertyPanel] = useState<'none' | 'wood-doc' | 'wood-logo' | 'wood-details' | 'wood-customer-info' | 'wood-table' | 'wood-order-info' | 'wood-section' | 'wood-row'>('none');

  // Load template from DB if ID is present
  useEffect(() => {
    if (id && templates.length > 0 && !currentTemplate) {
        const found = templates.find(t => t.id === id);
        if (found) {
            setCurrentTemplate(found);
            setTemplateName(found.name);
            if (editor && found.content) {
                const content = found.content as SmartTemplateContent;
                // If it's a smart template, set the whole JSON structure including doc attrs
                editor.commands.setContent(content as any);
                setIsInitialLoading(false);
            }
        }
    } else if (!id) {
        setIsInitialLoading(false);
    }
  }, [id, templates, editor]);

  const handleSave = async () => {
    if (!currentTemplate && !templateName) {
        setSaveDialogOpen(true);
        return;
    }
    
    setIsSaving(true);
    try {
        // Robust Save: Get content from JSON but attributes directly from state to ensure latest values
        const json = editor.getJSON();
        const docAttrs = editor.state.doc.attrs;
        
        console.log('Doc Attributes from State:', docAttrs);

        const content: SmartTemplateContent = {
            type: 'doc',
            content: json.content || [],
            attrs: docAttrs // Capture attributes directly from efficient state
        };
        console.log('Content payload to Save:', content);

        const result = await saveTemplate.mutateAsync({
            id: currentTemplate?.id || undefined,
            name: templateName,
            description: `Documento criado via Smart Editor em ${new Date().toLocaleDateString()}`,
            content: content as any,
            type: 'smart',
            is_active: true
        });

        toast({
            title: "Template salvo com sucesso!",
            description: `O template "${templateName}" está pronto para uso.`,
        });

        if (!currentTemplate) {
            setCurrentTemplate(result as any);
            navigate(`/comercial/document-editor/${result.id}`, { replace: true });
        }
    } catch (error) {
        console.error('Error saving template:', error);
        toast({
            title: "Erro ao salvar",
            description: "Verifique o console para mais detalhes.",
            variant: "destructive"
        });
    } finally {
        setIsSaving(false);
        setSaveDialogOpen(false);
    }
  };

  const [updateCount, setUpdateCount] = useState(0);

  useEffect(() => {
    if (!editor) return;

    const handleUpdate = ({ transaction }: { transaction: any }) => {
        // Force re-render on every transaction to ensure docStyle is updated
        setUpdateCount(curr => curr + 1);

        // CRITICAL FIX: Ignore attribute updates (like margin changes) to prevent panel jumping.
        if (transaction && (!transaction.selectionSet || transaction.getMeta('layoutUpdate'))) {
             return;
        }

        if (editor.isActive('woodCompanyLogo')) {
            setActivePropertyPanel('wood-logo');
        } else if (editor.isActive('woodCompanyDetails')) {
            setActivePropertyPanel('wood-details');
        } else if (editor.isActive('woodCustomerInfo')) {
            setActivePropertyPanel('wood-customer-info');
        } else if (editor.isActive('woodOrderNumber')) {
            setActivePropertyPanel('wood-order-info'); // Reuse existing panel logic for now if applicable, or create new.
        } else if (editor.isActive('woodOrderDate')) {
             setActivePropertyPanel('wood-order-info');
        } else if (editor.isActive('woodMultiColumnRow')) {
             setActivePropertyPanel('wood-row');
        } else if (editor.isActive('woodSection')) {
             setActivePropertyPanel('wood-section');
        } else if (editor.isActive('woodItemsTable')) {
             setActivePropertyPanel('wood-table');
        } else {
             setActivePropertyPanel(current => current === 'wood-doc' ? 'wood-doc' : 'none');
        }
    };

    editor.on('transaction', handleUpdate);

    return () => {
        editor.off('transaction', handleUpdate);
    };
  }, [editor]);

  if (!editor) return null;

  const handleDragOver = (e: React.DragEvent) => {
    const isSidebarDrag = e.dataTransfer.types.includes('componenttype');
    const isInternalDrag = editor.view.dragging;

    // We must preventDefault to allow dropping and to let Tiptap handle its reordering
    if (isSidebarDrag || isInternalDrag) {
         e.preventDefault();
         if (isSidebarDrag) {
            e.dataTransfer.dropEffect = 'copy';
         } else {
            e.dataTransfer.dropEffect = 'move';
         }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    const type = e.dataTransfer.getData('componentType');
    
    if (!type) return;

    // Only prevent default if we seek to handle this drop
    e.preventDefault();

    const view = editor.view;
    const coords = { left: e.clientX, top: e.clientY };
    const pos = view.posAtCoords(coords);

    let insertionPos = editor.state.selection.from;
    if (pos) {
        insertionPos = pos.pos;
    }
    
    if (type === 'wood-section') {
       WoodEditorUtils.insertSection(editor, insertionPos);
    } else if (type === 'wood-multi-column-row') {
       WoodEditorUtils.insertRow(editor, ['1fr', '1fr'], insertionPos);
    } else {
       WoodEditorUtils.insertModule(editor, type, insertionPos);
    }
  };

  const docLayout = editor.state.doc.attrs.layout || {
      paddingTop: 40, paddingBottom: 40, paddingLeft: 40, paddingRight: 40, backgroundColor: '#FFFFFF'
  };
  
  const docStyle = {
      paddingTop: `${docLayout.paddingTop}px`,
      paddingBottom: `${docLayout.paddingBottom}px`,
      paddingLeft: `${docLayout.paddingLeft}px`,
      paddingRight: `${docLayout.paddingRight}px`,
      backgroundColor: docLayout.backgroundColor,
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Header */}
      <div className="h-14 bg-card border-b border-border flex items-center justify-between px-4 shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="hover:bg-muted">
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </Button>
          <div className="flex flex-col">
            <h1 className="text-sm font-bold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                {currentTemplate ? `Editando: ${currentTemplate.name}` : 'Novo Modelo (Visual)'}
            </h1>
            {currentTemplate && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Tag className="w-2.5 h-2.5" /> ID: {currentTemplate.id.slice(0, 8)}...
                </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-md border border-border">
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'bg-background shadow-sm text-primary ring-1 ring-border' : 'text-muted-foreground hover:bg-background'}>
                <Bold className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'bg-background shadow-sm text-primary ring-1 ring-border' : 'text-muted-foreground hover:bg-background'}>
                <Italic className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleStrike().run()} className={editor.isActive('strike') ? 'bg-background shadow-sm text-primary ring-1 ring-border' : 'text-muted-foreground hover:bg-background'}>
                <Strikethrough className="w-4 h-4" />
            </Button>
        </div>

        <div className="flex items-center gap-2">
            <ModeToggle />
             <Button variant={activePropertyPanel === 'wood-doc' ? 'secondary' : 'outline'} size="sm" className="gap-2 h-8 border-border hover:bg-accent hover:text-accent-foreground" onClick={() => setActivePropertyPanel('wood-doc')}>
                <Settings className="w-3.5 h-3.5" />
                Configurar Página
            </Button>
            <Button 
                variant={previewMode ? 'secondary' : 'default'} 
                size="sm" 
                className="gap-2 h-8 border-border hover:bg-accent hover:text-accent-foreground" 
                onClick={() => setPreviewMode(!previewMode)}
            >
                {previewMode ? <Settings2 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {previewMode ? 'Voltar ao Editor' : 'Visualizar PDF'}
            </Button>
            <Button variant="outline" size="sm" className="gap-2 h-8 border-border hover:bg-accent hover:text-accent-foreground">
                <Printer className="w-3.5 h-3.5" />
                Imprimir
            </Button>
            <Button 
                size="sm" 
                onClick={handleSave} 
                disabled={isSaving}
                className="gap-2 bg-primary hover:bg-primary/90 h-8 shadow-sm transition-all"
            >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {currentTemplate ? 'Salvar Alterações' : 'Salvar Template'}
            </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
          {isInitialLoading && (
            <div className="absolute inset-0 z-[100] bg-background/80 flex items-center justify-center backdrop-blur-sm">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-10 h-10 text-primary animate-spin" />
                    <p className="text-sm font-medium text-muted-foreground">Carregando template...</p>
                </div>
            </div>
          )}
          
          <WoodEditorSidebar editor={editor} />

          <div 
            className={`flex-1 overflow-auto p-12 bg-background/50 relative flex flex-col items-center ${previewMode ? 'wood-preview-active' : ''}`} 
            onDragOver={handleDragOver} 
            onDrop={handleDrop}
            onClick={() => setActivePropertyPanel('none')} // Click outer area to deselect
          >
              <div 
                className={`w-[21cm] h-fit shadow-2xl origin-top transition-all duration-300 theme-light not-prose border-2 wood-document-pages-container cursor-pointer
                    ${activePropertyPanel === 'wood-doc' ? 'border-purple-500 ring-4 ring-purple-500/20 z-50' : 'border-border/20 hover:border-purple-300/50'}
                `}
                style={docStyle}
                onClick={(e) => {
                    e.stopPropagation();
                }}
              >
                   <EditorContent editor={editor} className="tiptap-editor-container" />
              </div>
               {editor.isEmpty && (
                   <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                       <div className="flex flex-col items-center gap-4">
                           <MousePointer className="w-12 h-12 text-slate-400 animate-pulse" />
                           <p className="text-xl font-medium text-slate-500">Comece adicionando uma Seção</p>
                       </div>
                   </div>
               )}
          </div>

          <WoodPropertiesPanel editor={editor} activePanel={activePropertyPanel} />
          
      </div>

      {/* Save Template Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
          <DialogContent className="sm:max-w-md">
              <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                      <SaveAll className="w-5 h-5 text-primary" />
                      Salvar Novo Template
                  </DialogTitle>
                  <DialogDescription>
                      Dê um nome ao seu template para que você possa selecioná-lo na criação de orçamentos.
                  </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="name" className="text-right">
                          Nome
                      </Label>
                      <Input
                          id="name"
                          placeholder="Ex: Orçamento Madeira Premium"
                          className="col-span-3"
                          value={templateName}
                          onChange={(e) => setTemplateName(e.target.value)}
                      />
                  </div>
              </div>
              <DialogFooter>
                  <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
                      Cancelar
                  </Button>
                  <Button 
                    onClick={handleSave} 
                    disabled={!templateName || isSaving}
                    className="gap-2"
                  >
                      {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                      Salvar Template
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
};
