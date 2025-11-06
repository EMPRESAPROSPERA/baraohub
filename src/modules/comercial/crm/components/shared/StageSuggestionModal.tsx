import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { CheckCircle, AlertTriangle, X, ArrowRight, Lightbulb } from 'lucide-react';
import { useStageSimilarity } from '../../hooks/useStageSimilarity';

interface StageMappingIssue {
  rowIndex: number;
  inputStage: string;
  clientName: string;
  funnel: string;
}

interface StageSuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  issues: StageMappingIssue[];
  validStages: string[];
  onResolveIssue: (rowIndex: number, selectedStage: string | null) => void;
  onResolveAll: (resolutions: Record<number, string | null>) => void;
}

export const StageSuggestionModal = ({ 
  isOpen, 
  onClose, 
  issues, 
  validStages,
  onResolveIssue,
  onResolveAll
}: StageSuggestionModalProps) => {
  const [resolutions, setResolutions] = useState<Record<number, string | null>>({});
  const { findStageSuggestions, getBestSuggestion } = useStageSimilarity();

  // Auto-aplicar sugestões automáticas ao abrir
  React.useEffect(() => {
    if (isOpen && issues.length > 0) {
      const autoResolutions: Record<number, string | null> = {};
      
      issues.forEach(issue => {
        const bestSuggestion = getBestSuggestion(issue.inputStage, validStages);
        if (bestSuggestion && bestSuggestion.similarity >= 80) {
          autoResolutions[issue.rowIndex] = bestSuggestion.stage;
        }
      });
      
      setResolutions(autoResolutions);
    }
  }, [isOpen, issues, validStages, getBestSuggestion]);

  const handleStageSelection = (rowIndex: number, stage: string | null) => {
    setResolutions(prev => ({
      ...prev,
      [rowIndex]: stage
    }));
  };

  const handleAcceptSuggestion = (rowIndex: number, suggestion: string) => {
    handleStageSelection(rowIndex, suggestion);
  };

  const handleSkipLead = (rowIndex: number) => {
    handleStageSelection(rowIndex, null);
  };

  const handleApplyAll = () => {
    onResolveAll(resolutions);
    onClose();
  };

  const pendingIssues = issues.filter(issue => !(issue.rowIndex in resolutions));
  const resolvedCount = Object.keys(resolutions).length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            Etapas Não Reconhecidas
            <Badge variant="outline" className="ml-2">
              {resolvedCount}/{issues.length} resolvidas
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <Lightbulb className="h-4 w-4" />
            <AlertDescription>
              Algumas etapas da planilha não foram encontradas no funil selecionado. 
              Revise as sugestões abaixo e escolha como proceder com cada lead.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            {issues.map((issue) => {
              const suggestions = findStageSuggestions(issue.inputStage, validStages, 3);
              const bestSuggestion = suggestions[0];
              const resolution = resolutions[issue.rowIndex];
              const isResolved = issue.rowIndex in resolutions;

              return (
                <div 
                  key={issue.rowIndex} 
                  className={`border rounded-lg p-4 ${
                    isResolved ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="bg-background dark:bg-background">
                          Linha {issue.rowIndex + 1}
                        </Badge>
                        <span className="font-medium">{issue.clientName}</span>
                      </div>
                      <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                        Funil: <span className="font-medium">{issue.funnel}</span>
                      </div>
                    </div>
                    {isResolved && (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    )}
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="destructive">
                        Etapa não encontrada: "{issue.inputStage}"
                      </Badge>
                      {resolution && (
                        <>
                          <ArrowRight className="h-4 w-4 text-gray-400" />
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            {resolution === null ? 'Lead ignorado' : `Mapeado para: "${resolution}"`}
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>

                  {!isResolved && (
                    <div className="space-y-3">
                      {/* Sugestões automáticas */}
                      {suggestions.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Sugestões baseadas em similaridade:</h4>
                          <div className="flex flex-wrap gap-2">
                            {suggestions.map((suggestion, idx) => (
                              <Button
                                key={idx}
                                variant="outline"
                                size="sm"
                                onClick={() => handleAcceptSuggestion(issue.rowIndex, suggestion.stage)}
                                className={`text-xs ${
                                  idx === 0 ? 'border-blue-300 bg-blue-50' : ''
                                }`}
                              >
                                {suggestion.stage}
                                <Badge variant="secondary" className="ml-1 text-xs">
                                  {suggestion.similarity}%
                                </Badge>
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Seleção manual */}
                      <div>
                        <h4 className="text-sm font-medium mb-2">Ou escolha manualmente:</h4>
                        <Select onValueChange={(value) => handleStageSelection(issue.rowIndex, value)}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecione uma etapa do funil..." />
                          </SelectTrigger>
                          <SelectContent>
                            {validStages.map((stage) => (
                              <SelectItem key={stage} value={stage}>
                                {stage}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Ações */}
                      <div className="flex gap-2 pt-2">
                        {bestSuggestion && (
                          <Button
                            size="sm"
                            onClick={() => handleAcceptSuggestion(issue.rowIndex, bestSuggestion.stage)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            ? Aceitar "{bestSuggestion.stage}"
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSkipLead(issue.rowIndex)}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Ignorar Lead
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button 
              onClick={handleApplyAll}
              disabled={resolvedCount === 0}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
            >
              Aplicar Resoluções ({resolvedCount})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};