import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UserCreationService } from './services/user-creation.service';
import { ProfileType } from './enums/profile-type.enum';
import { CreateInterviewScheduleDto } from './dto/create-interview-schedule.dto';
import { UpdateInterviewScheduleDto } from './dto/update-interview-schedule.dto';
import { ListInterviewSchedulesQueryDto } from './dto/list-interview-schedules-query.dto';
import { InterviewStatus } from './enums/interview-status.enum';

/**
 * Serviço principal do módulo RH
 * Coordena criação de funcionários com integração ao Supabase Auth
 */
@Injectable()
export class RhService {
  private readonly logger = new Logger(RhService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly userCreationService: UserCreationService,
  ) {}

  /**
   * Criar novo funcionário com usuário de autenticação
   * Transação atômica: cria usuário Auth E registry entry
   */
  async createEmployee(
    dto: CreateEmployeeDto,
    user?: unknown,
  ): Promise<{
    user_id: string;
    email: string;
    first_name: string;
    last_name: string;
    message: string;
  }> {
    // Validação básica
    if (!dto.email || !dto.password || !dto.first_name || !dto.last_name) {
      throw new BadRequestException(
        'Email, password, first_name e last_name são obrigatórios',
      );
    }

    // Criar usuário no Auth via Edge Function (reaproveitado via NestJS Service)
    const userId = await this.userCreationService.createAuthUser(
      dto.email,
      dto.password,
      dto.first_name,
      dto.last_name,
    );

    // Criar registro no banco de dados
    const targetHubCompanyId =
      dto.hub_company_id || (user as Record<string, unknown>)?.user_metadata?.company_id;

    if (!targetHubCompanyId) {
      throw new BadRequestException('hub_company_id é obrigatório');
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        // 1. Criar o perfil do usuário
        await tx.profiles.create({
          data: {
            user_id: userId,
            email: dto.email,
            first_name: dto.first_name,
            last_name: dto.last_name,
            hub_company_id: targetHubCompanyId,
            profile_type: ProfileType.EMPLOYEE,
          },
        });

        // 2. Criar o registro de funcionário
        await tx.employees.create({
          data: {
            user_id: userId,
            email: dto.email,
            name: `${dto.first_name} ${dto.last_name}`,
            hub_company_id: targetHubCompanyId,
            company_id: targetHubCompanyId,
            role: dto.role || 'colaborador',
            is_archived: dto.status === 'inactive',
            cpf: dto.cpf,
            phone: dto.phone,
            position: dto.position,
          },
        });
      });
    } catch (error) {
      this.logger.error(
        'Erro ao criar registro de funcionário no Prisma:',
        error,
      );
      // Rollback: Remover usuário do Auth se a transação do banco falhar
      await this.userCreationService.deleteAuthUser(userId);
      throw new InternalServerErrorException(
        `Falha na criação atômica do funcionário: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    return {
      user_id: userId,
      email: dto.email,
      first_name: dto.first_name,
      last_name: dto.last_name,
      message: 'Employee created successfully',
    };
  }

  /**
   * Criar novo candidato com usuário de autenticação
   */
  async createCandidate(
    dto: CreateEmployeeDto,
    user?: unknown,
  ): Promise<{
    user_id: string;
    email: string;
    first_name: string;
    last_name: string;
    message: string;
  }> {
    // Validação básica
    if (!dto.email || !dto.password || !dto.first_name || !dto.last_name) {
      throw new BadRequestException(
        'Email, password, first_name e last_name são obrigatórios',
      );
    }

    // Criar usuário no Auth
    const userId = await this.userCreationService.createAuthUser(
      dto.email,
      dto.password,
      dto.first_name,
      dto.last_name,
    );

    // Criar registro no banco de dados
    const targetHubCompanyId =
      dto.hub_company_id || (user as Record<string, unknown>)?.user_metadata?.company_id;

    if (!targetHubCompanyId) {
      throw new BadRequestException('hub_company_id é obrigatório');
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        // 1. Criar o perfil do usuário
        await tx.profiles.create({
          data: {
            user_id: userId,
            email: dto.email,
            first_name: dto.first_name,
            last_name: dto.last_name,
            hub_company_id: targetHubCompanyId,
            profile_type: ProfileType.CANDIDATE,
          },
        });

        // 2. Criar registro de candidato
        await tx.candidates.create({
          data: {
            company_id: targetHubCompanyId,
            hub_company_id: targetHubCompanyId,
            name: `${dto.first_name} ${dto.last_name}`,
            email: dto.email,
            position_applied: dto.position_applied || 'Não especificado',
            status: dto.status || 'novo',
            created_by: (user as Record<string, unknown>)?.sub || userId,
          },
        });
      });
    } catch (error) {
      this.logger.error(
        'Erro ao criar registro de candidato no Prisma:',
        error,
      );
      // Rollback: Remover usuário do Auth se a transação do banco falhar
      await this.userCreationService.deleteAuthUser(userId);
      throw new InternalServerErrorException(
        `Falha na criação atômica do candidato: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    return {
      user_id: userId,
      email: dto.email,
      first_name: dto.first_name,
      last_name: dto.last_name,
      message: 'Candidate created successfully',
    };
  }

  /**
   * Cria novo agendamento de entrevista
   */
  async createInterviewSchedule(
    dto: CreateInterviewScheduleDto,
    companyId: string,
  ): Promise<unknown> {
    this.logger.log(
      `Creating interview schedule for candidate: ${dto.candidate_id}, company: ${companyId}`,
    );

    // Validar candidato existe
    const candidate = await (this.prisma as Record<string, unknown>).candidates.findFirst({
      where: {
        id: dto.candidate_id,
        hub_company_id: companyId,
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    // Validar entrevistador existe
    const interviewer = await (this.prisma as Record<string, unknown>).employees.findFirst({
      where: {
        id: dto.interviewer_id,
        hub_company_id: companyId,
      },
    });

    if (!interviewer) {
      throw new NotFoundException('Interviewer not found');
    }

    // Verificar conflito de horário com margem de 15 minutos
    const scheduledDate = new Date(dto.scheduled_date);
    const bufferMs = 15 * 60 * 1000; // 15 minutes
    const windowStart = new Date(scheduledDate.getTime() - bufferMs);
    const windowEnd = new Date(scheduledDate.getTime() + bufferMs);

    const conflict = await (this.prisma as Record<string, unknown>).interview_schedules.findFirst({
      where: {
        interviewer_id: dto.interviewer_id,
        scheduled_date: {
          gte: windowStart,
          lte: windowEnd,
        },
        status: {
          in: [InterviewStatus.SCHEDULED, InterviewStatus.IN_PROGRESS],
        },
      },
    });

    if (conflict) {
      throw new ConflictException(
        'Interviewer has a conflict within 15 minutes of this time',
      );
    }

    return await (this.prisma as Record<string, unknown>).interview_schedules.create({
      data: {
        ...dto,
        status: InterviewStatus.SCHEDULED,
        hub_company_id: companyId,
      },
    });
  }

  /**
   * Lista agendamentos de entrevista com filtros
   */
  async listInterviewSchedules(
    query: ListInterviewSchedulesQueryDto,
    companyId: string,
  ): Promise<unknown> {
    const {
      page = 1,
      limit = 20,
      candidate_id,
      interviewer_id,
      status,
    } = query;
    const skip = (page - 1) * limit;

    this.logger.log(
      `Listing interview schedules for company: ${companyId}, page: ${page}`,
    );

    const where: unknown = {
      hub_company_id: companyId,
    };

    if (candidate_id) {
      where.candidate_id = candidate_id;
    }

    if (interviewer_id) {
      where.interviewer_id = interviewer_id;
    }

    if (status) {
      where.status = status;
    }

    const [items, total] = await Promise.all([
      (this.prisma as Record<string, unknown>).interview_schedules.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduled_date: 'asc' },
      }),
      (this.prisma as Record<string, unknown>).interview_schedules.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Obtém detalhe de um agendamento
   */
  async getInterviewSchedule(id: string, companyId: string): Promise<unknown> {
    this.logger.log(
      `Fetching interview schedule ${id} for company: ${companyId}`,
    );

    const schedule = await (this.prisma as Record<string, unknown>).interview_schedules.findFirst({
      where: {
        id,
        hub_company_id: companyId,
      },
    });

    if (!schedule) {
      throw new NotFoundException('Interview schedule not found');
    }

    return schedule;
  }

  /**
   * Atualiza um agendamento de entrevista
   */
  async updateInterviewSchedule(
    id: string,
    dto: UpdateInterviewScheduleDto,
    companyId: string,
  ): Promise<unknown> {
    this.logger.log(
      `Updating interview schedule ${id} for company: ${companyId}`,
    );

    // Verificar se existe
    await this.getInterviewSchedule(id, companyId);

    // Validar novo candidato se informado
    if (dto.candidate_id) {
      const candidate = await (this.prisma as Record<string, unknown>).candidates.findFirst({
        where: {
          id: dto.candidate_id,
          hub_company_id: companyId,
        },
      });

      if (!candidate) {
        throw new NotFoundException('Candidate not found');
      }
    }

    // Validar novo entrevistador se informado
    if (dto.interviewer_id) {
      const interviewer = await (this.prisma as Record<string, unknown>).employees.findFirst({
        where: {
          id: dto.interviewer_id,
          hub_company_id: companyId,
        },
      });

      if (!interviewer) {
        throw new NotFoundException('Interviewer not found');
      }
    }

    // Verificar conflito se mudando data/horário
    if (dto.scheduled_date || dto.interviewer_id) {
      const current = await (this.prisma as Record<string, unknown>).interview_schedules.findUnique(
        {
          where: { id },
        },
      );

      if (current) {
        const interviewerId = dto.interviewer_id || current.interviewer_id;
        const scheduledDate = dto.scheduled_date || current.scheduled_date;

        const conflict = await (
          this.prisma as Record<string, unknown>
        ).interview_schedules.findFirst({
          where: {
            interviewer_id: interviewerId,
            scheduled_date: scheduledDate,
            id: { not: id },
            status: {
              in: [InterviewStatus.SCHEDULED, InterviewStatus.IN_PROGRESS],
            },
          },
        });

        if (conflict) {
          throw new ConflictException(
            'Interviewer has a conflict at this time',
          );
        }
      }
    }

    return await (this.prisma as Record<string, unknown>).interview_schedules.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Deleta um agendamento de entrevista
   */
  async deleteInterviewSchedule(id: string, companyId: string): Promise<void> {
    this.logger.log(
      `Deleting interview schedule ${id} for company: ${companyId}`,
    );

    // Verificar se existe
    const schedule = await this.getInterviewSchedule(id, companyId);

    // Validar status: só pode deletar se SCHEDULED ou CANCELLED
    if (
      schedule.status !== InterviewStatus.SCHEDULED &&
      schedule.status !== InterviewStatus.CANCELLED
    ) {
      throw new ConflictException(
        `Cannot delete interview with status: ${schedule.status}`,
      );
    }

    await (this.prisma as Record<string, unknown>).interview_schedules.delete({
      where: { id },
    });
  }

  /**
   * Lista o histórico de um funcionário
   */
  async listEmployeeHistory(employeeId: string, companyId: string) {
    this.logger.log(`[${companyId}] Listing history for employee: ${employeeId}`);

    // Tentar na tabela do schema mod_rh primeiro
    try {
      const result = await this.prisma.$queryRawUnsafe(
        `SELECT * FROM mod_rh.employee_history
         WHERE employee_id = $1 AND company_id = $2
         ORDER BY event_date DESC`,
        employeeId,
        companyId,
      );
      return { status: 'success', data: result || [] };
    } catch {
      // Fallback para a tabela no schema public
      try {
        const result = await this.prisma.$queryRawUnsafe(
          `SELECT * FROM employee_history
           WHERE employee_id = $1 AND company_id = $2
           ORDER BY event_date DESC`,
          employeeId,
          companyId,
        );
        return { status: 'success', data: result || [] };
      } catch {
        return { status: 'success', data: [] };
      }
    }
  }

  /**
   * Adiciona uma entrada ao histórico de um funcionário
   */
  async addEmployeeHistory(
    employeeId: string,
    companyId: string,
    dto: Record<string, unknown>,
    user?: unknown,
  ) {
    this.logger.log(`[${companyId}] Adding history entry for employee: ${employeeId}`);

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const userId = (user as Record<string, unknown>)?.sub || (user as Record<string, unknown>)?.id || null;

    try {
      await this.prisma.$executeRawUnsafe(
        `INSERT INTO mod_rh.employee_history
         (id, employee_id, company_id, entry_type, title, description, severity,
          event_date, attachments, metadata, created_by, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12)`,
        id,
        employeeId,
        companyId,
        dto.entry_type || 'observacao',
        dto.title,
        dto.description || null,
        dto.severity || null,
        dto.event_date || now,
        JSON.stringify(dto.attachments || []),
        JSON.stringify(dto.metadata || {}),
        userId,
        now,
      );
    } catch {
      // Fallback para schema public
      await this.prisma.$executeRawUnsafe(
        `INSERT INTO employee_history
         (id, employee_id, company_id, entry_type, title, description, severity,
          event_date, attachments, metadata, created_by, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12)`,
        id,
        employeeId,
        companyId,
        dto.entry_type || 'observacao',
        dto.title,
        dto.description || null,
        dto.severity || null,
        dto.event_date || now,
        JSON.stringify(dto.attachments || []),
        JSON.stringify(dto.metadata || {}),
        userId,
        now,
      );
    }

    this.logger.log(`[${companyId}] History entry created: ${id}`);
    return { status: 'success', data: { id, ...dto } };
  }

  /**
   * Atualiza uma entrada do histórico
   */
  async updateEmployeeHistory(
    historyId: string,
    companyId: string,
    dto: Record<string, unknown>,
  ) {
    this.logger.log(`[${companyId}] Updating history entry: ${historyId}`);

    // Build dynamic SET clause
    const allowed = ['entry_type', 'title', 'description', 'severity', 'event_date', 'attachments', 'metadata'];
    const sets = Object.keys(dto)
      .filter(k => allowed.includes(k))
      .map((k, i) => `${k} = $${i + 3}`)
      .join(', ');
    const values = Object.keys(dto)
      .filter(k => allowed.includes(k))
      .map(k => typeof dto[k] === 'object' ? JSON.stringify(dto[k]) : dto[k]);

    if (!sets) return { status: 'success', data: { id: historyId } };

    try {
      await this.prisma.$executeRawUnsafe(
        `UPDATE mod_rh.employee_history SET ${sets}, updated_at = NOW() WHERE id = $1 AND company_id = $2`,
        historyId,
        companyId,
        ...values,
      );
    } catch {
      await this.prisma.$executeRawUnsafe(
        `UPDATE employee_history SET ${sets}, updated_at = NOW() WHERE id = $1 AND company_id = $2`,
        historyId,
        companyId,
        ...values,
      );
    }

    return { status: 'success', data: { id: historyId, ...dto } };
  }

  /**
   * Remove uma entrada do histórico
   */
  async deleteEmployeeHistory(historyId: string, companyId: string) {
    this.logger.log(`[${companyId}] Deleting history entry: ${historyId}`);

    try {
      await this.prisma.$executeRawUnsafe(
        `DELETE FROM mod_rh.employee_history WHERE id = $1 AND company_id = $2`,
        historyId,
        companyId,
      );
    } catch {
      await this.prisma.$executeRawUnsafe(
        `DELETE FROM employee_history WHERE id = $1 AND company_id = $2`,
        historyId,
        companyId,
      );
    }
  }
}
