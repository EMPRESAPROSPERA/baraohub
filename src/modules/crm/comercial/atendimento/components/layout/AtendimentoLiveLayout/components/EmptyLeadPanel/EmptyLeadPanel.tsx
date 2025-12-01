import React from 'react';
import { User } from 'lucide-react';

export const EmptyLeadPanel: React.FC = () => {
  return (
    <div className="h-full flex items-center justify-center bg-background p-8">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 mx-auto mb-6 bg-muted/50 rounded-full flex items-center justify-center border-2 border-dashed border-muted-foreground/20">
          <User className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Selecione uma conversa
        </h3>
        <p className="text-sm text-muted-foreground">
          para ver os detalhes do lead
        </p>
      </div>
    </div>
  );
};

