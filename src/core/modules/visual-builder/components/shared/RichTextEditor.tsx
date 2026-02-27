import React from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Underline } from '@tiptap/extension-underline';
import { TextAlign } from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, List, ListOrdered, Redo, Underline as UnderlineIcon, Undo } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, label }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
        attributes: {
            class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[200px] px-4 py-2 text-gray-700'
        }
    }
  });

  if (!editor) {
    return null;
  }

  const ToolbarButton = ({ onClick, isActive, icon: Icon, title }) => (
    <button
      onClick={onClick}
      className={`p-1.5 rounded hover:bg-gray-100 transition-colors ${isActive ? 'bg-gray-200 text-blue-600' : 'text-gray-600'}`}
      title={title}
      type="button"
    >
      <Icon size={16} />
    </button>
  );

  return (
    <div className="border border-gray-200 rounded-md overflow-hidden bg-white mb-4">
      {label && (
           <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
               {label}
           </div>
      )}
      
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 p-2 border-b border-gray-100 bg-white">
        <ToolbarButton 
            onClick={() => editor.chain().focus().toggleBold().run()} 
            isActive={editor.isActive('bold')} 
            icon={Bold} 
            title="Bold" 
        />
        <ToolbarButton 
            onClick={() => editor.chain().focus().toggleItalic().run()} 
            isActive={editor.isActive('italic')} 
            icon={Italic} 
            title="Italic" 
        />
        <ToolbarButton 
            onClick={() => editor.chain().focus().toggleUnderline().run()} 
            isActive={editor.isActive('underline')} 
            icon={UnderlineIcon} 
            title="Underline" 
        />
        
        <div className="w-px h-6 bg-gray-200 mx-1 self-center" />

        <ToolbarButton 
            onClick={() => editor.chain().focus().setTextAlign('left').run()} 
            isActive={editor.isActive({ textAlign: 'left' })} 
            icon={AlignLeft} 
            title="Align Left" 
        />
        <ToolbarButton 
            onClick={() => editor.chain().focus().setTextAlign('center').run()} 
            isActive={editor.isActive({ textAlign: 'center' })} 
            icon={AlignCenter} 
            title="Align Center" 
        />
        <ToolbarButton 
            onClick={() => editor.chain().focus().setTextAlign('right').run()} 
            isActive={editor.isActive({ textAlign: 'right' })} 
            icon={AlignRight} 
            title="Align Right" 
        />

        <div className="w-px h-6 bg-gray-200 mx-1 self-center" />

        <ToolbarButton 
            onClick={() => editor.chain().focus().toggleBulletList().run()} 
            isActive={editor.isActive('bulletList')} 
            icon={List} 
            title="Bullet List" 
        />
        <ToolbarButton 
            onClick={() => editor.chain().focus().toggleOrderedList().run()} 
            isActive={editor.isActive('orderedList')} 
            icon={ListOrdered} 
            title="Ordered List" 
        />

         <div className="w-px h-6 bg-gray-200 mx-1 self-center" />
         
         <ToolbarButton 
            onClick={() => editor.chain().focus().undo().run()} 
            isActive={false}
            icon={Undo} 
            title="Undo" 
        />
         <ToolbarButton 
            onClick={() => editor.chain().focus().redo().run()} 
            isActive={false}
            icon={Redo} 
            title="Redo" 
        />

      </div>

      {/* Editor Content */}
      <EditorContent editor={editor} className="min-h-[150px] max-h-[400px] overflow-y-auto" />
    </div>
  );
};
