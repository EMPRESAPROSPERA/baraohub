import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { InternalManagementService } from './internal-management.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';

interface UserPayloadData {
  company_id?: string;
}

/**
 * Controller para Gestão Interna
 * Stories 8.23, 8.24
 */
@ApiTags('Internal Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('internal-management')
export class InternalManagementController {
  constructor(
    private readonly internalManagementService: InternalManagementService,
  ) {}

  /**
   * Story 8.23: POST /api/internal-management/meetings
   * Criar reunião com participantes
   */
  @Post('meetings')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create meeting with participants' })
  @ApiResponse({
    status: 201,
    description: 'Meeting created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input',
  })
  @ApiResponse({
    status: 404,
    description: 'Participant not found',
  })
  async createMeeting(@Body() dto: CreateMeetingDto, @UserPayload() user: unknown) {
    const userData = user as UserPayloadData;
    const companyId = userData.company_id;
    return this.internalManagementService.createMeeting(dto, companyId);
  }

  /**
   * GET /api/internal-management/meetings
   * Listar reuniões da empresa
   */
  @Get('meetings')
  @ApiOperation({ summary: 'List all meetings for company' })
  @ApiResponse({
    status: 200,
    description: 'List of meetings',
  })
  async listMeetings(@UserPayload() user: unknown) {
    const userData = user as UserPayloadData;
    const companyId = userData.company_id;
    return this.internalManagementService.listMeetings(companyId);
  }

  /**
   * GET /api/internal-management/meetings/{id}
   * Obter detalhes de uma reunião
   */
  @Get('meetings/:id')
  @ApiOperation({ summary: 'Get meeting details' })
  @ApiResponse({
    status: 200,
    description: 'Meeting details',
  })
  @ApiResponse({
    status: 404,
    description: 'Meeting not found',
  })
  async getMeeting(@Param('id') id: string, @UserPayload() user: unknown) {
    const userData = user as UserPayloadData;
    const companyId = userData.company_id;
    return this.internalManagementService.getMeeting(id, companyId);
  }

  /**
   * Story 8.24: DELETE /api/internal-management/5w2h-plans/{id}
   * Deletar plano 5W2H
   */
  @Delete('5w2h-plans/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete 5W2H plan' })
  @ApiResponse({
    status: 204,
    description: '5W2H plan deleted',
  })
  @ApiResponse({
    status: 404,
    description: 'Plan not found',
  })
  async delete5W2HPlan(@Param('id') id: string, @UserPayload() user: unknown) {
    const userData = user as UserPayloadData;
    const companyId = userData.company_id;
    await this.internalManagementService.delete5W2HPlan(id, companyId);
  }
}
