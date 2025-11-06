
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from "@/core/ui/hooks/useToast";

export interface ExcelLead {
  NOME: string;
  TELEFONE: string;
  PRODUTO: string;
  STATUS: string;
  RESPONSAVEL: string;
  MOTIVO: string;
  ESTADO: string;
  CIDADE: string;
  OBS: string;
}

const requiredColumns = [
  'NOME', 'TELEFONE', 'PRODUTO', 'STATUS', 
  'RESPONSAVEL', 'MOTIVO', 'ESTADO', 'CIDADE', 'OBS'
];

export const useExcelUpload = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedData, setProcessedData] = useState<ExcelLead[]>([]);
  const { toast } = useToast();

  const processExcelFile = async (file: File): Promise<ExcelLead[]> => {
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

      const leads: ExcelLead[] = [];
      
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        const lead: any = {};
        
        headers.forEach((header, index) => {
          if (requiredColumns.includes(header)) {
            lead[header] = row[index] ? String(row[index]).trim() : '';
          }
        });

        // Validar dados obrigatórios
        if (!lead.NOME || !lead.TELEFONE) {
          console.warn(`Linha ${i + 1} ignorada: Nome ou telefone em branco`);
          continue;
        }

        // Limpar e formatar telefone
        if (lead.TELEFONE) {
          lead.TELEFONE = String(lead.TELEFONE).replace(/\D/g, '');
          if (lead.TELEFONE.length < 10) {
            console.warn(`Linha ${i + 1}: Telefone muito curto - ${lead.TELEFONE}`);
            continue;
          }
        }

        leads.push(lead as ExcelLead);
      }

      if (leads.length === 0) {
        throw new Error('Nenhum lead válido encontrado na planilha');
      }

      setProcessedData(leads);
      
      toast({
        title: "Planilha processada com sucesso!",
        description: `${leads.length} leads válidos encontrados.`,
      });

      return leads;
      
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

  const validateLeadData = (lead: ExcelLead): string[] => {
    const errors: string[] = [];
    
    if (!lead.NOME?.trim()) errors.push('Nome é obrigatório');
    if (!lead.TELEFONE?.trim()) errors.push('Telefone é obrigatório');
    if (lead.TELEFONE && lead.TELEFONE.length < 10) errors.push('Telefone deve ter pelo menos 10 dígitos');
    if (!lead.PRODUTO?.trim()) errors.push('Produto é obrigatório');
    if (!lead.STATUS?.trim()) errors.push('Status é obrigatório');
    
    return errors;
  };

  const clearProcessedData = () => {
    setProcessedData([]);
  };

  return {
    processExcelFile,
    validateLeadData,
    clearProcessedData,
    isProcessing,
    processedData
  };
};
