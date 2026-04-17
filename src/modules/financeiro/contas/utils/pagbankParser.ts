/**
 * Parser para relatório detalhado do PagBank (PDF).
 * Carrega pdfjs-dist via dynamic import para não entrar no bundle principal do Vite.
 * Worker via CDN unpkg (versão fixada) para evitar o `?url` que disparava TLA no build.
 */

export interface PagBankSale {
  id: string;
  data: string;
  nsu: string;
  bandeira: string;
  tipo: string;
  status: string;
  valorBruto: number;
  taxa: number;
  valorLiquido: number;
  externalRef: string;
  raw: string;
}

const PDFJS_VERSION = '3.11.174';
const WORKER_CDN = `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.js`;

const MONEY_RE = /R?\$?\s*-?\d{1,3}(?:\.\d{3})*,\d{2}/g;
const DATE_RE = /\b(\d{2})\/(\d{2})\/(\d{4})\b/;
const NSU_RE = /\b(\d{6,12})\b/;

const SKIP_KEYWORDS = ['cancelad', 'estornad', 'negad', 'recusad'];
const TOTAL_KEYWORDS = ['total do dia', 'total geral', 'subtotal', 'valor líquido do dia', 'valor liquido do dia'];

function parseValor(s: string): number {
  const cleaned = s.replace(/R\$/gi, '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

function detectBandeira(line: string): string {
  const l = line.toLowerCase();
  if (l.includes('visa')) return 'Visa';
  if (l.includes('master')) return 'Mastercard';
  if (l.includes('elo')) return 'Elo';
  if (l.includes('amex') || l.includes('american')) return 'Amex';
  if (l.includes('hiper')) return 'Hipercard';
  if (l.includes('pix')) return 'PIX';
  return '';
}

function detectTipo(line: string): string {
  const l = line.toLowerCase();
  if (l.includes('pix')) return 'PIX';
  if (l.includes('crédito') || l.includes('credito')) return 'Crédito';
  if (l.includes('débito') || l.includes('debito')) return 'Débito';
  return 'Cartão';
}

let pdfjsPromise: Promise<any> | null = null;
async function loadPdfjs(): Promise<any> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      // Import ESM direto via Vite (resolve para node_modules/pdfjs-dist/build/pdf.js).
      const mod: any = await import('pdfjs-dist');
      // pdfjs-dist v3 expõe getDocument tanto como named export quanto via default
      const lib = mod?.getDocument ? mod : (mod?.default ?? mod);
      if (!lib?.getDocument) {
        throw new Error('pdfjs-dist getDocument não encontrado no módulo importado');
      }
      if (lib?.GlobalWorkerOptions) {
        lib.GlobalWorkerOptions.workerSrc = WORKER_CDN;
      }
      return lib;
    })();
  }
  return pdfjsPromise;
}

export async function parsePagBankPdf(buffer: ArrayBuffer): Promise<PagBankSale[]> {
  const pdfjsLib = await loadPdfjs();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const allLines: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    const items = textContent.items as Array<{ str: string; transform: number[] }>;
    const lineMap = new Map<number, string[]>();
    for (const it of items) {
      const y = Math.round(it.transform[5]);
      if (!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y)!.push(it.str);
    }
    const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
    for (const y of sortedYs) {
      const line = lineMap.get(y)!.join(' ').replace(/\s+/g, ' ').trim();
      if (line) allLines.push(line);
    }
  }

  const sales: PagBankSale[] = [];
  let currentDate = '';

  for (let i = 0; i < allLines.length; i++) {
    const line = allLines[i];
    const lower = line.toLowerCase();

    if (TOTAL_KEYWORDS.some((k) => lower.includes(k))) continue;

    const dateMatch = line.match(DATE_RE);
    if (dateMatch) {
      const [, dd, mm, yyyy] = dateMatch;
      currentDate = `${yyyy}-${mm}-${dd}`;
    }

    const moneys = line.match(MONEY_RE);
    if (!moneys || moneys.length < 2) continue;

    if (SKIP_KEYWORDS.some((k) => lower.includes(k))) continue;

    if (!currentDate && !dateMatch) continue;
    const data = dateMatch
      ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
      : currentDate;
    if (!data) continue;

    let valorBruto = 0;
    let taxa = 0;
    let valorLiquido = 0;

    const vals = moneys.map(parseValor).filter((v) => v > 0);
    if (vals.length >= 3) {
      const last3 = vals.slice(-3);
      valorBruto = last3[0];
      taxa = last3[1];
      valorLiquido = last3[2];
      if (Math.abs(valorBruto - taxa - valorLiquido) > 0.5) {
        valorBruto = last3[0];
        valorLiquido = last3[last3.length - 1];
        taxa = Math.max(0, valorBruto - valorLiquido);
      }
    } else if (vals.length === 2) {
      valorBruto = Math.max(vals[0], vals[1]);
      valorLiquido = Math.min(vals[0], vals[1]);
      taxa = Math.max(0, valorBruto - valorLiquido);
    } else {
      continue;
    }

    if (valorBruto <= 0) continue;

    const nsuMatch = line.match(NSU_RE);
    const nsu = nsuMatch ? nsuMatch[1] : `${data}-${valorBruto.toFixed(2)}-${i}`;
    const bandeira = detectBandeira(line);
    const tipo = detectTipo(line);
    const status = 'Aprovada';
    const externalRef = `PAGB-${nsu}`;

    sales.push({
      id: `pagb-${i}-${Date.now()}`,
      data,
      nsu,
      bandeira,
      tipo,
      status,
      valorBruto,
      taxa,
      valorLiquido,
      externalRef,
      raw: line,
    });
  }

  const seen = new Set<string>();
  const unique: PagBankSale[] = [];
  for (const s of sales) {
    if (seen.has(s.externalRef)) continue;
    seen.add(s.externalRef);
    unique.push(s);
  }

  return unique;
}
