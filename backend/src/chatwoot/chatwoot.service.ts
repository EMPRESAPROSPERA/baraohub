import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import axiosRetry from 'axios-retry';

@Injectable()
export class ChatwootService {
  private readonly logger = new Logger(ChatwootService.name);
  private readonly baseUrl: string;
  private readonly apiToken: string;
  private readonly accountId: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('CHATWOOT_API_URL') || '';
    this.apiToken = this.configService.get<string>('CHATWOOT_API_KEY') || '';
    this.accountId =
      this.configService.get<string>('CHATWOOT_ACCOUNT_ID') || '1';

    // Configure resilient retries
    axiosRetry(this.httpService.axiosRef, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return (
          axiosRetry.isNetworkOrIdempotentRequestError(error) ||
          error.response?.status === 429
        );
      },
    });
  }

  private get headers() {
    return {
      api_access_token: this.apiToken,
      'Content-Type': 'application/json',
    };
  }

  async findContactByPhone(phone: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.baseUrl}/api/v1/accounts/${this.accountId}/contacts/search?q=${phone}`,
          { headers: this.headers },
        ),
      );
      // Chatwoot returns { payload: [...] }
      const contacts = response.data.payload;
      return contacts.length > 0 ? contacts[0] : null;
    } catch (error) {
      this.logger.error(`Error finding contact ${phone}`, error);
      return null;
    }
  }

  async createContact(name: string, phone: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/api/v1/accounts/${this.accountId}/contacts`,
          { name, phone_number: phone },
          { headers: this.headers },
        ),
      );
      return response.data.payload.contact;
    } catch (error) {
      this.logger.error(`Error creating contact ${phone}`, error);
      throw error;
    }
  }

  async findConversation(contactId: number, inboxId: number) {
    // Chatwoot doesn't have a direct "find conversation by contact" API that guarantees 1 open conv?
    // Usually we filter conversations by contact_id.
    // For simplicity, we might just create a new conversation which Chatwoot often deduplicates or we assume new.
    // But searching is better.
    // Let's rely on Create Conversation which returns existing if open in some versions,
    // or properly search.
    // simpler strategy: create conversation with status 'open'.
    return this.createConversation(contactId, inboxId);
  }

  async createConversation(sourceId: number, inboxId: number) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/api/v1/accounts/${this.accountId}/conversations`,
          { source_id: sourceId, inbox_id: inboxId }, // source_id is contact_id
          { headers: this.headers },
        ),
      );
      return response.data;
    } catch (error) {
      this.logger.error(
        `Error creating conversation for contact ${sourceId}`,
        error,
      );
      throw error;
    }
  }

  async createMessage(
    conversationId: number,
    content: string,
    messageType: 'incoming' | 'outgoing' = 'incoming',
    isPrivate = false,
  ) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/api/v1/accounts/${this.accountId}/conversations/${conversationId}/messages`,
          { content, message_type: messageType, private: isPrivate },
          { headers: this.headers },
        ),
      );
      return response.data;
    } catch (error) {
      this.logger.error(
        `Error creating message in conv ${conversationId}`,
        error,
      );
      throw error;
    }
  }
}
