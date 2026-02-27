
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Copy, Eye, FileText, Image as ImageIcon } from 'lucide-react';
import { CampaignCreative, STATUS_COLORS, STATUS_LABELS } from "../../types/creative";
import { CreativeStatusButton } from './CreativeStatusButton';
import { getStatusColorClass } from '../../utils/stageUtils';

interface AdCreativeCardProps {
  creative: CampaignCreative;
  onView: (creative: CampaignCreative) => void;
  onRefresh?: () => void;
}

export const AdCreativeCard = ({ creative, onView, onRefresh }: AdCreativeCardProps) => {

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{creative.ad_name}</CardTitle>
          <div className="flex items-center gap-2">
            <Badge className={STATUS_COLORS[creative.workflow_status as keyof typeof STATUS_COLORS]}>
              {STATUS_LABELS[creative.workflow_status as keyof typeof STATUS_LABELS]}
            </Badge>
            <CreativeStatusButton
              currentStatus={creative.workflow_status as unknown}
              creativeId={creative.id}
              onStatusUpdate={onRefresh}
              variant="compact"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Copy className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Copy:</span>
            <Badge className={getStatusColorClass(creative.copy_status)}>
              {creative.copy_status === 'rascunho' ? 'Rascunho' :
               creative.copy_status === 'em_revisao' ? 'Em Revisão' :
               creative.copy_status === 'finalizado' ? 'Finalizado' : 'N/A'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Mídia:</span>
            <Badge className={getStatusColorClass(creative.midia_status)}>
              {creative.midia_status === 'rascunho' ? 'Rascunho' :
               creative.midia_status === 'em_revisao' ? 'Em Revisão' :
               creative.midia_status === 'finalizado' ? 'Finalizado' : 'N/A'}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {creative.pdf_planejamento_url && (
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="text-sm text-blue-600">PDF Planejamento</span>
            </div>
          )}
          {creative.media_url && (
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-green-600" />
              <span className="text-sm text-green-600">Mídia Anexada</span>
            </div>
          )}
          {creative.copy_text && (
            <div className="flex items-center gap-2">
              <Copy className="h-4 w-4 text-purple-600" />
              <span className="text-sm text-purple-600">Copy Criada</span>
            </div>
          )}
        </div>

        <div className="flex justify-between items-center pt-2">
          <div className="text-sm text-muted-foreground">
            Prioridade: {creative.priority} | Anúncio #{creative.ad_number}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onView(creative)}
            className="gap-2"
          >
            <Eye className="h-4 w-4" />
            Visualizar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
