import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { FinancialAssistantService } from './services/financial-assistant.service';
import {
  CreateThreadDto,
  CreateThreadResponseDto,
  FinancialAssistantAction,
  SendMessageDto,
  SendMessageResponseDto,
} from './dto/financial-assistant.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';

@ApiTags('Finance')
@Controller('api/finance')
@UseGuards(JwtAuthGuard)
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    private readonly financialAssistantService: FinancialAssistantService,
  ) {}

  /**
   * List financial transactions with optional filters
   * GET /api/finance/transactions
   * Query params: start_date, end_date, type, limit, offset
   */
  @Get('transactions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List financial transactions' })
  async getTransactions(
    @UserPayload() user: unknown,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    // Validate date format if provided
    if (startDate) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(startDate)) {
        throw new BadRequestException(
          'Invalid start_date format. Use YYYY-MM-DD',
        );
      }
    }

    if (endDate) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(endDate)) {
        throw new BadRequestException(
          'Invalid end_date format. Use YYYY-MM-DD',
        );
      }
    }

    // Validate type if provided and map to DB values
    const typeMap: Record<string, string> = {
      income: 'receita',
      receita: 'receita',
      expense: 'despesa',
      despesa: 'despesa',
      transfer: 'transfer',
    };

    let dbType = type;
    if (type) {
      if (!typeMap[type]) {
        throw new BadRequestException(
          `Invalid type. Must be one of: ${Object.keys(typeMap).join(', ')}`,
        );
      }
      dbType = typeMap[type];
    }

    return this.financeService.getTransactions(user, {
      startDate,
      endDate,
      type: dbType,
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
  }

  /**
   * Zero out financial transactions (reset balance)
   * POST /api/finance/transactions/zero
   */
  @Post('transactions/zero')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reset financial transactions' })
  async zeroTransactions(@UserPayload() user: unknown) {
    return this.financeService.zeroTransactions(user);
  }

  /**
   * Create conversation thread with financial assistant
   *
   * Initiates a new conversation for financial analysis.
   * Returns thread ID for use in subsequent messages.
   *
   * @param dto Create thread request
   * @param user Current user
   * @returns Thread ID and metadata
   */
  @Post('assistant/thread')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create financial assistant thread',
    description: 'Starts a new conversation with the financial assistant',
  })
  @ApiResponse({
    status: 201,
    description: 'Thread created successfully',
    type: CreateThreadResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to create thread',
  })
  async createThread(
    @Body() dto: CreateThreadDto,
    @UserPayload() user: unknown,
  ): Promise<CreateThreadResponseDto> {
    try {
      if (dto.action !== FinancialAssistantAction.CREATE_THREAD) {
        throw new BadRequestException('Invalid action for this endpoint');
      }

      return await this.financialAssistantService.createThread(dto);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to create thread: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Send message to financial assistant
   *
   * Sends a question to the financial assistant and receives analysis
   * based on real company financial data (revenues, expenses, bank balances).
   *
   * **Financial Context**:
   * - Automatically enriches messages with current month financial data
   * - Real-time revenues, expenses, and bank account balances
   * - Assistant provides insights based on actual company financials
   *
   * @param dto Send message request with thread ID and question
   * @param user Current user
   * @returns Assistant response with financial insights
   */
  @Post('assistant/message')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Send message to financial assistant',
    description:
      'Gets financial analysis and insights from the AI assistant enriched with company data',
  })
  @ApiResponse({
    status: 200,
    description: 'Message processed successfully',
    type: SendMessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data or missing thread ID',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to process message or API error',
  })
  async sendMessage(
    @Body() dto: SendMessageDto,
    @UserPayload() user: unknown,
  ): Promise<SendMessageResponseDto> {
    try {
      if (dto.action !== FinancialAssistantAction.SEND_MESSAGE) {
        throw new BadRequestException('Invalid action for this endpoint');
      }

      if (!dto.threadId) {
        throw new BadRequestException('threadId is required');
      }

      if (!dto.message) {
        throw new BadRequestException('message is required');
      }

      return await this.financialAssistantService.sendMessage(dto);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to send message: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
