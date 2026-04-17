import React from 'react';
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View
} from '@react-pdf/renderer';
import { format } from 'date-fns';

// Registro de fonte para melhor aparência (Opcional se quiser algo específico, mas helvetica é padrão)
// Font.register({ family: 'Helvetica', src: ... });

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: '#000',
  },
  headerOrder: {
    border: '1pt solid #000',
    flexDirection: 'row',
    height: 70,
    marginBottom: 20,
  },
  logoSection: {
    width: '25%',
    borderRight: '1pt solid #000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 5,
  },
  companyInfo: {
    width: '50%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRight: '1pt solid #000',
  },
  titleInfo: {
    width: '25%',
    justifyContent: 'center',
    padding: 5,
    fontSize: 9,
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
  },
  customerSection: {
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  col: {
    flex: 1,
  },
  divider: {
    borderBottom: '1pt solid #000',
    marginVertical: 10,
  },
  table: {
    marginTop: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#000',
    color: '#fff',
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    padding: 4,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '0.5pt solid #ccc',
    padding: 4,
  },
  colCode: { width: '13%' },
  colDesc: { width: '32%' },
  colMeasure: { width: '15%', textAlign: 'center' },
  colQty: { width: '10%', textAlign: 'right' },
  colUnit: { width: '10%', textAlign: 'right' },
  colTotal: { width: '10%', textAlign: 'right' },
  colM3: { width: '10%', textAlign: 'right' },

  totalsContainer: {
    marginTop: 15,
    alignItems: 'flex-end',
  },
  footer: {
    marginTop: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTop: '1pt solid #000',
    paddingTop: 10,
  },
  signatureLine: {
    width: '45%',
    borderTop: '0.5pt solid #000',
    marginTop: 30,
    textAlign: 'center',
    fontSize: 8,
  }
});

interface PDFProps {
  data: unknown;
  logoUrl?: string;
}

/**
 * Template de Pedido (Fiel ao pedido.pdf)
 */
