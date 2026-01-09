import { RightClickOption } from '../../../data-store/types/divi-types';
import { useDiviStore } from '../../../data-store/src/document-store';
import { persistenceStore } from '../../../data-store/src/persistence-store';

export const getContextMenuOptions = (
    elementId: string, 
    elementType: 'section' | 'row' | 'column' | 'module',
    elementTypeLabel: string
): RightClickOption[] => {
    const store = useDiviStore.getState();
    const canUndo = store.history.past.length > 0;
    const canRedo = store.history.future.length > 0;
    const clipboard = store.clipboard;
    const element = store.elements[elementId];

    const options: RightClickOption[] = [];

    // 1. Undo / Redo
    options.push({
        name: 'undo',
        label: 'Undo',
        shortcut: ['Ctrl', 'Z'],
        disabled: !canUndo,
        onClick: () => store.undo(),
    });

    options.push({
        name: 'redo',
        label: 'Redo',
        shortcut: ['Ctrl', 'Y'],
        disabled: !canRedo,
        onClick: () => store.redo(),
    });

    options.push({ type: 'separator', name: 'sep-1', label: '' });

    // 2. Duplicate
    options.push({
        name: 'duplicate',
        label: `Duplicate ${elementTypeLabel}`,
        shortcut: ['Ctrl', 'D'], // Approximation
        onClick: () => store.duplicateElement(elementId),
    });

    // 3. Delete
    options.push({
        name: 'delete',
        label: `Delete ${elementTypeLabel}`,
        shortcut: ['Del'],
        onClick: () => store.deleteElement(elementId),
    });

    // 4. Copy
    options.push({
        name: 'copy',
        label: `Copy ${elementTypeLabel}`,
        shortcut: ['Ctrl', 'C'],
        onClick: () => store.copyElement(elementId),
    });

    // 5. Paste (if valid)
    if (clipboard && canPaste(clipboard.type, elementType)) {
        options.push({
            name: 'paste',
            label: `Paste ${clipboard.type === 'section' ? 'Section' : clipboard.type === 'row' ? 'Row' : 'Module'}`,
            shortcut: ['Ctrl', 'V'],
            children: [
                {
                    name: 'paste-after',
                    label: 'Paste After',
                    onClick: () => store.pasteElement(element.parentId), // Sibling
                },
                // Add 'Paste Inside' if container
            ]
        });
        
        // Flatten paste for now if specific position logic is complex
        // Ideally we'd have Paste Above/Below/Inside as separate top-level or sub-menu
    }

    options.push({ type: 'separator', name: 'sep-2', label: '' });

    // 6. Save to Library
    options.push({
        name: 'save-to-library',
        label: 'Save To Library',
        icon: 'save',
        onClick: () => store.openModal('library'), // Placeholder
    });
    
    // 7. Lock / Disable Global (Placeholders)
    options.push({
        name: 'lock',
        label: 'Lock',
        icon: 'lock',
        onClick: () => console.log('Lock clicked'),
    });

    return options;
};

// Helper to determine paste validity
const canPaste = (clipboardType: string, targetType: string): boolean => {
    // Basic rules
    if (clipboardType === 'section') return true; // Can paste section anywhere really (at root)
    if (clipboardType === 'row' && targetType === 'section') return true;
    if (clipboardType === 'module' && (targetType === 'column' || targetType === 'row')) return true;
    // Allow pasting module on another module (sibling paste)
    if (clipboardType === 'module' && targetType === 'module') return true;
    
    return false;
};
