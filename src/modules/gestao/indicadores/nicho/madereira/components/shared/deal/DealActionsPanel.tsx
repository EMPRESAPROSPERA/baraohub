/**
 * Deal Actions Panel - Indicadores
 */

import { Card, CardContent } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Phone, MessageSquare, Mail, MoreHorizontal } from "lucide-react";

export interface DealActionsPanelProps {
  dealId?: string;
  dealTitle?: string;
  dealValue?: number;
  companyName?: string;
  onAction?: (action: string) => void;
}

export const DealActionsPanel = ({ 
  dealId, 
  dealTitle,
  dealValue,
  companyName,
  onAction 
}: DealActionsPanelProps) => {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-wrap gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onAction?.('call')}
          >
            <Phone className="h-4 w-4 mr-1" />
            Ligar
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onAction?.('whatsapp')}
          >
            <MessageSquare className="h-4 w-4 mr-1" />
            WhatsApp
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onAction?.('email')}
          >
            <Mail className="h-4 w-4 mr-1" />
            Email
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onAction?.('more')}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default DealActionsPanel;
