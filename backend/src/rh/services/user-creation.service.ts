import { Injectable } from '@nestjs/common';
import { UserCreationService as AuthUserCreationService } from '../../auth/services/user-creation.service';

/**
 * RH User Creation Service
 * Delegates user creation to Auth service (backend-based, no vendor lock-in)
 * Orchestrates the creation of users in RH module
 */
@Injectable()
export class UserCreationService {
  constructor(
    private readonly authUserCreationService: AuthUserCreationService,
  ) {}

  /**
   * Cria usuário no Supabase Auth via backend service
   * @param email Email do usuário
   * @param password Senha (mínimo 6 caracteres)
   * @param firstName Primeiro nome
   * @param lastName Sobrenome
   * @returns user_id do usuário criado
   * @throws BadRequestException se dados inválidos
   * @throws GatewayTimeoutException se timeout
   * @throws InternalServerErrorException se erro do servidor
   */
  async createAuthUser(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ): Promise<string> {
    // Delegate to Auth service which handles all validation and retry logic
    return this.authUserCreationService.createAuthUser(
      email,
      password,
      firstName,
      lastName,
    );
  }

  /**
   * Remove usuário do Supabase Auth (para rollback)
   * @param userId ID do usuário a ser removido
   */
  async deleteAuthUser(userId: string): Promise<void> {
    return this.authUserCreationService.deleteAuthUser(userId);
  }
}
