import React from 'react';
import { Editor, EditorContent } from '@tiptap/react';
// import '../styles/text-editor.css'; // Global styles used instead

interface DiviTextEditorProps {
    editor: Editor | null;
}

import { DiviTextToolbar } from './DiviTextToolbar';

export const DiviTextEditor: React.FC<DiviTextEditorProps> = ({ editor }) => {
    if (!editor) return <div className="et_pb_text_inner">Loading editor...</div>;

    return (
        <div className="et_pb_text_inner" data-et-vb-editable-element="true" style={{ position: 'relative' }}>
            <DiviTextToolbar editor={editor} />
            <EditorContent editor={editor} className="et-fb-text-editor" />
        </div>
    );
};
