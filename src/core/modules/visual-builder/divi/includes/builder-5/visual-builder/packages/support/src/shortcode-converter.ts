/**
 * Shortcode Converter
 * 
 * Handles the serialization of the Divi Element Tree (JSON) into standard Divi Shortcodes.
 * This logic is pure TypeScript/JavaScript and is fully compatible with Node.js.
 */

import { DiviElementBase as DiviElement } from '../../data-store/types/divi-types';

/**
 * Transforma um Objeto DiviElement de volta para string Shortcode
 * Ex: { type: 'et_pb_section', attrs: { bg: 'red' } } -> [et_pb_section bg="red"]...[/et_pb_section]
 */
export const serializeElement = (
  elementId: string, 
  elementMap: Record<string, DiviElement>
): string => {
  const element = elementMap[elementId];
  if (!element) return '';

  // 1. Processa Atributos
  const attrsString = Object.entries(element.attrs)
    .filter(([_, value]) => value !== undefined && value !== '')
    .map(([key, value]) => {
        // Simple escape for quotes matches Divi's behavior
        const stringValue = String(value).replace(/"/g, '%22'); 
        return `${key}="${stringValue}"`;
    })
    .join(' ');

  // 2. Processa Filhos (Recursividade)
  let innerContent = '';
  
  // Se tiver filhos estruturais (Rows/Columns/Modules)
  if (element.children && element.children.length > 0) {
    innerContent = element.children
      .map(childId => serializeElement(childId, elementMap))
      .join('');
  } 
  // Se tiver conteúdo de texto direto (ex: Texto dentro de um módulo de Texto)
  else if (element.content) {
    innerContent = element.content;
  }

  // 3. Monta o Shortcode Final
  // Alguns shortcodes são self-closing se não tiverem conteúdo, mas no Divi a maioria fecha.
  return `[${element.type} ${attrsString}]${innerContent}[/${element.type}]`;
};

/**
 * Gera o payload final para salvar na biblioteca/nuvem
 */
export const generateLibraryPayload = (rootId: string, elementMap: Record<string, DiviElement>) => {
  // If rootid is a list (e.g. saving whole page), we might need to handle array. 
  // But standard Divi Library Save saves ONE item (Section, Row, Module) which acts as root.
  const shortcode = serializeElement(rootId, elementMap);
  
  return {
    context: "et_builder",
    data: {
      "1": shortcode
    },
    presets: {}, // Implementar extração futura
    global_colors: {},
    images: {}
  };
};

/**
 * Converts the entire document state into a full shortcode string.
 * Wrapper for compatibility if needed.
 */
export function generateShortcode(
    rootIds: string[], 
    allElements: Record<string, DiviElement>
): string {
    return rootIds
        .map(id => serializeElement(id, allElements))
        .join('\n');
}
/**
 * Regex para capturar tags de shortcode.
 * Captura: [tag attrs] ou [/tag] ou [tag /]
 */
const SHORTCODE_REGEX = /\[(\/?)(et_pb_\w+)([^\]]*?)(\/?)\]/g;

/**
 * Extrai atributos de uma string de shortcode
 * Ex: 'bg="red" version="1"' -> { bg: "red", version: "1" }
 */
const parseAttributes = (attrsString: string): Record<string, string> => {
  const attrs: Record<string, string> = {};
  // Regex para capturar chave="valor"
  const attrRegex = /(\w+)\s*=\s*"([^"]*)"/g;
  let match;
  
  while ((match = attrRegex.exec(attrsString)) !== null) {
    attrs[match[1]] = match[2];
  }
  
  return attrs;
};

/**
 * O Parser Principal
 * Transforma String Shortcode -> Mapa de Elementos (Store)
 */
export const parseShortcode = (shortcode: string): { rootId: string, elements: Record<string, DiviElement> } => {
  const elements: Record<string, DiviElement> = {};
  
  // Cria um root virtual para segurar tudo
  const rootId = 'root';
  elements[rootId] = {
    id: rootId,
    type: 'section', // Fallback type, normally root holds everything. But types expect specific strings.
    // Ideally root is a container. Let's assume 'section' or custom 'root' if allowed.
    // The previous code had `type: 'root'` but `ElementType` union might not allow it.
    // Let's use 'section' which is standard container or cast.
    // User code used 'root'. If existing logic supports it great.
    // If we use 'section', it might render recursively.
    // Let's coerce to any to bypass strict checks if 'root' is not in ElementType yet.
    type: 'root' as any, 
    attrs: {},
    parentId: null,
    children: []
  };

  // Stack para controlar aninhamento (quem é o pai atual)
  const stack: string[] = [rootId];
  
  let lastIndex = 0;
  let match;

  while ((match = SHORTCODE_REGEX.exec(shortcode)) !== null) {
    const [fullMatch, isClosing, tagName, attrsStr, isSelfClosing] = match;
    const startIndex = match.index;

    // 1. Captura conteúdo de texto entre tags (se houver)
    if (startIndex > lastIndex) {
      const textContent = shortcode.substring(lastIndex, startIndex).trim();
      const currentParentId = stack[stack.length - 1];
      
      // Se tiver texto e o pai for um módulo que aceita texto (ex: et_pb_text)
      if (textContent && currentParentId !== rootId) {
         // Verifica se o pai já tem conteúdo, senão cria
         const parent = elements[currentParentId];
         if (parent) {
             // Simplesmente anexa ao content do pai
             parent.content = (parent.content || '') + textContent;
         }
      }
    }

    // 2. Processa a Tag
    if (isClosing) {
      // Tag de fechamento [/et_pb_section]
      stack.pop();
    } else {
      // Tag de abertura [et_pb_section]
      const newId = `${tagName}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const parentId = stack[stack.length - 1];

      // Cria o elemento
      const newElement: DiviElement = {
        id: newId,
        type: tagName as any, // Cast to any to accept unknown tags temporarily
        parentId: parentId,
        attrs: parseAttributes(attrsStr),
        children: []
      };

      // Salva no mapa
      elements[newId] = newElement;

      // Adiciona ao pai
      if (elements[parentId]) {
        if (!elements[parentId].children) elements[parentId].children = [];
        elements[parentId].children?.push(newId);
      }

      // Se não for self-closing [module /], empilha para receber filhos
      if (!isSelfClosing && !fullMatch.endsWith('/]')) {
        stack.push(newId);
      }
    }

    lastIndex = SHORTCODE_REGEX.lastIndex;
  }

  return { rootId, elements };
};
