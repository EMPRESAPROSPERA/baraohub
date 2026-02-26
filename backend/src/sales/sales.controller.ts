import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';

@Controller('api/sales')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(
    @Body() dto: CreateProposalDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.create(dto, user, companyId);
  }

  @Get()
  findAll(@Query() query: any, @UserPayload() user: any) {
    return this.salesService.findAll(query, user);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.findOne(id, user, companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProposalDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.update(id, dto, user, companyId);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.salesService.remove(id, user, companyId);
  }
}
