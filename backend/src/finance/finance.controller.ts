import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Param,
  Post,
  Put,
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
import { BankAccountsService } from './services/bank-accounts.service';
import {
  CreateThreadDto,
  CreateThreadResponseDto,
  FinancialAssistantAction,
  SendMessageDto,
  SendMessageResponseDto,
} from './dto/financial-assistant.dto';
import {
  CreateBankAccountDto,
  UpdateBankAccountDto,
  BankAccountResponseDto,
} from './dto/bank-accounts.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';
import type { JwtPayload } from '@/common/types/jwt-payload.type';

@ApiTags('Finance')
@Controller('finance')
@UseGuards(JwtAuthGuard)
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    private readonly financialAssistantService: FinancialAssistantService,
    private readonly bankAccountsService: BankAccountsService,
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
    @UserPayload() user: JwtPayload | undefined,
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
  async zeroTransactions(@UserPayload() user: JwtPayload | undefined) {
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
    @UserPayload() user: JwtPayload | undefined,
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
    @UserPayload() user: JwtPayload | undefined,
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

  /**
   * List bank accounts for the company
   * GET /api/finance/bank-accounts
   */
  @Get('bank-accounts')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List bank accounts for company' })
  @ApiResponse({
    status: 200,
    description: 'List of bank accounts',
    type: [BankAccountResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getBankAccounts(
    @UserPayload() user: JwtPayload | undefined,
    @Query('active_only') activeOnly?: boolean,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.bankAccountsService.findByCompany(
      user.company_id,
      activeOnly ?? true,
    );
  }

  /**
   * Create a new bank account
   * POST /api/finance/bank-accounts
   */
  @Post('bank-accounts')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new bank account' })
  @ApiResponse({
    status: 201,
    description: 'Bank account created successfully',
    type: BankAccountResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createBankAccount(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createBankAccountDto: CreateBankAccountDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.bankAccountsService.create(
      user.company_id,
      createBankAccountDto,
    );
  }

  /**
   * Update a bank account
   * PUT /api/finance/bank-accounts/:id
   */
  @Put('bank-accounts/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a bank account' })
  @ApiResponse({
    status: 200,
    description: 'Bank account updated successfully',
    type: BankAccountResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async updateBankAccount(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updateBankAccountDto: UpdateBankAccountDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.bankAccountsService.update(
      user.company_id,
      id,
      updateBankAccountDto,
    );
  }

  /**
   * Delete a bank account
   * DELETE /api/finance/bank-accounts/:id
   */
  @Delete('bank-accounts/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a bank account' })
  @ApiResponse({
    status: 200,
    description: 'Bank account deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async deleteBankAccount(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.bankAccountsService.delete(user.company_id, id);
  }
}
