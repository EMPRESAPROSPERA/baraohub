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
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';

@ApiTags('customers')
@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new customer',
    description:
      'Creates a new customer. The company_id is automatically assigned from the authenticated user context and cannot be overridden.',
  })
  @ApiBody({
    type: CreateCustomerDto,
    description: 'Customer data. Note: hub_company_id is set automatically.',
  })
  create(
    @Body() createCustomerDto: CreateCustomerDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.create(createCustomerDto, user, companyId);
  }

  @Get()
  findAll(@Query() query: any, @UserPayload() user: any) {
    return this.customersService.findAll(query, user);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.findOne(id, user, companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.update(id, updateCustomerDto, user, companyId);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.customersService.remove(id, user, companyId);
  }
}
