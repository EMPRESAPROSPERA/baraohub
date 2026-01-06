import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image, Font } from '@react-pdf/renderer';
import type { SmartTemplateContent } from '@/modules/comercial/vendas/nicho/madereira/hooks/usePDFTemplates';

// Registry fonts for better fidelity
// Note: In a real environment, we'd use Font.register for custom Inter/Outfit fonts.
// For now, we use standard Helvetica/Times.

const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: '45px', // Exact editor margin
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#000000',
  },
  section: {
    marginBottom: 20,
  },
  paragraph: {
     marginBottom: 8,
     lineHeight: 1.5,
  },
  heading1: {
      fontSize: 18,
      fontWeight: 'bold',
      marginBottom: 10,
      color: '#18181b',
  },
  heading2: {
      fontSize: 14,
      fontWeight: 'bold',
      marginBottom: 8,
      color: '#18181b',
  },
  
  // Table Design Parity
  tableContainer: {
      marginTop: 10,
      marginBottom: 10,
      width: '100%',
      borderWidth: 1,
      borderColor: '#e4e4e7',
      borderRadius: 8,
      overflow: 'hidden',
  },
  tableHeader: {
      flexDirection: 'row',
      backgroundColor: '#2F5C34', // Institutional Green
      paddingVertical: 4,
      alignItems: 'center',
  },
  tableHeaderCell: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 9,
      textAlign: 'center',
  },
  tableGroupHeader: {
      backgroundColor: '#EBE5D5',
      paddingHorizontal: 10,
      paddingVertical: 3,
      fontSize: 8,
      fontWeight: 'bold',
      color: '#5C5C5C',
      borderBottomWidth: 1,
      borderBottomColor: '#FFFFFF',
  },
  tableRow: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: '#e4e4e7',
      minHeight: 28,
      alignItems: 'center',
  },
  tableCell: {
      fontSize: 9,
      paddingHorizontal: 8,
      color: '#3f3f46',
  },
  tableCellDesc: {
      fontWeight: 'bold',
      textTransform: 'uppercase',
  },

  // Footer styling - Parity with golden summary box
  summaryContainer: {
      marginTop: 15,
      flexDirection: 'row',
      backgroundColor: '#EBEBEB',
      borderRadius: 8,
      padding: 12,
  },
  summaryLeft: {
      flex: 1,
  },
  summaryRight: {
      width: 250,
  },
  summaryLabel: {
      fontSize: 9,
      fontWeight: 'bold',
      color: '#3f3f46',
      marginBottom: 4,
  },
  summaryLabelSecondary: {
      fontSize: 9,
      fontWeight: 'bold',
      color: '#52525b',
  },
  summaryValue: {
      fontSize: 9,
      color: '#52525b',
  },
  paymentText: {
       fontSize: 9,
       color: '#71717a',
       fontFamily: 'Courier',
  },
  totalBox: {
      backgroundColor: '#D4D4D0',
      borderRadius: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginTop: 8,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
  },
  totalLabelGolden: {
      fontSize: 10,
      fontWeight: 'bold',
      color: '#8C7D52',
  },
  totalValueGolden: {
      fontSize: 14,
      fontWeight: 'bold',
      color: '#8C7D52',
  }
});

const sanitizeStyle = (style: any) => {
    if (!style) return {};
    const sanitized = { ...style };
    
    if (sanitized.fontFamily) {
        const font = sanitized.fontFamily.toLowerCase();
        if (font.includes('serif')) sanitized.fontFamily = 'Times-Roman';
        else if (font.includes('sans')) sanitized.fontFamily = 'Helvetica';
        else if (font.includes('mono')) sanitized.fontFamily = 'Courier';
        else sanitized.fontFamily = 'Helvetica';
    }

    if (typeof sanitized.fontSize === 'string' && sanitized.fontSize.includes('px')) {
        sanitized.fontSize = parseInt(sanitized.fontSize);
    }
    
    if (sanitized.textAlign === 'start') sanitized.textAlign = 'left';
    if (sanitized.textAlign === 'end') sanitized.textAlign = 'right';

    // Handle padding/margin units
    ['marginTop', 'marginBottom', 'paddingTop', 'paddingBottom'].forEach(prop => {
        if (typeof sanitized[prop] === 'string' && sanitized[prop].includes('px')) {
            sanitized[prop] = parseInt(sanitized[prop]);
        }
    });

    return sanitized;
};

