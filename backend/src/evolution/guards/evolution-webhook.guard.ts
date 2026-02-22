import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EvolutionWebhookGuard implements CanActivate {
  private readonly logger = new Logger(EvolutionWebhookGuard.name);
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('EVOLUTION_API_KEY') || '';
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const headers = request.headers;

    // Evolution API sends key in 'apikey' header (lowercase usually) or 'ApiKey'
    const receivedKey = headers['apikey'] || headers['ApiKey'];

    if (!receivedKey) {
      this.logger.warn('Webhook request missing apikey header');
      return false;
    }

    if (receivedKey !== this.apiKey) {
      this.logger.warn('Webhook request with invalid apikey');
      return false;
    }

    return true;
  }
}

// Need to import Logger correctly, it was a copy paste error above in Logger name
import { EvolutionWebhookController } from '../evolution.webhook.controller';
