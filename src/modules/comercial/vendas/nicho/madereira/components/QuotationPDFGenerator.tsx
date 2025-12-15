import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import movesRusticosLogo from '@/assets/barao-moveis-rusticos-logo.jpg';

interface QuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface QuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  customer_document?: string; // CPF/CNPJ do cliente
  company_cnpj?: string; // CNPJ da empresa Barão dos Móveis
  quote_items: QuoteItem[];
  total: number;
  payment_terms?: string;
  observations?: string;
}

export const generateQuotationPDF = async (
  quotation: QuotationPDFData,
  action: 'download' | 'print' | 'open' = 'download'
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Cores do Barão dos Móveis (bordô acompanhando o novo logo)
  const primaryBordo = [128, 0, 32]; // #800020
  const lightBordo = [242, 228, 233];
  const darkGray = [51, 51, 51];
  // Aliases para manter o restante do arquivo sem alterações grandes
  const primaryBlue = primaryBordo as [number, number, number];
  const lightBlue = lightBordo as [number, number, number];
  
  let yPosition = 20;

  // ==================== CABEÇALHO COM LOGO ====================
  try {
    // Adicionar logo
    const logoWidth = 45;
    const logoHeight = 35;
    doc.addImage(movesRusticosLogo, 'JPEG', 15, yPosition, logoWidth, logoHeight);
  } catch (error) {
    console.error('Erro ao carregar logo:', error);
  }

  // Número do orçamento (destaque direita) - Título
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.rect(pageWidth - 80, yPosition, 65, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('ORÇAMENTO', pageWidth - 47.5, yPosition + 7, { align: 'center' });
  
  // Número da proposta (sem #)
  doc.setFontSize(10);
  const proposalNumber = quotation.number || 'N/A';
  doc.text(proposalNumber, pageWidth - 47.5, yPosition + 18, { align: 'center' });

  // Informações da empresa à direita
  doc.setFontSize(9);
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFont('helvetica', 'bold');
  doc.text('Barão dos Móveis Rústicos', pageWidth - 80, yPosition + 17);
  doc.setFont('helvetica', 'normal');
  // Usar CNPJ da empresa se fornecido, senão usar o padrão
  const companyCnpj = quotation.company_cnpj || '18.960.884/0001-91';
  doc.text(`CNPJ: ${companyCnpj}`, pageWidth - 80, yPosition + 22);
  doc.text('Telefone: (15)3232.9014', pageWidth - 80, yPosition + 27);
  doc.text('E-mail: contato.baraodosmoveis@gmail.com', pageWidth - 80, yPosition + 32);

  yPosition = 65;

  // ==================== LINHA DIVISÓRIA ====================
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setLineWidth(0.5);
  doc.line(15, yPosition, pageWidth - 15, yPosition);

  yPosition += 10;

  // ==================== INFORMAÇÕES DO CLIENTE ====================
  doc.setFillColor(lightBlue[0], lightBlue[1], lightBlue[2]);
  doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('DADOS DO CLIENTE', 20, yPosition + 5.5);

  yPosition += 12;
  
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Cliente:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(quotation.customer_name, 37, yPosition);
  
  yPosition += 6;
  
  if (quotation.customer_phone) {
    doc.setFont('helvetica', 'bold');
    doc.text('Telefone:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(quotation.customer_phone, 40, yPosition);
  }
  
  if (quotation.customer_email) {
    doc.setFont('helvetica', 'bold');
    doc.text('Email:', 90, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(quotation.customer_email, 105, yPosition);
  }
  
  yPosition += 6;

  if (quotation.customer_address) {
    doc.setFont('helvetica', 'bold');
    doc.text('Endereço:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    const addressLines = doc.splitTextToSize(quotation.customer_address, pageWidth - 50);
    doc.text(addressLines, 43, yPosition);
    yPosition += (addressLines.length * 5);
  }
  
  yPosition += 2;
  
  // Datas
  const createdDate = new Date(quotation.created_at).toLocaleDateString('pt-BR');
  doc.setFont('helvetica', 'bold');
  doc.text('Data Emissão:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(createdDate, 50, yPosition);
  
  if (quotation.valid_until) {
    const validDate = new Date(quotation.valid_until).toLocaleDateString('pt-BR');
    doc.setFont('helvetica', 'bold');
    doc.text('Validade:', 90, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(validDate, 110, yPosition);
  }
  
  yPosition += 6;
  
  // CPF/CNPJ do cliente abaixo da data de emissão
  if (quotation.customer_document) {
    doc.setFont('helvetica', 'bold');
    doc.text('CPF/CNPJ:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(quotation.customer_document, 50, yPosition);
  }

  yPosition += 12;

  // ==================== TABELA DE PRODUTOS ====================
  doc.setFillColor(lightBlue[0], lightBlue[1], lightBlue[2]);
  doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('PRODUTOS E SERVIÇOS', 20, yPosition + 5.5);

  yPosition += 12;

  // Validação: verificar se há itens
  if (!quotation.quote_items || quotation.quote_items.length === 0) {
    console.error('❌ PDF: Orçamento sem itens!', quotation);
    throw new Error('Não é possível gerar PDF: orçamento sem itens');
  }

  // Preparar dados da tabela
  const tableData = quotation.quote_items.map(item => [
    item.product_name,
    item.description || '-',
    `${item.quantity.toString()} ${(item as any).unit || 'un'}`, // Incluir unidade
    `R$ ${item.unit_price.toFixed(2)}`,
    `R$ ${item.total_price.toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: yPosition,
    head: [['Produto/Serviço', 'Descrição', 'Qtd', 'Valor Unit.', 'Total']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [primaryBlue[0], primaryBlue[1], primaryBlue[2]],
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
      0: { cellWidth: 50 },
      1: { cellWidth: 60 },
      2: { cellWidth: 15, halign: 'center' },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 30, halign: 'right', fontStyle: 'bold' }
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250]
    }
  });

  yPosition = (doc as any).lastAutoTable.finalY + 10;

  // ==================== TOTAIS ====================
  const boxWidth = 65;
  const boxX = pageWidth - 15 - boxWidth;
  
  doc.setFillColor(lightBlue[0], lightBlue[1], lightBlue[2]);
  doc.rect(boxX, yPosition, boxWidth, 20, 'F');
  
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setLineWidth(0.3);
  doc.rect(boxX, yPosition, boxWidth, 20);
  
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('VALOR TOTAL:', boxX + 5, yPosition + 7);
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(16);
  doc.text(`R$ ${quotation.total.toFixed(2)}`, boxX + boxWidth - 5, yPosition + 14, { align: 'right' });

  yPosition += 30;

  // ==================== CONDIÇÕES DE PAGAMENTO ====================
  // SEMPRE mostrar, mesmo se vazio (para preencher manualmente se necessário)
  doc.setFillColor(lightBlue[0], lightBlue[1], lightBlue[2]);
  doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('CONDIÇÕES DE PAGAMENTO', 20, yPosition + 5.5);
  
  yPosition += 12;
  
  doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  // Usar payment_terms_description se disponível, senão usar payment_terms direto
  const paymentText = (quotation as any).payment_terms_description || quotation.payment_terms || 'A combinar';
  
  if (paymentText && paymentText.trim() && paymentText !== 'A combinar') {
    const paymentLines = doc.splitTextToSize(paymentText, pageWidth - 40);
    doc.text(paymentLines, 20, yPosition);
    yPosition += (paymentLines.length * 6) + 8;
  } else {
    // Mostrar campo vazio para preenchimento manual
    doc.setTextColor(150, 150, 150);
    doc.setFont('helvetica', 'italic');
    doc.text('A combinar', 20, yPosition);
    yPosition += 14;
  }

  // ==================== OBSERVAÇÕES ====================
  if (quotation.observations) {
    if (yPosition > pageHeight - 60) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFillColor(lightBlue[0], lightBlue[1], lightBlue[2]);
    doc.rect(15, yPosition, pageWidth - 30, 8, 'F');
    
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('OBSERVAÇÕES', 20, yPosition + 5.5);
    
    yPosition += 12;
    
    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const obsLines = doc.splitTextToSize(quotation.observations, pageWidth - 40);
    doc.text(obsLines, 20, yPosition);
    
    yPosition += (obsLines.length * 5) + 10;
  }

  // ==================== RODAPÉ ====================
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setLineWidth(0.5);
  doc.line(15, pageHeight - 25, pageWidth - 15, pageHeight - 25);
  
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Este orçamento tem validade conforme data especificada. Valores sujeitos a alteração sem aviso prévio.', pageWidth / 2, pageHeight - 18, { align: 'center' });
  doc.text('Barão dos Móveis - Móveis Rústicos de Qualidade', pageWidth / 2, pageHeight - 13, { align: 'center' });

  // Ação desejada
  if (action === 'print') {
    try { (doc as any).autoPrint?.(); } catch {}
    const blobUrl = doc.output('bloburl');
    const win = window.open(blobUrl, '_blank');
    if (win) {
      // Tenta abrir o diálogo de impressão quando a nova aba carregar
      const trigger = () => { try { win.focus(); win.print(); } catch {} };
      win.onload = trigger;
      setTimeout(trigger, 600);
    }
    return;
  }

  if (action === 'open') {
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
    return;
  }

  doc.save(`Orcamento-${quotation.number}.pdf`);
};
