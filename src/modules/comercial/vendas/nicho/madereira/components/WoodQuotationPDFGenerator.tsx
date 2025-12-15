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
  dof_number?: string | null;
  dof_color_tag?: string | null;
}

interface WoodQuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  customer_document?: string; // CPF/CNPJ do cliente
  company_cnpj?: string; // CNPJ da empresa Barão das Madeiras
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
  if (quotation.company_cnpj) {
    doc.text(`CNPJ: ${quotation.company_cnpj}`, 70, yPosition + 34);
  }

  // Número do orçamento (destaque direita - mais discreto)
  const proposalBoxWidth = 40;
  const proposalBoxHeight = 20;
  const proposalBoxX = pageWidth - 15 - proposalBoxWidth;
  
  doc.setFillColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.rect(proposalBoxX, yPosition, proposalBoxWidth, proposalBoxHeight, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('PROPOSTA', proposalBoxX + proposalBoxWidth / 2, yPosition + 6, { align: 'center' });
  doc.text('COMERCIAL', proposalBoxX + proposalBoxWidth / 2, yPosition + 11, { align: 'center' });
  doc.setFontSize(9);
  const proposalNumber = quotation.number || 'N/A';
  doc.text(proposalNumber, proposalBoxX + proposalBoxWidth / 2, yPosition + 17, { align: 'center' });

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
  
  yPosition += 6;
  
  // CPF/CNPJ do cliente (logo após data de emissão)
  if (quotation.customer_document) {
    doc.setFont('helvetica', 'bold');
    doc.text('CPF/CNPJ:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(quotation.customer_document, 50, yPosition);
    yPosition += 6;
  }

  yPosition += 6;

  // ==================== TABELA DE PRODUTOS ====================
  doc.setFillColor(lightGreen[0], lightGreen[1], lightGreen[2]);
  doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
  
  // Buscar dados DOF dos itens (primeiro item com DOF encontrado)
  let dofColor = '';
  let dofNumber = '';
  let totalVolume = 0; // Volume total em m³
  
  // Inicializar valores vazios (campos sempre aparecerão)
  if (quotation.quote_items && quotation.quote_items.length > 0) {
    // Buscar primeiro item com DOF (verificar tanto dof_number quanto dof_color_tag)
    for (const item of quotation.quote_items) {
      // Verificar se tem dof_number
      if (item.dof_number && typeof item.dof_number === 'string' && item.dof_number.trim() !== '') {
        dofNumber = item.dof_number.trim();
      }
      // Verificar se tem dof_color_tag
      if (item.dof_color_tag && typeof item.dof_color_tag === 'string' && item.dof_color_tag.trim() !== '') {
        dofColor = item.dof_color_tag.trim();
      }
      // Se encontrou ambos, pode parar
      if (dofNumber && dofColor) break;
    }
    
    // Calcular volume total (somar quantidades - assumindo que já está em m³ ou unidade apropriada)
    totalVolume = quotation.quote_items.reduce((sum: number, item: WoodQuoteItem) => {
      return sum + (item.quantity || 0);
    }, 0);
  }
  
  // Dados DOF preparados para exibição

  // Título "ESPECIFICAÇÃO DE MADEIRAS"
  doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  const titleText = 'ESPECIFICAÇÃO DE MADEIRAS';
  doc.text(titleText, 20, yPosition + 5.5);

  // Calcular largura do título usando a fonte atual (11pt bold)
  const titleWidth = doc.getTextWidth(titleText);
  
  // Adicionar campos DOF e m³ ao lado do título na mesma linha
  // Usar fonte menor (7pt) para economizar espaço
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  
  // Posição inicial após o título (20mm início + largura do título + 5mm espaçamento)
  let dofXPosition = 20 + titleWidth + 5;
  
  // Verificar se há espaço suficiente (se não houver, usar posição fixa menor)
  if (dofXPosition > pageWidth - 100) {
    dofXPosition = 120; // Posição fixa se o cálculo der muito grande
  }
  
  // Campo "cor do dof:" - SEMPRE aparece
  doc.setFont('helvetica', 'bold');
  const colorLabel = 'cor do dof:';
  doc.text(colorLabel, dofXPosition, yPosition + 5.5);
  doc.setFont('helvetica', 'normal');
  const colorValue = dofColor && dofColor.trim() !== '' ? dofColor : '_____';
  const colorLabelWidth = doc.getTextWidth(colorLabel);
  doc.text(colorValue, dofXPosition + colorLabelWidth + 2, yPosition + 5.5);
  
  // Atualizar posição para próximo campo
  const colorFieldWidth = doc.getTextWidth(colorValue);
  dofXPosition += colorLabelWidth + colorFieldWidth + 6; // Espaço entre campos (6mm)
  
  // Campo "numero dof:" - SEMPRE aparece
  doc.setFont('helvetica', 'bold');
  const numberLabel = 'numero dof:';
  doc.text(numberLabel, dofXPosition, yPosition + 5.5);
  doc.setFont('helvetica', 'normal');
  const numberValue = dofNumber && dofNumber.trim() !== '' ? dofNumber : '_____';
  const numberLabelWidth = doc.getTextWidth(numberLabel);
  doc.text(numberValue, dofXPosition + numberLabelWidth + 2, yPosition + 5.5);
  
  // Adicionar m³ (volume total formatado) no canto direito - SEMPRE aparece
  const volumeText = totalVolume > 0 ? totalVolume.toFixed(2) : '_____';
  doc.setFont('helvetica', 'bold');
  doc.text(`${volumeText} m³`, pageWidth - 15, yPosition + 5.5, { align: 'right' });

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
