import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  GatewayTimeoutException,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RhService } from './rh.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';
import type { JwtPayload } from '@/common/types/jwt-payload.type';
import { CreateEmployeeUserService } from '@/auth/services/create-employee-user.service';
import {
  CreateEmployeeUserDto,
  CreateEmployeeUserResponseDto,
} from '@/auth/dto/create-employee-user.dto';
import { ResendEmployeeCredentialsService } from './services/resend-employee-credentials.service';
import {
  ResendEmployeeCredentialsDto,
  ResendEmployeeCredentialsResponseDto,
} from './dto/resend-employee-credentials.dto';
import { UserManagementService } from './services/user-management.service';
import {
  ApproveUserDto,
  ApproveUserResponseDto,
  CreateUserDto,
  CreateUserResponseDto,
  CreateUserWithPasswordDto,
  CreateUserWithPasswordResponseDto,
  DeleteUserDto,
  DeleteUserResponseDto,
  RejectUserDto,
  RejectUserResponseDto,
} from './dto/user-management.dto';
import { CreateInterviewScheduleDto } from './dto/create-interview-schedule.dto';
import { UpdateInterviewScheduleDto } from './dto/update-interview-schedule.dto';
import { ListInterviewSchedulesQueryDto } from './dto/list-interview-schedules-query.dto';

/**
 * Controller do módulo RH
 * Endpoints para criar funcionários e candidatos com integração ao Supabase Auth
 */
@ApiTags('RH - Recursos Humanos')
@Controller('rh')
@UseGuards(JwtAuthGuard)
export class RhController {
  constructor(
    private readonly rhService: RhService,
    private readonly createEmployeeUserService: CreateEmployeeUserService,
    private readonly resendCredentialsService: ResendEmployeeCredentialsService,
    private readonly userManagementService: UserManagementService,
  ) {}

