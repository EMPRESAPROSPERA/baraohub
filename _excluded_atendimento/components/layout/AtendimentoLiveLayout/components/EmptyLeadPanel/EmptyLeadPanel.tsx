import React from 'react';

export const EmptyLeadPanel: React.FC = () => {
  return (
    <div className="h-full flex items-center justify-center text-muted-foreground bg-muted/30 dark:bg-muted/20 dark:bg-gray-900">
      <div className="text-center">
        <div className="w-12 h-12 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </div>
        <p className="font-medium">Selecione uma conversa</p>
        <p className="text-sm">para ver os detalhes do lead</p>
      </div>
    </div>
  );
};

