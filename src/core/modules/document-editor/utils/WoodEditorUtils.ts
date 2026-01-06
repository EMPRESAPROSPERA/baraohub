import { Editor } from '@tiptap/react';

export const WoodEditorUtils = {
    insertSection: (editor: Editor, pos?: number) => {
        const insertionPos = pos ?? editor.state.selection.from;
        editor.chain().focus().insertContentAt(insertionPos, `
            <wood-section>
                <wood-multi-column-row>
                    <wood-column><p>Nova Seção...</p></wood-column>
                </wood-multi-column-row>
            </wood-section>
        `).run();
    },

    insertRow: (editor: Editor, cols: string[] = ['1fr', '1fr'], pos?: number) => {
        const insertionPos = pos ?? editor.state.selection.from;
         // Generate columns HTML
         const columnsHTML = cols.map(() => `<wood-column><p></p></wood-column>`).join('');
         
        editor.chain().focus().insertContentAt(insertionPos, `
            <wood-multi-column-row columns="${JSON.stringify(cols).replace(/"/g, "'")}">
                ${columnsHTML}
            </wood-multi-column-row>
        `).run();
    },

    insertModule: (editor: Editor, type: string, pos?: number) => {
        const insertionPos = pos ?? editor.state.selection.from;
        let content = '';

        switch (type) {
            case 'wood-company-logo':
                content = '<wood-company-logo></wood-company-logo>';
                break;
            case 'wood-company-details':
                content = '<wood-company-details></wood-company-details>';
                break;
            case 'wood-customer-info':
                content = '<wood-customer-info></wood-customer-info>';
                break;
            case 'wood-table': // Sidebar ID
            case 'wood-items-table': // Internal node name
                content = '<wood-items-table></wood-items-table>';
                break;
            case 'wood-order-info':
                content = '<wood-order-info></wood-order-info>';
                break;
            case 'wood-order-number':
                content = '<wood-order-number></wood-order-number>';
                break;
            case 'wood-order-date':
                content = '<wood-order-date></wood-order-date>';
                break;
            case 'wood-delivery-forecast':
                content = '<wood-delivery-forecast></wood-delivery-forecast>';
                break;
            case 'wood-salesperson':
                content = '<wood-salesperson></wood-salesperson>';
                break;
            case 'wood-page-break':
                content = '<wood-page-break></wood-page-break>';
                break;
            case 'text-block':
            case 'paragraph':
                content = '<p>Novo bloco de texto...</p>';
                break;
            default:
                // If it's pure HTML (from picker), use it directly
                if (type.startsWith('<')) {
                    content = type;
                } else {
                    console.warn('Unknown module type:', type);
                    return;
                }
        }

        editor.chain().focus().insertContentAt(insertionPos, content).run();
    }
};
