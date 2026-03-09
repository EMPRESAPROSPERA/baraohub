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
  Res,
  UseGuards,
  MessageEvent,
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
import { ChartOfAccountsService } from './services/chart-of-accounts.service';
import { ChartCategoriesService } from './services/chart-categories.service';
import { CostCentersService } from './services/cost-centers.service';
import { PaymentMethodsService } from './services/payment-methods.service';
import { PaymentRulesService } from './services/payment-rules.service';
import { PaymentConfigurationsService } from './services/payment-configurations.service';
import { CardBrandsService } from './services/card-brands.service';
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
import {
  CreateChartAccountDto,
  UpdateChartAccountDto,
  ChartAccountResponseDto,
  CreateChartCategoryDto,
  ChartCategoryResponseDto,
  CreateChartSubcategoryDto,
  ChartSubcategoryResponseDto,
} from './dto/chart-of-accounts.dto';
import {
  CreateCostCenterDto,
  UpdateCostCenterDto,
  CostCenterResponseDto,
} from './dto/cost-centers.dto';
import {
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
  PaymentMethodResponseDto,
} from './dto/payment-methods.dto';
import {
  CreatePaymentRuleDto,
  UpdatePaymentRuleDto,
  PaymentRuleResponseDto,
} from './dto/payment-rules.dto';
import {
  CreatePaymentConfigDto,
  UpdatePaymentConfigDto,
  PaymentConfigResponseDto,
} from './dto/payment-configurations.dto';
import {
  CreateCardBrandDto,
  UpdateCardBrandDto,
  CardBrandResponseDto,
} from './dto/card-brands.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';
import { SupabaseService } from '@/common/supabase/supabase.service';
import type { JwtPayload } from '@/common/types/jwt-payload.type';