const PDFItemsTable = ({ attrs, data }: { attrs: any, data: any }) => {
    const items = attrs?.items || data.items || [];
    const themeColor = attrs?.themeColor || '#2F5C34';
    const totalM3 = items.reduce((acc: number, item: any) => acc + (item.m3 || 0), 0);
    const totalValue = items.reduce((acc: number, item: any) => acc + ((item.qty || 0) * (item.unitPrice || 0)), 0);

    const formatCurrency = (val: number) => `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
        <View style={sanitizeStyle(attrs?.layout)}>
            <View style={styles.tableContainer}>
                {/* Header */}
                <View style={[styles.tableHeader, { backgroundColor: themeColor }]}>
                    <Text style={[styles.tableHeaderCell, { width: '12%' }]}>CÓDIGO</Text>
                    <Text style={[styles.tableHeaderCell, { width: '48%', textAlign: 'left', paddingLeft: 8 }]}>DESCRIÇÃO DO PRODUTO</Text>
                    <Text style={[styles.tableHeaderCell, { width: '10%' }]}>QTD</Text>
                    <Text style={[styles.tableHeaderCell, { width: '15%', textAlign: 'right', paddingRight: 8 }]}>UNITÁRIO</Text>
                    <Text style={[styles.tableHeaderCell, { width: '15%', textAlign: 'right', paddingRight: 8 }]}>TOTAL</Text>
                </View>

                {/* Simulated Group Header */}
                <View style={styles.tableGroupHeader}>
                    <Text>PRODUTOS DIVERSOS - {totalM3.toFixed(4)}m3</Text>
                </View>

                {/* Rows */}
                {items.map((item: any, idx: number) => (
                    <View key={idx} style={[styles.tableRow, { backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F9F9F7' }]}>
                        <Text style={[styles.tableCell, { width: '12%', textAlign: 'center' }]}>{item.code || '-'}</Text>
                        <Text style={[styles.tableCell, styles.tableCellDesc, { width: '48%' }]}>{item.description || item.product_name}</Text>
                        <Text style={[styles.tableCell, { width: '10%', textAlign: 'center' }]}>{item.qty || item.quantity}</Text>
                        <Text style={[styles.tableCell, { width: '15%', textAlign: 'right' }]}>{formatCurrency(item.unitPrice || item.price || 0)}</Text>
                        <Text style={[styles.tableCell, { width: '15%', textAlign: 'right', fontWeight: 'bold' }]}>{formatCurrency((item.qty || item.quantity || 0) * (item.unitPrice || item.price || 0))}</Text>
                    </View>
                ))}
            </View>

            {/* Summary Box */}
            <View style={styles.summaryContainer}>
                <View style={styles.summaryLeft}>
                    <Text style={styles.summaryLabel}>FORMA DE PAGAMENTO</Text>
                    <Text style={styles.paymentText}>{attrs?.paymentMethod || data.paymentMethod || 'Dinheiro'}........................... {formatCurrency(totalValue)}</Text>
                </View>
                <View style={styles.summaryRight}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                        <Text style={styles.summaryLabelSecondary}>TOTAL DOS PRODUTOS:</Text>
                        <Text style={styles.summaryValue}>{formatCurrency(totalValue)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={styles.summaryLabelSecondary}>TOTAL DO PEDIDO:</Text>
                        <Text style={styles.summaryValue}>{formatCurrency(totalValue)}</Text>
                    </View>
                    <View style={styles.totalBox}>
                        <Text style={styles.totalLabelGolden}>TOTAL PAGO:</Text>
                        <Text style={styles.totalValueGolden}>{formatCurrency(totalValue)}</Text>
                    </View>
                    <Text style={{ textAlign: 'right', fontSize: 8, color: '#a1a1aa', marginTop: 4 }}>{totalM3.toFixed(4)} m3</Text>
                </View>
            </View>
        </View>
    );
};

const NodeRenderer = ({ node, data }: { node: any, data: any }) => {
    if (!node.type) return null;

    switch (node.type) {
        case 'woodSection':
            return (
                <View style={[styles.section, sanitizeStyle(node.attrs?.layout), { backgroundColor: node.attrs?.backgroundColor === 'transparent' ? 'transparent' : node.attrs?.backgroundColor }]}>
                    {node.content?.map((child: any, i: number) => (
                        <NodeRenderer key={i} node={child} data={data} />
                    ))}
                </View>
            );
        
        case 'woodMultiColumnRow':
            return (
                <View style={[sanitizeStyle(node.attrs?.layout), { flexDirection: 'row' }]}>
                    {node.content?.map((child: any, i: number) => (
                        <NodeRenderer key={i} node={child} data={data} />
                    ))}
                </View>
            );
        
        case 'woodColumn':
            return (
                <View style={{ flex: 1, paddingHorizontal: 5 }}>
                    {node.content?.map((child: any, i: number) => (
                        <NodeRenderer key={i} node={child} data={data} />
                    ))}
                </View>
            );

        case 'woodCompanyHeader':
            return (
                 <View style={[sanitizeStyle(node.attrs?.layout), { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E4E4E7', paddingBottom: 10, marginBottom: 20, alignItems: 'center' }]}>
                    {data.logo_url && <Image src={data.logo_url} style={{ width: 80, height: 60, objectFit: 'contain' }} />}
                    <View style={{ marginLeft: 20, flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#047857' }}>Barão das Madeiras</Text>
                        <Text style={{ fontSize: 9, color: '#555' }}>Soluções em Madeira e Acabamentos</Text>
                        {data.customer && (
                            <View style={{ marginTop: 5 }}>
                                <Text style={{ fontSize: 10, fontWeight: 'bold' }}>Cliente:</Text>
                                <Text style={{ fontSize: 9 }}>{data.customer.name || 'Cliente Exemplo'}</Text>
                                <Text style={{ fontSize: 9 }}>{data.customer.document || ''}</Text>
                            </View>
                        )}
                    </View>
                    <View style={{ textAlign: 'right' }}>
                        <Text style={{ fontSize: 14, fontWeight: 'bold' }}>PEDIDO #{data.quote?.number || '0000'}</Text>
                        <Text style={{ fontSize: 10, color: '#71717a' }}>Data: {data.quote?.date || '-'}</Text>
                    </View>
                </View>
            );
        
        case 'woodCompanyDetails':
            return (
                <View style={[sanitizeStyle(node.attrs?.layout), { alignItems: node.attrs?.alignment || 'center' }]}>
                    <Text style={[sanitizeStyle(node.attrs?.titleStyle), { fontWeight: 'bold' }]}>{node.attrs?.title || 'NOME DA EMPRESA'}</Text>
                    <Text style={[{ fontSize: 10, color: '#52525b', marginTop: 4 }, sanitizeStyle(node.attrs?.subtitleStyle)]}>{node.attrs?.subtitle || ''}</Text>
                </View>
            );
        
        case 'woodCompanyLogo':
            return (
                <View style={[sanitizeStyle(node.attrs?.layout), { alignItems: node.attrs?.alignment || 'left' }]}>
                    { (node.attrs?.src || data.logo_url) && 
                        <Image src={node.attrs?.src || data.logo_url} style={{ width: node.attrs?.width || 120, opacity: (node.attrs?.opacity || 100) / 100 }} />
                    }
                </View>
            );
        
        case 'woodCustomerInfo':
            const rows = node.attrs.config?.rows || [];
            return (
                <View style={[sanitizeStyle(node.attrs?.layout), { marginTop: 10, marginBottom: 10 }]}>
                    {/* Dynamic Fields Section */}
                    <View style={{ gap: 4 }}>
                        {rows.map((row: any, rIdx: number) => (
                            <View key={rIdx} style={{ flexDirection: 'row', gap: 10 }}>
                                {row.fields.map((field: any, fIdx: number) => (
                                    <View 
                                        key={fIdx} 
                                        style={{ 
                                            flexDirection: 'row', 
                                            alignItems: 'baseline', 
                                            borderBottomWidth: 1, 
                                            borderBottomColor: '#e4e4e7',
                                            paddingBottom: 1,
                                            flex: field.width ? 'none' : 1,
                                            width: field.width || 'auto'
                                        }}
                                    >
                                        <Text style={[{ fontSize: 8, fontWeight: 'bold', marginRight: 4 }, sanitizeStyle(field.style)]}>
                                            {field.label}:
                                        </Text>
                                        <Text style={{ fontSize: 9 }}>
                                            {data.customer?.[field.id] || node.attrs[field.id] || ''}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        ))}
                    </View>

                    {/* Delivery & Seller Footer */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, borderTopWidth: 2, borderTopColor: '#000', paddingTop: 8, opacity: 0.1 }}>
                        {/* Just for parity border effect */}
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                         <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                            <Text style={{ fontSize: 8, fontWeight: 'bold' }}>PREVISÃO DE ENTREGA:</Text>
                            <Text style={{ fontSize: 9, borderBottomWidth: 1, borderBottomColor: '#a1a1aa', width: 60, textAlign: 'center' }}>/  /</Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                            <Text style={{ fontSize: 8, fontWeight: 'bold' }}>VENDEDOR(A):</Text>
                            <Text style={{ fontSize: 9, textTransform: 'uppercase' }}>{node.attrs.sellerName || '(000) -'}</Text>
                        </View>
                    </View>
                </View>
            );

        case 'woodItemsTable':
            return <PDFItemsTable attrs={node.attrs} data={data} />;
        
        case 'paragraph':
            if (!node.content) return <Text style={styles.paragraph}> </Text>;
            return (
                <View style={styles.paragraph}>
                     {node.content.map((child: any, i: number) => (
                         <Text key={i} style={{ 
                             fontWeight: child.marks?.find((m: any) => m.type === 'bold') ? 'bold' : 'normal',
                             fontStyle: child.marks?.find((m: any) => m.type === 'italic') ? 'italic' : 'normal',
                             textDecoration: child.marks?.find((m: any) => m.type === 'strike') ? 'line-through' : 'none',
                         }}>
                             {child.text}
                         </Text>
                     ))}
                </View>
            );
        case 'heading':
            const style = node.attrs?.level === 1 ? styles.heading1 : styles.heading2;
             return (
                <View style={{ marginBottom: 5 }}>
                     {node.content?.map((child: any, i: number) => (
                         <Text key={i} style={sanitizeStyle(style)}>{child.text}</Text>
                     ))}
                </View>
            );
        default:
            return null;
    }
}

export const SmartPDFDocument = ({ content, data }: { content: SmartTemplateContent, data: any }) => {
    // Get doc layout from content attributes if available
    const docAttr = (content as any).attrs?.layout || {};
    const layout = {
        paddingTop: docAttr.paddingTop ?? 40,
        paddingBottom: docAttr.paddingBottom ?? 40,
        paddingLeft: docAttr.paddingLeft ?? 40,
        paddingRight: docAttr.paddingRight ?? 40,
        backgroundColor: docAttr.backgroundColor ?? '#FFFFFF',
        showPagination: docAttr.showPagination ?? true,
        watermarkText: docAttr.watermarkText ?? '',
        watermarkOpacity: (docAttr.watermarkOpacity ?? 10) / 100,
    };

    // Split content into pages based on wood-page-break
    const pages: any[][] = [[]];
    let currentPageIndex = 0;

    content.content.forEach((node: any) => {
        if (node.type === 'wood-page-break') {
            pages.push([]);
            currentPageIndex++;
        } else {
            pages[currentPageIndex].push(node);
        }
    });

    return (
        <Document>
            {pages.map((pageNodes, pIdx) => (
                <Page 
                    key={pIdx} 
                    size="A4" 
                    style={[
                        styles.page, 
                        { 
                            paddingTop: layout.paddingTop, 
                            paddingBottom: layout.paddingBottom, 
                            paddingLeft: layout.paddingLeft, 
                            paddingRight: layout.paddingRight,
                            backgroundColor: layout.backgroundColor 
                        }
                    ]}
                >
                    {/* Watermark Layer */}
                    {layout.watermarkText && (
                        <View 
                            style={{ 
                                position: 'absolute', 
                                top: 0, left: 0, right: 0, bottom: 0, 
                                justifyContent: 'center', alignItems: 'center', 
                                zIndex: -1
                            }}
                        >
                            <Text 
                                style={{ 
                                    fontSize: 60, 
                                    fontWeight: 'bold', 
                                    color: '#000', 
                                    opacity: layout.watermarkOpacity, 
                                    transform: 'rotate(-45deg)',
                                    textAlign: 'center',
                                    width: 1000
                                }}
                            >
                                {layout.watermarkText}
                            </Text>
                        </View>
                    )}

                    {pageNodes.map((node, nIdx) => (
                        <NodeRenderer key={nIdx} node={node} data={data} />
                    ))}
                    
                    {/* Footnote observations only on the last page */}
                    {pIdx === pages.length - 1 && data.quote?.observations && (
                        <View style={{ marginTop: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e4e4e7' }}>
                            <Text style={{ fontSize: 8, fontWeight: 'bold', marginBottom: 2, color: '#71717a' }}>OBSERVAÇÕES:</Text>
                            <Text style={{ fontSize: 9, color: '#3f3f46' }}>{data.quote.observations}</Text>
                        </View>
                    )}
                    
                    {/* Page Numbering */}
                    {layout.showPagination && (
                         <Text 
                            style={{ position: 'absolute', bottom: 20, right: 30, fontSize: 8, color: '#a1a1aa' }} 
                            render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} 
                        />
                    )}
                </Page>
            ))}
        </Document>
    );
};
