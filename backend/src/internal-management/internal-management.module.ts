import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InternalManagementService } from './internal-management.service';
import { InternalManagementController } from './internal-management.controller';

/**
 * Módulo de Gestão Interna
 * Stories 8.23, 8.24
 */
@Module({
  controllers: [InternalManagementController],
  providers: [InternalManagementService, PrismaService],
  exports: [InternalManagementService],
})
export class InternalManagementModule {}
