import React, { useEffect, useState } from 'react';
import { Editor } from '@tiptap/react';
import { cn } from '@/core/ui/utils';

interface DiviTextToolbarProps {
    editor: Editor | null;
}

export const DiviTextToolbar: React.FC<DiviTextToolbarProps> = ({ editor }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (!editor) return;

        const handleSelectionUpdate = () => {
            const { selection } = editor.state;
            setIsVisible(!selection.empty);
        };

        editor.on('selectionUpdate', handleSelectionUpdate);
        editor.on('blur', () => setIsVisible(false));

        return () => {
            editor.off('selectionUpdate', handleSelectionUpdate);
        };
    }, [editor]);

    if (!editor || !isVisible) return null;

    return (
        <div 
            className="et-vb-module-options et-vb-richtext-editor-toolbar" 
            style={{ 
                display: 'flex', 
                gap: '2px', 
                background: '#222', 
                borderRadius: '3px', 
                padding: '4px',
                position: 'absolute',
                top: '-45px', // Position above the text
                left: '0',
                zIndex: 100,
                boxShadow: '0 5px 15px rgba(0,0,0,0.2)'
            }}
        >
            {/* Bold */}
            <button
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={cn(
                    "et-vb-richtext-editor-toolbar-button",
                    editor.isActive('bold') ? 'is-active' : ''
                )}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
            >
                <svg className="et-vb-icon" width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4h-8zm0 10h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4h-8z"/>
                </svg>
            </button>

            {/* Italic */}
            <button
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={cn(
                    "et-vb-richtext-editor-toolbar-button",
                    editor.isActive('italic') ? 'is-active' : ''
                )}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
            >
                <svg className="et-vb-icon" width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M10 4h4l-4 16h-4z" transform="skewX(-15) translate(4)"/>
                </svg>
            </button>
            
            {/* Underline */}
            <button
                onClick={() => editor.chain().focus().toggleStrike().run()}
                className={cn(
                    "et-vb-richtext-editor-toolbar-button",
                    editor.isActive('strike') ? 'is-active' : ''
                )}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
            >
               <svg className="et-vb-icon" width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M5 12h14v2H5z" />
                </svg>
            </button>
        </div>
    );
};
