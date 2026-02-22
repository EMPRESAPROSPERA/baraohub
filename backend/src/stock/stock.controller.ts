import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { StockService } from './stock.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';

@Controller('stock')
@UseGuards(JwtAuthGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get('stats')
  getStats(@UserPayload() user: any, @Query('companyId') companyId?: string) {
    return this.stockService.getStats(user, companyId);
  }

  @Get('movements')
  findAllMovements(
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
    @Query() query?: any,
  ) {
    return this.stockService.findAllMovements(user, companyId, query);
  }

  @Get('balances')
  findAllBalances(
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.findAllBalances(user, companyId);
  }

  @Get('balances/:productId')
  findBalancesByProduct(
    @Param('productId') productId: string,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.findBalancesByProduct(productId, user, companyId);
  }

  @Post('movements')
  createMovement(
    @Body() dto: CreateStockMovementDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.createMovement(dto, user, companyId);
  }

  @Post('adjust')
  adjustStock(
    @Body() dto: StockAdjustmentDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.adjustStock(dto, user, companyId);
  }

  @Get('dof-breakdown')
  getDofBreakdown(
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.getDofBreakdown(user, companyId);
  }
}
