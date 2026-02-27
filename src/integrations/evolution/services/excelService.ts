
import * as XLSX from 'xlsx';
import { ApiResponse } from "@/core/types";
import type { ProcessedLead } from "@/modules/comercial/disparo/_base/types";

export class ExcelService {
  static async processExcelFile(file: File): Promise<ApiResponse<ProcessedLead[]>> {
    try {
      console.log('ExcelService: Processando arquivo:', file.name);
      
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawData = XLSX.utils.sheet_to_json(worksheet);

      const processedData = rawData.map((row: unknown, index: number) => ({
        id: `lead-${Date.now()}-${index}`,
        NOME: row.NOME || '',
        TELEFONE: row.TELEFONE || '',
        EMAIL: row.EMAIL || '',
        PRODUTO: row.PRODUTO || '',
        STATUS: row.STATUS || '',
        RESPONSAVEL: row.RESPONSAVEL || '',
        MOTIVO: row.MOTIVO || '',
        ESTADO: row.ESTADO || '',
        CIDADE: row.CIDADE || '',
        OBS: row.OBS || ''
      })) as ProcessedLead[];

      console.log('ExcelService: Dados processados:', processedData.length, 'registros');
      
      return { 
        data: processedData, 
        success: true 
      };
    } catch (error: unknown) {
      console.error('ExcelService: Erro ao processar:', error);
      return { 
        data: [], 
        error: error.message || 'Erro ao processar arquivo Excel',
        success: false 
      };
    }
  }

  static validateExcelData(data: ProcessedLead[]): string[] {
    const errors: string[] = [];

    if (data.length === 0) {
      errors.push('Arquivo Excel está vazio');
      return errors;
    }

    const invalidRows = data.filter(row => !row.NOME || !row.TELEFONE);
    if (invalidRows.length > 0) {
      errors.push(`${invalidRows.length} linha(s) sem nome ou telefone`);
    }

    return errors;
  }
}
