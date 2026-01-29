import React from 'react';
import '../../../build/divi-fidelity.css';
// Imports removed as they are no longer used directly (rendered via Tiptap NodeViews)
import { Editor } from '@tiptap/react';

interface DiviCanvasProps {
    zoomLevel?: number;
    viewMode?: 'desktop' | 'tablet' | 'phone';
    editor?: Editor | null;
}

import { EditorContent } from '@tiptap/react';

export const DiviCanvas: React.FC<DiviCanvasProps> = ({ 
    zoomLevel = 100, 
    viewMode = 'desktop',
    editor
}) => {
    
    // Scale Transform Style
    const scaleStyle = {
        transform: `scale(${zoomLevel / 100})`,
        transformOrigin: 'top center',
        height: '100%' // Ensure height fills container
    };

    if (!editor) {
        return <div className="flex items-center justify-center h-full">Loading Editor...</div>;
    }

    return (
        <div id="et-fb-preview-frame">
            <div className="et-fb-canvas-content" style={scaleStyle}>
                <EditorContent editor={editor} className="et-fb-editor-root h-full" />
            </div>
        </div>
    );
};
