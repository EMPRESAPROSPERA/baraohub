import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PDFElement {
  id: string;
  type: 'text' | 'image' | 'rect' | 'line' | 'table';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  fontSize?: number;
  color?: string; // Hex e.g. #000000
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic';
  align?: 'left' | 'center' | 'right';
  src?: string; // For images (base64)
  lineWidth?: number;
  fill?: boolean;
  tableData?: {
    columns: string[];
    dataKey: string; // Key in data object that contains the array of items
    columnWidths?: number[];
  };
}

export interface PDFTemplate {
  name: string;
  elements: PDFElement[];
  pageSize: 'a4' | 'letter';
  orientation?: 'portrait' | 'landscape';
  unit: 'mm' | 'pt';
}

/**
 * Replaces placeholders like {{customer.name}} with actual data
 */
const resolveData = (path: string, data: any) => {
  return path.split('.').reduce((obj, key) => obj?.[key], data);
};

const injectVariables = (content: string, data: any) => {
  if (!content) return '';
  return content.replace(/{{(.*?)}}/g, (match, key) => {
    const value = resolveData(key.trim(), data);
    return value !== undefined ? String(value) : match;
  });
};

const hexToRgb = (hex: string): [number, number, number] | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : null;
};

export const generatePDFFromTemplate = (template: PDFTemplate, data: any): jsPDF => {
  const doc = new jsPDF({
    orientation: template.orientation || 'portrait',
    unit: template.unit || 'mm',
    format: template.pageSize || 'a4'
  });

  template.elements.forEach((el) => {
    // Set color if provided
    if (el.color) {
      const rgb = hexToRgb(el.color);
      if (rgb) {
        doc.setTextColor(rgb[0], rgb[1], rgb[2]);
        doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
      }
    } else {
      doc.setTextColor(0, 0, 0);
      doc.setDrawColor(0, 0, 0);
      doc.setFillColor(0, 0, 0);
    }

    switch (el.type) {
      case 'text':
        doc.setFontSize(el.fontSize || 10);
        doc.setFont('helvetica', el.fontStyle || 'normal');
        const text = injectVariables(el.content || '', data);
        doc.text(text, el.x, el.y, { align: el.align || 'left' });
        break;

      case 'image':
        if (el.src) {
          let format = 'JPEG';
          if (el.src.startsWith('data:image/png')) {
            format = 'PNG';
          } else if (el.src.startsWith('data:image/webp')) {
            format = 'WEBP';
          }
          doc.addImage(el.src, format, el.x, el.y, el.width || 50, el.height || 50);
        }
        break;

      case 'rect':
        doc.rect(el.x, el.y, el.width || 10, el.height || 10, el.fill ? 'F' : 'S');
        break;

      case 'line':
        doc.setLineWidth(el.lineWidth || 0.1);
        doc.line(el.x, el.y, el.x + (el.width || 0), el.y + (el.height || 0));
        break;

      case 'table':
        if (el.tableData) {
          const items = resolveData(el.tableData.dataKey, data) || [];
          autoTable(doc, {
            startY: el.y,
            margin: { left: el.x },
            head: [el.tableData.columns],
            body: items.map((item: any) => el.tableData!.columns.map(col => {
              const key = col.toLowerCase()
                .replace(/ /g, '_')
                .replace('preço', 'price')
                .replace('valor', 'price')
                .replace('produto', 'product_name')
                .replace('qtd', 'quantity')
                .replace('total', 'total_price');
              return item[key] || item[col] || '';
            })),
            theme: 'striped',
            headStyles: { fillColor: [128, 0, 32] } // Barão Burgundy
          });
        }
        break;
    }
  });

  return doc;
};
