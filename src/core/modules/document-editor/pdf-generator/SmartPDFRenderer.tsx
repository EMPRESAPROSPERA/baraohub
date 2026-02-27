import React from 'react';
import { Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View } from '@react-pdf/renderer';
import type { SmartTemplateContent } from '@/modules/comercial/vendas/nicho/madereira/hooks/usePDFTemplates';
import { DIVIDER_STYLES, DividerStyleKey } from '../components/properties/WoodDividerSvgs';

// Registry fonts for better fidelity
// Note: In a real environment, we'd use Font.register for custom Inter/Outfit fonts.
// For now, we use standard Helvetica/Times.

// Phase 2 Upgrade: Helper to resolve responsive values in PDF context
// Defaults to desktop values for PDF print
const resolve = (val: unknown) => {
    if (val === undefined || val === null) return undefined;
    if (typeof val !== 'object') return val;
    // It's a complex object
    
    // Handle HoverValue wrapper first (ignore hover in PDF)
    const responsiveVal = val.default !== undefined ? val.default : val;
    
    if (typeof responsiveVal !== 'object') return responsiveVal;

    // Handle ResponsiveValue -> Default to Desktop for PDF
    if (responsiveVal.desktop !== undefined) return responsiveVal.desktop;
    
    return undefined; // Fallback
};

const parseUnit = (val: unknown): number => {
    const v = resolve(val); // Extract first
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
        const parsed = parseFloat(v);
        return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
};

const calculateWidths = (columns: string[], totalWidth: number = 100): string[] => {
    const resolvedCols = columns.map(c => String(resolve(c) || '1fr'));
    
    const totalFr = resolvedCols.reduce((acc, col) => {
        if (col.includes('fr')) {
            return acc + parseFloat(col);
        }
        return acc;
    }, 0);

    const fixedWidthPercent = resolvedCols.reduce((acc, col) => {
        if (col.includes('px') || (!col.includes('fr') && !col.includes('%'))) {
            // Simplified: assume 1080px is 100% for fixed widths if needed, 
            // but for now, let's treat non-fr/non-% as small fixed values or placeholders.
            return acc + (parseFloat(col) / 10.8); // 10.8px = 1% of 1080px
        }
        if (col.includes('%')) {
            return acc + parseFloat(col);
        }
        return acc;
    }, 0);

    const remainingPercent = Math.max(0, 100 - fixedWidthPercent);

    return resolvedCols.map(col => {
        if (col.includes('fr')) {
            const fr = parseFloat(col);
            return `${(fr / totalFr) * remainingPercent}%`;
        }
        if (col.includes('px')) {
            return `${parseFloat(col) / 10.8}%`;
        }
        return col; // Already % or other
    });
};

const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: '15px', 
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

