import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UserCreationService } from './services/user-creation.service';
import { ProfileType } from './enums/profile-type.enum';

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
      dto.hub_company_id || user?.user_metadata?.company_id;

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
      dto.hub_company_id || user?.user_metadata?.company_id;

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
            created_by: user?.sub || userId,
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
}
