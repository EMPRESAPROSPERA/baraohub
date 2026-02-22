import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { RhController } from './rh.controller';
import { RhService } from './rh.service';
import { UserCreationService } from './services/user-creation.service';

/**
 * Módulo RH - Recursos Humanos
 * Gerencia criação de funcionários e candidatos com integração ao Supabase Auth
 */
@Module({
  imports: [HttpModule, ConfigModule, PrismaModule],
  controllers: [RhController],
  providers: [RhService, UserCreationService],
  exports: [RhService, UserCreationService],
})
export class RhModule {}
