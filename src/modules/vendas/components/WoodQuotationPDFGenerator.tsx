import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';

interface WoodQuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface WoodQuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  quote_items: WoodQuoteItem[];
  total: number;
  payment_terms?: string;
  observations?: string;
}

export const generateWoodQuotationPDF = async (
  quotation: WoodQuotationPDFData,
  action: 'download' | 'print' | 'open' = 'download'
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Cores do Barão das Madeiras (verde)
  const primaryGreen = [34, 139, 34]; // #228B22
  const lightGreen = [232, 245, 233];
  const darkGray = [51, 51, 51];
  
  let yPosition = 20;

  // ==================== CABEÇALHO COM LOGO ====================
  try {
    // Adicionar logo
    const logoWidth = 50;
    const logoHeight = 40;
    doc.addImage(baraoMadeirasLogo, 'JPEG', 15, yPosition, logoWidth, logoHeight);
  } catch (error) {
    console.error('Erro ao carregar logo:', error);
  }

  // Informações da empresa ao lado do logo
  doc.setFontSize(18);
  doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setFont('helvetica', 'bold');
  doc.text('BARÃO DAS MADEIRAS', 70, yPosition + 12);
  
  doc.setFontSize(9);
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFont('helvetica', 'normal');
  doc.text('Madeiras de Qualidade para sua Obra', 70, yPosition + 19);
  doc.text('www.baraodasmadeiras.com.br', 70, yPosition + 24);
  doc.text('Telefone: (15) 99856-4609', 70, yPosition + 29);

  // Número do orçamento (destaque direita)
  doc.setFillColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.rect(pageWidth - 70, yPosition, 55, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('PROPOSTA', pageWidth - 42.5, yPosition + 9, { align: 'center' });
  doc.text('COMERCIAL', pageWidth - 42.5, yPosition + 15, { align: 'center' });
  doc.setFontSize(13);
  doc.text(`#${quotation.number}`, pageWidth - 42.5, yPosition + 23, { align: 'center' });

  yPosition = 70;

  // ==================== LINHA DIVISÓRIA ====================
  doc.setDrawColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setLineWidth(0.8);
  doc.line(15, yPosition, pageWidth - 15, yPosition);

  yPosition += 10;

  // ==================== INFORMAÇÕES DO CLIENTE ====================
  doc.setFillColor(lightGreen[0], lightGreen[1], lightGreen[2]);
  doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
  
  doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('DADOS DO CLIENTE', 20, yPosition + 5.5);

  yPosition += 12;
  
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Cliente:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(quotation.customer_name || 'Não informado', 37, yPosition);
  
  yPosition += 6;
  
  doc.setFont('helvetica', 'bold');
  doc.text('Telefone:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(quotation.customer_phone || 'Não informado', 40, yPosition);
  
  if (quotation.customer_email) {
    doc.setFont('helvetica', 'bold');
    doc.text('Email:', 95, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(quotation.customer_email, 110, yPosition);
  }
  
  yPosition += 6;
  
  if (quotation.customer_address) {
    doc.setFont('helvetica', 'bold');
    doc.text('Endereço:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    const addressLines = doc.splitTextToSize(quotation.customer_address || '', 150);
    doc.text(addressLines, 43, yPosition);
    yPosition += (addressLines.length * 5);
  }
  
  yPosition += 2;
  
  // Datas
  const createdDate = new Date(quotation.created_at).toLocaleDateString('pt-BR');
  doc.setFont('helvetica', 'bold');
  doc.text('Data Emissão:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(createdDate, 47, yPosition);
  
  if (quotation.valid_until) {
    const validDate = new Date(quotation.valid_until).toLocaleDateString('pt-BR');
    doc.setFont('helvetica', 'bold');
    doc.text('Validade:', 95, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(validDate, 117, yPosition);
  }

  yPosition += 12;

  // ==================== TABELA DE PRODUTOS ====================
  doc.setFillColor(lightGreen[0], lightGreen[1], lightGreen[2]);
  doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
  
  doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('ESPECIFICAÇÃO DE MADEIRAS', 20, yPosition + 5.5);

  yPosition += 12;

  // Validação: verificar se há itens
  if (!quotation.quote_items || quotation.quote_items.length === 0) {
    console.error('❌ PDF: Orçamento sem itens!', quotation);
    throw new Error('Não é possível gerar PDF: orçamento sem itens');
  }

  // Preparar dados da tabela (reordenado: Qtd, Código/Detalhes, Especificação, Valor Unit., Total)
  const tableData = quotation.quote_items.map(item => {
    // Extrair código legível do campo description (pode conter JSON)
    let codeDisplay = '-';
    if (item.description) {
      try {
        const parsed = JSON.parse(item.description);
        codeDisplay = parsed.code || item.description;
      } catch {
        // Se não for JSON, usar o valor direto
        codeDisplay = item.description;
      }
    }
    
    return [
      `${(item.quantity || 0).toString()} ${(item as any).unit || 'un'}`, // Quantidade com unidade
      codeDisplay, // Código do produto (extraído do JSON)
      item.product_name || '-', // Nome/especificação do produto
      `R$ ${(item.unit_price || 0).toFixed(2)}`,
      `R$ ${(item.total_price || 0).toFixed(2)}`
    ];
  });

  autoTable(doc, {
    startY: yPosition,
    head: [['Qtd', 'Código/Detalhes', 'Especificação', 'Valor Unit.', 'Total']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [primaryGreen[0], primaryGreen[1], primaryGreen[2]],
      textColor: [255, 255, 255],
      fontSize: 10,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [darkGray[0], darkGray[1], darkGray[2]]
    },
    columnStyles: {
      0: { cellWidth: 20, halign: 'center' },
      1: { cellWidth: 50 },
      2: { cellWidth: 55 },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 30, halign: 'right', fontStyle: 'bold' }
    },
    alternateRowStyles: {
      fillColor: [245, 250, 245]
    }
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  // ==================== TOTAIS ====================
  const boxWidth = 70;
  const boxX = pageWidth - 15 - boxWidth;
  
  doc.setFillColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.rect(boxX, yPosition, boxWidth, 22, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('VALOR TOTAL:', boxX + 5, yPosition + 8);
  
  doc.setFontSize(18);
  doc.text(`R$ ${quotation.total.toFixed(2)}`, boxX + boxWidth - 5, yPosition + 16, { align: 'right' });

  yPosition += 32;

  // ==================== CONDIÇÕES DE PAGAMENTO ====================
  if (quotation.payment_terms) {
    if (yPosition > pageHeight - 80) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFillColor(lightGreen[0], lightGreen[1], lightGreen[2]);
    doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
    
    doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('CONDIÇÕES DE PAGAMENTO', 20, yPosition + 5.5);
    
    yPosition += 12;
    
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const paymentLines = doc.splitTextToSize(quotation.payment_terms || '', pageWidth - 40);
  doc.text(paymentLines, 20, yPosition);
    
    yPosition += (paymentLines.length * 6) + 8;
  }

  // ==================== OBSERVAÇÕES ====================
  if (quotation.observations) {
    if (yPosition > pageHeight - 60) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFillColor(lightGreen[0], lightGreen[1], lightGreen[2]);
    doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
    
    doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('OBSERVAÇÕES IMPORTANTES', 20, yPosition + 5.5);
    
    yPosition += 12;
    
    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const obsLines = doc.splitTextToSize(quotation.observations || '', pageWidth - 40);
    doc.text(obsLines, 20, yPosition);
    
    yPosition += (obsLines.length * 5) + 10;
  }

  // ==================== INFORMAÇÕES ADICIONAIS ====================
  if (yPosition > pageHeight - 50) {
    doc.addPage();
    yPosition = 20;
  }
  
  doc.setFillColor(lightGreen[0], lightGreen[1], lightGreen[2]);
  doc.rect(15, yPosition, pageWidth - 30, 25, 'F');
  
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('• Todas as madeiras são selecionadas e de primeira qualidade', 20, yPosition + 6);
  doc.text('• Prazo de entrega: A combinar conforme disponibilidade', 20, yPosition + 11);
  doc.text('• Orçamento válido conforme data de validade especificada', 20, yPosition + 16);
  doc.text('• Valores sujeitos a alteração sem aviso prévio', 20, yPosition + 21);

  // ==================== RODAPÉ ====================
  doc.setDrawColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setLineWidth(0.8);
  doc.line(15, pageHeight - 25, pageWidth - 15, pageHeight - 25);
  
  doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Barão das Madeiras', pageWidth / 2, pageHeight - 18, { align: 'center' });
  
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Madeiras de Qualidade para Construção e Marcenaria', pageWidth / 2, pageHeight - 13, { align: 'center' });

  // Ação desejada
  if (action === 'print') {
    try { (doc as any).autoPrint?.(); } catch {}
    const blobUrl = doc.output('bloburl');
    const win = window.open(blobUrl, '_blank');
    if (win) {
      const trigger = () => { try { win.focus(); win.print(); } catch {} };
      win.onload = trigger;
      setTimeout(trigger, 600);
    }
    return doc.output('blob'); // Retornar blob também no print
  }

  if (action === 'open') {
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
    return doc.output('blob'); // Retornar blob também no open
  }

  // Para 'download', retornar o blob ao invés de fazer save() automaticamente
  return doc.output('blob');
};
