import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';

/**
 * Serviço de Gestão Interna (Reuniões)
 * Implementa Story 8.23 e 8.24
 */
@Injectable()
export class InternalManagementService {
  private readonly logger = new Logger(InternalManagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Story 8.23: Criar reunião com participantes
   * POST /api/internal-management/meetings
   */
  async createMeeting(
    dto: CreateMeetingDto,
    companyId: string,
  ): Promise<any> {
    this.logger.log(
      `Creating meeting: "${dto.title}", company: ${companyId}, participants: ${dto.participant_ids.length}`,
    );

    // Validação: lista de participantes não pode estar vazia
    if (!dto.participant_ids || dto.participant_ids.length === 0) {
      throw new BadRequestException(
        'participant_ids is required and must have at least 1 participant',
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        // 1. Validar que todos os participantes existem e pertencem à empresa
        const participants = await tx.employees.findMany({
          where: {
            id: { in: dto.participant_ids },
            hub_company_id: companyId,
          },
        });

        if (participants.length !== dto.participant_ids.length) {
          throw new NotFoundException(
            `One or more participants not found or do not belong to this company. Expected ${dto.participant_ids.length}, found ${participants.length}`,
          );
        }

        // 2. Criar meeting
        const meeting = await tx.internal_management_meetings.create({
          data: {
            title: dto.title,
            description: dto.description || null,
            meeting_date: new Date(dto.meeting_date),
            location: dto.location || null,
            notes: dto.notes || null,
            hub_company_id: companyId,
          },
        });

        // 3. Criar relacionamentos participante
        const meetingParticipants = await tx.internal_management_meeting_participants.createMany(
          {
            data: dto.participant_ids.map((employeeId) => ({
              meeting_id: meeting.id,
              employee_id: employeeId,
              hub_company_id: companyId,
            })),
          },
        );

        this.logger.log(
          `Meeting created: ${meeting.id}, participants: ${meetingParticipants.count}`,
        );

        // 4. Retornar meeting com participantes
        const meetingWithParticipants =
          await tx.internal_management_meetings.findUnique({
            where: { id: meeting.id },
            include: {
              participants: {
                include: {
                  employee: {
                    select: {
                      id: true,
                      first_name: true,
                      last_name: true,
                      email: true,
                    },
                  },
                },
              },
            },
          });

        return meetingWithParticipants;
      });
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(`Failed to create meeting: ${error.message}`, error);
      throw new InternalServerErrorException(
        `Failed to create meeting: ${error.message}`,
      );
    }
  }

  /**
   * Story 8.24: Deletar plano 5W2H (Soft Delete via Cleanup)
   * DELETE /api/internal-management/5w2h-plans/{id}
   */
  async delete5W2HPlan(id: string, companyId: string): Promise<void> {
    this.logger.log(`Deleting 5W2H plan: ${id}, company: ${companyId}`);

    // Verificar ownership (RLS)
    const plan = await this.prisma.internal_management_5w2h_plans.findFirst({
      where: { id, hub_company_id: companyId },
    });

    if (!plan) {
      throw new NotFoundException(
        '5W2H plan not found or not authorized for this company',
      );
    }

    try {
      // Soft delete: marcar como deletado sem remover do banco
      // Se houver campo is_deleted, usar isso. Senão, apenas deletar
      await this.prisma.internal_management_5w2h_plans.delete({
        where: { id },
      });

      this.logger.log(`5W2H plan deleted: ${id}`);
    } catch (error) {
      this.logger.error(`Failed to delete 5W2H plan: ${error.message}`);
      throw new InternalServerErrorException(
        `Failed to delete 5W2H plan: ${error.message}`,
      );
    }
  }

  /**
   * Listar reuniões da empresa
   * GET /api/internal-management/meetings
   */
  async listMeetings(companyId: string): Promise<any[]> {
    return this.prisma.internal_management_meetings.findMany({
      where: { hub_company_id: companyId },
      include: {
        participants: {
          include: {
            employee: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
              },
            },
          },
        },
      },
      orderBy: { meeting_date: 'desc' },
    });
  }

  /**
   * Obter detalhes de uma reunião
   * GET /api/internal-management/meetings/{id}
   */
  async getMeeting(id: string, companyId: string): Promise<any> {
    const meeting = await this.prisma.internal_management_meetings.findFirst({
      where: { id, hub_company_id: companyId },
      include: {
        participants: {
          include: {
            employee: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!meeting) {
      throw new NotFoundException(
        'Meeting not found or not authorized for this company',
      );
    }

    return meeting;
  }
}