export const MadereiraOrderPDF = ({ data, logoUrl }: PDFProps) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* Cabeçalho Enquadrado */}
      <View style={styles.headerOrder}>
        <View style={styles.logoSection}>
          {logoUrl && <Image src={logoUrl} style={{ width: 40 }} />}
        </View>
        <View style={styles.companyInfo}>
          <Text style={[styles.bold, { fontSize: 13 }]}>BARAO DAS MADEIRAS LTDA</Text>
          <Text style={{ fontSize: 8, marginTop: 2 }}>ENDERECO DO CLIENTE</Text>
          <Text style={{ fontSize: 8 }}> (15) 3233-2934 / (15) 99856-4609</Text>
          <Text style={{ fontSize: 8, marginTop: 2 }}>Obrigado pela Preferencia; Volte Sempre</Text>
        </View>
        <View style={styles.titleInfo}>
          <Text style={styles.bold}>PEDIDO Nº {data.order_number || '00000'}</Text>
          <Text style={{ marginTop: 4 }}>EMITIDO EM:</Text>
          <Text>{format(new Date(), 'dd/MM/yyyy')} às {format(new Date(), 'HH:mm')}</Text>
        </View>
      </View>

      {/* Dados do Cliente */}
      <View style={styles.customerSection}>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text><Text style={styles.bold}>NOME: </Text>{data.customer?.name}</Text>
          </View>
          <View style={styles.col}>
            <Text><Text style={styles.bold}>FONE: </Text>{data.customer?.phone}</Text>
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text><Text style={styles.bold}>ENDEREÇO: </Text>{data.customer?.address}</Text>
          </View>
          <View style={styles.col}>
            <Text><Text style={styles.bold}>CEP: </Text>{data.customer?.zip_code}</Text>
          </View>
        </View>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text><Text style={styles.bold}>BAIRRO: </Text>{data.customer?.neighborhood}</Text>
          </View>
          <View style={styles.col}>
            <Text><Text style={styles.bold}>CIDADE: </Text>{data.customer?.city}</Text>
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.bold}>PREVISÃO DE ENTREGA:   /   / </Text>
        <Text style={[styles.bold, { marginLeft: 50 }]}>VENDEDOR(A): {data.seller_name?.toUpperCase()}</Text>
      </View>

      {/* Tabela de Produtos */}
      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={styles.colCode}>CÓDIGO</Text>
          <Text style={styles.colDesc}>DESCRIÇÃO DO PRODUTO</Text>
          <Text style={styles.colMeasure}>MEDIDAS</Text>
          <Text style={styles.colQty}>QUANT.</Text>
          <Text style={styles.colUnit}>UNITÁRIO</Text>
          <Text style={styles.colTotal}>TOTAL</Text>
          <Text style={styles.colM3}>M3</Text>
        </View>

        {data.items?.map((item: unknown, i: number) => {
          const dims = [item.length, item.width, item.height].filter((v) => v != null && v !== '');
          const measure = item.measure || item.medida || item.dimensions || (dims.length ? dims.join(' x ') : '-');
          return (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.colCode}>{item.product?.code}</Text>
              <Text style={styles.colDesc}>{item.description || item.product?.name}</Text>
              <Text style={styles.colMeasure}>{measure}</Text>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colUnit}>{new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(item.unit_price)}</Text>
              <Text style={styles.colTotal}>{new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(item.total_price)}</Text>
              <Text style={styles.colM3}>{item.volume_m3 ? item.volume_m3.toFixed(4) : ''}</Text>
            </View>
          );
        })}
      </View>

      {/* Totais e Assinatura */}
      <View style={styles.totalsContainer}>
        <Text style={styles.bold}>TOTAL DOS PRODUTOS: R$ {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(data.total_amount)}</Text>
        <Text style={[styles.bold, { marginTop: 4 }]}>TOTAL DO PEDIDO:  R$ {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(data.total_amount)}</Text>
        <Text style={[styles.bold, { marginTop: 4 }]}>TOTAL PAGO:  R$ {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(data.total_amount)}</Text>
      </View>

      <View style={{ marginTop: 20 }}>
        <Text style={styles.bold}>FORMA DE PAGAMENTO</Text>
        <Text style={{ marginTop: 4 }}>{data.payment_method || 'Dinheiro'} .............................................. R$ {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(data.total_amount)}</Text>
      </View>

      <View style={{ marginTop: 60, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={styles.signatureLine}>
          <Text>ASSINATURA DO VENDEDOR</Text>
        </View>
        <View style={styles.signatureLine}>
          <Text>ASSINATURA DO CLIENTE</Text>
        </View>
      </View>

      <Text style={{ position: 'absolute', bottom: 30, left: 0, right: 0, textAlign: 'center', fontSize: 9 }}>
        (*) DOCUMENTO SEM VALOR FISCAL
      </Text>
    </Page>
  </Document>
);

/**
 * Template de Proposta (Fiel ao CLAUDIO.pdf)
 */
export const MadereiraProposalPDF = ({ data, logoUrl }: PDFProps) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
        {logoUrl && <Image src={logoUrl} style={{ width: 60 }} />}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.bold}>AV COMENDADOR PEREIRA INACIO, 2240</Text>
          <Text>JARDIM VERGUEIRO, SOROCABA</Text>
          <Text> (15) 3233-2934</Text>
          <Text> (15) 99856-4609</Text>
          <Text> (15) 99834-8925</Text>
          <Text>barao.dasmadeiras@outlook.com.br</Text>
        </View>
      </View>

      <View style={styles.divider} />
      <Text style={[styles.bold, { textAlign: 'center', fontSize: 13, marginVertical: 5 }]}>PROPOSTA COMERCIAL</Text>
      <View style={styles.divider} />

      <View style={{ marginTop: 15, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View>
          <Text><Text style={styles.bold}>Cotação: </Text>{data.id?.substring(0, 8)}</Text>
          <Text style={{ marginTop: 5 }}><Text style={styles.bold}>Cliente: </Text>{data.customer?.name}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text><Text style={styles.bold}>Emissão: </Text>{format(new Date(), 'dd/MM/yyyy')}</Text>
          <Text style={{ marginTop: 5 }}><Text style={styles.bold}>CNPJ/CPF: </Text>{data.customer?.document}</Text>
        </View>
      </View>

      <View style={{ marginTop: 10 }}>
        <Text>/ / -</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
          <Text><Text style={styles.bold}>A/C: </Text>{data.customer?.contact_name}</Text>
          <Text><Text style={styles.bold}>Telefone: </Text>{data.customer?.phone}</Text>
        </View>
      </View>

      <View style={[styles.table, { marginTop: 25 }]}>
        <View style={{ flexDirection: 'row', borderBottom: '1pt solid #000', paddingBottom: 5 }}>
          <Text style={{ width: '10%', fontFamily: 'Helvetica-Bold' }}>ITEM</Text>
          <Text style={{ width: '15%', fontFamily: 'Helvetica-Bold' }}>CÓDIGO</Text>
          <Text style={{ width: '45%', fontFamily: 'Helvetica-Bold' }}>DESCRIÇÃO DO PRODUTO</Text>
          <Text style={{ width: '10%', fontFamily: 'Helvetica-Bold', textAlign: 'right' }}>QUANT.</Text>
          <Text style={{ width: '10%', fontFamily: 'Helvetica-Bold', textAlign: 'right' }}>VALOR</Text>
          <Text style={{ width: '10%', fontFamily: 'Helvetica-Bold', textAlign: 'right' }}>TOTAL</Text>
        </View>

        {data.items?.map((item: unknown, i: number) => (
          <View key={i} style={{ flexDirection: 'row', paddingVertical: 5, borderBottom: '0.5pt solid #eee' }}>
            <Text style={{ width: '10%' }}>{i + 1}º</Text>
            <Text style={{ width: '15%' }}>{item.product?.code}</Text>
            <Text style={{ width: '45%' }}>{item.description || item.product?.name}</Text>
            <Text style={{ width: '10%', textAlign: 'right' }}>{item.quantity}</Text>
            <Text style={{ width: '10%', textAlign: 'right' }}>{new Intl.NumberFormat('pt-BR').format(item.unit_price)}</Text>
            <Text style={{ width: '10%', textAlign: 'right' }}>{new Intl.NumberFormat('pt-BR').format(item.total_price)}</Text>
          </View>
        ))}
      </View>

      <View style={{ alignItems: 'flex-end', marginTop: 20 }}>
        <Text style={styles.bold}>***TOTAL***</Text>
        <Text style={[styles.bold, { fontSize: 13, marginTop: 5 }]}>R$ {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(data.total_amount)}</Text>
      </View>

      <View style={{ marginTop: 30 }}>
        <Text style={styles.bold}>Condições Comerciais</Text>
        <View style={styles.divider} />
        <Text style={{ marginTop: 5 }}>Pagamento: {data.payment_method}</Text>
        <Text style={{ marginTop: 3 }}>Validade da cotação: 2 Dias</Text>
      </View>

      <View style={{ marginTop: 20 }}>
        <Text style={styles.bold}>Observações</Text>
        <View style={styles.divider} />
        <Text style={{ marginTop: 5 }}>{data.notes}</Text>
      </View>

      <View style={{ marginTop: 40 }}>
        <Text style={styles.bold}>Atenciosamente,</Text>
        <Text style={[styles.bold, { marginTop: 10 }]}>{data.seller_name?.toUpperCase()}</Text>
        <Text>Departamento de Vendas</Text>
      </View>
    </Page>
  </Document>
);
