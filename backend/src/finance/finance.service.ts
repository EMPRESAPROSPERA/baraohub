import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface QueryFilters {
  startDate?: string;
  endDate?: string;
  type?: string;
  limit: number;
  offset: number;
}

@Injectable()
export class FinanceService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get financial transactions for authenticated user's company
   * Applies RLS via company_id filtering
   */
  async getTransactions(user: any, filters: QueryFilters) {
    const { startDate, endDate, type, limit, offset } = filters;

    // Extract company_id from JWT (set by RLS middleware)
    const companyId = user.company_id;

    if (!companyId) {
      throw new ForbiddenException('Company ID not found in user context');
    }

    // Build dynamic query with filters
    const whereClause: any = {
      hub_company_id: companyId,
    };

    // Add date filters if provided
    if (startDate && endDate) {
      whereClause.created_at = {
        gte: new Date(`${startDate}T00:00:00Z`),
        lte: new Date(`${endDate}T23:59:59Z`),
      };
    } else if (startDate) {
      whereClause.created_at = {
        gte: new Date(`${startDate}T00:00:00Z`),
      };
    } else if (endDate) {
      whereClause.created_at = {
        lte: new Date(`${endDate}T23:59:59Z`),
      };
    }

    // Add type filter if provided
    if (type) {
      whereClause.type = type;
    }

    // Get total count for pagination
    const total = await this.prisma.financialTransaction.count({
      where: whereClause,
    });

    // Fetch transactions with pagination
    const transactions = await this.prisma.financialTransaction.findMany({
      where: whereClause,
      orderBy: { created_at: 'desc' },
      take: limit,
      skip: offset,
    });

    if (!transactions || transactions.length === 0) {
      return {
        status: 'success',
        data: [],
        total: 0,
        limit,
        offset,
      };
    }

    return {
      status: 'success',
      data: transactions,
      total,
      limit,
      offset,
    };
  }

  /**
   * Zero out all financial transactions for user's company
   * This resets the balance by creating a reversal entry
   */
  async zeroTransactions(user: any) {
    const companyId = user.company_id;

    if (!companyId) {
      throw new ForbiddenException('Company ID not found in user context');
    }

    // Calculate total balance
    const transactions = await this.prisma.financialTransaction.findMany({
      where: { hub_company_id: companyId },
    });

    if (!transactions || transactions.length === 0) {
      return {
        status: 'success',
        message: 'No transactions to zero out',
        balanceBeforeZero: 0,
        balanceAfterZero: 0,
      };
    }

    // Calculate total balance (sum all amounts)
    let totalBalance = 0;
    for (const transaction of transactions) {
      if (transaction.type === 'income' || transaction.type === 'transfer_in') {
        totalBalance += parseFloat(transaction.amount.toString());
      } else {
        totalBalance -= parseFloat(transaction.amount.toString());
      }
    }

    // Create reversal entry to zero out balance
    if (totalBalance !== 0) {
      await this.prisma.financialTransaction.create({
        data: {
          hub_company_id: companyId,
          type: totalBalance > 0 ? 'expense' : 'income',
          amount: Math.abs(totalBalance),
          description: 'System zero balance adjustment',
          status: 'completed',
        },
      });
    }

    return {
      status: 'success',
      message: 'Financial transactions zeroed successfully',
      balanceBeforeZero: totalBalance,
      balanceAfterZero: 0,
    };
  }
}
