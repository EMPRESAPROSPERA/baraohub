import { DiviElementAttrs } from '../../data-store/types/divi-types';
import { CSSProperties } from 'react';

/**
 * Utilitário para parsear o formato de espaçamento do Divi
 * Entrada: "10px|20px|10px|20px" (Top|Right|Bottom|Left)
 * Saída: "10px 20px 10px 20px"
 */
const parseSpacing = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  return value.split('|').join(' ');
};

/**
 * Utilitário para garantir que valores numéricos tenham unidade
 * Entrada: 50 -> "50px", "50%" -> "50%"
 */
const withUnit = (value: string | number | undefined, unit = 'px'): string | undefined => {
  if (value === undefined || value === '') return undefined;
  if (typeof value === 'string' && (value.includes('%') || value.includes('vh') || value.includes('vw') || value.includes('px'))) {
    return value;
  }
  return `${value}${unit}`;
};

/**
 * O Motor de Tradução Principal
 * Mapeia as chaves do Divi (snake_case) para React CSS (camelCase)
 */
export const generateModuleStyles = (attrs: DiviElementAttrs): CSSProperties => {
  const styles: CSSProperties = {};
  if (!attrs) return styles;

  // --- 1. Backgrounds ---
  if (attrs.background_color) {
    styles.backgroundColor = String(attrs.background_color);
  }
  
  if (attrs.background_image) {
    styles.backgroundImage = `url(${attrs.background_image})`;
    styles.backgroundSize = 'cover'; // Padrão do Divi
    styles.backgroundPosition = 'center';
  }

  // --- 2. Espaçamento (Margin/Padding) ---
  // O Divi usa 'custom_margin' e 'custom_padding' geralmente no formato "T|R|B|L"
  if (attrs.custom_margin) {
    styles.margin = parseSpacing(String(attrs.custom_margin));
  }
  if (attrs.custom_padding) {
    styles.padding = parseSpacing(String(attrs.custom_padding));
  }

  // --- 3. Tipografia (Básica) ---
  // Nota: Módulos de texto específicos podem ter chaves como 'header_text_color'
  if (attrs.text_text_color) {
    styles.color = String(attrs.text_text_color);
  }
  
  if (attrs.text_font_size) {
    styles.fontSize = withUnit(attrs.text_font_size);
  }

  if (attrs.text_line_height) {
    styles.lineHeight = String(attrs.text_line_height);
  }

  if (attrs.text_orientation) {
    styles.textAlign = attrs.text_orientation as unknown;
  }

  // --- 4. Bordas e Arredondamento ---
  if (attrs.border_radii) {
    // Divi 5 armazena radii complexos, mas simplificamos para "on|10px|10px|10px|10px"
    const parts = String(attrs.border_radii).split('|');
    if (parts.length >= 5) {
      styles.borderRadius = `${parts[1]} ${parts[2]} ${parts[3]} ${parts[4]}`;
    }
  }

  // --- 5. Tamanho e Layout ---
  if (attrs.width) {
    styles.width = withUnit(attrs.width, '%');
  }
  
  if (attrs.max_width) {
    styles.maxWidth = withUnit(attrs.max_width, '%');
  }

  if (attrs.min_height) {
    styles.minHeight = withUnit(attrs.min_height);
  }
  
  if (attrs.height) {
    styles.height = withUnit(attrs.height);
  }

  // --- 6. Flexbox (para Rows/Columns) ---
  // Se for uma Section ou Row, muitas vezes precisamos garantir o display
  // Isso será sobrescrito pelo componente específico se necessário
  
  return styles;
};

/**
 * Estilos Padrão por Tipo de Elemento
 * Garante que uma Seção vazia não tenha altura 0 e desapareça
 */
export const getDefaultStyles = (type: string): CSSProperties => {
  switch (type) {
    case 'et_pb_section':
      return {
        position: 'relative',
        width: '100%',
        padding: '54px 0', // Padrão clássico do Divi
        backgroundColor: '#ffffff'
      };
    case 'et_pb_row':
      return {
        position: 'relative',
        width: '80%',
        maxWidth: '1080px',
        margin: '0 auto', // Centralizar
        display: 'flex',
        flexWrap: 'wrap'
      };
    case 'et_pb_column':
      return {
        flex: '1 1 0px', // Flex grow básico
        position: 'relative',
        minHeight: '1px'
      };
    case 'et_pb_module':
      return {
        position: 'relative',
        marginBottom: '30px'
      };
    default:
      return {};
  }
};


/**
 * Alias for generateModuleStyles to match ElementRenderer usage
 */
export const generateElementStyles = generateModuleStyles;

/**
 * Generate standard Divi class names
 */
export const generateClassName = (element: { id: string; type: string }): string => {
  return `${element.type} ${element.type}_0`; // Simple class generation for now
};

/**
 * Calculate column width based on layout
 * For Divi 5 (and legacy), columns are often handled by their parent row class (et_pb_column_1_2, etc.)
 * But for dynamic rendering we might need inline styles if classes aren't CSS-driven yet.
 */
export const getColumnWidth = (layout: string | undefined, index: number): string => {
  // Simple fallback logic
  return '100%';
};

/**
 * Get responsive value from a value string that might contain breakpoints
 * Divi 5 saves responsive values in a specific object attributes structure, 
 * but for legacy/string compatibility we often just return the value.
 */
export const getResponsiveValue = (value: unknown, viewMode: 'desktop' | 'tablet' | 'phone' = 'desktop'): unknown => {
  // If it's a simple value, return it
  if (typeof value !== 'object') return value;
  
  // If use_responsive value (Divi object format)
  if (value && value[viewMode]) return value[viewMode];
  return value?.desktop || value;
};

/**
 * Helper to generate font specific styles
 */
export const generateFontStyles = (fontAttr: unknown): CSSProperties => {
  if (!fontAttr) return {};

  const styles: CSSProperties = {};

  if (fontAttr.size) styles.fontSize = withUnit(fontAttr.size);
  if (fontAttr.color) styles.color = fontAttr.color;
  if (fontAttr.weight) styles.fontWeight = fontAttr.weight;
  if (fontAttr.style) {
    if (fontAttr.style.includes('italic')) styles.fontStyle = 'italic';
    if (fontAttr.style.includes('uppercase')) styles.textTransform = 'uppercase';
    if (fontAttr.style.includes('underline')) styles.textDecoration = 'underline';
  }
  if (fontAttr.height) styles.lineHeight = fontAttr.height;
  if (fontAttr.spacing) styles.letterSpacing = withUnit(fontAttr.spacing);

  return styles;
};
