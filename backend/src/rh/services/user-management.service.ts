import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  ApproveUserDto,
  ApproveUserResponseDto,
  CreateUserDto,
  CreateUserResponseDto,
  CreateUserWithPasswordDto,
  CreateUserWithPasswordResponseDto,
  DeleteUserDto,
  DeleteUserResponseDto,
  RejectUserDto,
  RejectUserResponseDto,
} from '@/rh/dto/user-management.dto';

/**
 * User Management Service
 *
 * Handles user management operations refactored from Supabase Edge Function:
 * - Approve users
 * - Reject users
 * - Create users (with complex email duplicate handling)
 * - Create users with password
 * - Delete users (with cascading deletes)
 */
@Injectable()
export class UserManagementService {
  private readonly logger = new Logger(UserManagementService.name);

  constructor(
    private readonly configService: ConfigService,
    @Inject('SupabaseClient') private readonly supabaseAdmin: SupabaseClient,
  ) {}

  /**
   * Approve user
   *
   * Updates user status to 'approved'
   *
   * @param dto Approve user request
   * @returns Approval response
   */
  async approveUser(dto: ApproveUserDto): Promise<ApproveUserResponseDto> {
    const { userId, approvedBy } = dto;

    try {
      this.logger.log(`Approving user: ${userId}`);

      // Update profile status to approved
      const { error } = await this.supabaseAdmin
        .from('profiles')
        .update({
          status: 'approved',
          approved_by: approvedBy,
          approved_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        throw new InternalServerErrorException(
          `Failed to approve user: ${error.message}`,
        );
      }

      this.logger.log(`User ${userId} approved successfully`);

      return {
        success: true,
        message: 'Usuário aprovado com sucesso',
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(`Approve user error: ${error.message}`);
      throw new InternalServerErrorException(
        `Failed to approve user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Reject user
   *
   * Updates user status to 'rejected'
   *
   * @param dto Reject user request
   * @returns Rejection response
   */
  async rejectUser(dto: RejectUserDto): Promise<RejectUserResponseDto> {
    const { userId, rejectedBy } = dto;

    try {
      this.logger.log(`Rejecting user: ${userId}`);

      // Update profile status to rejected
      const { error } = await this.supabaseAdmin
        .from('profiles')
        .update({
          status: 'rejected',
          approved_by: rejectedBy,
          approved_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        throw new InternalServerErrorException(
          `Failed to reject user: ${error.message}`,
        );
      }

      this.logger.log(`User ${userId} rejected successfully`);

      return {
        success: true,
        message: 'Usuário rejeitado com sucesso',
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(`Reject user error: ${error.message}`);
      throw new InternalServerErrorException(
        `Failed to reject user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Create user
   *
   * Creates new user with complex email duplicate handling:
   * - If email doesn't exist: creates new auth user and profile
   * - If email exists without company: attach to company
   * - If email exists with same company: reuse
   * - If email exists with different company: reject
   *
   * @param dto Create user request
   * @returns Create user response
   */
  async createUser(dto: CreateUserDto): Promise<CreateUserResponseDto> {
    const {
      email,
      name,
      companyId,
      role,
      status = 'approved',
      additionalData = {},
    } = dto;

    try {
      this.logger.log(`Creating user: ${email}`);

      // Generate temporary password
      const tempPassword = this.generateTemporaryPassword();

      interface AuthUser {
        user: {
          id: string;
        };
      }

      let authData: AuthUser | null = null;

      // Step 1: Try to create auth user, handle email_exists
      try {
        const { data, error: authError } =
          await this.supabaseAdmin.auth.admin.createUser({
            email,
            password: tempPassword,
            email_confirm: true,
            user_metadata: { name },
          });

        if (authError) {
          // Handle email already exists
          if (
            authError.message?.includes(
              'email address has already been registered',
            ) ||
            authError.message?.includes('email_exists') ||
            authError.status === 422
          ) {
            this.logger.debug(
              `Email already exists: ${email}, finding existing profile...`,
            );

            // Fetch existing profile by email
            const { data: existingProfile } = await this.supabaseAdmin
              .from('profiles')
              .select('user_id, company_id, status')
              .eq('email', email)
              .maybeSingle();

            if (existingProfile) {
              // Case 1: Profile exists but company_id is null (pending user without company)
              if (!existingProfile.company_id) {
                this.logger.log(`Attaching user to company: ${companyId}`);

                // Update profile with company and approve
                const { error: updateError } = await this.supabaseAdmin
                  .from('profiles')
                  .update({
                    company_id: companyId,
                    status: 'approved',
                    role: role,
                  })
                  .eq('user_id', existingProfile.user_id);

                if (updateError) {
                  throw new InternalServerErrorException(
                    `Failed to attach user to company: ${updateError.message}`,
                  );
                }

                // Sync role to user_roles
                await this.supabaseAdmin.from('user_roles').upsert(
                  {
                    user_id: existingProfile.user_id,
                    role: role,
                  },
                  { onConflict: 'user_id,role' },
                );

                authData = { user: { id: existingProfile.user_id } };
                this.logger.log(`User attached to company successfully`);
              }
              // Case 2: Same company - reuse
              else if (existingProfile.company_id === companyId) {
                authData = { user: { id: existingProfile.user_id } };
                this.logger.log(
                  `Reusing user from same company: ${existingProfile.user_id}`,
                );
              }
              // Case 3: Different company - deny
              else {
                throw new ConflictException(
                  'Este e-mail já pertence a outra empresa. Use outro e-mail ou cadastre sem e-mail.',
                );
              }
            } else {
              // Email exists in auth but no profile
              throw new ConflictException(
                'E-mail já registrado no sistema. Entre em contato com o suporte.',
              );
            }
          } else {
            // Other auth errors
            throw new InternalServerErrorException(
              `Auth creation failed: ${authError.message}`,
            );
          }
        } else {
          authData = data;
        }
      } catch (authErr: unknown) {
        interface ErrorLike {
          message?: string;
        }

        const err = authErr as ErrorLike;
        this.logger.error(`Auth creation error: ${err?.message || String(err)}`);
        throw authErr;
      }

      if (!authData?.user?.id) {
        throw new InternalServerErrorException('Failed to obtain user ID');
      }

      // Step 2: Sanitize additional data
      const sanitizedData: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(additionalData)) {
        if (value === '' || value === null || value === undefined) {
          sanitizedData[key] = null;
        } else if (key === 'salary' && typeof value === 'string') {
          const numValue = Number(value);
          sanitizedData[key] = isNaN(numValue) ? null : numValue;
        } else {
          sanitizedData[key] = value;
        }
      }

      // Step 3: Update profile with all employee data
      const { error: profileError } = await this.supabaseAdmin
        .from('profiles')
        .update({
          name,
          company_id: companyId,
          role,
          status,
          ...sanitizedData,
        })
        .eq('user_id', authData.user.id);

      if (profileError) {
        this.logger.error(`Profile update failed: ${profileError.message}`);
        throw new InternalServerErrorException(
          `Profile update failed: ${profileError.message}`,
        );
      }

      // Step 4: Sync role to user_roles for RLS consistency
      const { error: roleError } = await this.supabaseAdmin
        .from('user_roles')
        .upsert(
          {
            user_id: authData.user.id,
            role: role,
          },
          { onConflict: 'user_id,role' },
        );

      if (roleError) {
        this.logger.warn(
          `Failed to sync role to user_roles: ${roleError.message}`,
        );
      }

      this.logger.log(
        `User created successfully: ${email} (${authData.user.id})`,
      );

      return {
        success: true,
        userId: authData.user.id,
        email,
        name,
        message: 'Usuário criado com sucesso',
      };
    } catch (error) {
      this.logger.error(`Create user error: ${error instanceof Error ? error.message : String(error)}`);

      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to create user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Create user with password
   *
   * Creates user with provided password (instead of temporary password)
   *
   * @param dto Create user with password request
   * @returns Create user response
   */
  async createUserWithPassword(
    dto: CreateUserWithPasswordDto,
  ): Promise<CreateUserWithPasswordResponseDto> {
    const { email, password, name, companyId, role, status = 'approved' } = dto;

    try {
      this.logger.log(`Creating user with password: ${email}`);

      // Step 1: Create auth user
      const { data: authData, error: authError } =
        await this.supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { name },
        });

      if (authError) {
        throw new InternalServerErrorException(
          `Auth creation failed: ${authError.message}`,
        );
      }

      // Step 2: Update profile with additional data
      const { error: profileError } = await this.supabaseAdmin
        .from('profiles')
        .update({
          name,
          company_id: companyId,
          role,
          status,
        })
        .eq('user_id', authData.user.id);

      if (profileError) {
        throw new InternalServerErrorException(
          `Profile update failed: ${profileError.message}`,
        );
      }

      // Step 3: Sync role to user_roles table for RLS consistency
      const { error: roleError } = await this.supabaseAdmin
        .from('user_roles')
        .upsert(
          {
            user_id: authData.user.id,
            role: role,
          },
          { onConflict: 'user_id,role' },
        );

      if (roleError) {
        this.logger.warn(
          `Failed to sync role to user_roles: ${roleError.message}`,
        );
      }

      this.logger.log(
        `User created successfully: ${email} (${authData.user.id})`,
      );

      return {
        success: true,
        userId: authData.user.id,
        email,
        name,
        message: 'Usuário criado com sucesso',
      };
    } catch (error) {
      this.logger.error(`Create user with password error: ${error instanceof Error ? error.message : String(error)}`);

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to create user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Delete user
   *
   * Deletes user with cascading deletes of related records:
   * 1. Delete employee_time_tracking records
   * 2. Delete user_roles records
   * 3. Delete interviews as interviewer
   * 4. Update conversations (set assigned_to to null)
   * 5. Update commercial_leads (set owner_id to null)
   * 6. Delete profile
   * 7. Delete auth user
   *
   * @param dto Delete user request
   * @returns Delete user response
   */
  async deleteUser(dto: DeleteUserDto): Promise<DeleteUserResponseDto> {
    const { userId, companyId } = dto;

    try {
      this.logger.log(`Deleting user: ${userId}`);

      // Security: Check if user is superadmin
      const { data: profileCheck } = await this.supabaseAdmin
        .from('profiles')
        .select('email, name')
        .eq('user_id', userId)
        .single();

      if (profileCheck?.email === 'gutorazevedo@gmail.com') {
        throw new BadRequestException('Não é possível deletar o superadmin');
      }

      // Step 1: Delete employee_time_tracking
      this.logger.debug('Deleting employee_time_tracking records...');
      await this.supabaseAdmin
        .from('employee_time_tracking')
        .delete()
        .eq('user_id', userId);

      // Step 2: Delete user_roles
      this.logger.debug('Deleting user_roles records...');
      await this.supabaseAdmin
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      // Step 3: Delete interviews as interviewer
      this.logger.debug('Deleting interview records...');
      await this.supabaseAdmin
        .from('interviews')
        .delete()
        .eq('interviewer_id', userId);

      // Step 4: Update conversations (set assigned_to to null)
      this.logger.debug('Updating conversation assignments...');
      await this.supabaseAdmin
        .from('conversations')
        .update({ assigned_to: null })
        .eq('assigned_to', userId);

      // Step 5: Update commercial_leads (set owner_id to null)
      this.logger.debug('Updating commercial leads...');
      await this.supabaseAdmin
        .from('commercial_leads')
        .update({ owner_id: null })
        .eq('owner_id', userId);

      // Step 6: Delete profile
      this.logger.debug('Deleting profile...');
      await this.supabaseAdmin.from('profiles').delete().eq('user_id', userId);

      // Step 7: Delete auth user
      this.logger.debug('Deleting auth user...');
      const { error: deleteError } =
        await this.supabaseAdmin.auth.admin.deleteUser(userId);

      if (deleteError) {
        throw new InternalServerErrorException(
          `Failed to delete auth user: ${deleteError.message}`,
        );
      }

      this.logger.log(
        `User ${userId} deleted successfully with all dependencies cleaned`,
      );

      return {
        success: true,
        message: 'Usuário deletado com sucesso',
        details: {
          userId,
          deletedAt: new Date().toISOString(),
          email: profileCheck?.email,
        },
      };
    } catch (error) {
      this.logger.error(`Delete user error: ${error instanceof Error ? error.message : String(error)}`);

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to delete user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Generate secure temporary password
   */
  private generateTemporaryPassword(): string {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    let password = 'Temp';

    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return password;
  }
}
