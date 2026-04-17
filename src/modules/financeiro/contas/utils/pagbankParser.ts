/**
 * Parser para relatório detalhado do PagBank (PDF).
 *
 * Estratégia (v2):
 *  1. Extrai texto agrupado por linha-Y de cada página (igual antes).
 *  2. Concatena tudo num único stream e re-segmenta por **timestamp**
 *     `dd/mm/yyyy HH:MM` — cada timestamp é o início de uma transação.
 *  3. Para cada bloco de transação:
 *      - status = "Aprovada" | "Cancelada" | "Negada" (descarta != Aprovada)
 *      - bandeira / tipo / parcelas
 *      - NSU = primeiro número 10-13 dígitos APÓS o UUID de transação
 *      - 3 últimos valores monetários = bruto, taxa, líquido
 *        (validação |bruto - taxa - líquido| < 0.05)
 *      - descarta se valorLiquido <= 0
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
  parcelas?: number;
}

import * as pdfjsLib from 'pdfjs-dist';

if (typeof window !== 'undefined' && (pdfjsLib as any).GlobalWorkerOptions) {
  (pdfjsLib as any).GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

const MONEY_RE = /-?R?\$?\s*-?\d{1,3}(?:\.\d{3})*,\d{2}/g;
const TIMESTAMP_RE = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/;
const TIMESTAMP_GLOBAL_RE = /\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}/g;
const UUID_RE = /[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}/i;
const NSU_RE = /\b(\d{10,13})\b/g;
const PARCELAS_RE = /(\d{1,2})\s*x\b/i;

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
  if (l.includes('parcelad')) return 'Crédito Parcelado';
  if (l.includes('crédito') || l.includes('credito')) return 'Crédito';
  if (l.includes('débito') || l.includes('debito')) return 'Débito';
  return 'Cartão';
}

function detectStatus(block: string): 'Aprovada' | 'Cancelada' | 'Negada' | 'Desconhecida' {
  const l = block.toLowerCase();
  if (l.includes('cancelad')) return 'Cancelada';
  if (l.includes('negad') || l.includes('recusad')) return 'Negada';
  if (l.includes('aprovad') || l.includes('autorizad') || l.includes('paga')) return 'Aprovada';
  return 'Desconhecida';
}

let pdfjsPromise: Promise<any> | null = null;
async function loadPdfjs(): Promise<any> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      let lib: any = null;
      try {
        // @ts-ignore - subpath sem types
        const mod: any = await import('pdfjs-dist/legacy/build/pdf');
        lib = mod?.getDocument ? mod : (mod?.default ?? mod);
      } catch {
        // fallback para entrypoint moderno
      }
      if (!lib?.getDocument) {
        try {
          // @ts-ignore - subpath sem types
          const mod2: any = await import('pdfjs-dist/build/pdf');
          lib = mod2?.getDocument ? mod2 : (mod2?.default ?? mod2);
        } catch {
          // ignora
        }
      }
      if (!lib?.getDocument) {
        // último recurso: import root
        const mod3: any = await import('pdfjs-dist');
        lib = mod3?.getDocument ? mod3 : (mod3?.default ?? mod3);
      }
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

  // Junta tudo num stream único e re-segmenta por timestamp.
  const stream = allLines.join(' \n ');
  const matches = Array.from(stream.matchAll(TIMESTAMP_GLOBAL_RE));
  if (matches.length === 0) return [];

  const blocks: string[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index!;
    const end = i + 1 < matches.length ? matches[i + 1].index! : stream.length;
    blocks.push(stream.slice(start, end).replace(/\s+/g, ' ').trim());
  }

  const sales: PagBankSale[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const lower = block.toLowerCase();

    // Ignora linhas de totalizador
    if (
      lower.includes('total do dia') ||
      lower.includes('total geral') ||
      lower.includes('subtotal') ||
      lower.includes('valor líquido do dia') ||
      lower.includes('valor liquido do dia')
    ) {
      continue;
    }

    const tsMatch = block.match(TIMESTAMP_RE);
    if (!tsMatch) continue;
    const [, dd, mm, yyyy] = tsMatch;
    const data = `${yyyy}-${mm}-${dd}`;

    const status = detectStatus(block);
    if (status !== 'Aprovada') continue;

    // NSU: prefere número logo após UUID
    let nsu = '';
    const uuidMatch = block.match(UUID_RE);
    if (uuidMatch) {
      const after = block.slice((uuidMatch.index || 0) + uuidMatch[0].length);
      const m = after.match(NSU_RE);
      if (m && m[0]) nsu = m[0];
    }
    if (!nsu) {
      const allNsu = Array.from(block.matchAll(NSU_RE)).map((m) => m[1]);
      // pega o primeiro número 10-13 dígitos que não esteja dentro de timestamp
      nsu = allNsu[0] || `${data}-${i}`;
    }

    // Valores
    const moneys = block.match(MONEY_RE);
    if (!moneys || moneys.length < 2) continue;

    const vals = moneys.map(parseValor);
    let valorBruto = 0;
    let taxa = 0;
    let valorLiquido = 0;

    if (vals.length >= 3) {
      const last3 = vals.slice(-3);
      valorBruto = last3[0];
      taxa = last3[1];
      valorLiquido = last3[2];
      if (Math.abs(valorBruto - taxa - valorLiquido) > 0.05) {
        // fallback: assume primeiro=bruto, último=líquido
        valorBruto = last3[0];
        valorLiquido = last3[last3.length - 1];
        taxa = Math.max(0, valorBruto - valorLiquido);
      }
    } else {
      // 2 valores: assume bruto + líquido
      const a = Math.max(...vals);
      const b = Math.min(...vals);
      valorBruto = a;
      valorLiquido = b;
      taxa = Math.max(0, a - b);
    }

    if (valorLiquido <= 0 || valorBruto <= 0) continue;

    const bandeira = detectBandeira(block);
    const tipo = detectTipo(block);
    const parcelasMatch = block.match(PARCELAS_RE);
    const parcelas = parcelasMatch ? parseInt(parcelasMatch[1], 10) : undefined;
    const externalRef = `PAGB-${nsu}`;

    if (seen.has(externalRef)) continue;
    seen.add(externalRef);

    sales.push({
      id: `pagb-${i}-${nsu}`,
      data,
      nsu,
      bandeira,
      tipo,
      status,
      valorBruto,
      taxa,
      valorLiquido,
      externalRef,
      raw: block.slice(0, 300),
      parcelas,
    });
  }

  return sales;
}
