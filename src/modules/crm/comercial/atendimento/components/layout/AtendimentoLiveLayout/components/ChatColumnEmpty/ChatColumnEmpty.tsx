import React from 'react';

export const ChatColumnEmpty: React.FC = () => {
  return (
    <div className="flex-1 flex items-center justify-center bg-card">
      <div className="text-center">
        <div className="text-6xl mb-4">💬</div>
        <p className="text-lg font-medium text-foreground">Selecione uma conversa com WhatsApp</p>
        <p className="text-sm mt-2 text-muted-foreground">
          É necessário que a conversa possua `wa_instance_name` e `wa_remote_jid` válidos
        </p>
      </div>
    </div>
  );
};

