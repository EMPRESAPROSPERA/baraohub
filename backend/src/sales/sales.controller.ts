import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { UserPayloadDummy } from '../common/decorators/user-payload.decorator';

@Controller('api/sales')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(
    @Body() dto: CreateProposalDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.create(dto, user, companyId);
  }

  @Get()
  findAll(@Query() query: Record<string, unknown>, @UserPayload() user: JwtPayload | undefined) {
    return this.salesService.findAll(query, user);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.findOne(id, user, companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProposalDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.update(id, dto, user, companyId);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.remove(id, user, companyId);
  }
}
