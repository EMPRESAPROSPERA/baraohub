import React, { useEffect, useRef, useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { DiviElementBase as DiviElement } from '../../../data-store/types/divi-types';
import { generateModuleStyles, getDefaultStyles } from '../../../support/src/style-generator';

interface TextRendererProps {
  element: DiviElement;
  parentId: string;
}

export const DiviTextRenderer: React.FC<TextRendererProps> = ({ element, parentId }) => {
  const updateElementContent = useDiviStore((state) => state.updateElementContent);
  const [isEditing, setIsEditing] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Combina estilos padrão + estilos do usuário
  const styles = {
    ...getDefaultStyles('et_pb_module'), // Margem padrão de módulo
    ...generateModuleStyles(element.attrs), // Cores, fontes, etc.
    cursor: isEditing ? 'text' : 'default',
    outline: isEditing ? '2px solid #2ea3f2' : 'none', // Feedback visual de edição
    minHeight: '20px', // Garante que dê para clicar mesmo vazio
  };

  // Sincroniza o conteúdo inicial
  useEffect(() => {
    if (contentRef.current && element.content) {
      // Se não estiver editando, atualiza o HTML para bater com a store
      if (!isEditing) {
        contentRef.current.innerHTML = element.content;
      }
    }
  }, [element.content, isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (contentRef.current) {
      const newContent = contentRef.current.innerHTML;
      
      // Só salva se mudou algo (Performance)
      if (newContent !== element.content) {
        updateElementContent(element.id, newContent);
      }
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    // Impede que o clique propague para o Drag & Drop e inicie um arrasto indesejado
    e.stopPropagation(); 
    setIsEditing(true);
  };

  return (
    <div
      id={element.id}
      style={styles}
      className={`et_pb_module et_pb_text ${element.attrs.module_class || ''}`}
      onClick={handleClick}
    >
      <div
        ref={contentRef}
        className="et_pb_text_inner"
        contentEditable={isEditing}
        onBlur={handleBlur}
        suppressContentEditableWarning={true}
        // O dangerouslySetInnerHTML é usado apenas na montagem inicial via useEffect
        // para evitar re-renderizações conflituosas enquanto digita.
      />
    </div>
  );
};
