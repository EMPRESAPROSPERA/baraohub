import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  GatewayTimeoutException,
  Logger,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

/**
 * Response type from Supabase Edge Function
 */
interface EdgeFunctionResponse {
  status: 'success' | 'error';
  user_id?: string;
  email?: string;
  error?: string;
}

/**
 * Serviço para criar usuários no Supabase Auth via Edge Function
 * Implementa retry logic (3 tentativas) e tratamento robusto de erros
 */
@Injectable()
export class UserCreationService {
  private readonly logger = new Logger(UserCreationService.name);
  private readonly maxAttempts = 3;
  private readonly timeoutMs = 15000; // 15 segundos

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Cria usuário no Supabase Auth via Edge Function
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
    const functionUrl = this.configService.get<string>(
      'SUPABASE_EDGE_FUNCTION_URL',
    );
    const anonKey = this.configService.get<string>('SUPABASE_ANON_KEY');

    if (!functionUrl || !anonKey) {
      this.logger.error('Missing Supabase configuration');
      throw new InternalServerErrorException(
        'Supabase configuration not available',
      );
    }

    const payload = {
      email,
      password,
      first_name: firstName,
      last_name: lastName,
    };

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        this.logger.debug(
          `Creating Auth user (attempt ${attempt}/${this.maxAttempts}): ${email}`,
        );

        const response = await firstValueFrom(
          this.httpService.post<EdgeFunctionResponse>(functionUrl, payload, {
            headers: {
              Authorization: `Bearer ${anonKey}`,
              'Content-Type': 'application/json',
            },
            timeout: this.timeoutMs,
          }),
        );

        // Sucesso: retornar user_id
        if (response.status === 200 && response.data.user_id) {
          this.logger.log(
            `Auth user created successfully: ${response.data.user_id}`,
          );
          return response.data.user_id;
        }

        // Resposta 200 mas sem user_id
        lastError = new InternalServerErrorException(
          'Invalid response from Edge Function: missing user_id',
        );
        this.logger.warn(
          `Invalid response from Edge Function: ${JSON.stringify(response.data)}`,
        );
      } catch (error) {
        lastError = this.handleError(error, attempt);

        // Se erro de validação (400), não fazer retry
        if (
          error instanceof BadRequestException ||
          lastError instanceof BadRequestException
        ) {
          throw lastError;
        }

        // Se último attempt, lançar erro
        if (attempt === this.maxAttempts) {
          throw lastError;
        }

        // Aguardar antes de retry (exponencial: 1s, 2s)
        const delayMs = 1000 * attempt;
        this.logger.debug(
          `Retrying in ${delayMs}ms after error: ${lastError.message}`,
        );
        await this.sleep(delayMs);
      }
    }

    // Fallback (não deve chegar aqui)
    throw lastError || new InternalServerErrorException('Unknown error');
  }

  /**
   * Trata erros com mapping apropriado para HTTP status codes
   */
  private handleError(error: unknown, attempt: number): Error {
    const axiosError = error as AxiosError<EdgeFunctionResponse>;

    // Timeout do Axios
    if (axiosError?.code === 'ECONNABORTED') {
      return new GatewayTimeoutException(
        `Edge Function timeout after ${attempt} attempts`,
      );
    }

    // Resposta 400 da função
    if (axiosError?.response?.status === 400) {
      const errorMsg = axiosError.response.data?.error || 'Invalid user data';
      return new BadRequestException(errorMsg);
    }

    // Resposta 500 da função
    if (axiosError?.response?.status === 500) {
      const errorMsg = axiosError.response.data?.error || 'Edge Function error';
      return new InternalServerErrorException(errorMsg);
    }

    // Erro de conexão
    if (axiosError?.code === 'ECONNREFUSED') {
      return new InternalServerErrorException(
        `Cannot connect to Edge Function (attempt ${attempt}/${this.maxAttempts})`,
      );
    }

    // Erro genérico
    const message = error instanceof Error ? error.message : String(error);
    return new InternalServerErrorException(
      `Failed to create user: ${message}`,
    );
  }

  /**
   * Sleep helper para retry delay
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
