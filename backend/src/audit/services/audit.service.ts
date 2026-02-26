import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { LogAuditDto, LogAuditResponseDto } from '../dto/audit.dto';

/**
 * Audit Service
 *
 * Handles audit logging operations refactored from Supabase Edge Function:
 * - Log data changes with before/after values
 * - Track user actions with IP and user agent
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly supabaseAdmin: SupabaseClient) {}

  /**
   * Log audit entry
   *
   * Records changes to database records for compliance and auditing.
   * Automatically captures IP address and user agent from request context.
   *
   * @param dto Audit log request
   * @param ipAddress Client IP address
   * @param userAgent Client user agent
   * @returns Audit log response
   */
  async logAudit(
    dto: LogAuditDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<LogAuditResponseDto> {
    const { action, tableName, recordId, oldValues, newValues, userId } = dto;

    try {
      this.logger.log(
        `Logging audit entry: ${action} on ${tableName} for record ${recordId}`
      );

      // Prepare audit log entry
      const auditEntry = {
        user_id: userId,
        action,
        table_name: tableName,
        record_id: recordId,
        old_values: oldValues || null,
        new_values: newValues || null,
        ip_address: ipAddress || 'unknown',
        user_agent: userAgent || 'unknown',
        created_at: new Date().toISOString(),
      };

      // Insert audit log
      const { data, error } = await this.supabaseAdmin
        .from('audit_logs')
        .insert(auditEntry)
        .select('id')
        .single();

      if (error) {
        throw new InternalServerErrorException(
          `Failed to create audit log: ${error.message}`
        );
      }

      this.logger.log(
        `Audit log created: ${action} on ${tableName} by user ${userId}`
      );

      return {
        success: true,
        auditId: data?.id,
        message: 'Audit log created successfully',
        metadata: {
          ipAddress,
          userAgent,
          timestamp: auditEntry.created_at,
        },
      };
    } catch (error) {
      this.logger.error(`Audit logging error: ${error.message}`);

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to log audit entry: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