@ApiTags('Finance')
@Controller('finance')
@UseGuards(JwtAuthGuard)
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    private readonly financialAssistantService: FinancialAssistantService,
    private readonly bankAccountsService: BankAccountsService,
    private readonly chartOfAccountsService: ChartOfAccountsService,
    private readonly chartCategoriesService: ChartCategoriesService,
    private readonly costCentersService: CostCentersService,
    private readonly paymentMethodsService: PaymentMethodsService,
    private readonly paymentRulesService: PaymentRulesService,
    private readonly paymentConfigurationsService: PaymentConfigurationsService,
    private readonly cardBrandsService: CardBrandsService,
    private readonly supabaseService: SupabaseService,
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

  // ============= CHART OF ACCOUNTS =============

  /**
   * List chart of accounts for the company
   * GET /api/finance/chart-accounts
   */
  @Get('chart-accounts')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List chart of accounts for company' })
  @ApiResponse({
    status: 200,
    description: 'List of chart accounts',
    type: [ChartAccountResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getChartAccounts(
    @UserPayload() user: JwtPayload | undefined,
    @Query('active_only') activeOnly?: boolean,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartOfAccountsService.findByCompany(
      user.company_id,
      activeOnly ?? true,
    );
  }

  /**
   * Create a new chart account
   * POST /api/finance/chart-accounts
   */
  @Post('chart-accounts')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new chart account' })
  @ApiResponse({
    status: 201,
    description: 'Chart account created successfully',
    type: ChartAccountResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createChartAccount(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createChartAccountDto: CreateChartAccountDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartOfAccountsService.create(
      user.company_id,
      createChartAccountDto,
    );
  }

  /**
   * Update a chart account
   * PUT /api/finance/chart-accounts/:id
   */
  @Put('chart-accounts/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a chart account' })
  @ApiResponse({
    status: 200,
    description: 'Chart account updated successfully',
    type: ChartAccountResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Chart account not found' })
  async updateChartAccount(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updateChartAccountDto: UpdateChartAccountDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartOfAccountsService.update(
      user.company_id,
      id,
      updateChartAccountDto,
    );
  }

  /**
   * Delete a chart account
   * DELETE /api/finance/chart-accounts/:id
   */
  @Delete('chart-accounts/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a chart account' })
  @ApiResponse({
    status: 200,
    description: 'Chart account deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Chart account not found' })
  async deleteChartAccount(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartOfAccountsService.delete(user.company_id, id);
  }

  // ============= CHART CATEGORIES =============

  /**
   * List chart categories for the company
   * GET /api/finance/chart-categories
   */
  @Get('chart-categories')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List chart categories for company' })
  @ApiResponse({
    status: 200,
    description: 'List of chart categories',
    type: [ChartCategoryResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getChartCategories(@UserPayload() user: JwtPayload | undefined) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartCategoriesService.findCategoriesByCompany(
      user.company_id,
    );
  }

  /**
   * Create a new chart category
   * POST /api/finance/chart-categories
   */
  @Post('chart-categories')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new chart category' })
  @ApiResponse({
    status: 201,
    description: 'Chart category created successfully',
    type: ChartCategoryResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createChartCategory(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createChartCategoryDto: CreateChartCategoryDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartCategoriesService.createCategory(
      user.company_id,
      createChartCategoryDto,
    );
  }

  /**
   * Delete a chart category
   * DELETE /api/finance/chart-categories/:id
   */
  @Delete('chart-categories/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a chart category' })
  @ApiResponse({
    status: 200,
    description: 'Chart category deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Chart category not found' })
  async deleteChartCategory(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartCategoriesService.deleteCategory(user.company_id, id);
  }

  // ============= CHART SUBCATEGORIES =============

  /**
   * List chart subcategories for the company
   * GET /api/finance/chart-subcategories
   */
  @Get('chart-subcategories')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List chart subcategories for company' })
  @ApiResponse({
    status: 200,
    description: 'List of chart subcategories',
    type: [ChartSubcategoryResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getChartSubcategories(
    @UserPayload() user: JwtPayload | undefined,
    @Query('category_id') categoryId?: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    if (categoryId) {
      return this.chartCategoriesService.findSubcategoriesByCategory(
        user.company_id,
        categoryId,
      );
    }
    return this.chartCategoriesService.findSubcategoriesByCompany(
      user.company_id,
    );
  }

  /**
   * Create a new chart subcategory
   * POST /api/finance/chart-subcategories
   */
  @Post('chart-subcategories')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new chart subcategory' })
  @ApiResponse({
    status: 201,
    description: 'Chart subcategory created successfully',
    type: ChartSubcategoryResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createChartSubcategory(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createChartSubcategoryDto: CreateChartSubcategoryDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartCategoriesService.createSubcategory(
      user.company_id,
      createChartSubcategoryDto,
    );
  }

  /**
   * Delete a chart subcategory
   * DELETE /api/finance/chart-subcategories/:id
   */
  @Delete('chart-subcategories/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a chart subcategory' })
  @ApiResponse({
    status: 200,
    description: 'Chart subcategory deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Chart subcategory not found' })
  async deleteChartSubcategory(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.chartCategoriesService.deleteSubcategory(
      user.company_id,
      id,
    );
  }

  // ============= COST CENTERS =============

  /**
   * List cost centers for the company
   * GET /api/finance/cost-centers
   */
  @Get('cost-centers')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List cost centers for company' })
  @ApiResponse({
    status: 200,
    description: 'List of cost centers',
    type: [CostCenterResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCostCenters(
    @UserPayload() user: JwtPayload | undefined,
    @Query('active_only') activeOnly?: boolean,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.costCentersService.findByCompany(
      user.company_id,
      activeOnly ?? true,
    );
  }

  /**
   * Create a new cost center
   * POST /api/finance/cost-centers
   */
  @Post('cost-centers')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new cost center' })
  @ApiResponse({
    status: 201,
    description: 'Cost center created successfully',
    type: CostCenterResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createCostCenter(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createCostCenterDto: CreateCostCenterDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.costCentersService.create(
      user.company_id,
      createCostCenterDto,
    );
  }

  /**
   * Update a cost center
   * PUT /api/finance/cost-centers/:id
   */
  @Put('cost-centers/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a cost center' })
  @ApiResponse({
    status: 200,
    description: 'Cost center updated successfully',
    type: CostCenterResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cost center not found' })
  async updateCostCenter(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updateCostCenterDto: UpdateCostCenterDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.costCentersService.update(
      user.company_id,
      id,
      updateCostCenterDto,
    );
  }

  /**
   * Delete a cost center
   * DELETE /api/finance/cost-centers/:id
   */
  @Delete('cost-centers/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a cost center' })
  @ApiResponse({
    status: 200,
    description: 'Cost center deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cost center not found' })
  async deleteCostCenter(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.costCentersService.delete(user.company_id, id);
  }

  // ============= PAYMENT METHODS =============

  /**
   * List payment methods for the company
   * GET /api/finance/payment-methods
   */
  @Get('payment-methods')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List payment methods for company' })
  @ApiResponse({
    status: 200,
    description: 'List of payment methods',
    type: [PaymentMethodResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPaymentMethods(
    @UserPayload() user: JwtPayload | undefined,
    @Query('active_only') activeOnly?: boolean,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentMethodsService.findByCompany(
      user.company_id,
      activeOnly ?? true,
    );
  }

  /**
   * Create a new payment method
   * POST /api/finance/payment-methods
   */
  @Post('payment-methods')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new payment method' })
  @ApiResponse({
    status: 201,
    description: 'Payment method created successfully',
    type: PaymentMethodResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createPaymentMethod(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createPaymentMethodDto: CreatePaymentMethodDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentMethodsService.create(
      user.company_id,
      createPaymentMethodDto,
    );
  }

  /**
   * Update a payment method
   * PUT /api/finance/payment-methods/:id
   */
  @Put('payment-methods/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a payment method' })
  @ApiResponse({
    status: 200,
    description: 'Payment method updated successfully',
    type: PaymentMethodResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment method not found' })
  async updatePaymentMethod(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updatePaymentMethodDto: UpdatePaymentMethodDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentMethodsService.update(
      user.company_id,
      id,
      updatePaymentMethodDto,
    );
  }

  /**
   * Delete a payment method
   * DELETE /api/finance/payment-methods/:id
   */
  @Delete('payment-methods/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a payment method' })
  @ApiResponse({
    status: 200,
    description: 'Payment method deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment method not found' })
  async deletePaymentMethod(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentMethodsService.delete(user.company_id, id);
  }

  // ============= PAYMENT RULES =============

  /**
   * List payment rules for the company
   * GET /api/finance/payment-rules
   */
  @Get('payment-rules')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List payment rules for company' })
  @ApiResponse({
    status: 200,
    description: 'List of payment rules',
    type: [PaymentRuleResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPaymentRules(
    @UserPayload() user: JwtPayload | undefined,
    @Query('active_only') activeOnly?: boolean,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentRulesService.findByCompany(
      user.company_id,
      activeOnly ?? true,
    );
  }

  /**
   * Create a new payment rule
   * POST /api/finance/payment-rules
   */
  @Post('payment-rules')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new payment rule' })
  @ApiResponse({
    status: 201,
    description: 'Payment rule created successfully',
    type: PaymentRuleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createPaymentRule(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createPaymentRuleDto: CreatePaymentRuleDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentRulesService.create(
      user.company_id,
      createPaymentRuleDto,
    );
  }

  /**
   * Update a payment rule
   * PUT /api/finance/payment-rules/:id
   */
  @Put('payment-rules/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a payment rule' })
  @ApiResponse({
    status: 200,
    description: 'Payment rule updated successfully',
    type: PaymentRuleResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment rule not found' })
  async updatePaymentRule(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updatePaymentRuleDto: UpdatePaymentRuleDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentRulesService.update(
      user.company_id,
      id,
      updatePaymentRuleDto,
    );
  }

  /**
   * Delete a payment rule
   * DELETE /api/finance/payment-rules/:id
   */
  @Delete('payment-rules/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a payment rule' })
  @ApiResponse({
    status: 200,
    description: 'Payment rule deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment rule not found' })
  async deletePaymentRule(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentRulesService.delete(user.company_id, id);
  }

  // ============= PAYMENT CONFIGURATIONS =============

  /**
   * List payment configurations for the company
   * GET /api/finance/payment-configurations
   */
  @Get('payment-configurations')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List payment configurations for company' })
  @ApiResponse({
    status: 200,
    description: 'List of payment configurations',
    type: [PaymentConfigResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPaymentConfigurations(@UserPayload() user: JwtPayload | undefined) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentConfigurationsService.findByCompany(user.company_id);
  }

  /**
   * Create a new payment configuration
   * POST /api/finance/payment-configurations
   */
  @Post('payment-configurations')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new payment configuration' })
  @ApiResponse({
    status: 201,
    description: 'Payment configuration created successfully',
    type: PaymentConfigResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createPaymentConfiguration(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createPaymentConfigDto: CreatePaymentConfigDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentConfigurationsService.create(
      user.company_id,
      createPaymentConfigDto,
    );
  }

  /**
   * Update a payment configuration
   * PUT /api/finance/payment-configurations/:id
   */
  @Put('payment-configurations/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a payment configuration' })
  @ApiResponse({
    status: 200,
    description: 'Payment configuration updated successfully',
    type: PaymentConfigResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment configuration not found' })
  async updatePaymentConfiguration(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updatePaymentConfigDto: UpdatePaymentConfigDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentConfigurationsService.update(
      user.company_id,
      id,
      updatePaymentConfigDto,
    );
  }

  /**
   * Delete a payment configuration
   * DELETE /api/finance/payment-configurations/:id
   */
  @Delete('payment-configurations/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a payment configuration' })
  @ApiResponse({
    status: 200,
    description: 'Payment configuration deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment configuration not found' })
  async deletePaymentConfiguration(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.paymentConfigurationsService.delete(user.company_id, id);
  }

  // ============= CARD BRANDS =============

  /**
   * List card brands for the company
   * GET /api/finance/card-brands
   */
  @Get('card-brands')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List card brands for company' })
  @ApiResponse({
    status: 200,
    description: 'List of card brands',
    type: [CardBrandResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCardBrands(
    @UserPayload() user: JwtPayload | undefined,
    @Query('active_only') activeOnly?: boolean,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.cardBrandsService.findByCompany(
      user.company_id,
      activeOnly ?? true,
    );
  }

  /**
   * Create a new card brand
   * POST /api/finance/card-brands
   */
  @Post('card-brands')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new card brand' })
  @ApiResponse({
    status: 201,
    description: 'Card brand created successfully',
    type: CardBrandResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createCardBrand(
    @UserPayload() user: JwtPayload | undefined,
    @Body() createCardBrandDto: CreateCardBrandDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.cardBrandsService.create(user.company_id, createCardBrandDto);
  }

  /**
   * Update a card brand
   * PUT /api/finance/card-brands/:id
   */
  @Put('card-brands/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a card brand' })
  @ApiResponse({
    status: 200,
    description: 'Card brand updated successfully',
    type: CardBrandResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Card brand not found' })
  async updateCardBrand(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
    @Body() updateCardBrandDto: UpdateCardBrandDto,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.cardBrandsService.update(
      user.company_id,
      id,
      updateCardBrandDto,
    );
  }

  /**
   * Delete a card brand
   * DELETE /api/finance/card-brands/:id
   */
  @Delete('card-brands/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a card brand' })
  @ApiResponse({
    status: 200,
    description: 'Card brand deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Card brand not found' })
  async deleteCardBrand(
    @UserPayload() user: JwtPayload | undefined,
    @Param('id') id: string,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }
    return this.cardBrandsService.delete(user.company_id, id);
  }

  /**
   * List monthly targets for the company
   * GET /api/finance/monthly-targets
   */
  @Get('monthly-targets')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List monthly financial targets' })
  @ApiResponse({ status: 200, description: 'List of monthly targets' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMonthlyTargets(@UserPayload() user: JwtPayload | undefined) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }

    // Return monthly targets for the company
    // This is a read-only operation from vw_mod_finance_monthly_targets
    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_monthly_targets')
        .select('*')
        .eq('hub_company_id', user.company_id)
        .order('year', { ascending: false })
        .order('month');

      if (error) {
        throw new BadRequestException(
          'Failed to fetch monthly targets: ' + error.message
        );
      }

      return data || [];
    } catch (error) {
      throw new InternalServerErrorException(
        'Failed to fetch monthly targets: ' + error?.message
      );
    }
  }

  /**
   * Server-Sent Events (SSE) Realtime Stream
   * GET /api/finance/realtime-stream
   *
   * Subscribes to real-time updates for financial transactions
   * Returns a stream of events when data changes in the company
   */
  @Get('realtime-stream')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Subscribe to real-time finance updates via SSE' })
  @ApiResponse({ status: 200, description: 'SSE stream opened' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  realTimeStream(
    @Res() res: any,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    if (!user?.company_id) {
      throw new BadRequestException('User company context is required');
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');

    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: 'connection', status: 'connected' })}\n\n`);

    const companyId = user.company_id;
    let isActive = true;

    // Subscribe to Supabase realtime for this company
    const channel = this.supabaseService.client.channel(
      `financial-changes:${companyId}`,
    );

    // Listen to transaction changes
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'mod_finance',
        table: 'transactions',
        filter: `hub_company_id=eq.${companyId}`,
      },
      (payload: any) => {
        if (isActive) {
          res.write(
            `data: ${JSON.stringify({
              type: 'transaction.updated',
              event: payload.eventType,
              data: payload.new,
              timestamp: new Date().toISOString(),
            })}\n\n`,
          );
        }
      },
    );

    // Listen to bank account changes
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'mod_finance',
        table: 'bank_accounts',
        filter: `hub_company_id=eq.${companyId}`,
      },
      (payload: any) => {
        if (isActive) {
          res.write(
            `data: ${JSON.stringify({
              type: 'bank_account.updated',
              event: payload.eventType,
              data: payload.new,
              timestamp: new Date().toISOString(),
            })}\n\n`,
          );
        }
      },
    );

    // Subscribe to channel
    channel.subscribe((status: string) => {
      if (status === 'CHANNEL_ERROR') {
        res.write(
          `data: ${JSON.stringify({ type: 'error', message: 'Channel error' })}\n\n`,
        );
      }
    });

    // Handle client disconnect
    res.on('close', () => {
      isActive = false;
      channel.unsubscribe();
      res.end();
    });

    // Keep connection alive with heartbeat
    const heartbeat = setInterval(() => {
      if (isActive) {
        res.write(': heartbeat\n\n');
      } else {
        clearInterval(heartbeat);
      }
    }, 30000); // Every 30 seconds
  }
}
