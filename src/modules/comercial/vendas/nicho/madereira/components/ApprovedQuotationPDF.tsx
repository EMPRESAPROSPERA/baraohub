import React from 'react';
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { QuotationPDFData } from '../hooks/useGenerateQuotationPDF';

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: '#000',
  },
  header: {
    flexDirection: 'row',
    marginBottom: 30,
    borderBottom: '2pt solid #8B4513',
    paddingBottom: 10,
  },
  logoSection: {
    width: '30%',
    justifyContent: 'flex-start',
  },
  logo: {
    width: 60,
    height: 60,
  },
  companyInfo: {
    flex: 1,
    marginLeft: 20,
    justifyContent: 'center',
  },
  documentNumber: {
    width: '30%',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
  },
  title: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    marginTop: 10,
    marginBottom: 5,
  },
  section: {
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  label: {
    width: '25%',
    fontFamily: 'Helvetica-Bold',
  },
  value: {
    flex: 1,
  },
  table: {
    marginVertical: 15,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#8B4513',
    color: '#fff',
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
    padding: 6,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '0.5pt solid #ddd',
    padding: 6,
  },
  colProduct: { width: '40%' },
  colQty: { width: '12%', textAlign: 'right' },
  colUnit: { width: '12%', textAlign: 'right' },
  colPrice: { width: '18%', textAlign: 'right' },
  colTotal: { width: '18%', textAlign: 'right' },
  totalsSection: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    width: '50%',
    marginBottom: 5,
    paddingRight: 10,
  },
  totalLabel: {
    flex: 1,
    textAlign: 'right',
    marginRight: 20,
  },
  totalValue: {
    width: 100,
    textAlign: 'right',
    fontFamily: 'Helvetica-Bold',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    fontSize: 8,
    borderTop: '0.5pt solid #ddd',
    paddingTop: 10,
    color: '#666',
  },
  approvedBadge: {
    marginTop: 10,
    padding: 8,
    backgroundColor: '#d4edda',
    border: '2pt solid #28a745',
    textAlign: 'center',
    color: '#155724',
    fontFamily: 'Helvetica-Bold',
  },
});

interface ApprovedQuotationPDFProps {
  data: QuotationPDFData & { hidePrices?: boolean };
  logoUrl?: string;
}

export function ApprovedQuotationPDF({ data, logoUrl }: ApprovedQuotationPDFProps) {
  const formattedDate = format(new Date(data.created_at), "dd 'de' MMMM 'de' yyyy", {
    locale: ptBR,
  });

  const currencyFormat = (value: number) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoSection}>
            {logoUrl && <Image src={logoUrl} style={styles.logo} />}
          </View>
          <View style={styles.companyInfo}>
            <Text style={{ ...styles.bold, fontSize: 14 }}>
              {data.company_name || 'Barão dos Móveis'}
            </Text>
            {data.company_cnpj && <Text>CNPJ: {data.company_cnpj}</Text>}
          </View>
          <View style={styles.documentNumber}>
            <Text style={{ ...styles.bold, fontSize: 18 }}>
              {data.quotation_number}
            </Text>
            <Text style={{ fontSize: 8 }}>ORÇAMENTO</Text>
          </View>
        </View>

        {/* Document Title */}
        <View style={styles.title}>
          <Text>{data.hidePrices ? 'ORDEM DE SERVIÇO' : (data as any).documentLabel || 'ORÇAMENTO APROVADO'}</Text>
        </View>

        {/* Date and Reference */}
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Data:</Text>
            <Text style={styles.value}>{formattedDate}</Text>
          </View>
          {data.valid_until && (
            <View style={styles.row}>
              <Text style={styles.label}>Validade:</Text>
              <Text style={styles.value}>
                {format(new Date(data.valid_until), 'dd/MM/yyyy')}
              </Text>
            </View>
          )}
          {data.seller_name && (
            <View style={styles.row}>
              <Text style={styles.label}>Vendedor:</Text>
              <Text style={styles.value}>{data.seller_name}</Text>
            </View>
          )}
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.subtitle}>CLIENTE</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nome:</Text>
            <Text style={styles.value}>{data.customer_name}</Text>
          </View>
          {data.customer_phone && (
            <View style={styles.row}>
              <Text style={styles.label}>Telefone:</Text>
              <Text style={styles.value}>{data.customer_phone}</Text>
            </View>
          )}
          {data.customer_email && (
            <View style={styles.row}>
              <Text style={styles.label}>Email:</Text>
              <Text style={styles.value}>{data.customer_email}</Text>
            </View>
          )}
          {data.customer_address && (
            <View style={styles.row}>
              <Text style={styles.label}>Endereço:</Text>
              <Text style={styles.value}>{data.customer_address}</Text>
            </View>
          )}
        </View>

        {/* Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colProduct}>PRODUTO</Text>
            <Text style={styles.colQty}>QTD</Text>
            <Text style={styles.colUnit}>UN</Text>
            {!data.hidePrices && <Text style={styles.colPrice}>VLR UNIT</Text>}
            {!data.hidePrices && <Text style={styles.colTotal}>TOTAL</Text>}
          </View>
          {data.items.map((item, idx) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={styles.colProduct}>{item.product_name}</Text>
              <Text style={styles.colQty}>{item.quantity.toFixed(2)}</Text>
              <Text style={styles.colUnit}>{item.unit || 'un'}</Text>
              {!data.hidePrices && <Text style={styles.colPrice}>{currencyFormat(item.unit_price)}</Text>}
              {!data.hidePrices && <Text style={styles.colTotal}>{currencyFormat(item.total_price)}</Text>}
            </View>
          ))}
        </View>

        {/* Totals */}
        {!data.hidePrices && (
          <View style={styles.totalsSection}>
            {data.subtotal && data.discount !== undefined && data.discount > 0 && (
              <>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Subtotal:</Text>
                  <Text style={styles.totalValue}>{currencyFormat(data.subtotal)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Desconto:</Text>
                  <Text style={styles.totalValue}>{currencyFormat(data.discount)}</Text>
                </View>
              </>
            )}
            <View
              style={{
                ...styles.totalRow,
                marginTop: 10,
                paddingTop: 10,
                borderTop: '1pt solid #000',
              }}
            >
              <Text style={{ ...styles.totalLabel, fontFamily: 'Helvetica-Bold', fontSize: 12 }}>
                TOTAL:
              </Text>
              <Text style={{ ...styles.totalValue, fontFamily: 'Helvetica-Bold', fontSize: 12 }}>
                {currencyFormat(data.total)}
              </Text>
            </View>
          </View>
        )}

        {/* Conditions */}
        {data.payment_terms && !data.hidePrices && (
          <View style={styles.section}>
            <Text style={styles.subtitle}>CONDIÇÕES</Text>
            <Text>{data.payment_terms}</Text>
          </View>
        )}

        {/* Approved Badge */}
        <View style={styles.approvedBadge}>
          <Text>{data.hidePrices ? '✓ ORDEM DE PRODUÇÃO LIBERADA' : '✓ ORÇAMENTO APROVADO'}</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>
            Orçamento gerado em {formattedDate}. Este documento é válido até {data.valid_until || 'data específica'}.
          </Text>
        </View>
      </Page>
    </Document>
  );
}
