import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from "@/core/ui/hooks/useToast";

export interface ExcelNegocioData {
  NOME_CLIENTE: string;
  EMAIL: string;
  TELEFONE: string;
  VALOR: number;
  ETAPA: string;
  PRIORIDADE: string;
  DATA_PREVISTA: string;
  DESCRICAO: string;
}

// Apenas campos realmente essenciais como obrigatórios
const requiredColumns = [
  'NOME_CLIENTE', 'TELEFONE', 'VALOR'
];

export const useExcelUploadNegocios = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedData, setProcessedData] = useState<ExcelNegocioData[]>([]);
  const { toast } = useToast();

  const processExcelFile = async (file: File): Promise<ExcelNegocioData[]> => {
    setIsProcessing(true);
    
    try {
      if (!file) {
        throw new Error('Nenhum arquivo selecionado');
      }

      if (!file.name.match(/\.(xlsx|xls)$/)) {
        throw new Error('Formato de arquivo não suportado. Use .xlsx ou .xls');
      }

      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        throw new Error('Arquivo Excel não contém planilhas');
      }

      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

      if (jsonData.length < 2) {
        throw new Error('Planilha deve conter pelo menos um cabeçalho e uma linha de dados');
      }

      const headers = (jsonData[0] as string[]).map(h => String(h).toUpperCase().trim());
      const missingColumns = requiredColumns.filter(col => !headers.includes(col));
      
      if (missingColumns.length > 0) {
        throw new Error(`Colunas obrigatórias ausentes: ${missingColumns.join(', ')}`);
      }

      const negocios: ExcelNegocioData[] = [];
      
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        const negocio: any = {};
        
        headers.forEach((header, index) => {
          const validColumns = ['NOME_CLIENTE', 'EMAIL', 'TELEFONE', 'VALOR', 'ETAPA', 'PRIORIDADE', 'DATA_PREVISTA', 'DESCRICAO'];
          if (validColumns.includes(header)) {
            negocio[header] = row[index] ? String(row[index]).trim() : '';
          }
        });

        // Validar apenas campos realmente obrigatórios
        if (!negocio.NOME_CLIENTE?.trim()) {
          console.warn(`Linha ${i + 1} ignorada: Nome do cliente em branco`);
          continue;
        }

        if (!negocio.TELEFONE?.trim()) {
          console.warn(`Linha ${i + 1} ignorada: Telefone em branco`);
          continue;
        }

        // Limpar e formatar telefone
        negocio.TELEFONE = String(negocio.TELEFONE).replace(/\D/g, '');
        if (negocio.TELEFONE.length < 10) {
          console.warn(`Linha ${i + 1}: Telefone muito curto - ${negocio.TELEFONE}, mas será processado`);
        }

        // Validar e converter valor - se não informado, usar 0
        if (negocio.VALOR) {
          const numericValue = parseFloat(String(negocio.VALOR).replace(/[^\d.,]/g, '').replace(',', '.'));
          if (isNaN(numericValue)) {
            console.warn(`Linha ${i + 1}: Valor inválido - ${negocio.VALOR}, usando 0`);
            negocio.VALOR = 0;
          } else {
            negocio.VALOR = numericValue;
          }
        } else {
          negocio.VALOR = 0;
        }

        // Validar etapa - usar valor padrão se não informado
        const validStages = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
        if (!negocio.ETAPA || !validStages.includes(negocio.ETAPA.toLowerCase())) {
          negocio.ETAPA = 'lead'; // Valor padrão
        } else {
          negocio.ETAPA = negocio.ETAPA.toLowerCase();
        }

        // Validar prioridade - usar valor padrão se não informado
        const validPriorities = ['low', 'medium', 'high', 'urgent'];
        if (!negocio.PRIORIDADE || !validPriorities.includes(negocio.PRIORIDADE.toLowerCase())) {
          negocio.PRIORIDADE = 'medium'; // Valor padrão
        } else {
          negocio.PRIORIDADE = negocio.PRIORIDADE.toLowerCase();
        }

        // Campos opcionais - não causar erro se estiverem vazios
        negocio.EMAIL = negocio.EMAIL || '';
        negocio.DATA_PREVISTA = negocio.DATA_PREVISTA || '';
        negocio.DESCRICAO = negocio.DESCRICAO || '';

        negocios.push(negocio as ExcelNegocioData);
      }

      if (negocios.length === 0) {
        throw new Error('Nenhum negócio válido encontrado na planilha. Verifique se as colunas obrigatórias (NOME_CLIENTE, TELEFONE, VALOR) estão preenchidas.');
      }

      setProcessedData(negocios);
      
      toast({
        title: "Planilha processada com sucesso!",
        description: `${negocios.length} negócios válidos encontrados. Campos obrigatórios: Nome do Cliente, Telefone e Valor.`,
      });

      return negocios;
      
    } catch (error: any) {
      console.error('Erro ao processar planilha:', error);
      setProcessedData([]);
      toast({
        title: "Erro ao processar planilha",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsProcessing(false);
    }
  };

  const clearProcessedData = () => {
    setProcessedData([]);
  };

  return {
    processExcelFile,
    clearProcessedData,
    isProcessing,
    processedData
  };
};