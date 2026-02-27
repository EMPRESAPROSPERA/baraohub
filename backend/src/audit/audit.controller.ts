import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuditService } from './services/audit.service';
import { LogAuditDto, LogAuditResponseDto } from './dto/audit.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * Audit Controller
 *
 * Handles audit logging operations.
 * Records all data changes for compliance and auditing.
 *
 * API refactored from Supabase Edge Function:
 * - audit-logger
 */
@ApiTags('Audit - Auditoria')
@Controller('api/audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  /**
   * Log audit entry
   *
   * Records changes to database records with before/after values.
   * Automatically captures IP address and user agent.
   *
   * @param dto Audit log request
   * @param cfConnectingIp Cloudflare IP header
   * @param xForwardedFor X-Forwarded-For header
   * @param xRealIp X-Real-IP header
   * @param userAgent User-Agent header
   * @returns Audit log response
   */
  @Post('log')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Registrar entrada de auditoria',
    description:
      'Registra mudanças em registros do banco de dados para auditoria',
  })
  @ApiResponse({
    status: 200,
    description: 'Entrada de auditoria registrada com sucesso',
    type: LogAuditResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
    example: {
      statusCode: 400,
      message: 'Missing required fields',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
    example: {
      statusCode: 500,
      message: 'Failed to create audit log',
      error: 'Internal Server Error',
    },
  })
  async logAudit(
    @Body() dto: LogAuditDto,
    @Headers('cf-connecting-ip') cfConnectingIp?: string,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<LogAuditResponseDto> {
    try {
      // Determine IP address from headers (prioritize Cloudflare)
      const ipAddress = cfConnectingIp || xForwardedFor || xRealIp || 'unknown';

      return await this.auditService.logAudit(dto, ipAddress, userAgent);
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to log audit: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
