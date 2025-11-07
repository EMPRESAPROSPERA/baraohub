
import { useState, useCallback } from 'react';
import { ExcelService } from '@/integrations/evolution';
import { ProcessedLead } from '../types';
import { useToast } from "@/core/ui/hooks/useToast";

export const useExcelProcessing = () => {
  const [processedData, setProcessedData] = useState<ProcessedLead[] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const processExcelFile = useCallback(async (file: File) => {
    setIsProcessing(true);
    
    try {
      const result = await ExcelService.processExcelFile(file);
      
      if (!result.success) {
        throw new Error(result.error || 'Erro ao processar arquivo');
      }

      // Validar dados processados
      const validationErrors = await ExcelService.validateExcelData(result.data);
      if (validationErrors.length > 0) {
        toast({
          title: "⚠️ Problemas encontrados",
          description: validationErrors.join(', '),
          variant: "destructive",
        });
      }

      setProcessedData(result.data);
      
      toast({
        title: "📊 Arquivo processado!",
        description: `${result.data.length} leads processados com sucesso.`,
      });
    } catch (error: any) {
      console.error('Erro ao processar arquivo:', error);
      toast({
        title: "Erro ao processar arquivo",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [toast]);

  const clearProcessedData = useCallback(() => {
    setProcessedData(null);
  }, []);

  return {
    processExcelFile,
    processedData,
    isProcessing,
    clearProcessedData
  };
};
