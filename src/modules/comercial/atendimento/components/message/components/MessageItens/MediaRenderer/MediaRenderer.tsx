import React from 'react';
import { ImageRenderer } from '../ImageRenderer';
import { DocumentRenderer } from '../DocumentRenderer';
import { VideoRenderer } from '../VideoRenderer';
import { AudioRenderer } from '../AudioRenderer';
import { EncryptedMediaRenderer } from '../EncryptedMediaRenderer';
import { MediaRendererProps } from '../../../utils/types';

export const MediaRenderer = React.memo(({ message }: MediaRendererProps) => {
  if (!message.msg_type || !message.attachments) return null;

  const attachment = Array.isArray(message.attachments)
    ? message.attachments[0]
    : message.attachments;

  const type = message.msg_type;
  const isWhatsAppLink = attachment?.url?.includes('mmg.whatsapp.net');
  const isEncrypted = attachment?.url?.includes('mmg.whatsapp.net') || 
                     attachment?.mediaKey || 
                     attachment?.fileEncSha256 ||
                     (attachment?.url && !attachment?.url?.includes('.supabase.co') && !attachment?.url?.includes('http'));

  if (!attachment?.url) return null;

  // Se for mídia criptografada, usar EncryptedMediaRenderer
  if (isEncrypted) {
    return <EncryptedMediaRenderer 
      message={{
        id: message.id || '',
        conversation_id: message.conversation_id,
        message: message.msg_content || '',
        sender_type: message.sender_type || 'client',
        timestamp: message.timestamp || new Date().toISOString(),
        message_type: message.msg_type,
        attachments: message.attachments,
        sender_name: undefined,
        wa_timestamp: null,
        is_read: false,
        from_agent: false
      }}
      attachment={attachment} 
      messageType={type as 'image' | 'video' | 'audio' | 'document'} 
    />;
  }

  // Se não for criptografada, usar os renderers normais
  switch (type) {
    case 'image':
      return <ImageRenderer attachment={attachment} />;
    case 'document':
      return <DocumentRenderer attachment={attachment} isWhatsAppLink={isWhatsAppLink} />;
    case 'video':
      return <VideoRenderer attachment={attachment} isWhatsAppLink={isWhatsAppLink} />;
    case 'audio':
      return <AudioRenderer attachment={attachment} isWhatsAppLink={isWhatsAppLink} />;
    default:
      return null;
  }
});

MediaRenderer.displayName = 'MediaRenderer';
