import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RhController } from './rh.controller';
import { RhService } from './rh.service';
import { UserCreationService } from './services/user-creation.service';

/**
 * Módulo RH - Recursos Humanos
 * Gerencia criação de funcionários e candidatos com integração ao Supabase Auth
 */
@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [RhController],
  providers: [RhService, UserCreationService],
  exports: [RhService, UserCreationService],
})
export class RhModule {}
