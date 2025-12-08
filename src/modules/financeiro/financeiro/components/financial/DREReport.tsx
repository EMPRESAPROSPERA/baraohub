
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { useDREReports } from '@/modules/financeiro/financeiro/hooks/useFinancialReports';
import { formatCurrency } from '../../utils/formatters';
// Nota: exportToPDF e exportToExcel devem ser implementados localmente se necess�rio
import { Download, FileSpreadsheet, Loader2, TrendingUp, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface DREReportProps {
  startDate?: string;
  endDate?: string;
}

export const DREReport = ({ startDate, endDate }: DREReportProps) => {
  const { data: dreData, isLoading, error } = useDREReports(startDate, endDate);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      await exportToPDF('dre-report', 'DRE-Relatorio');
      toast.success('Relat�rio DRE exportado em PDF!');
    } catch (error) {
      toast.error('Erro ao exportar PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = () => {
    try {
      if (!dreData || dreData.length === 0) {
        toast.error('N�o h� dados para exportar');
        return;
      }

      const excelData = dreData.map(item => ({
        'Per�odo': item.month,
        'Receita Bruta': item.receita_bruta,
        'Custos Diretos': item.custos_diretos,
        'Lucro Bruto': item.lucro_bruto,
        'Despesas Operacionais': item.despesas_operacionais,
        'Lucro L�quido': item.lucro_liquido,
        'Margem Bruta (%)': item.receita_bruta > 0 ? ((item.lucro_bruto / item.receita_bruta) * 100).toFixed(2) : '0',
        'Margem L�quida (%)': item.receita_bruta > 0 ? ((item.lucro_liquido / item.receita_bruta) * 100).toFixed(2) : '0',
      }));

      exportToExcel(excelData, 'DRE-Relatorio', 'DRE');
      toast.success('Relat�rio DRE exportado em Excel!');
    } catch (error) {
      toast.error('Erro ao exportar Excel');
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            Carregando DRE...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (error || !dreData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-red-600">Erro ao carregar DRE</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground dark:text-muted-foreground/80">
            N�o foi poss�vel carregar os dados do relat�rio DRE.
          </p>
        </CardContent>
      </Card>
    );
  }

  const latestDRE = dreData[0];
  const previousDRE = dreData[1];

  return (
    <div className="space-y-6">
      {/* Bot�es de Exporta��o */}
      <div className="flex gap-2 justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportExcel}
          className="flex items-center gap-2"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Excel
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportPDF}
          disabled={isExporting}
          className="flex items-center gap-2"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          PDF
        </Button>
      </div>

      {/* Relat�rio DRE */}
      <Card id="dre-report">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>DRE - Demonstrativo de Resultado do Exerc�cio</span>
            {latestDRE && (
              <span className="text-sm font-normal text-muted-foreground dark:text-muted-foreground/80">
                {latestDRE.month}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {latestDRE ? (
            <div className="space-y-4">
              {/* Receita Bruta */}
              <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg border">
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  <div>
                    <span className="font-semibold text-green-800">Receita Bruta</span>
                    {previousDRE && (
                      <div className="text-xs text-green-600">
                        {latestDRE.receita_bruta > previousDRE.receita_bruta ? '+' : ''}
                        {formatCurrency(latestDRE.receita_bruta - previousDRE.receita_bruta)} vs m�s anterior
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-xl font-bold text-green-600">
                  {formatCurrency(latestDRE.receita_bruta)}
                </span>
              </div>

              {/* Custos Diretos */}
              <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg border">
                <div className="flex items-center gap-3">
                  <TrendingDown className="h-5 w-5 text-orange-600" />
                  <span className="font-semibold text-orange-800">(-) Custos Diretos</span>
                </div>
                <span className="text-xl font-bold text-orange-600">
                  {formatCurrency(latestDRE.custos_diretos)}
                </span>
              </div>

              {/* Lucro Bruto */}
              <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg border">
                <div>
                  <span className="font-semibold text-blue-800">= Lucro Bruto</span>
                  <div className="text-xs text-blue-600">
                    Margem: {latestDRE.receita_bruta > 0 
                      ? ((latestDRE.lucro_bruto / latestDRE.receita_bruta) * 100).toFixed(1) 
                      : '0'}%
                  </div>
                </div>
                <span className="text-xl font-bold text-blue-600">
                  {formatCurrency(latestDRE.lucro_bruto)}
                </span>
              </div>

              {/* Despesas Operacionais */}
              <div className="flex justify-between items-center p-4 bg-red-50 rounded-lg border">
                <span className="font-semibold text-red-800">(-) Despesas Operacionais</span>
                <span className="text-xl font-bold text-red-600">
                  {formatCurrency(latestDRE.despesas_operacionais)}
                </span>
              </div>

              <hr className="border-2 border-gray-300" />

              {/* Lucro L�quido */}
              <div className="flex justify-between items-center p-6 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border-2">
                <div>
                  <span className="text-lg font-bold text-purple-800">= Lucro L�quido</span>
                  <div className="text-sm text-purple-600">
                    Margem: {latestDRE.receita_bruta > 0 
                      ? ((latestDRE.lucro_liquido / latestDRE.receita_bruta) * 100).toFixed(1) 
                      : '0'}%
                  </div>
                </div>
                <span className={`text-2xl font-bold ${
                  latestDRE.lucro_liquido >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formatCurrency(latestDRE.lucro_liquido)}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground dark:text-muted-foreground/70">
                Nenhum dado encontrado para o per�odo selecionado.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hist�rico DRE */}
      {dreData.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Hist�rico DRE - �ltimos Meses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Per�odo</th>
                    <th className="text-right py-2">Receita</th>
                    <th className="text-right py-2">Custos</th>
                    <th className="text-right py-2">L. Bruto</th>
                    <th className="text-right py-2">Despesas</th>
                    <th className="text-right py-2">L. L�quido</th>
                    <th className="text-right py-2">Margem</th>
                  </tr>
                </thead>
                <tbody>
                  {dreData.slice(0, 6).map((item, index) => (
                    <tr key={index} className="border-b hover:bg-muted/30 dark:bg-muted/20">
                      <td className="py-3 font-medium">{item.month}</td>
                      <td className="text-right text-green-600">
                        {formatCurrency(item.receita_bruta)}
                      </td>
                      <td className="text-right text-orange-600">
                        {formatCurrency(item.custos_diretos)}
                      </td>
                      <td className="text-right text-blue-600">
                        {formatCurrency(item.lucro_bruto)}
                      </td>
                      <td className="text-right text-red-600">
                        {formatCurrency(item.despesas_operacionais)}
                      </td>
                      <td className={`text-right font-semibold ${
                        item.lucro_liquido >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(item.lucro_liquido)}
                      </td>
                      <td className="text-right text-muted-foreground dark:text-muted-foreground/80">
                        {item.receita_bruta > 0 
                          ? ((item.lucro_liquido / item.receita_bruta) * 100).toFixed(1) 
                          : '0'}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