  /**
   * Criar novo funcionário com usuário de autenticação
   * POST /api/rh/employees
   */
  @Post('employees')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar novo funcionário',
    description:
      'Cria novo funcionário com usuário de autenticação no Supabase Auth',
  })
  @ApiResponse({
    status: 201,
    description: 'Funcionário criado com sucesso',
    example: {
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      email: 'joao@barao.com',
      first_name: 'João',
      last_name: 'Silva',
      message: 'Employee created successfully',
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos (email, senha, nome, etc)',
    example: {
      statusCode: 400,
      message: 'Invalid email format',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 504,
    description: 'Timeout ao chamar Edge Function',
    example: {
      statusCode: 504,
      message: 'Edge Function timeout after 3 attempts',
      error: 'Gateway Timeout',
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
    example: {
      statusCode: 500,
      message: 'Failed to create user: Connection refused',
      error: 'Internal Server Error',
    },
  })
  async createEmployee(
    @Body() dto: CreateEmployeeDto,
    @UserPayload() user: JwtPayload | undefined,
  ): Promise<{
    user_id: string;
    email: string;
    first_name: string;
    last_name: string;
    message: string;
  }> {
    try {
      return await this.rhService.createEmployee(dto, user);
    } catch (error) {
      // Re-throw erros já tratados pelo UserCreationService
      if (
        error instanceof BadRequestException ||
        error instanceof GatewayTimeoutException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      // Erro inesperado
      throw new InternalServerErrorException(
        `Failed to create employee: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Criar novo candidato com usuário de autenticação
   * POST /api/rh/candidates
   */
  @Post('candidates')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar novo candidato',
    description:
      'Cria novo candidato com usuário de autenticação no Supabase Auth',
  })
  @ApiResponse({
    status: 201,
    description: 'Candidato criado com sucesso',
    example: {
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      email: 'maria@example.com',
      first_name: 'Maria',
      last_name: 'Silva',
      message: 'Candidate created successfully',
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
    example: {
      statusCode: 400,
      message: 'Invalid email format',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 504,
    description: 'Timeout ao chamar Edge Function',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  async createCandidate(
    @Body() dto: CreateEmployeeDto,
    @UserPayload() user: JwtPayload | undefined,
  ): Promise<{
    user_id: string;
    email: string;
    first_name: string;
    last_name: string;
    message: string;
  }> {
    try {
      return await this.rhService.createCandidate(dto, user);
    } catch (error) {
      // Re-throw erros já tratados
      if (
        error instanceof BadRequestException ||
        error instanceof GatewayTimeoutException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      // Erro inesperado
      throw new InternalServerErrorException(
        `Failed to create candidate: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Criar novo funcionário com usuário de autenticação e email
   * POST /api/rh/employees-with-email
   *
   * Cria usuário no Supabase Auth, perfil no banco, atribui função e mapeia empresa
   * Envia email de boas-vindas com credenciais temporárias via Resend API (assíncrono)
   */
  @Post('employees-with-email')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar novo funcionário com email',
    description:
      'Cria novo funcionário com usuário de autenticação e envia email de boas-vindas com credenciais temporárias',
  })
  @ApiResponse({
    status: 201,
    description: 'Funcionário criado com sucesso',
    type: CreateEmployeeUserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
    example: {
      statusCode: 400,
      message: 'Email, nome, empresa e função são obrigatórios',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  async createEmployeeWithEmail(
    @Body() dto: CreateEmployeeUserDto,
  ): Promise<CreateEmployeeUserResponseDto> {
    try {
      return await this.createEmployeeUserService.createEmployeeUser(dto);
    } catch (error) {
      // Re-throw erros já tratados
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Erro inesperado
      throw new InternalServerErrorException(
        `Failed to create employee user: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Reenviar credenciais de funcionário
   * POST /api/rh/resend-credentials
   *
   * Gera nova senha temporária, atualiza no Supabase Auth
   * e envia email com credenciais via Resend API (assíncrono)
   */
  @Post('resend-credentials')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reenviar credenciais de funcionário',
    description:
      'Gera nova senha temporária para funcionário existente e reenvia credenciais via email',
  })
  @ApiResponse({
    status: 200,
    description: 'Credenciais reenviadas com sucesso',
    type: ResendEmployeeCredentialsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos ou funcionário não encontrado',
    example: {
      statusCode: 400,
      message: 'Funcionário não encontrado',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  async resendCredentials(
    @Body() dto: ResendEmployeeCredentialsDto,
  ): Promise<ResendEmployeeCredentialsResponseDto> {
    try {
      return await this.resendCredentialsService.resendCredentials(dto);
    } catch (error) {
      // Re-throw erros já tratados
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Erro inesperado
      throw new InternalServerErrorException(
        `Failed to resend credentials: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Approve user
   * POST /api/rh/users/approve
   *
   * Updates user status to 'approved'
   */
  @Post('users/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Aprovar usuário',
    description: 'Atualiza o status do usuário para aprovado',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuário aprovado com sucesso',
    type: ApproveUserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  @ApiBearerAuth()
  async approveUser(
    @Body() dto: ApproveUserDto,
  ): Promise<ApproveUserResponseDto> {
    try {
      return await this.userManagementService.approveUser(dto);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to approve user: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Reject user
   * POST /api/rh/users/reject
   *
   * Updates user status to 'rejected'
   */
  @Post('users/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rejeitar usuário',
    description: 'Atualiza o status do usuário para rejeitado',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuário rejeitado com sucesso',
    type: RejectUserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  @ApiBearerAuth()
  async rejectUser(@Body() dto: RejectUserDto): Promise<RejectUserResponseDto> {
    try {
      return await this.userManagementService.rejectUser(dto);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to reject user: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Create user
   * POST /api/rh/users
   *
   * Creates new user with email duplicate handling
   */
  @Post('users')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar novo usuário',
    description: 'Cria novo usuário com tratamento de email duplicado',
  })
  @ApiResponse({
    status: 201,
    description: 'Usuário criado com sucesso',
    type: CreateUserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 409,
    description: 'Email já cadastrado em outra empresa',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  @ApiBearerAuth()
  async createUser(@Body() dto: CreateUserDto): Promise<CreateUserResponseDto> {
    try {
      return await this.userManagementService.createUser(dto);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to create user: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Create user with password
   * POST /api/rh/users-with-password
   *
   * Creates user with provided password
   */
  @Post('users-with-password')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar usuário com senha',
    description: 'Cria novo usuário com senha fornecida',
  })
  @ApiResponse({
    status: 201,
    description: 'Usuário criado com sucesso',
    type: CreateUserWithPasswordResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  @ApiBearerAuth()
  async createUserWithPassword(
    @Body() dto: CreateUserWithPasswordDto,
  ): Promise<CreateUserWithPasswordResponseDto> {
    try {
      return await this.userManagementService.createUserWithPassword(dto);
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to create user: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Delete user
   * POST /api/rh/users/delete
   *
   * Deletes user with cascading deletes
   */
  @Post('users/delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Deletar usuário',
    description: 'Deleta usuário e todos os registros relacionados',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuário deletado com sucesso',
    type: DeleteUserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos ou usuário protegido',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  @ApiBearerAuth()
  async deleteUser(@Body() dto: DeleteUserDto): Promise<DeleteUserResponseDto> {
    try {
      return await this.userManagementService.deleteUser(dto);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to delete user: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * POST /api/rh/interview-schedules — Criar novo agendamento
   */
  @Post('interview-schedules')
  @HttpCode(201)
  async createInterviewSchedule(
    @Body() dto: CreateInterviewScheduleDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.createInterviewSchedule(dto, targetCompanyId);
  }

  /**
   * GET /api/rh/interview-schedules — Listar agendamentos
   */
  @Get('interview-schedules')
  async listInterviewSchedules(
    @Query() query: ListInterviewSchedulesQueryDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.listInterviewSchedules(query, targetCompanyId);
  }

  /**
   * GET /api/rh/interview-schedules/:id — Obter detalhe
   */
  @Get('interview-schedules/:id')
  async getInterviewSchedule(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.getInterviewSchedule(id, targetCompanyId);
  }

  /**
   * PATCH /api/rh/interview-schedules/:id — Atualizar agendamento
   */
  @Patch('interview-schedules/:id')
  async updateInterviewSchedule(
    @Param('id') id: string,
    @Body() dto: UpdateInterviewScheduleDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.updateInterviewSchedule(id, dto, targetCompanyId);
  }

  /**
   * DELETE /api/rh/interview-schedules/:id — Deletar agendamento
   */
  @Delete('interview-schedules/:id')
  @HttpCode(204)
  async deleteInterviewSchedule(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    await this.rhService.deleteInterviewSchedule(id, targetCompanyId);
  }

  /**
   * GET /api/rh/employees/:employeeId/history — Listar histórico de um funcionário
   */
  @Get('employees/:employeeId/history')
  async listEmployeeHistory(
    @Param('employeeId') employeeId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.listEmployeeHistory(employeeId, targetCompanyId);
  }

  /**
   * POST /api/rh/employees/:employeeId/history — Adicionar entrada ao histórico
   */
  @Post('employees/:employeeId/history')
  @HttpCode(HttpStatus.CREATED)
  async addEmployeeHistory(
    @Param('employeeId') employeeId: string,
    @Body() dto: Record<string, unknown>,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.addEmployeeHistory(employeeId, targetCompanyId, dto, user);
  }

  /**
   * PATCH /api/rh/employees/:employeeId/history/:historyId — Atualizar entrada
   */
  @Patch('employees/:employeeId/history/:historyId')
  async updateEmployeeHistory(
    @Param('employeeId') employeeId: string,
    @Param('historyId') historyId: string,
    @Body() dto: Record<string, unknown>,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    return this.rhService.updateEmployeeHistory(historyId, targetCompanyId, dto);
  }

  /**
   * DELETE /api/rh/employees/:employeeId/history/:historyId — Remover entrada
   */
  @Delete('employees/:employeeId/history/:historyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteEmployeeHistory(
    @Param('employeeId') employeeId: string,
    @Param('historyId') historyId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(
      companyId || user?.user_metadata?.company_id || '',
    );
    await this.rhService.deleteEmployeeHistory(historyId, targetCompanyId);
  }
}
