import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

/**
 * Resend Employee Credentials Request DTO
 */
export interface ResendCredentialsRequest {
  employeeId: string;
  companyId: string;
}

/**
 * Resend Employee Credentials Response
 */
export interface ResendCredentialsResponse {
  success: boolean;
  message: string;
  resendCount: number;
  error?: string;
}

/**
 * Resend Employee Credentials Service
 *
 * Handles credential resend functionality:
 * 1. Retrieves employee information
 * 2. Generates new temporary password
 * 3. Updates password in Supabase Auth
 * 4. Sends email with new credentials via Resend
 * 5. Logs the resend attempt to database
 */
@Injectable()
export class ResendEmployeeCredentialsService {
  private readonly logger = new Logger(ResendEmployeeCredentialsService.name);
  private readonly resendApiKey: string;
  private readonly supabaseUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.resendApiKey = this.configService.get<string>('RESEND_API_KEY', '');
    this.supabaseUrl = this.configService.get<string>(
      'SUPABASE_URL',
      'https://seu-projeto.lovableproject.com'
    ).replace('/rest/v1', '');

    if (!this.resendApiKey) {
      this.logger.warn('⚠️ RESEND_API_KEY not configured - credential emails will not be sent');
    }
  }

  /**
   * Resend credentials to employee
   *
   * @param payload - Request with employeeId and companyId
   * @returns Response with success status and resend count
   * @throws BadRequestException - Missing fields or employee not found
   * @throws InternalServerErrorException - Password update or email send failed
   */
  async resendCredentials(payload: ResendCredentialsRequest): Promise<ResendCredentialsResponse> {
    const { employeeId, companyId } = payload;

    // Validate input
    if (!employeeId || !companyId) {
      throw new BadRequestException('employeeId e companyId são obrigatórios');
    }

    try {
      this.logger.log(`Resending credentials for employee: ${employeeId}`);

      // Step 1: Fetch employee data
      this.logger.debug('Fetching employee data...');
      const { data: employee, error: employeeError } = await this.supabaseAdmin
        .from('mod_rh_funcionarios')
        .select('*')
        .eq('id', employeeId)
        .eq('hub_company_id', companyId)
        .single();

      if (employeeError || !employee) {
        this.logger.error(`Employee not found: ${employeeError?.message}`);
        throw new BadRequestException('Funcionário não encontrado');
      }

      if (!employee.email) {
        throw new BadRequestException('Funcionário não possui e-mail cadastrado');
      }

      if (!employee.user_id) {
        throw new BadRequestException('Funcionário não possui acesso ao sistema');
      }

      this.logger.log(`Employee found: ${employee.name} (${employee.email})`);

      // Step 2: Generate new temporary password
      const tempPassword = this.generateTemporaryPassword();

      // Step 3: Update password in Supabase Auth
      this.logger.debug('Updating password in Supabase Auth...');
      const { error: updatePasswordError } = await this.supabaseAdmin.auth.admin.updateUserById(
        employee.user_id,
        { password: tempPassword },
      );

      if (updatePasswordError) {
        this.logger.error(`Failed to update password: ${updatePasswordError.message}`);
        throw new InternalServerErrorException('Erro ao atualizar senha do usuário');
      }

      this.logger.log('Password updated successfully');

      // Step 4: Send email asynchronously (non-blocking)
      let emailSent = false;
      let emailError: string | null = null;

      this.sendCredentialEmailAsync(
        {
          name: employee.name,
          email: employee.email,
          tempPassword,
          role: employee.role || 'Funcionário',
          systemUrl: this.supabaseUrl,
        },
        employeeId,
        companyId,
      ).catch((error) => {
        this.logger.error(`Failed to send credential email: ${error.message}`);
      });

      // Step 5: Get resend count for logging
      const { data: lastLog } = await this.supabaseAdmin
        .from('employee_credential_emails')
        .select('resend_count')
        .eq('employee_id', employeeId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const resendCount = (lastLog?.resend_count || 0) + 1;

      this.logger.log(`Credentials resent successfully. Resend count: ${resendCount}`);

      return {
        success: true,
        message: 'Credenciais reenviadas com sucesso',
        resendCount,
      };
    } catch (error) {
      this.logger.error(`Resend credentials error: ${error.message}`);

      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        error instanceof Error
          ? `Erro ao reenviar credenciais: ${error.message}`
          : 'Erro desconhecido ao reenviar credenciais'
      );
    }
  }

  /**
   * Send credential email asynchronously
   *
   * Non-blocking email send with database logging.
   */
  private async sendCredentialEmailAsync(
    payload: {
      name: string;
      email: string;
      tempPassword: string;
      role: string;
      systemUrl: string;
    },
    employeeId: string,
    companyId: string,
  ): Promise<void> {
    try {
      if (!this.resendApiKey) {
        this.logger.warn('RESEND_API_KEY not configured, skipping email');
        return;
      }

      const emailSent = await this.sendCredentialEmail(payload);

      // Log email attempt to database
      try {
        const { data: lastLog } = await this.supabaseAdmin
          .from('employee_credential_emails')
          .select('resend_count')
          .eq('employee_id', employeeId)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        const resendCount = (lastLog?.resend_count || 0) + 1;

        await this.supabaseAdmin.from('employee_credential_emails').insert({
          employee_id: employeeId,
          employee_email: payload.email,
          employee_name: payload.name,
          status: emailSent ? 'sent' : 'failed',
          resend_count: resendCount,
          company_id: companyId,
          hub_company_id: companyId,
          last_resent_at: new Date().toISOString(),
        });

        if (emailSent) {
          this.logger.log(`Credential email sent to: ${payload.email}`);
        } else {
          this.logger.warn(`Credential email failed for: ${payload.email}`);
        }
      } catch (logError) {
        this.logger.warn(`Failed to log credential email send: ${logError.message}`);
      }
    } catch (error) {
      this.logger.error(
        `Async credential email send error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Send credential email via Resend
   */
  private async sendCredentialEmail(payload: {
    name: string;
    email: string;
    tempPassword: string;
    role: string;
    systemUrl: string;
  }): Promise<boolean> {
    try {
      if (!this.resendApiKey) {
        this.logger.warn('RESEND_API_KEY not configured, skipping email');
        return false;
      }

      const resend = new Resend(this.resendApiKey);
      const html = this.generateCredentialEmailHtml(payload);

      const { error } = await resend.emails.send({
        from: 'Sistema de RH <onboarding@resend.dev>',
        to: [payload.email],
        subject: 'Reenvio de Credenciais de Acesso',
        html,
      });

      if (error) {
        this.logger.error(`Credential email send error: ${error.message}`);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error(
        `Credential email service error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return false;
    }
  }

  /**
   * Generate credential email HTML template
   */
  private generateCredentialEmailHtml(payload: {
    name: string;
    email: string;
    tempPassword: string;
    role: string;
    systemUrl: string;
  }): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb; }
          .credential-item { margin: 10px 0; }
          .credential-label { font-weight: bold; color: #1d4ed8; }
          .credential-value { font-family: monospace; background: #f3f4f6; padding: 8px 12px; border-radius: 4px; display: inline-block; margin-top: 5px; }
          .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb; color: #6b7280; font-size: 14px; }
          .button { background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
          ul { padding-left: 20px; }
          li { margin: 8px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Reenvio de Credenciais de Acesso</h1>
          </div>
          <div class="content">
            <h2>Olá, ${payload.name}!</h2>
            <p>Conforme solicitado, seguem suas novas credenciais de acesso ao sistema Barão Hub:</p>

            <div class="credentials">
              <div class="credential-item">
                <div class="credential-label">📧 Email:</div>
                <div class="credential-value">${payload.email}</div>
              </div>
              <div class="credential-item">
                <div class="credential-label">🔑 Senha temporária:</div>
                <div class="credential-value">${payload.tempPassword}</div>
              </div>
              <div class="credential-item">
                <div class="credential-label">👤 Função no Sistema:</div>
                <div class="credential-value">${payload.role}</div>
              </div>
            </div>

            <div class="warning">
              <strong>⚠️ Importante:</strong>
              <ul>
                <li>Esta é uma nova senha temporária gerada para você</li>
                <li>Por segurança, recomendamos alterar a senha no primeiro acesso</li>
                <li>Não compartilhe suas credenciais com outras pessoas</li>
              </ul>
            </div>

            <div style="text-align: center;">
              <a href="${payload.systemUrl}" class="button">
                Acessar o Sistema
              </a>
            </div>

            <p>Se você tiver alguma dúvida ou precisar de ajuda, entre em contato com o departamento de RH.</p>
          </div>
          <div class="footer">
            <p><strong>Barão Hub</strong> - Sistema Integrado de Gestão</p>
            <p>Este é um email automático, por favor não responda.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate secure temporary password
   */
  private generateTemporaryPassword(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    let password = 'Temp';

    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return password;
  }
}
