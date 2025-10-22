import React from 'react';

export const ChatColumnEmpty: React.FC = () => {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center text-muted-foreground">
        <div className="text-6xl mb-4">💬</div>
        <p className="text-lg font-medium">Selecione uma conversa com WhatsApp</p>
        <p className="text-sm mt-2">
          É necessário que a conversa possua `wa_instance_name` e `wa_remote_jid` válidos
        </p>
      </div>
    </div>
  );
};

