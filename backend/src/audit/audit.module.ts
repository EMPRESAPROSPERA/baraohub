import { Module } from '@nestjs/common';
import { SupabaseModule } from '../common/supabase.module';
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
  imports: [SupabaseModule],
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
