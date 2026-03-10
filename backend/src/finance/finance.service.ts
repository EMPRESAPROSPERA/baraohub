import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { JwtPayload } from '@/common/types/jwt-payload.type';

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
  async getTransactions(user: JwtPayload | undefined, filters: QueryFilters) {
    const { startDate, endDate, type, limit, offset } = filters;

    // Extract company_id from JWT
    const companyId = user?.company_id || user?.user_metadata?.company_id;

    if (!companyId) {
      throw new ForbiddenException('Company ID not found in user context');
    }

    // Build dynamic query with filters
    const whereClause: Record<string, unknown> = {
      hub_company_id: companyId,
    };

    // Add date filters if provided
    if (startDate && endDate) {
      whereClause.date = {
        // Changed from created_at to date based on view definition
        gte: new Date(`${startDate}T00:00:00Z`),
        lte: new Date(`${endDate}T23:59:59Z`),
      };
    } else if (startDate) {
      whereClause.date = {
        gte: new Date(`${startDate}T00:00:00Z`),
      };
    } else if (endDate) {
      whereClause.date = {
        lte: new Date(`${endDate}T23:59:59Z`),
      };
    }

    // Add type filter if provided
    if (type) {
      whereClause.type = type;
    }

    // Get total count for pagination from view
    const total = await this.prisma.transactions.count({
      where: whereClause as unknown,
    });

    // Fetch transactions with pagination from view
    const transactions = await this.prisma.transactions.findMany({
      where: whereClause as unknown,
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
  async zeroTransactions(user: JwtPayload | undefined) {
    const companyId = String(
      user?.company_id || user?.user_metadata?.company_id || '',
    );

    if (!companyId) {
      throw new ForbiddenException('Company ID not found in user context');
    }

    // Calculate total balance from view (excludes deleted)
    const transactions = await this.prisma.transactions.findMany({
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
      // Logic for receita/despesa
      if (
        transaction.type === 'receita' ||
        transaction.type === 'transfer_in'
      ) {
        totalBalance += parseFloat(transaction.amount.toString());
      } else {
        totalBalance -= parseFloat(transaction.amount.toString());
      }
    }

    // Create reversal entry to zero out balance on base table
    if (totalBalance !== 0) {
      interface TransactionAdjustment {
        hub_company_id: string;
        type: string;
        amount: number;
        description: string;
        status: string;
        date: Date;
      }

      const adjustment: TransactionAdjustment = {
        hub_company_id: companyId,
        type: totalBalance > 0 ? 'despesa' : 'receita', // If positive balance, we need an expense to zero it
        amount: Math.abs(totalBalance),
        description: 'Ajuste de sistema para zerar saldo',
        status: 'completed',
        date: new Date(),
      };

      await this.prisma.transactions.create({
        data: adjustment as any, // Prisma requires additional fields; cast as any for flexibility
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
