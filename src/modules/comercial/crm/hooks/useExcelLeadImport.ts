import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';
import { useStageMapping } from '@/modules/comercial/crm/hooks/useStageMapping';
import { mapStageToFunnel, validateStageMapping, processStageBatch } from '@/utils/stageNormalizer';

export interface ExcelLeadData {
  NOME_CLIENTE: string;
  EMAIL: string;
  TELEFONE: string;
  VALOR: number;
  ETAPA: string;
  PRIORIDADE: string;
  DATA_PREVISTA: string;
  DESCRICAO: string;
}

export interface ValidationError {
  linha: number;
  campo: string;
  erro: string;
}

export interface StageMappingIssue {
  rowIndex: number;
  inputStage: string;
  clientName: string;
  funnel: string;
}

const requiredColumns = ['NOME_CLIENTE', 'TELEFONE', 'ETAPA'];

export const useExcelLeadImport = (funnelId?: string) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedData, setProcessedData] = useState<ExcelLeadData[]>([]);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [stageMappingIssues, setStageMappingIssues] = useState<StageMappingIssue[]>([]);
  const [pendingStageResolutions, setPendingStageResolutions] = useState<Record<number, string | null>>({});
  const { toast } = useToast();
  const { mapStageToFunnel, getValidStages, availableStages } = useStageMapping(funnelId);

  const validateDate = (dateStr: string): string | null => {
    if (!dateStr) return null;
    
    try {
      // Tenta converter formatos dd/mm/yyyy hh:mm:ss ou dd.mm.yyyy hh:mm:ss
      const cleanDate = String(dateStr).replace(/\./g, '/');
      const date = new Date(cleanDate);
      
      if (isNaN(date.getTime())) {
        return null;
      }
      
      return date.toISOString();
    } catch {
      return null;
    }
  };

  const processExcelFile = async (file: File): Promise<ExcelLeadData[]> => {
    setIsProcessing(true);
    setValidationErrors([]);
    setStageMappingIssues([]);
    
    try {
      if (!file) {
        throw new Error('Nenhum arquivo selecionado');
      }

      if (!funnelId) {
        throw new Error('Nenhum funil selecionado. Por favor, selecione um funil antes de importar.');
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

      if (jsonData.length > 501) {
        throw new Error('Máximo de 500 linhas permitidas por upload');
      }

      const headers = (jsonData[0] as string[]).map(h => String(h).toUpperCase().trim());
      const missingColumns = requiredColumns.filter(col => !headers.includes(col));
      
      if (missingColumns.length > 0) {
        throw new Error(`Colunas obrigatórias ausentes: ${missingColumns.join(', ')}`);
      }

      const leads: ExcelLeadData[] = [];
      const errors: ValidationError[] = [];
      const validStages = getValidStages();
      
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        const lead: any = {};
        
        headers.forEach((header, index) => {
          const validColumns = ['NOME_CLIENTE', 'EMAIL', 'TELEFONE', 'VALOR', 'ETAPA', 'PRIORIDADE', 'DATA_PREVISTA', 'DESCRICAO'];
          if (validColumns.includes(header)) {
            lead[header] = row[index] ? String(row[index]).trim() : '';
          }
        });

        // Validar campos obrigatórios
        if (!lead.NOME_CLIENTE?.trim()) {
          errors.push({ linha: i + 1, campo: 'NOME_CLIENTE', erro: 'Nome do cliente é obrigatório' });
          continue;
        }

        if (!lead.TELEFONE?.trim()) {
          errors.push({ linha: i + 1, campo: 'TELEFONE', erro: 'Telefone é obrigatório' });
          continue;
        }

        if (!lead.ETAPA?.trim()) {
          errors.push({ linha: i + 1, campo: 'ETAPA', erro: 'Etapa é obrigatória' });
          continue;
        }

        // Limpar e formatar telefone
        lead.TELEFONE = String(lead.TELEFONE).replace(/\D/g, '');
        if (lead.TELEFONE.length < 10) {
          errors.push({ linha: i + 1, campo: 'TELEFONE', erro: 'Telefone deve ter no mínimo 10 dígitos' });
          continue;
        }

        // Usar utilitário centralizado para mapeamento de stage
        if (lead.ETAPA?.trim()) {
          const stageValidation = validateStageMapping(lead.ETAPA, validStages, validStages[0]);
          lead.ETAPA = stageValidation.mapping.mapped;
          
          // Se não é uma correspondência exata ou do Kommo, adicionar aos problemas
          if (stageValidation.mapping.confidence === 'fallback' || 
              stageValidation.mapping.confidence === 'similarity') {
            setStageMappingIssues(prev => [...prev, {
              rowIndex: i - 1,
              inputStage: stageValidation.mapping.original,
              clientName: lead.NOME_CLIENTE,
              funnel: funnelId || 'Desconhecido'
            }]);
          }
          
          console.log(`📝 Stage mapeada (${stageValidation.mapping.confidence}): "${stageValidation.mapping.original}" -> "${stageValidation.mapping.mapped}"`);
        } else {
          lead.ETAPA = validStages[0] || 'LEAD';
          console.warn(`⚠️ Etapa vazia, usando primeira etapa: ${lead.ETAPA}`);
        }

        // Validar e converter valor
        if (lead.VALOR) {
          const numericValue = parseFloat(String(lead.VALOR).replace(/[^\d.,]/g, '').replace(',', '.'));
          if (isNaN(numericValue)) {
            lead.VALOR = 0;
          } else {
            lead.VALOR = numericValue;
          }
        } else {
          lead.VALOR = 0;
        }

        // Validar prioridade
        const validPriorities = ['low', 'medium', 'high', 'urgent'];
        const priorityMapping: Record<string, string> = {
          'baixa': 'low',
          'low': 'low',
          'média': 'medium',
          'media': 'medium',
          'medium': 'medium',
          'alta': 'high',
          'high': 'high',
          'urgente': 'urgent',
          'urgent': 'urgent'
        };
        
        const mappedPriority = priorityMapping[lead.PRIORIDADE?.toLowerCase()] || 'medium';
        lead.PRIORIDADE = mappedPriority;

        // Validar e converter data
        if (lead.DATA_PREVISTA) {
          const convertedDate = validateDate(lead.DATA_PREVISTA);
          if (!convertedDate) {
            errors.push({ linha: i + 1, campo: 'DATA_PREVISTA', erro: 'Formato de data inválido. Use dd/mm/yyyy ou dd.mm.yyyy' });
          } else {
            lead.DATA_PREVISTA = convertedDate;
          }
        }

        // Campos opcionais
        lead.EMAIL = lead.EMAIL || '';
        lead.DESCRICAO = lead.DESCRICAO || '';

        leads.push(lead as ExcelLeadData);
      }

      setValidationErrors(errors);
      setProcessedData(leads);
      
      if (errors.length > 0) {
        toast({
          title: "Erros de validação encontrados",
          description: `${errors.length} erros encontrados. Verifique os dados e corrija antes de importar.`,
          variant: "destructive",
        });
      } else if (stageMappingIssues.length > 0) {
        toast({
          title: "Etapas não reconhecidas",
          description: `${stageMappingIssues.length} etapas precisam de revisão manual.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Planilha processada com sucesso!",
          description: `${leads.length} leads válidos encontrados e prontos para importação.`,
        });
      }

      return leads;
      
    } catch (error: any) {
      console.error('Erro ao processar planilha:', error);
      setProcessedData([]);
      setValidationErrors([]);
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
    setValidationErrors([]);
    setStageMappingIssues([]);
    setPendingStageResolutions({});
  };

  const resolveStageMappingIssues = (resolutions: Record<number, string | null>) => {
    // Aplicar resoluções aos dados processados
    const updatedData = processedData.map((lead, index) => {
      if (index in resolutions) {
        if (resolutions[index] === null) {
          // Lead deve ser ignorado - retornar null para filtrar depois
          return null;
        } else {
          // Aplicar nova etapa
          return { ...lead, ETAPA: resolutions[index]! };
        }
      }
      return lead;
    }).filter(lead => lead !== null) as ExcelLeadData[];

    setProcessedData(updatedData);
    setStageMappingIssues([]);
    setPendingStageResolutions({});

    const resolvedCount = Object.keys(resolutions).length;
    const ignoredCount = Object.values(resolutions).filter(v => v === null).length;
    
    toast({
      title: "Problemas de etapa resolvidos!",
      description: `${resolvedCount} resoluções aplicadas. ${ignoredCount} leads ignorados.`,
    });
  };

  const exportExcelModel = () => {
    const modelData = [
      ['NOME_CLIENTE', 'EMAIL', 'TELEFONE', 'VALOR', 'ETAPA', 'PRIORIDADE', 'DATA_PREVISTA', 'DESCRICAO'],
      ['João Silva', 'joao@email.com', '11999999999', '50000', 'lead', 'medium', '31/12/2024 15:30:00', 'Lead qualificado via site'],
      ['Maria Santos', 'maria@email.com', '11888888888', '75000', 'qualified', 'high', '15/01/2025 10:00:00', 'Interessada em consórcio auto'],
      ['Pedro Costa', '', '11777777777', '0', 'proposal', 'low', '', 'Aguardando documentação']
    ];

    const ws = XLSX.utils.aoa_to_sheet(modelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Modelo Leads');
    
    // Definir larguras das colunas
    ws['!cols'] = [
      { wch: 20 }, // NOME_CLIENTE
      { wch: 25 }, // EMAIL
      { wch: 15 }, // TELEFONE
      { wch: 12 }, // VALOR
      { wch: 12 }, // ETAPA
      { wch: 12 }, // PRIORIDADE
      { wch: 20 }, // DATA_PREVISTA
      { wch: 30 }  // DESCRICAO
    ];

    XLSX.writeFile(wb, 'modelo_importacao_leads.xlsx');
    
    toast({
      title: "Modelo baixado com sucesso!",
      description: "Use este modelo para estruturar sua planilha de leads.",
    });
  };

  return {
    processExcelFile,
    clearProcessedData,
    exportExcelModel,
    resolveStageMappingIssues,
    isProcessing,
    processedData,
    validationErrors,
    stageMappingIssues,
    availableStages: getValidStages(),
    canProcess: !!funnelId
  };
};
