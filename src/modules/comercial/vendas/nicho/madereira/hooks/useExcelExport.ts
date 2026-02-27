
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from "@/core/ui/hooks/useToast";
import { useFunnelStages } from '@/modules/comercial/crm/nicho/madereira/hooks/useFunnelStages';
import { useFunnelWithStages } from '@/modules/comercial/crm/nicho/madereira/hooks/useFunnels';

export interface ExcelDeal {
  NOME_CLIENTE: string;
  EMAIL: string;
  TELEFONE: string;
  VALOR: number;
  ETAPA: string;
  PRIORIDADE: string;
  DATA_PREVISTA: string;
  DESCRICAO: string;
}

const requiredColumns = [
  'NOME_CLIENTE', 'EMAIL', 'TELEFONE', 'VALOR', 
  'ETAPA', 'PRIORIDADE', 'DATA_PREVISTA', 'DESCRICAO'
];

export const useExcelExport = (funnelId?: string) => {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();
  const { data: funnelWithStages } = useFunnelWithStages(funnelId);

  const exportModelSheet = async (): Promise<void> => {
    setIsExporting(true);
    
    try {
      if (!funnelId) {
        throw new Error('Nenhum funil selecionado para exportar o modelo');
      }

      if (!funnelWithStages || !funnelWithStages.stages || funnelWithStages.stages.length === 0) {
        throw new Error('Funil não possui etapas configuradas');
      }

      // Gerar dados de exemplo com as etapas reais do funil
      const stages = funnelWithStages.stages;
      const sampleData: ExcelDeal[] = [
        {
          NOME_CLIENTE: 'João Silva',
          EMAIL: 'joao@exemplo.com',
          TELEFONE: '11999999999',
          VALOR: 5000,
          ETAPA: stages[0]?.name || 'lead',
          PRIORIDADE: 'medium',
          DATA_PREVISTA: '2024-12-31',
          DESCRICAO: 'Interessado no produto X'
        },
        {
          NOME_CLIENTE: 'Maria Santos',
          EMAIL: 'maria@exemplo.com',
          TELEFONE: '11888888888',
          VALOR: 7500,
          ETAPA: stages[1]?.name || 'qualified',
          PRIORIDADE: 'high',
          DATA_PREVISTA: '2024-11-15',
          DESCRICAO: 'Cliente qualificado via WhatsApp'
        }
      ];

      // Criar workbook
      const workbook = XLSX.utils.book_new();
      
      // Criar planilha com dados de exemplo
      const worksheet = XLSX.utils.json_to_sheet(sampleData);
      
      // Definir larguras das colunas
      const columnWidths = [
        { wch: 20 }, // NOME_CLIENTE
        { wch: 25 }, // EMAIL
        { wch: 15 }, // TELEFONE
        { wch: 12 }, // VALOR
        { wch: 15 }, // ETAPA
        { wch: 12 }, // PRIORIDADE
        { wch: 15 }, // DATA_PREVISTA
        { wch: 30 }  // DESCRICAO
      ];
      worksheet['!cols'] = columnWidths;

      // Adicionar comentários nas células de cabeçalho com as etapas disponíveis
      const stagesList = stages.map(s => s.name).join(', ');
      const headerComments = {
        A1: 'Nome completo do cliente (obrigatório)',
        B1: 'Email do cliente (opcional)',
        C1: 'Telefone com DDD (obrigatório)',
        D1: 'Valor do negócio em reais (obrigatório)',
        E1: `Etapas disponíveis para este funil: ${stagesList}`,
        F1: 'Prioridade: low, medium, high, urgent',
        G1: 'Data prevista de fechamento (YYYY-MM-DD)',
        H1: 'Descrição ou observações do negócio'
      };
      
      // Nome da planilha específico do funil
      const sheetName = `${funnelWithStages.name} - Modelo`;
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      
      // Gerar arquivo e fazer download
      const fileName = `modelo-${funnelWithStages.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().getTime()}.xlsx`;
      XLSX.writeFile(workbook, fileName);
      
      toast({
        title: "Modelo exportado com sucesso!",
        description: `Arquivo ${fileName} foi baixado para o funil "${funnelWithStages.name}".`,
      });
      
    } catch (error: unknown) {
      console.error('Erro ao exportar modelo:', error);
      toast({
        title: "Erro ao exportar modelo",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return {
    exportModelSheet,
    isExporting,
    canExport: !!funnelId && !!funnelWithStages
  };
};
