import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RhController } from './rh.controller';
import { RhService } from './rh.service';
import { UserCreationService } from './services/user-creation.service';
import { CreateEmployeeUserService } from '../auth/services/create-employee-user.service';

/**
 * Módulo RH - Recursos Humanos
 * Gerencia criação de funcionários e candidatos com integração ao Supabase Auth
 *
 * Services:
 * - RhService: Main RH service
 * - UserCreationService: Legacy user creation service
 * - CreateEmployeeUserService: Complete employee user creation with email (Edge Function refactor)
 */
@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [RhController],
  providers: [RhService, UserCreationService, CreateEmployeeUserService],
  exports: [RhService, UserCreationService, CreateEmployeeUserService],
})
export class RhModule {}
