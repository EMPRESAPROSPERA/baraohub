import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  CreateThreadDto,
  CreateThreadResponseDto,
  FinancialAssistantAction,
  SendMessageDto,
  SendMessageResponseDto,
} from '../dto/financial-assistant.dto';
import { FinancialEntry, castAs } from '../../common/types/data-shape';

/**
 * Financial Assistant Service
 *
 * Integrates with OpenAI Assistants API v2 for financial analysis.
 * Provides AI-powered financial insights based on company's real financial data.
 *
 * Moved from Supabase Edge Function to NestJS backend service
 * to eliminate vendor lock-in and improve type safety.
 */
@Injectable()
export class FinancialAssistantService {
  private readonly logger = new Logger(FinancialAssistantService.name);
  private readonly openaiApiKey: string;
  private readonly assistantId: string;
  private readonly openaiApiUrl = 'https://api.openai.com/v1';

  constructor(
    private readonly configService: ConfigService,
    @Inject('SupabaseClient') private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.openaiApiKey = this.configService.get<string>('OPENAI_API_KEY', '');
    this.assistantId = this.configService.get<string>(
      'OPENAI_ASSISTANT_ID',
      'asst_mD5NVuL4pgih5rqx9GVGEr1K',
    );

    if (!this.openaiApiKey) {
      this.logger.warn(
        '⚠️ OPENAI_API_KEY not configured - AI features disabled',
      );
    }

    if (!this.assistantId) {
      this.logger.warn('⚠️ OPENAI_ASSISTANT_ID not configured - using default');
    }
  }

  /**
   * Process financial assistant action
   *
   * Routes to appropriate method based on action type
   *
   * @param action Action type (create_thread or send_message)
   * @param data Request data
   * @returns Response from OpenAI Assistants API
   */
  async handleAction(
    action: FinancialAssistantAction,
    data: CreateThreadDto | SendMessageDto,
  ): Promise<CreateThreadResponseDto | SendMessageResponseDto> {
    if (action === FinancialAssistantAction.CREATE_THREAD) {
      return this.createThread(data as CreateThreadDto);
    } else if (action === FinancialAssistantAction.SEND_MESSAGE) {
      return this.sendMessage(data as SendMessageDto);
    } else {
      throw new BadRequestException('Invalid action');
    }
  }

  /**
   * Create a new conversation thread
   *
   * @param dto Create thread request
   * @returns Thread ID and metadata
   */
  async createThread(dto: CreateThreadDto): Promise<CreateThreadResponseDto> {
    if (!this.openaiApiKey) {
      throw new InternalServerErrorException('OpenAI API key not configured');
    }

    try {
      this.logger.log(`Creating new thread for company: ${dto.companyId}`);

      const response = await fetch(`${this.openaiApiUrl}/threads`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2',
        },
      });

      if (!response.ok) {
        const errorData = await response.text();
        this.logger.error(`OpenAI error creating thread: ${errorData}`);
        throw new InternalServerErrorException(
          'Failed to create conversation thread',
        );
      }

      const threadData = await response.json();
      this.logger.log(`Thread created successfully: ${threadData.id}`);

