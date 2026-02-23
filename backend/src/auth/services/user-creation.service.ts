import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  GatewayTimeoutException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

/**
 * Response type from Supabase Auth API
 */
interface CreateUserResponse {
  status: 'success' | 'error';
  user_id?: string;
  email?: string;
  error?: string;
}

/**
 * Service for creating users in Supabase Auth
 * Refactored from Edge Function to NestJS backend service
 * Implements comprehensive validation, retry logic, and error handling
 */
@Injectable()
export class UserCreationService {
  private readonly logger = new Logger(UserCreationService.name);
  private readonly maxAttempts = 3;
  private readonly timeoutMs = 15000; // 15 segundos

  constructor(private readonly configService: ConfigService) {}

  /**
   * Creates a user in Supabase Auth
   * @param email User email
   * @param password Password (minimum 6 characters)
   * @param firstName First name
   * @param lastName Last name
   * @returns user_id of created user
   * @throws BadRequestException if input is invalid
   * @throws GatewayTimeoutException if timeout occurs
   * @throws InternalServerErrorException if server error
   */
  async createAuthUser(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ): Promise<string> {
    // Validate email format (RFC 5322 simplified)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Validate password strength
    if (!password || password.length < 6) {
      throw new BadRequestException(
        'Password must be at least 6 characters long',
      );
    }

    // Validate required fields
    if (!firstName || !lastName) {
      throw new BadRequestException('First name and last name are required');
    }

    // Get Supabase configuration
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const serviceRoleKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    if (!supabaseUrl || !serviceRoleKey) {
      this.logger.error('Missing Supabase configuration');
      throw new InternalServerErrorException(
        'Supabase configuration not available',
      );
    }

    // Create Supabase admin client
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    let lastError: Error | null = null;

    // Retry logic with exponential backoff
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        this.logger.debug(
          `Creating Auth user (attempt ${attempt}/${this.maxAttempts}): ${email}`,
        );

        // Create user via Supabase Auth Admin API
        const { data: authData, error: authError } =
          await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true, // Auto-confirm email
            user_metadata: {
              first_name: firstName,
              last_name: lastName,
            },
          });

        if (authError) {
          this.logger.error('Auth error:', {
            message: authError.message,
            status: authError.status,
          });

          // Determine appropriate HTTP status code
          let statusCode = 500;
          let errorMessage = authError.message;

          if (authError.message?.includes('already registered')) {
            statusCode = 400;
            errorMessage = 'Email already registered';
          } else if (authError.message?.includes('Invalid')) {
            statusCode = 400;
          }

          lastError =
            statusCode === 400
              ? new BadRequestException(errorMessage)
              : new InternalServerErrorException(errorMessage);

          // Don't retry on validation errors
          if (statusCode === 400) {
            throw lastError;
          }
        } else if (authData?.user?.id) {
          this.logger.log('User created successfully:', {
            user_id: authData.user.id,
            email: authData.user.email,
          });
          return authData.user.id;
        } else {
          lastError = new InternalServerErrorException(
            'Failed to create user: no user ID returned',
          );
        }
      } catch (error) {
        // Check if it's already a handled exception
        if (
          error instanceof BadRequestException ||
          error instanceof InternalServerErrorException ||
          error instanceof GatewayTimeoutException
        ) {
          throw error;
        }

        // Handle timeout and connection errors
        const errorMsg = error instanceof Error ? error.message : String(error);

        if (errorMsg.includes('timeout')) {
          throw new GatewayTimeoutException(
            `Auth service timeout after ${attempt} attempts`,
          );
        }

        if (errorMsg.includes('ECONNREFUSED')) {
          lastError = new InternalServerErrorException(
            `Cannot connect to Auth service (attempt ${attempt}/${this.maxAttempts})`,
          );
        } else {
          lastError = new InternalServerErrorException(
            `Failed to create user: ${errorMsg}`,
          );
        }

        // Don't retry on last attempt
        if (attempt === this.maxAttempts) {
          throw lastError;
        }

        // Exponential backoff: 1s, 2s, 3s
        const delayMs = 1000 * attempt;
        this.logger.debug(`Retrying in ${delayMs}ms after error: ${errorMsg}`);
        await this.sleep(delayMs);
      }
    }

    // Fallback error (should not reach here)
    throw (
      lastError ||
      new InternalServerErrorException('Unknown error during user creation')
    );
  }

  /**
   * Deletes a user from Supabase Auth (used for rollbacks)
   * @param userId The ID of the user to delete
   */
  async deleteAuthUser(userId: string): Promise<void> {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const serviceRoleKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    if (!supabaseUrl || !serviceRoleKey) {
      this.logger.error('Missing Supabase configuration during rollback');
      return;
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    try {
      this.logger.warn(`Rolling back user creation for Auth ID: ${userId}`);
      const { error } = await supabase.auth.admin.deleteUser(userId);
      if (error) {
        this.logger.error(
          `Failed to delete user ${userId} during rollback:`,
          error,
        );
      } else {
        this.logger.log(`Successfully rolled back user ${userId}`);
      }
    } catch (e) {
      this.logger.error(`Exception while deleting user ${userId}:`, e);
    }
  }

  /**
   * Sleep helper for retry delays

   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
