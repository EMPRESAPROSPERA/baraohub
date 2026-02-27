import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditorContent, useEditor } from '@tiptap/react';
import { NodeSelection } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';
import Dropcursor from '@tiptap/extension-dropcursor';
import {
    Box, ChevronDown, Columns, Download, FileText, GripHorizontal, History,
    Layers, Layout, Maximize2, Minimize2, Monitor, MoreHorizontal, Move, Plus, Printer,
    Redo, RotateCcw, Save, SaveAll, Settings, Sidebar, Smartphone, StickyNote,
    Tablet, Trash2, Undo, X, ZoomIn, ZoomOut
} from 'lucide-react';
import { DiviIcon } from './components/icons/DiviIcon';
// import jsPDF from 'jspdf';
// import html2canvas from 'html2canvas';

// import '@/core/modules/visual-builder/divi/includes/builder-5/visual-builder/packages/assets/src/css/divi-fidelity.css';
// import '@/core/modules/visual-builder/divi/build/divi-toolbar-replica.css'; // REMOVED: Merged into fidelity or deleted
// import '@/core/modules/visual-builder/divi/includes/builder-5/visual-builder/packages/ui-library/src/styles/index.css';

// Extensions
// import { DiviButton } from '@/core/modules/visual-builder/divi/includes/builder-5/visual-builder/packages/ui-library/src/button';
// import { DiviButtonGroup } from '@/core/modules/visual-builder/divi/includes/builder-5/visual-builder/packages/ui-library/src/button-group';
// import { DiviPreloader } from '@/core/modules/visual-builder/divi/includes/builder-5/visual-builder/packages/ui-library/src/preloader';
import { Button } from "@/core/ui/library/button";

// V2 Import
// import { DiviBuilderRoot } from '@/core/modules/visual-builder/divi';
import { useToast } from "@/core/ui/library/use-toast";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { cn } from "@/core/ui/utils";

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
import { type DBTemplate, type SmartTemplateContent, usePDFTemplates } from '@/modules/comercial/vendas/nicho/madereira/hooks/usePDFTemplates';