      return threadData;
    } catch (error) {
      this.logger.error(`Error creating thread: ${error.message}`);

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to create conversation thread',
      );
    }
  }

  /**
   * Send message to thread and get financial analysis
   *
   * Enriches message with company's financial data from Supabase,
   * sends to assistant, polls for completion, and returns response.
   *
   * @param dto Send message request
   * @returns Assistant response with financial insights
   */
  async sendMessage(dto: SendMessageDto): Promise<SendMessageResponseDto> {
    if (!this.openaiApiKey) {
      throw new InternalServerErrorException('OpenAI API key not configured');
    }

    try {
      this.logger.log(
        `Processing message for company: ${dto.companyId}, thread: ${dto.threadId}`,
      );

      // Step 1: Fetch financial context
      const financialContext = await this.getFinancialContext(
        dto.companyId,
        dto.companyName,
      );

      // Step 2: Enrich message with financial context
      const contextualMessage = `${financialContext}\n\nPERGUNTA DO USUÁRIO: ${dto.message}`;

      // Step 3: Add message to thread
      await this.addMessageToThread(dto.threadId, contextualMessage);

      // Step 4: Execute assistant and wait for completion
      const response = await this.executeAssistantAndWait(dto.threadId);

      // Step 5: Get and return the response
      const messageResponse = await this.getThreadMessages(dto.threadId);

      if (!messageResponse.success || !messageResponse.message) {
        throw new InternalServerErrorException(
          'No response from financial assistant',
        );
      }

      this.logger.log(
        `Message processed successfully for thread: ${dto.threadId}`,
      );

      return {
        success: true,
        message: messageResponse.message,
      };
    } catch (error) {
      this.logger.error(
        `Error sending message: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to process message');
    }
  }

  /**
   * Get financial context for company
   *
   * Fetches current month revenues, expenses, and bank balances
   * to provide real data context to the financial assistant
   *
   * @param companyId Company ID
   * @param companyName Company name
   * @returns Formatted financial context string
   */
  private async getFinancialContext(
    companyId: string,
    companyName: string,
  ): Promise<string> {
    try {
      this.logger.debug(`Fetching financial context for company: ${companyId}`);

      // Fetch cash entries
      const { data: cashEntries, error: cashError } = await this.supabaseAdmin
        .from('cash_entries')
        .select('*')
        .eq('company_id', companyId)
        .order('date', { ascending: false })
        .limit(50);

      // Fetch bank accounts
      const { data: bankAccounts, error: bankError } = await this.supabaseAdmin
        .from('bank_accounts')
        .select('*')
        .eq('company_id', companyId);

      if (cashError || bankError) {
        this.logger.warn(
          `Error fetching financial data: cash=${cashError?.message}, bank=${bankError?.message}`,
        );
        return 'Context financeiro não disponível no momento.';
      }

      if (!cashEntries || !bankAccounts) {
        return 'Sem dados financeiros registrados para esta empresa.';
      }

      // Calculate current month statistics
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();

      const thisMonthEntries = cashEntries.filter((entry: unknown) => {
        const e = castAs<FinancialEntry>(entry);
        const entryDate = new Date(e.date || '');
        return (
          entryDate.getMonth() + 1 === currentMonth &&
          entryDate.getFullYear() === currentYear
        );
      });

      const revenues = thisMonthEntries.filter((e: unknown) => {
        const entry = castAs<FinancialEntry>(e);
        return entry.type === 'in';
      });
      const expenses = thisMonthEntries.filter(
        (e: unknown) => {
          const entry = castAs<FinancialEntry>(e);
          return entry.type === 'out';
        },
      );

      const totalRevenue = revenues.reduce(
        (sum: number, e: unknown) => {
          const entry = castAs<FinancialEntry>(e);
          return sum + parseFloat(String(entry.amount || '0'));
        },
        0,
      );
      const totalExpenses = expenses.reduce(
        (sum: number, e: unknown) => {
          const entry = castAs<FinancialEntry>(e);
          return sum + parseFloat(String(entry.amount || '0'));
        },
        0,
      );
      const balance = totalRevenue - totalExpenses;
      const totalBankBalance = bankAccounts.reduce(
        (sum: number, acc: unknown) => {
          const account = castAs<FinancialEntry>(acc);
          return sum + parseFloat(String(account.current_balance || '0'));
        },
        0,
      );

      const context = `
CONTEXTO FINANCEIRO DA EMPRESA ${companyName || 'ATUAL'}:

📊 DADOS DO MÊS ATUAL (${currentMonth}/${currentYear}):
- Receitas: R$ ${totalRevenue.toLocaleString('pt-BR')}
- Despesas: R$ ${totalExpenses.toLocaleString('pt-BR')}
- Saldo do mês: R$ ${balance.toLocaleString('pt-BR')}

🏦 SITUAÇÃO BANCÁRIA:
- Saldo total nos bancos: R$ ${totalBankBalance.toLocaleString('pt-BR')}
- Contas bancárias ativas: ${bankAccounts.length}

📈 TRANSAÇÕES RECENTES: ${thisMonthEntries.length} movimentações este mês

Use esses dados reais para suas análises e recomendações.
      `.trim();

      return context;
    } catch (error) {
      this.logger.error(
        `Error getting financial context: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 'Contexto financeiro não disponível no momento.';
    }
  }

  /**
   * Add message to thread
   *
   * @param threadId Thread ID
   * @param message Message content
   */
  private async addMessageToThread(
    threadId: string,
    message: string,
  ): Promise<void> {
    try {
      const response = await fetch(
        `${this.openaiApiUrl}/threads/${threadId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.openaiApiKey}`,
            'Content-Type': 'application/json',
            'OpenAI-Beta': 'assistants=v2',
          },
          body: JSON.stringify({
            role: 'user',
            content: message,
          }),
        },
      );

      if (!response.ok) {
        throw new Error('Failed to add message to thread');
      }

      this.logger.debug(`Message added to thread: ${threadId}`);
    } catch (error) {
      this.logger.error(`Error adding message to thread: ${error.message}`);
      throw new InternalServerErrorException('Failed to send message');
    }
  }

  /**
   * Execute assistant and wait for completion
   *
   * Starts assistant run and polls until completion or timeout
   *
   * @param threadId Thread ID
   * @returns Run status
   */
  private async executeAssistantAndWait(threadId: string): Promise<unknown> {
    try {
      // Start the assistant run
      const runResponse = await fetch(
        `${this.openaiApiUrl}/threads/${threadId}/runs`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.openaiApiKey}`,
            'Content-Type': 'application/json',
            'OpenAI-Beta': 'assistants=v2',
          },
          body: JSON.stringify({
            assistant_id: this.assistantId,
          }),
        },
      );

      if (!runResponse.ok) {
        throw new Error('Failed to execute assistant');
      }

      let run = await runResponse.json();
      this.logger.debug(`Assistant run started: ${run.id}`);

      // Poll for completion (max 60 seconds)
      const maxWaitTime = 60000;
      const startTime = Date.now();
      const pollInterval = 1000; // 1 second

      while (
        (run.status === 'queued' || run.status === 'in_progress') &&
        Date.now() - startTime < maxWaitTime
      ) {
        await new Promise((resolve) => setTimeout(resolve, pollInterval));

        const statusResponse = await fetch(
          `${this.openaiApiUrl}/threads/${threadId}/runs/${run.id}`,
          {
            headers: {
              Authorization: `Bearer ${this.openaiApiKey}`,
              'OpenAI-Beta': 'assistants=v2',
            },
          },
        );

        run = await statusResponse.json();
      }

      if (run.status !== 'completed') {
        this.logger.warn(
          `Assistant run did not complete. Status: ${run.status}`,
        );
        throw new Error(`Assistant execution failed: ${run.status}`);
      }

      this.logger.debug(`Assistant run completed: ${run.id}`);
      return run;
    } catch (error) {
      this.logger.error(
        `Error executing assistant: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new InternalServerErrorException(
        'Failed to execute financial assistant',
      );
    }
  }

  /**
   * Get latest message from thread
   *
   * Retrieves the most recent message from the assistant
   *
   * @param threadId Thread ID
   * @returns Message response
   */
  private async getThreadMessages(
    threadId: string,
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await fetch(
        `${this.openaiApiUrl}/threads/${threadId}/messages`,
        {
          headers: {
            Authorization: `Bearer ${this.openaiApiKey}`,
            'OpenAI-Beta': 'assistants=v2',
          },
        },
      );

      if (!response.ok) {
        throw new Error('Failed to get thread messages');
      }

      const messagesData = await response.json();
      const lastMessage = messagesData.data[0];

      if (
        lastMessage &&
        lastMessage.content &&
        lastMessage.content[0]?.type === 'text'
      ) {
        return {
          success: true,
          message: lastMessage.content[0].text.value,
        };
      }

      return {
        success: false,
        message: 'No text response received',
      };
    } catch (error) {
      this.logger.error(
        `Error getting thread messages: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve assistant response',
      );
    }
  }
}
