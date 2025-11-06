
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Upload, Users, Eye, Loader2 } from 'lucide-react';
import { ProcessedLead } from '../../types';

interface LeadUploadProps {
  processedData: ProcessedLead[] | null;
  isProcessing: boolean;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onPreviewLeads: () => void;
}

export const LeadUpload: React.FC<LeadUploadProps> = ({
  processedData,
  isProcessing,
  onFileUpload,
  onPreviewLeads
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>?? Importação de Leads</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
          <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mb-4">
            Faça upload da planilha com os leads para disparo
          </p>
          <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mb-4">
            Colunas: NOME, TELEFONE, EMAIL (opcional), PRODUTO, STATUS, RESPONSAVEL, MOTIVO, ESTADO, CIDADE, OBS
          </p>
          
          <input
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            id="excel-upload"
            onChange={onFileUpload}
            disabled={isProcessing}
          />
          
          <Button
            variant="outline"
            onClick={() => document.getElementById('excel-upload')?.click()}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              'Selecionar Planilha Excel'
            )}
          </Button>
        </div>

        {processedData && processedData.length > 0 && (
          <div className="flex items-center justify-between bg-green-50 p-4 rounded-lg">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium">
                {processedData.length} leads processados
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onPreviewLeads}
            >
              <Eye className="h-4 w-4 mr-1" />
              Visualizar Leads
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