const sanitizeStyle = (attrs: unknown) => {
    if (!attrs) return {};
    const sanitized: unknown = {};
    
    // Spacing - Strip px for react-pdf
    if (resolve(attrs.marginTop) !== undefined) sanitized.marginTop = parseUnit(attrs.marginTop);
    if (resolve(attrs.marginBottom) !== undefined) sanitized.marginBottom = parseUnit(attrs.marginBottom);
    if (resolve(attrs.marginLeft) !== undefined) sanitized.marginLeft = parseUnit(attrs.marginLeft);
    if (resolve(attrs.marginRight) !== undefined) sanitized.marginRight = parseUnit(attrs.marginRight);

    if (resolve(attrs.paddingTop) !== undefined) sanitized.paddingTop = parseUnit(attrs.paddingTop);
    if (resolve(attrs.paddingBottom) !== undefined) sanitized.paddingBottom = parseUnit(attrs.paddingBottom);
    if (resolve(attrs.paddingLeft) !== undefined) sanitized.paddingLeft = parseUnit(attrs.paddingLeft);
    if (resolve(attrs.paddingRight) !== undefined) sanitized.paddingRight = parseUnit(attrs.paddingRight);

    // Borders
    if (resolve(attrs.borderColor)) sanitized.borderColor = resolve(attrs.borderColor);
    if (resolve(attrs.borderStyle)) sanitized.borderStyle = resolve(attrs.borderStyle);
    
    // Support individual border widths or global one
    if (resolve(attrs.borderWidth) !== undefined) {
        sanitized.borderWidth = parseUnit(attrs.borderWidth);
    } else {
        if (resolve(attrs.borderWidthTop) !== undefined) sanitized.borderTopWidth = parseUnit(attrs.borderWidthTop);
        if (resolve(attrs.borderWidthRight) !== undefined) sanitized.borderRightWidth = parseUnit(attrs.borderWidthRight);
        if (resolve(attrs.borderWidthBottom) !== undefined) sanitized.borderBottomWidth = parseUnit(attrs.borderWidthBottom);
        if (resolve(attrs.borderWidthLeft) !== undefined) sanitized.borderLeftWidth = parseUnit(attrs.borderWidthLeft);
    }

    // Border Radius
    if (resolve(attrs.borderRadius) !== undefined) {
        sanitized.borderRadius = parseUnit(attrs.borderRadius);
    } else {
        if (resolve(attrs.radiusTopLeft) !== undefined) sanitized.borderTopLeftRadius = parseUnit(attrs.radiusTopLeft);
        if (resolve(attrs.radiusTopRight) !== undefined) sanitized.borderTopRightRadius = parseUnit(attrs.radiusTopRight);
        if (resolve(attrs.radiusBottomLeft) !== undefined) sanitized.borderBottomLeftRadius = parseUnit(attrs.radiusBottomLeft);
        if (resolve(attrs.radiusBottomRight) !== undefined) sanitized.borderBottomRightRadius = parseUnit(attrs.radiusBottomRight);
    }

    // Box Shadow (React-PDF mapping)
    if (resolve(attrs.boxShadowHorizontal) !== undefined || resolve(attrs.boxShadowVertical) !== undefined) {
        sanitized.shadowColor = resolve(attrs.boxShadowColor) || 'rgba(0,0,0,0.3)';
        sanitized.shadowOffset = {
            width: parseUnit(attrs.boxShadowHorizontal || 0),
            height: parseUnit(attrs.boxShadowVertical || 0),
        };
        sanitized.shadowOpacity = 1; 
        sanitized.shadowRadius = parseUnit(attrs.boxShadowBlur || 0);
    }

    // Dimensions
    const w = resolve(attrs.width); if (w && w !== 'auto' && w !== 'none') sanitized.width = w;
    const mw = resolve(attrs.maxWidth); if (mw && mw !== 'none' && mw !== 'auto') sanitized.maxWidth = mw;
    const mh = resolve(attrs.minHeight); if (mh && mh !== 'auto' && mh !== 'none') sanitized.minHeight = mh;
    const maxH = resolve(attrs.maxHeight); if (maxH && maxH !== 'none' && maxH !== 'auto') sanitized.maxHeight = maxH;
    const h = resolve(attrs.height); if (h && h !== 'auto' && h !== 'none') sanitized.height = h;

    // Typography
    if (resolve(attrs.fontSize)) sanitized.fontSize = parseUnit(attrs.fontSize);
    if (resolve(attrs.fontWeight)) sanitized.fontWeight = resolve(attrs.fontWeight);
    if (resolve(attrs.textAlign)) sanitized.textAlign = resolve(attrs.textAlign);
    if (resolve(attrs.color)) sanitized.color = resolve(attrs.color);
    if (resolve(attrs.lineHeight)) sanitized.lineHeight = resolve(attrs.lineHeight);
    if (resolve(attrs.letterSpacing)) sanitized.letterSpacing = parseUnit(attrs.letterSpacing);
    if (resolve(attrs.textTransform)) sanitized.textTransform = resolve(attrs.textTransform);
    if (resolve(attrs.textDecoration)) sanitized.textDecoration = resolve(attrs.textDecoration);

    // Misc
    if (resolve(attrs.opacity) !== undefined) sanitized.opacity = parseUnit(attrs.opacity) / 100;
    if (resolve(attrs.overflow) && resolve(attrs.overflow) !== 'visible' && resolve(attrs.overflow) !== 'auto') sanitized.overflow = resolve(attrs.overflow);
    if (resolve(attrs.zIndex) && resolve(attrs.zIndex) !== 'auto') sanitized.zIndex = typeof resolve(attrs.zIndex) === 'number' ? resolve(attrs.zIndex) : parseInt(resolve(attrs.zIndex));

    // Alignment
    if (resolve(attrs.alignment)) {
        if (resolve(attrs.alignment) === 'center') sanitized.alignSelf = 'center';
        else if (resolve(attrs.alignment) === 'right') sanitized.alignSelf = 'flex-end';
        else sanitized.alignSelf = 'flex-start';
    }

    // Colors
    if (resolve(attrs.backgroundColor) && resolve(attrs.backgroundColor) !== 'transparent' && resolve(attrs.backgroundColor) !== 'none' && resolve(attrs.backgroundColor) !== '') {
        sanitized.backgroundColor = resolve(attrs.backgroundColor);
    }

    return sanitized;
};

