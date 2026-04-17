/**
 * Parser para relatório detalhado do PagBank (PDF).
 * Extrai vendas individuais com data, NSU, bandeira, valor bruto, taxa e valor líquido.
 *
 * Estratégia: usa pdfjs-dist para extrair texto, depois aplica regex linha-a-linha.
 * Robusto contra layouts variáveis: identifica linhas que começam com data DD/MM/YYYY
 * seguidas por valores monetários no padrão BR.
 */
// @ts-ignore - legacy CJS build (v3) evita top-level await que quebra esbuild
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js';
// @ts-ignore - worker via Vite ?url import
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.js?url';

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = workerUrl;

export interface PagBankSale {
  id: string;
  data: string; // ISO
  nsu: string;
  bandeira: string;
  tipo: string; // crédito / débito / pix
  status: string;
  valorBruto: number;
  taxa: number;
  valorLiquido: number;
  externalRef: string;
  raw: string;
}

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

export async function parsePagBankPdf(buffer: ArrayBuffer): Promise<PagBankSale[]> {
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const allLines: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    // Agrupar items por Y aproximado para reconstruir linhas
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

    // Pular totais
    if (TOTAL_KEYWORDS.some((k) => lower.includes(k))) continue;

    // Atualizar data corrente se a linha começa por uma data isolada
    const dateMatch = line.match(DATE_RE);
    if (dateMatch) {
      const [, dd, mm, yyyy] = dateMatch;
      currentDate = `${yyyy}-${mm}-${dd}`;
    }

    // Pular linhas sem ao menos 2 valores monetários
    const moneys = line.match(MONEY_RE);
    if (!moneys || moneys.length < 2) continue;

    // Pular cancelados/estornados
    if (SKIP_KEYWORDS.some((k) => lower.includes(k))) continue;

    if (!currentDate && !dateMatch) continue;
    const data = dateMatch
      ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
      : currentDate;
    if (!data) continue;

    // Heurística: para vendas, geralmente temos 3 valores (bruto, taxa, líquido).
    // Se houver só 2, assumir bruto e líquido (taxa = bruto - líquido).
    let valorBruto = 0;
    let taxa = 0;
    let valorLiquido = 0;

    const vals = moneys.map(parseValor).filter((v) => v > 0);
    if (vals.length >= 3) {
      // Pegar os 3 últimos valores como bruto / taxa / líquido
      const last3 = vals.slice(-3);
      valorBruto = last3[0];
      taxa = last3[1];
      valorLiquido = last3[2];
      // Validação simples: bruto - taxa ≈ líquido
      if (Math.abs(valorBruto - taxa - valorLiquido) > 0.5) {
        // Tentar outra ordem: bruto / líquido (taxa por subtração)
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

  // Deduplicar por NSU (relatórios às vezes repetem em totalizações)
  const seen = new Set<string>();
  const unique: PagBankSale[] = [];
  for (const s of sales) {
    if (seen.has(s.externalRef)) continue;
    seen.add(s.externalRef);
    unique.push(s);
  }

  return unique;
}
