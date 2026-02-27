import { Module } from '@nestjs/common';
import { SupabaseModule } from '../common/supabase.module';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RhController } from './rh.controller';
import { RhService } from './rh.service';
import { UserCreationService } from './services/user-creation.service';
import { CreateEmployeeUserService } from '../auth/services/create-employee-user.service';
import { ResendEmployeeCredentialsService } from './services/resend-employee-credentials.service';
import { UserManagementService } from './services/user-management.service';

/**
 * Módulo RH - Recursos Humanos
 * Gerencia criação de funcionários e candidatos com integração ao Supabase Auth
 *
 * Services:
 * - RhService: Main RH service
 * - UserCreationService: Legacy user creation service
 * - CreateEmployeeUserService: Complete employee user creation with email (Edge Function refactor)
 * - ResendEmployeeCredentialsService: Resend employee credentials with new password (Edge Function refactor)
 * - UserManagementService: User management operations (approve, reject, create, delete) from user-management Edge Function
 */
@Module({
  imports: [SupabaseModule, AuthModule, PrismaModule],
  controllers: [RhController],
  providers: [
    RhService,
    UserCreationService,
    CreateEmployeeUserService,
    ResendEmployeeCredentialsService,
    UserManagementService,
  ],
  exports: [
    RhService,
    UserCreationService,
    CreateEmployeeUserService,
    ResendEmployeeCredentialsService,
    UserManagementService,
  ],
})
export class RhModule {}
