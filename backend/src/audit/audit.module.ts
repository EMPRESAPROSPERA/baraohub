import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditService } from './services/audit.service';

/**
 * Audit Module
 *
 * Handles audit logging operations for compliance and data change tracking
 *
 * Services:
 * - AuditService: Log data changes with before/after values
 *
 * API refactored from Supabase Edge Function:
 * - audit-logger
 */
@Module({
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
