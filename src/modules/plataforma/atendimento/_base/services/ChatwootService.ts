import { ChatwootConfig } from './CommunicationProviderManager';

export interface ChatwootConversation {
  id: number;
  inbox_id: number;
  status: 'open' | 'resolved' | 'pending' | 'snoozed';
  contact: {
    id: number;
    name: string;
    email: string;
    phone_number: string;
    thumbnail: string;
  };
  messages: ChatwootMessage[]; // Sometimes included or separate
  meta: {
    sender: {
      id: number;
      name: string;
      thumbnail: string;
    };
    assignee: {
      id: number;
      name: string;
    };
  };
  timestamp: number;
  unread_count: number;
}

export interface ChatwootMessage {
  id: number;
  content: string;
  message_type: 'incoming' | 'outgoing' | 'activity' | 'template'; // activity are systems
  content_type: 'text' | 'image' | 'file' | 'audio' | 'video';
  created_at: number;
  private: boolean;
  sender_id?: number; // Null for system?
  conversation_id: number;
  attachments: unknown[];
  sender?: {
    id: number;
    name: string;
    thumbnail: string;
  };
}

export class ChatwootService {
  public readonly config: ChatwootConfig;

  constructor(config: ChatwootConfig) {
    this.config = config;
  }

  private get headers() {
    return {
      'api_access_token': this.config.api_access_token,
      'Content-Type': 'application/json'
    };
  }

  private get baseUrl() {
    return this.config.base_url.replace(/\/$/, ''); // Remove trailing slash
  }

  /**
   * List conversations
   * @param status 'open' | 'resolved' | undefined (all)
   */
  async getConversations(status: 'open' | 'resolved' | 'all' = 'open'): Promise<ChatwootConversation[]> {
    try {
      let url = `${this.baseUrl}/api/v1/accounts/${this.config.account_id}/conversations`;
      if (status !== 'all') {
        url += `?status=${status}`;
      }

      const res = await fetch(url, { headers: this.headers });
      if (!res.ok) throw new Error(`Chatwoot API Error: ${res.status} ${res.statusText}`);

      const data = await res.json();
      return data.data.payload as ChatwootConversation[];
    } catch (e) {
      console.error('[ChatwootService] getConversations failed', e);
      throw e;
    }
  }

  async getMessages(conversationId: number): Promise<ChatwootMessage[]> {
    try {
      const url = `${this.baseUrl}/api/v1/accounts/${this.config.account_id}/conversations/${conversationId}/messages`;
      const res = await fetch(url, { headers: this.headers });
      
      if (!res.ok) throw new Error(`Chatwoot API Error: ${res.status}`);

      const data = await res.json();
      return data.payload as ChatwootMessage[];
    } catch (e) {
      console.error('[ChatwootService] getMessages failed', e);
      throw e;
    }
  }

  async sendMessage(conversationId: number, content: string, attachments?: File[]): Promise<ChatwootMessage> {
    try {
      const url = `${this.baseUrl}/api/v1/accounts/${this.config.account_id}/conversations/${conversationId}/messages`;
      
      let body: BodyInit;
      const requestHeaders: HeadersInit = {
        'api_access_token': this.config.api_access_token
      };

      // If we have attachments, use FormData
      if (attachments && attachments.length > 0) {
        const formData = new FormData();
        formData.append('content', content || '');
        // Chatwoot supports multiple attachments? Usually 'attachments[]'
        // But standard API docs usually say 'attachments' for each file or array.
        // Let's assume standard multiple file support if API allows, otherwise loop?
        // Chatwoot typically allows 1 file per message in some versions, but let's try array.
        attachments.forEach(file => {
          formData.append('attachments[]', file);
        });
        
        // When using FormData, do NOT set Content-Type
        body = formData;
      } else {
        requestHeaders['Content-Type'] = 'application/json';
        body = JSON.stringify({
          content,
          message_type: 'outgoing',
          private: false 
        });
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: requestHeaders,
        body: body
      });

      if (!res.ok) {
         const errorText = await res.text();
         throw new Error(`Chatwoot API Error: ${res.status} - ${errorText}`);
      }
      return await res.json();
    } catch (e) {
      console.error('[ChatwootService] sendMessage failed', e);
      throw e;
    }
  }
}
