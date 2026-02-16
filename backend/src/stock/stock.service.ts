import { Injectable, Logger, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';


@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Obtém estatísticas do dashboard de estoque
   */
  async getStats(user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    const where: any = targetCompanyId ? { hub_company_id: targetCompanyId } : {};

    // 1. Total de itens no catálogo (que podem ter estoque)
    const totalProducts = await this.prisma.catalog_items.count({
      where: { ...where, is_active: true }
    });

    // 2. Saldos de Estoque
    const stocks = await this.prisma.stock_balances.findMany({
      where: targetCompanyId ? { hub_company_id: targetCompanyId } : {},
      select: { product_id: true, quantity: true }
    });

    const stockMap = new Map(stocks.map(s => [s.product_id, Number(s.quantity)]));

    // 3. Financeiro e Críticos
    const products = await this.prisma.catalog_items.findMany({
      where: { ...where, is_active: true },
      select: { id: true, cost_price: true, sale_price: true, min_stock: true }
    });

    let totalCost = 0;
    let totalSell = 0;
    let criticalProducts = 0;

    products.forEach(p => {
      const qty = stockMap.get(p.id) || 0;
      const cost = Number(p.cost_price || 0);
      const sale = Number(p.sale_price || 0);
      const min = Number(p.min_stock || 5);

      if (qty > 0) {
        totalCost += cost * qty;
        totalSell += sale * qty;
      }

      if (qty <= min) {
        criticalProducts++;
      }
    });

    return {
      totalProducts,
      totalCost,
      totalSell,
      criticalProducts
    };
  }

  /**
   * Lista todas as movimentações de estoque
   */
  async findAllMovements(user: any, companyId?: string, query?: any) {
    const { page = 1, pageSize = 50, search = '', type = '' } = query || {};
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.stock_movementsWhereInput = {
      ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      ...(type ? { movement_type: type } : {}),
      ...(search ? {
        OR: [
          { reason: { contains: search, mode: 'insensitive' } },
          { order_reference: { contains: search, mode: 'insensitive' } },
          { catalog_items: { name: { contains: search, mode: 'insensitive' } } }
        ]
      } : {})
    };

    const [items, total] = await Promise.all([
      this.prisma.stock_movements.findMany({
        where,
        skip,
        take,
        orderBy: { created_at: 'desc' },
        include: {
          catalog_items: {
            select: { 
              name: true, 
              sku: true, 
              units: { select: { label: true } } 
            }
          }
        }
      }),
      this.prisma.stock_movements.count({ where })
    ]);

    return { items, total, page: Number(page), pageSize: Number(pageSize) };
  }

  /**
   * Busca todos os saldos por comprimento para uma empresa
   */
  async findAllBalances(user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    return this.prisma.comprimentos.findMany({
      where: targetCompanyId ? { hub_company_id: targetCompanyId } : {},
      orderBy: { length: 'asc' }
    });
  }

  /**
   * Busca saldos por comprimento para um produto específico
   */
  async findBalancesByProduct(productId: string, user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    // A tabela 'comprimentos' guarda saldos por item de estoque (madeireira)
    return this.prisma.comprimentos.findMany({
      where: {
        product_id: productId,
        ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {})
      },
      orderBy: { length: 'asc' }
    });
  }

  /**
   * Registra uma nova movimentação de estoque
   */
  async createMovement(dto: CreateStockMovementDto, user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    // 1. Verificar se o produto existe e pertence à empresa
    const product = await this.prisma.catalog_items.findFirst({
      where: {
        id: dto.product_id,
        hub_company_id: targetCompanyId
      }
    });

    if (!product) {
      throw new NotFoundException('Product not found or access denied');
    }

    // 2. Criar a movimentação
    // O trigger 'update_stock_on_movement' no Postgres deve atualizar o saldo automaticamente
    const movement = await this.prisma.stock_movements.create({
      data: {
        product_id: dto.product_id,
        user_id: user.sub || user.id, // Suporta diferentes formatos de payload
        movement_type: dto.movement_type,
        quantity: new Prisma.Decimal(dto.quantity),
        reason: dto.reason,
        order_reference: dto.order_reference,
        unit_price: dto.unit_price ? new Prisma.Decimal(dto.unit_price) : null,
        total_amount: dto.total_amount ? new Prisma.Decimal(dto.total_amount) : null,
        cost_center: dto.cost_center,
        location: dto.location,
        hub_company_id: targetCompanyId,
        length: dto.length ? new Prisma.Decimal(dto.length) : 0,
        width: dto.width ? new Prisma.Decimal(dto.width) : 0,
        thickness: dto.thickness ? new Prisma.Decimal(dto.thickness) : 0,
        predicted_quantity: dto.predicted_quantity ? new Prisma.Decimal(dto.predicted_quantity) : null,
        realized_quantity: dto.realized_quantity ? new Prisma.Decimal(dto.realized_quantity) : null,
        variance: dto.variance ? new Prisma.Decimal(dto.variance) : null,
        created_at: dto.movement_date ? new Date(dto.movement_date) : new Date(),
      }
    });

    return movement;
  }

  /**
   * Realiza um ajuste de inventário via RPC
   */
  async adjustStock(dto: StockAdjustmentDto, user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    try {
      // O RPC 'fn_perform_inventory_adjustment' lida com a transação no Postgres
      // Passamos os parâmetros e ele cuida de criar as movimentações e atualizar saldos
      const result = await this.prisma.$queryRawUnsafe(
        'SELECT mod_stock.fn_perform_inventory_adjustment($1::uuid, $2::uuid, $3::uuid, $4::numeric, $5::text, $6::jsonb)',
        targetCompanyId,
        dto.productId,
        user.id || user.sub,
        dto.newQuantity,
        dto.reason,
        JSON.stringify(dto.lengths || [])
      );

      return { success: true, result };
    } catch (error) {
      this.logger.error('Erro ao realizar ajuste de estoque via RPC:', error);
      throw error;
    }
  }

  /**
   * Obtém o detalhamento de DOF por essência via RPC
   */
  async getDofBreakdown(user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    try {
      // Chama o RPC que consolida os saldos por essência e tipo (Dof/No-Dof)
      const data: any = await this.prisma.$queryRawUnsafe(
        'SELECT * FROM mod_stock.get_company_dof_breakdown($1::uuid)',
        targetCompanyId
      );

      return data;
    } catch (error) {
      this.logger.error('Erro ao buscar DOF Breakdown via RPC:', error);
      throw error;
    }
  }
}
