/**
 * Parser para extratos bancários do Bradesco (.xls/.xlsx/.csv)
 * Detecta automaticamente o cabeçalho e extrai linhas de movimentação.
 */
import * as XLSX from 'xlsx';

export interface ParsedBankRow {
  id: string;
  data: string; // ISO YYYY-MM-DD
  descricao: string;
  documento: string;
  valor: number; // sempre positivo
  tipo: 'entrada' | 'saida';
  /** Saldo da linha no extrato (quando a coluna existir) — usado na chave de idempotência */
  saldo?: number;
  externalRef: string;
}

const PAYMENT_KEYWORDS_IN = ['recebimento', 'crédito', 'credito', 'cred', 'estorno', 'pix recebido'];
const PAYMENT_KEYWORDS_OUT = ['pagamento', 'débito', 'debito', 'deb', 'tarifa', 'iof', 'pix enviado'];

const SKIP_DESCRIPTIONS = [
  'saldo anterior',
  'saldo do dia',
  'saldo total',
  'saldo bloq',
  's a l d o',
];

function parseDate(dateStr: string): string {
  if (!dateStr) return '';
  const s = String(dateStr).trim();
  if (s.includes('-') && s.length === 10) return s;
  const parts = s.split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    const yyyy = year.length === 2 ? `20${year}` : year;
    return `${yyyy}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return '';
}

function parseValor(raw: unknown): number {
  if (raw == null || raw === '') return 0;
  if (typeof raw === 'number') return raw;
  const cleaned = String(raw).replace(/\s/g, '').replace(/\./g, '').replace(',', '.').replace(/[^\d.\-]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

function hashStr(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h).toString(36);
}

export function parseBradescoXls(buffer: ArrayBuffer): ParsedBankRow[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonData: unknown[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as unknown[][];

  // Procurar cabeçalho
  let headerRow = -1;
  let dataIdx = -1, descIdx = -1, docIdx = -1, valorIdx = -1, creditIdx = -1, debitIdx = -1, saldoIdx = -1;

  for (let i = 0; i < Math.min(20, jsonData.length); i++) {
    const row = jsonData[i];
    if (!row || !Array.isArray(row)) continue;
    const headers = row.map((h) => String(h || '').toLowerCase().trim());

    const dIdx = headers.findIndex((h) => h === 'data' || h.startsWith('data lan') || h === 'dt');
    const desc = headers.findIndex((h) => h.includes('histó') || h.includes('histo') || h.includes('descri') || h.includes('lançam'));
    const doc = headers.findIndex((h) => h.includes('documento') || h === 'doc' || h.includes('docto'));
    const val = headers.findIndex((h) => (h === 'valor' || h.includes('valor (r$)')) && !h.includes('saldo'));
    const cred = headers.findIndex((h) => h.includes('crédito') || h.includes('credito') || h.includes('entrada'));
    const deb = headers.findIndex((h) => h.includes('débito') || h.includes('debito') || h.includes('saída') || h.includes('saida'));
    const sal = headers.findIndex((h) => h.includes('saldo'));

    if (dIdx !== -1 && desc !== -1 && (val !== -1 || (cred !== -1 && deb !== -1))) {
      headerRow = i;
      dataIdx = dIdx;
      descIdx = desc;
      docIdx = doc;
      valorIdx = val;
      creditIdx = cred;
      debitIdx = deb;
      saldoIdx = sal;
      break;
    }
  }

  if (headerRow === -1) {
    throw new Error('Formato de extrato não reconhecido. Esperado colunas: Data, Histórico/Descrição, Valor.');
  }

  const out: ParsedBankRow[] = [];
  // counter por (data, valor, descricao) para garantir unicidade entre linhas semelhantes
  const seqCounters = new Map<string, number>();
  for (let i = headerRow + 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length === 0) continue;

    const dataCell = row[dataIdx];
    const descricao = String(row[descIdx] || '').trim();
    const documento = docIdx !== -1 ? String(row[docIdx] || '').trim() : '';

    if (!dataCell || !descricao) continue;
    const descLower = descricao.toLowerCase();
    if (SKIP_DESCRIPTIONS.some((s) => descLower.includes(s))) continue;

    let valor = 0;
    let tipo: 'entrada' | 'saida' = 'entrada';

    if (valorIdx !== -1) {
      valor = parseValor(row[valorIdx]);
      tipo = valor >= 0 ? 'entrada' : 'saida';
    } else {
      const cred = parseValor(row[creditIdx]);
      const deb = parseValor(row[debitIdx]);
      if (cred > 0) {
        valor = cred;
        tipo = 'entrada';
      } else if (deb > 0) {
        valor = -Math.abs(deb);
        tipo = 'saida';
      }
    }

    if (valor === 0) continue;

    // Refinar tipo por palavras-chave
    if (PAYMENT_KEYWORDS_IN.some((k) => descLower.includes(k))) tipo = 'entrada';
    else if (PAYMENT_KEYWORDS_OUT.some((k) => descLower.includes(k))) tipo = 'saida';

    const dataIso = parseDate(String(dataCell));
    if (!dataIso) continue;

    const valorAbs = Math.abs(valor);

    // Saldo da linha (quando o extrato traz a coluna) — entra na chave de idempotência
    // porque é o único campo que diferencia duas linhas realmente distintas com
    // mesma data/valor/histórico, e é estável mesmo se o arquivo vier reordenado
    // ou com linhas novas inseridas no meio.
    const saldoRaw = saldoIdx !== -1 ? parseValor(row[saldoIdx]) : NaN;
    const saldo = Number.isFinite(saldoRaw) && saldoIdx !== -1 ? saldoRaw : undefined;
    const saldoKey = saldo !== undefined ? saldo.toFixed(2) : '';

    // Assinatura estável da transação: só cai no contador `seq` quando duas linhas
    // são idênticas em TODOS os campos disponíveis (aí são de fato indistinguíveis).
    const signature = `${dataIso}|${valorAbs.toFixed(2)}|${descricao}|${documento}|${saldoKey}`;
    const seq = (seqCounters.get(signature) ?? 0) + 1;
    seqCounters.set(signature, seq);
    const externalRef = `BRAD-${dataIso}-${valorAbs.toFixed(2)}-${seq}-${hashStr(
      `${descricao}|${documento}|${saldoKey}`
    )}`;

    out.push({
      id: `brad-${i}-${Date.now()}`,
      data: dataIso,
      descricao,
      documento,
      valor: valorAbs,
      tipo,
      saldo,
      externalRef,
    });
  }

  return out;
}