// Helper Component for PDF Layering (Backgrounds & Dividers)
const WoodPDFBlock = ({ node, children }: { node: unknown, children: React.ReactNode }) => {
    const attrs = node.attrs || {};
    const stylesFn = StyleSheet.create({ wrapper: sanitizeStyle(attrs) });
    
    // Background Image Logic (React-PDF doesn't support bg image in styles)
    const bgImage = resolve(attrs.backgroundImage);
    const bgGradient = resolve(attrs.backgroundGradient); // Not fully supported yet, fallback to color
    
    // Dividers
    const renderDivider = (type: 'Top' | 'Bottom') => {
        const prefix = `divider${type}`;
        const styleKey = resolve(attrs[`${prefix}Style`]) as DividerStyleKey;
        if (!styleKey || styleKey === 'none' || !DIVIDER_STYLES[styleKey]) return null;
    
        const def = DIVIDER_STYLES[styleKey];
        const height = parseUnit(resolve(attrs[`${prefix}Height`]) || 100);
        const color = resolve(attrs[`${prefix}Color`]) || '#ffffff';
        const flipH = resolve(attrs[`${prefix}FlipH`]);
        const flipV = resolve(attrs[`${prefix}FlipV`]);
        const arrangement = resolve(attrs[`${prefix}Arrangement`]); 
    
        const zIndex = arrangement === 'above' ? 20 : 5;
        
        // Scale/Flip Logic
        const scaleX = flipH ? -1 : 1;
        const scaleY = type === 'Bottom' ? (flipV ? 1 : -1) : (flipV ? -1 : 1);

        // Parse ViewBox to find center
        const vb = def.viewBox.split(' ').map(Number);
        const cx = (vb[2] || 100) / 2;
        const cy = (vb[3] || 100) / 2;

        return (
            <View 
                style={{
                    position: 'absolute',
                    left: 0, right: 0,
                    top: type === 'Top' ? 0 : undefined,
                    bottom: type === 'Bottom' ? 0 : undefined,
                    height: height,
                    zIndex,
                    overflow: 'hidden'
                }}
            >
                <Svg viewBox={def.viewBox} preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                     <Path 
                        d={def.path} 
                        fill={color} 
                        transform={`translate(${cx}, ${cy}) scale(${scaleX}, ${scaleY}) translate(-${cx}, -${cy})`}
                    />
                </Svg>
            </View>
        );
    };

    return (
        <View style={[stylesFn.wrapper, { position: 'relative' }]}>
            {/* Background Image Layer */}
            {bgImage && (
                <Image 
                    src={bgImage} 
                    style={{
                        position: 'absolute',
                        top: 0, left: 0, right: 0, bottom: 0,
                        objectFit: resolve(attrs.backgroundSize) || 'cover',
                        zIndex: 0,
                        opacity: 1 
                    }}
                />
            )}
            
            {/* Divider Below */}
            {renderDivider('Top')}
            {renderDivider('Bottom')}
            
            {/* Content (Z-10 implied by document flow, but explicit is safer if siblings are abs) */}
            <View style={{ position: 'relative', zIndex: 10 }}>
                {children}
            </View>
        </View>
    );
};

