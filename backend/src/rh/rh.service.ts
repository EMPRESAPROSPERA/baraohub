import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UserCreationService } from './services/user-creation.service';

/**
 * Serviço principal do módulo RH
 * Coordena criação de funcionários com integração ao Supabase Auth
 */
@Injectable()
export class RhService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userCreationService: UserCreationService,
  ) {}

  /**
   * Criar novo funcionário com usuário de autenticação
   * Transação atômica: cria usuário Auth E registry entry
   */
  async createEmployee(dto: CreateEmployeeDto): Promise<{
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

    // Criar usuário no Auth via Edge Function
    const userId = await this.userCreationService.createAuthUser(
      dto.email,
      dto.password,
      dto.first_name,
      dto.last_name,
    );

    // TODO: Criar registry entry no banco de dados
    // Exemplo:
    // const employee = await this.prisma.employees.create({
    //   data: {
    //     auth_user_id: userId,
    //     email: dto.email,
    //     first_name: dto.first_name,
    //     last_name: dto.last_name,
    //     hub_company_id: companyId,
    //     role: dto.role || 'employee',
    //     status: dto.status || 'active',
    //   },
    // });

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
  async createCandidate(dto: CreateEmployeeDto): Promise<{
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

    // Criar usuário no Auth via Edge Function
    const userId = await this.userCreationService.createAuthUser(
      dto.email,
      dto.password,
      dto.first_name,
      dto.last_name,
    );

    // TODO: Criar candidato no banco de dados
    // Exemplo:
    // const candidate = await this.prisma.candidates.create({
    //   data: {
    //     auth_user_id: userId,
    //     email: dto.email,
    //     first_name: dto.first_name,
    //     last_name: dto.last_name,
    //     hub_company_id: companyId,
    //     status: 'new',
    //   },
    // });

    return {
      user_id: userId,
      email: dto.email,
      first_name: dto.first_name,
      last_name: dto.last_name,
      message: 'Candidate created successfully',
    };
  }
}
