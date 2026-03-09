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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';
import type { JwtPayload } from '@/common/types/jwt-payload.type';

@ApiTags('CRM')
@Controller('crm')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  /**
   * List contacts with optional filters and pagination
   * GET /api/crm/contacts
   */
  @Get('contacts')
  @ApiOperation({ summary: 'List CRM contacts with filters' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'source', required: false })
  @ApiQuery({ name: 'assigned_to', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'entity_type', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'hub_unit_id', required: false })
  @ApiQuery({ name: 'created_from', required: false })
  @ApiQuery({ name: 'created_to', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of contacts' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @UserPayload() user: JwtPayload | undefined,
    @Query('status') status?: string,
    @Query('source') source?: string,
    @Query('assigned_to') assigned_to?: string,
    @Query('priority') priority?: string,
    @Query('entity_type') entity_type?: string,
    @Query('search') search?: string,
    @Query('hub_unit_id') hub_unit_id?: string,
    @Query('created_from') created_from?: string,
    @Query('created_to') created_to?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.crmService.findAll(user, {
      status,
      source,
      assigned_to,
      priority,
      entity_type,
      search,
      hub_unit_id,
      created_from,
      created_to,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 50,
    });
  }

  /**
   * Get contact statistics grouped by status
   * GET /api/crm/contacts/stats
   */
  @Get('contacts/stats')
  @ApiOperation({ summary: 'Get contact statistics by status' })
  @ApiResponse({ status: 200, description: 'Contact counts per status' })
  getStats(@UserPayload() user: JwtPayload | undefined) {
    return this.crmService.getStats(user);
  }

  /**
   * Get a single contact by ID
   * GET /api/crm/contacts/:id
   */
  @Get('contacts/:id')
  @ApiOperation({ summary: 'Get a single contact' })
  @ApiResponse({ status: 200, description: 'Contact details' })
  @ApiResponse({ status: 404, description: 'Contact not found' })
  findOne(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    return this.crmService.findOne(id, user);
  }

  /**
   * Create a new contact
   * POST /api/crm/contacts
   */
  @Post('contacts')
  @ApiOperation({ summary: 'Create a new CRM contact' })
  @ApiResponse({ status: 201, description: 'Contact created' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  create(
    @Body() dto: CreateContactDto,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    return this.crmService.create(dto, user);
  }

  /**
   * Update an existing contact
   * PATCH /api/crm/contacts/:id
   */
  @Patch('contacts/:id')
  @ApiOperation({ summary: 'Update a CRM contact' })
  @ApiResponse({ status: 200, description: 'Contact updated' })
  @ApiResponse({ status: 404, description: 'Contact not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateContactDto,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    return this.crmService.update(id, dto, user);
  }

  /**
   * Soft-delete a contact
   * DELETE /api/crm/contacts/:id
   */
  @Delete('contacts/:id')
  @ApiOperation({ summary: 'Remove a CRM contact (soft delete)' })
  @ApiResponse({ status: 200, description: 'Contact removed' })
  @ApiResponse({ status: 404, description: 'Contact not found' })
  remove(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    return this.crmService.remove(id, user);
  }
}
