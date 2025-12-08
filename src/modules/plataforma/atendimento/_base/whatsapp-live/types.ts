export interface LiveConversation extends ChatConversation {
  conv_type?: 'individual' | 'group';
  conv_tags?: string[];
  conv_status?: string;
  conv_assigned_to?: string;
}

export interface ConversationSelection {
  conversationId: string;
  action?: 'view' | 'assign' | 'transfer';
  jid?: string;
  lid?: string;
  instance: string;
  name?: string;
  pushName?: string;
  isGroup?: boolean;
  participantCount?: number;
  profilePicUrl?: string;
}
