import {
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FinanceService } from './finance.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';

@Controller('finance')
@UseGuards(JwtAuthGuard)
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  /**
   * List financial transactions with optional filters
   * GET /api/finance/transactions
   * Query params: start_date, end_date, type, limit, offset
   */
  @Get('transactions')
  async getTransactions(
    @UserPayload() user: any,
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
  async zeroTransactions(@UserPayload() user: any) {
    return this.financeService.zeroTransactions(user);
  }
}