const PDFItemsTable = ({ attrs, data }: { attrs: unknown, data: unknown }) => {
    const items = resolve(attrs?.items) || data.items || [];
    const themeColor = resolve(attrs?.themeColor) || '#2F5C34';
    const totalM3 = items.reduce((acc: number, item: unknown) => acc + (item.m3 || 0), 0);
    const totalValue = items.reduce((acc: number, item: unknown) => acc + ((item.qty || 0) * (item.unitPrice || 0)), 0);

    const columns = resolve(attrs?.columns) || [
        { id: 'code', label: 'CÓDIGO', width: '12%' },
        { id: 'desc', label: 'DESCRIÇÃO DO PRODUTO', width: '48%' },
        { id: 'qty', label: 'QTD', width: '10%' },
        { id: 'unit', label: 'UNITÁRIO', width: '15%' },
        { id: 'total', label: 'TOTAL', width: '15%' }
    ];

    const colWidths = calculateWidths(columns.map((c: unknown) => c.width || '1fr'));

    const formatCurrency = (val: number) => `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const getFieldValue = (item: unknown, colId: string) => {
        switch(colId) {
            case 'code': return item.code || '-';
            case 'desc': return item.description || item.product_name || '-';
            case 'qty': return item.qty || item.quantity || 0;
            case 'unit': return formatCurrency(item.unitPrice || item.price || 0);
            case 'total': return formatCurrency((item.qty || item.quantity || 0) * (item.unitPrice || item.price || 0));
            case 'm3': return (item.m3 || 0).toFixed(4);
            default: return item[colId] || '-';
        }
    };

    return (
        <View style={sanitizeStyle(attrs)}>
            <View style={styles.tableContainer}>
                {/* Header */}
                <View style={[styles.tableHeader, { backgroundColor: themeColor }]}>
                    {columns.map((col: unknown, i: number) => (
                        <Text key={i} style={[
                            styles.tableHeaderCell, 
                            { 
                                width: colWidths[i],
                                textAlign: col.id === 'desc' ? 'left' : 'center',
                                paddingLeft: col.id === 'desc' ? 8 : 0
                            }
                        ]}>
                            {col.label}
                        </Text>
                    ))}
                </View>

                {/* Simulated Group Header */}
                <View style={styles.tableGroupHeader}>
                    <Text>PRODUTOS DIVERSOS - {totalM3.toFixed(4)}m3</Text>
                </View>

                {/* Rows */}
                {items.map((item: unknown, idx: number) => (
                    <View key={idx} style={[styles.tableRow, { backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F9F9F7' }]}>
                        {columns.map((col: unknown, i: number) => (
                            <Text key={i} style={[
                                styles.tableCell, 
                                col.id === 'desc' ? styles.tableCellDesc : {},
                                { 
                                    width: colWidths[i],
                                    textAlign: col.id === 'desc' ? 'left' : (col.id === 'unit' || col.id === 'total') ? 'right' : 'center',
                                    paddingRight: (col.id === 'unit' || col.id === 'total') ? 8 : 0,
                                    fontWeight: col.id === 'total' ? 'bold' : 'normal'
                                }
                            ]}>
                                {getFieldValue(item, col.id)}
                            </Text>
                        ))}
                    </View>
                ))}
            </View>

            {/* Summary Box */}
            <View style={styles.summaryContainer}>
                <View style={styles.summaryLeft}>
                    <Text style={styles.summaryLabel}>FORMA DE PAGAMENTO</Text>
                    <Text style={styles.paymentText}>{resolve(attrs?.paymentMethod) || data.paymentMethod || 'Dinheiro'}........................... {formatCurrency(totalValue)}</Text>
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

const NodeRenderer = ({ node, data, inheritedStyles = {} }: { node: unknown, data: unknown, inheritedStyles?: unknown }) => {
    if (!node.type) return null;

    const attrs = node.attrs || {};

    switch (node.type) {
        case 'woodSection':
            return (
                <WoodPDFBlock node={node}>
                    {node.content?.map((child: unknown, i: number) => (
                        <NodeRenderer key={i} node={child} data={data} inheritedStyles={inheritedStyles} />
                    ))}
                </WoodPDFBlock>
            );
        
        case 'woodMultiColumnRow':
            const colWidths = calculateWidths(Array.isArray(resolve(attrs.columns)) ? resolve(attrs.columns) : ['1fr', '1fr']);
            return (
                <WoodPDFBlock node={node}>
                    <View style={{ flexDirection: 'row', width: '100%' }}>
                        {node.content?.map((child: unknown, i: number) => {
                            return (
                                <View key={i} style={{ width: colWidths[i] || 'auto' }}>
                                    <NodeRenderer node={child} data={data} inheritedStyles={inheritedStyles} />
                                </View>
                            );
                        })}
                    </View>
                </WoodPDFBlock>
            );
        
        case 'woodColumn':
            return (
                <View style={[sanitizeStyle(attrs)]}>
                    {node.content?.map((child: unknown, i: number) => (
                        <NodeRenderer key={i} node={child} data={data} inheritedStyles={inheritedStyles} />
                    ))}
                </View>
            );

        case 'woodCompanyHeader':
            const config = resolve(attrs.config) || {};
            const logo = config.logo || {};
            const headerLayout = resolve(attrs.layout) || {};
            
            return (
                 <View style={[sanitizeStyle(headerLayout), { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E4E4E7', paddingBottom: 10, marginBottom: 20, alignItems: 'center', minHeight: 60 }]}>
                    {(logo.src || data.logo_url) && 
                        <Image 
                            src={logo.src || data.logo_url} 
                            style={{ 
                                width: parseUnit(logo.width || 80), 
                                opacity: (logo.opacity || 100) / 100,
                                objectFit: 'contain' 
                            }} 
                        />
                    }
                    <View style={{ marginLeft: 20, flex: 1, alignItems: config.titleStyle?.textAlign === 'center' ? 'center' : config.titleStyle?.textAlign === 'right' ? 'flex-end' : 'flex-start' }}>
                        <Text style={[sanitizeStyle(config.titleStyle || {}), { fontWeight: 'bold' }]}>
                            {config.title || 'BARAO DAS MADEIRAS LTDA'}
                        </Text>
                        <Text style={[sanitizeStyle(config.subtitleStyle || {}), { marginTop: 4 }]}>
                            {config.subtitle || ''}
                        </Text>
                    </View>
                    <View style={{ textAlign: 'right' }}>
                        <Text style={{ fontSize: 14, fontWeight: 'bold' }}>PEDIDO #{data.quote?.number || '0000'}</Text>
                        <Text style={{ fontSize: 10, color: '#71717a' }}>Data: {data.quote?.date || '-'}</Text>
                    </View>
                </View>
            );
        
        case 'woodCompanyDetails':
            return (
                <View style={[sanitizeStyle(attrs), { alignItems: resolve(attrs.alignment) || 'center' }]}>
                    <Text style={[sanitizeStyle(resolve(attrs.titleStyle) || {}), { fontWeight: 'bold' }]}>{resolve(attrs.title) || 'NOME DA EMPRESA'}</Text>
                    <Text style={[{ fontSize: 10, color: '#52525b', marginTop: 4 }, sanitizeStyle(resolve(attrs.subtitleStyle) || {})]}>{resolve(attrs.subtitle) || ''}</Text>
                </View>
            );
        
        case 'woodCompanyLogo':
            return (
                <View style={[sanitizeStyle(attrs), { alignItems: resolve(attrs.alignment) || 'left' }]}>
                    { (resolve(attrs.src) || data.logo_url) && 
                        <Image src={resolve(attrs.src) || data.logo_url} style={{ width: resolve(attrs.width) || 120, opacity: (resolve(attrs.opacity) || 100) / 100 }} />
                    }
                </View>
            );
        
        case 'woodCustomerInfo':
            const infoRows = resolve(attrs.config)?.rows || [];
            return (
                <View style={[sanitizeStyle(attrs), { marginTop: 10, marginBottom: 10 }]}>
                    {/* Dynamic Fields Section */}
                    <View style={{ gap: 4 }}>
                        {infoRows.map((row: unknown, rIdx: number) => (
                            <View key={rIdx} style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                                {row.fields.map((field: unknown, fIdx: number) => (
                                    <View 
                                        key={fIdx} 
                                        style={{ 
                                            flexDirection: 'row', 
                                            alignItems: 'baseline', 
                                            borderBottomWidth: 1, 
                                            borderBottomColor: '#e4e4e7',
                                            paddingBottom: 1,
                                            flex: field.width ? 0 : 1,
                                            width: field.width ? (field.width.includes('px') ? parseUnit(field.width) / 10.8 + '%' : field.width) : 'auto'
                                        }}
                                    >
                                        <Text style={[{ fontSize: 7, fontWeight: 'bold', marginRight: 4, color: '#71717a' }, sanitizeStyle(field.style || {})]}>
                                            {field.label.toUpperCase()}:
                                        </Text>
                                        <Text style={[{ fontSize: 9, color: '#18181b' }, sanitizeStyle(field.valueStyle || {})]}>
                                            {data.customer?.[field.id] || resolve(attrs[field.id]) || ''}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        ))}
                    </View>

                    {/* Delivery & Seller Footer */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, borderTopWidth: 1, borderTopColor: '#e4e4e7', paddingTop: 8 }}>
                         <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                            <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#71717a' }}>PREVISÃO DE ENTREGA:</Text>
                            <Text style={{ fontSize: 9, borderBottomWidth: 1, borderBottomColor: '#a1a1aa', width: 60, textAlign: 'center' }}>  /    /  </Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                            <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#71717a' }}>VENDEDOR(A):</Text>
                            <Text style={{ fontSize: 9, textTransform: 'uppercase' }}>{resolve(attrs.sellerName) || '(SISTEMA)'}</Text>
                        </View>
                    </View>
                </View>
            );

        case 'woodItemsTable':
            return <PDFItemsTable attrs={attrs} data={data} />;

        case 'woodText':
             const textStyles = {
                 ...inheritedStyles, // Keep parent styles
                 fontFamily: resolve(attrs.bodyFont),
                 fontSize: resolve(attrs.bodyFontSize) ? parseUnit(attrs.bodyFontSize) : undefined,
                 color: resolve(attrs.bodyTextColor),
                 lineHeight: resolve(attrs.bodyLineHeight),
                 letterSpacing: resolve(attrs.bodyLetterSpacing) ? parseUnit(attrs.bodyLetterSpacing) : undefined,
                 textAlign: resolve(attrs.textOrientation),
             };
             // Remove undefined
             Object.keys(textStyles).forEach(key => textStyles[key] === undefined && delete textStyles[key]);

             return (
                 <View style={sanitizeStyle(attrs)}>
                     {node.content?.map((child: unknown, i: number) => (
                         <NodeRenderer key={i} node={child} data={data} inheritedStyles={textStyles} />
                     ))}
                 </View>
             );
        
        case 'paragraph':
            if (!node.content) return <Text style={[styles.paragraph, inheritedStyles]}> </Text>;
            return (
                <View style={[styles.paragraph, inheritedStyles]}>
                     {node.content.map((child: unknown, i: number) => (
                         <Text key={i} style={{ 
                             fontWeight: child.marks?.find((m: unknown) => m.type === 'bold') ? 'bold' : (inheritedStyles.fontWeight || 'normal'),
                             fontStyle: child.marks?.find((m: unknown) => m.type === 'italic') ? 'italic' : (inheritedStyles.fontStyle || 'normal'),
                             textDecoration: child.marks?.find((m: unknown) => m.type === 'strike') ? 'line-through' : (child.marks?.find((m: unknown) => m.type === 'underline') ? 'underline' : 'none'),
                             fontFamily: inheritedStyles.fontFamily,
                             fontSize: inheritedStyles.fontSize,
                             color: inheritedStyles.color
                         }}>
                             {child.text}
                         </Text>
                     ))}
                </View>
            );
        case 'heading':
            const style = resolve(attrs?.level) === 1 ? styles.heading1 : styles.heading2;
             return (
                <View style={{ marginBottom: 5 }}>
                     {node.content?.map((child: unknown, i: number) => (
                         <Text key={i} style={{ ...sanitizeStyle(style), ...inheritedStyles, fontSize: style.fontSize }}>{child.text}</Text>
                     ))}
                </View>
            );
        default:
            return null;
    }
}

export const SmartPDFDocument = ({ content, data }: { content: SmartTemplateContent, data: unknown }) => {
    // Get doc layout from content attributes if available
    const docAttr = resolve((content as unknown).attrs?.layout) || {};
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
    const pages: unknown[][] = [[]];
    let currentPageIndex = 0;

    content.content.forEach((node: unknown) => {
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
