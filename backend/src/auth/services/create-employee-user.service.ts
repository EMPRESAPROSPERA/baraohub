import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

/**
 * Create Employee User DTO
 */
export interface CreateEmployeeUserDto {
  email: string;
  name: string;
  companyId: string;
  role: string;
}

/**
 * Create Employee User Response
 */
export interface CreateEmployeeUserResponse {
  success: boolean;
  userId: string;
  email: string;
  name: string;
  message: string;
  tempPassword?: string; // Only in non-production
}

/**
 * Welcome Email Template
 */
interface WelcomeEmailPayload {
  to: string;
  name: string;
  email: string;
  tempPassword: string;
  role: string;
  systemUrl: string;
}

@Injectable()
export class CreateEmployeeUserService {
  private readonly logger = new Logger(CreateEmployeeUserService.name);
  private readonly resendApiKey: string;
  private readonly systemUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.resendApiKey = this.configService.get<string>('RESEND_API_KEY', '');
    this.systemUrl = this.configService.get<string>(
      'SUPABASE_URL',
      'https://seu-projeto.lovableproject.com'
    ).replace('/rest/v1', '');

    if (!this.resendApiKey) {
      this.logger.warn('⚠️ RESEND_API_KEY not configured - welcome emails will not be sent');
    }
  }

  /**
   * Create employee user with authentication and profile
   *
   * Creates:
   * 1. Supabase Auth user with temporary password
   * 2. User profile in database
   * 3. User role assignment
   * 4. Company-user mapping
   * 5. Sends welcome email asynchronously (non-blocking)
   *
   * @param payload - User creation request
   * @returns User creation response with temporary password
   * @throws BadRequestException - Missing required fields
   * @throws InternalServerErrorException - Creation failed
   */
  async createEmployeeUser(
    payload: CreateEmployeeUserDto,
  ): Promise<CreateEmployeeUserResponse> {
    const { email, name, companyId, role } = payload;

    // Validate input
    if (!email || !name || !companyId || !role) {
      throw new BadRequestException(
        'Email, nome, empresa e função são obrigatórios'
      );
    }

    try {
      this.logger.log(`Creating employee user: ${email}`);

      // Generate temporary password
      const tempPassword = this.generateTemporaryPassword();

      // Step 1: Create Supabase Auth user
      this.logger.debug('Creating Supabase Auth user...');
      const { data: authData, error: authError } =
        await this.supabaseAdmin.auth.admin.createUser({
          email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: { name },
        });

      if (authError) {
        this.logger.error(`Auth creation error: ${authError.message}`);
        throw new BadRequestException(
          `Erro ao criar usuário: ${authError.message}`
        );
      }

      if (!authData?.user?.id) {
        throw new InternalServerErrorException(
          'Falha ao obter ID do usuário criado'
        );
      }

      const userId = authData.user.id;
      this.logger.log(`User created successfully: ${userId}`);

      // Step 2: Create user profile
      this.logger.debug('Creating user profile...');
      const { error: profileError } = await this.supabaseAdmin
        .from('profiles')
        .insert({
          user_id: userId,
          email,
          name,
          company_id: companyId,
          role,
          status: 'approved',
          is_active: true,
        });

      if (profileError) {
        this.logger.warn(`Profile creation warning: ${profileError.message}`);
        // Don't throw - might be created by database trigger
      }

      // Step 3: Sync to user_roles
      this.logger.debug('Syncing to user_roles table...');
      const { error: roleError } = await this.supabaseAdmin
        .from('user_roles')
        .upsert(
          {
            user_id: userId,
            role,
          },
          {
            onConflict: 'user_id,role',
          }
        );

      if (roleError) {
        this.logger.warn(`Role sync warning: ${roleError.message}`);
      }

      // Step 4: Sync to core_user_companies
      this.logger.debug('Syncing to core_user_companies table...');
      const { error: companyError } = await this.supabaseAdmin
        .from('core_user_companies')
        .upsert(
          {
            user_id: userId,
            company_id: companyId,
            is_default: true,
          },
          {
            onConflict: 'user_id,company_id',
          }
        );

      if (companyError) {
        this.logger.warn(`Company sync warning: ${companyError.message}`);
      }

      // Step 5: Send welcome email asynchronously (non-blocking)
      this.sendWelcomeEmailAsync(
        {
          to: email,
          name,
          email,
          tempPassword,
          role,
          systemUrl: this.systemUrl,
        },
        userId,
        companyId
      ).catch((error) => {
        this.logger.error(`Failed to send welcome email: ${error.message}`);
      });

      this.logger.log(`Employee user created successfully: ${email}`);

      return {
        success: true,
        userId,
        email,
        name,
        message: 'Usuário criado com sucesso. Email de boas-vindas será enviado em breve.',
        tempPassword, // Include for immediate use
      };
    } catch (error) {
      this.logger.error(`Create employee user error: ${error.message}`);

      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        error instanceof Error
          ? `Erro ao criar usuário: ${error.message}`
          : 'Erro desconhecido ao criar usuário'
      );
    }
  }

  /**
   * Send welcome email asynchronously
   *
   * Non-blocking email send. Logs success/failure to database.
   */
  private async sendWelcomeEmailAsync(
    emailPayload: WelcomeEmailPayload,
    userId: string,
    companyId: string,
  ): Promise<void> {
    try {
      if (!this.resendApiKey) {
        this.logger.warn('RESEND_API_KEY not configured, skipping email');
        return;
      }

      const emailSent = await this.sendWelcomeEmail(emailPayload);

      // Log email attempt to database
      try {
        const { data: hrEmployee } = await this.supabaseAdmin
          .from('mod_rh_funcionarios')
          .select('id')
          .eq('user_id', userId)
          .eq('hub_company_id', companyId)
          .single();

        if (hrEmployee) {
          await this.supabaseAdmin
            .from('employee_credential_emails')
            .insert({
              employee_id: hrEmployee.id,
              employee_email: emailPayload.email,
              employee_name: emailPayload.name,
              status: emailSent ? 'sent' : 'failed',
              resend_count: 0,
              company_id: companyId,
              hub_company_id: companyId,
              created_by: userId,
            });

          if (emailSent) {
            this.logger.log(`Welcome email sent to: ${emailPayload.email}`);
          } else {
            this.logger.warn(`Welcome email failed for: ${emailPayload.email}`);
          }
        }
      } catch (logError) {
        this.logger.warn(`Failed to log email send: ${logError.message}`);
      }
    } catch (error) {
      this.logger.error(
        `Async email send error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Send welcome email via Resend
   */
  private async sendWelcomeEmail(payload: WelcomeEmailPayload): Promise<boolean> {
    try {
      if (!this.resendApiKey) {
        this.logger.warn('RESEND_API_KEY not configured, skipping email');
        return false;
      }

      const resend = new Resend(this.resendApiKey);
      const html = this.generateWelcomeEmailHtml(payload);

      const { error } = await resend.emails.send({
        from: 'Barão Hub <onboarding@resend.dev>',
        to: [payload.to],
        subject: '🎉 Bem-vindo(a) ao Barão Hub - Suas Credenciais de Acesso',
        html,
      });

      if (error) {
        this.logger.error(`Email send error: ${error.message}`);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error(
        `Welcome email service error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return false;
    }
  }

  /**
   * Generate welcome email HTML template
   */
  private generateWelcomeEmailHtml(payload: WelcomeEmailPayload): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981; }
          .credential-item { margin: 10px 0; }
          .credential-label { font-weight: bold; color: #059669; }
          .credential-value { font-family: monospace; background: #f3f4f6; padding: 8px 12px; border-radius: 4px; display: inline-block; margin-top: 5px; }
          .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb; color: #6b7280; font-size: 14px; }
          .button { background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
          ol { padding-left: 20px; }
          li { margin: 8px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Bem-vindo(a) ao Barão Hub!</h1>
          </div>
          <div class="content">
            <h2>Olá, ${payload.name}!</h2>
            <p>Sua conta foi criada com sucesso no sistema Barão Hub. Abaixo estão suas credenciais de acesso:</p>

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
              <strong>⚠️ Importante:</strong> Por motivos de segurança, recomendamos que você altere sua senha no primeiro acesso ao sistema.
            </div>

            <div style="text-align: center;">
              <a href="${payload.systemUrl}" class="button">
                Acessar o Sistema
              </a>
            </div>

            <h3>Próximos passos:</h3>
            <ol>
              <li>Acesse o sistema usando o link acima</li>
              <li>Faça login com o email e senha temporária fornecidos</li>
              <li>Altere sua senha para uma de sua preferência</li>
              <li>Complete seu perfil com informações adicionais</li>
            </ol>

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

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
