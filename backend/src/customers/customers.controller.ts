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
  UseInterceptors,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CompanyScope } from '../common/decorators/company-scope.decorator';
import { CompanyScopeInterceptor } from '../common/interceptors/company-scope.interceptor';

@ApiTags('customers')
@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @CompanyScope()
  @UseInterceptors(CompanyScopeInterceptor)
  @ApiOperation({
    summary: 'Create a new customer',
    description:
      'Creates a new customer. The company context is automatically injected from the authenticated user.',
  })
  @ApiBody({
    type: CreateCustomerDto,
  })
  create(
    @Body() createCustomerDto: CreateCustomerDto,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    // Note: hub_company_id is now injected into createCustomerDto by CompanyScopeInterceptor
    return this.customersService.create(createCustomerDto, user);
  }

  @Get()
  findAll(
    @Query() query: Record<string, unknown>,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    return this.customersService.findAll(query, user);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.findOne(id, user, companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.update(id, updateCustomerDto, user, companyId);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.remove(id, user, companyId);
  }
}