export const SmartDocumentEditor = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { templates, saveTemplate, isLoading: templatesLoading } = usePDFTemplates();
    
    // Divi-like State
    const [viewMode, setViewMode] = useState<'desktop' | 'tablet' | 'phone' | 'wireframe'>('desktop');
    const [isMenuOpen, setIsMenuOpen] = useState(true); // Bottom menu default open
    const [zoomLevel, setZoomLevel] = useState(100);

    const [previewMode, setPreviewMode] = useState(false);
    const [saveDialogOpen, setSaveDialogOpen] = useState(false);
    const [templateName, setTemplateName] = useState("");
    const [currentTemplate, setCurrentTemplate] = useState<DBTemplate | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(!!id);
    const [showHelpers, setShowHelpers] = useState(true);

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
    content: ``, // Initial Empty Content
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none min-h-[1056px] print:p-0 print:shadow-none print:border-none mx-auto text-slate-900',
      },
    },
  });

  const [activePropertyPanel, setActivePropertyPanel] = useState<'none' | 'wood-doc' | 'wood-logo' | 'wood-details' | 'wood-customer-info' | 'wood-table' | 'wood-order-info' | 'wood-section' | 'wood-row' | 'wood-column' | 'wood-module' | 'wood-layers'>('none');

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
                setTimeout(() => {
                    editor.commands.setContent(content as unknown);
                    setIsInitialLoading(false);
                }, 0);
            }
        }
    } else if (!id) {
        setIsInitialLoading(false);
        // Set default initial content if new
         if (editor && editor.isEmpty) {
             editor.commands.setContent(`
              <wood-section>
                <wood-multi-column-row columns="['100%']">
                    <wood-column>
                        <wood-company-logo></wood-company-logo>
                    </wood-column>
                </wood-multi-column-row>
              </wood-section>
             `);
         }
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
        
        const content: SmartTemplateContent = {
            type: 'doc',
            content: json.content || [],
            attrs: docAttrs // Capture attributes directly from efficient state
        };

        const result = await saveTemplate.mutateAsync({
            id: currentTemplate?.id || undefined,
            name: templateName,
            description: `Documento criado via Smart Editor em ${new Date().toLocaleDateString()}`,
            content: content as unknown,
            type: 'smart',
            is_active: true
        });

        toast({
            title: "Template salvo com sucesso!",
            description: `O template "${templateName}" está pronto para uso.`,
        });

        if (!currentTemplate) {
            setCurrentTemplate(result as unknown);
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

    const handleUpdate = ({ transaction }: { transaction: unknown }) => {
        // Force re-render on every transaction to ensure docStyle is updated
        setUpdateCount(curr => curr + 1);

        // CRITICAL FIX: Ignore attribute updates (like margin changes) to prevent panel jumping.
        if (transaction && (!transaction.selectionSet || transaction.getMeta('layoutUpdate'))) {
             return;
        }

        // Logic: On click, detect Type and open Panel
        // We only change panel if selection changed or explicitly requested
        const { selection } = editor.state;
        const isNodeSelection = selection instanceof NodeSelection;
        const selectedNodeName = isNodeSelection ? selection.node.type.name : null;

        if (selectedNodeName) {
            if (activePropertyPanel !== 'none' && !transaction.docChanged) {
                // If a panel is already open and we just clicked the SAME node, do nothing
                return;
            }

            if (selectedNodeName === 'woodSection') {
                setActivePropertyPanel('wood-section');
                return;
            }
            if (selectedNodeName === 'woodMultiColumnRow') {
                setActivePropertyPanel('wood-row');
                return;
            }
            if (selectedNodeName === 'woodColumn') {
                setActivePropertyPanel('wood-column');
                return;
            }
        }

        // Check for specific nodes active (for Text/Company Details etc)
        if (editor.isActive('woodCompanyLogo')) {
            setActivePropertyPanel('wood-logo');
        } else if (editor.isActive('woodCompanyDetails')) {
            setActivePropertyPanel('wood-details');
        } else if (editor.isActive('woodCustomerInfo')) {
            setActivePropertyPanel('wood-customer-info');
        } else if (editor.isActive('woodOrderNumber') || editor.isActive('woodOrderDate')) {
            setActivePropertyPanel('wood-order-info');
        } else if (editor.isActive('woodItemsTable')) {
            setActivePropertyPanel('wood-table');
        } else if (editor.isActive('woodColumn')) {
            setActivePropertyPanel('wood-column');
        } else if (editor.isActive('woodMultiColumnRow')) {
             setActivePropertyPanel('wood-row');
        } else if (editor.isActive('woodSection')) {
             setActivePropertyPanel('wood-section');
        } else if (editor.isActive('woodText')) {
             setActivePropertyPanel('wood-module');
        } else {
             // If clicking generic page area (and not inside a known module), keep current or close?
             // Divi keeps panel open until explicitly closed usually.
             // For now, let's not auto-close unless deselecting everything.
             // setActivePropertyPanel('none');
        }
    };

    editor.on('transaction', handleUpdate);

    return () => {
        editor.off('transaction', handleUpdate);
    };
  }, [editor, activePropertyPanel]);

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

  const VIEW_WIDTHS = {
      desktop: '21cm',
      tablet: '768px',
      phone: '375px',
      wireframe: '100%'
  };

    // --- RENDER ---
    return (
        <>
            {/* 
               V2 DEEP REFACTOR - CLEAN SLATE 
               Mounting the new strict Divi Builder implementation.
               Legacy code is removed from render path for 100% fidelity focus.
            */}
            {/* <DiviBuilderRoot editor={editor} /> */}
            <div className="p-10 text-center border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 text-slate-500">
                Visual Builder is currently under construction and temporarily disabled.
            </div>
        </>
    );
};
