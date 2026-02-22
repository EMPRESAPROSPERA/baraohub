import { Module } from '@nestjs/common';
import { EvolutionController } from './evolution.controller';
import { EvolutionWebhookController } from './evolution.webhook.controller';
import { EvolutionService } from './evolution.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ChatwootModule } from '../chatwoot/chatwoot.module';

@Module({
  imports: [HttpModule, ConfigModule, ChatwootModule],
  controllers: [EvolutionController, EvolutionWebhookController],
  providers: [EvolutionService],
})
export class EvolutionModule {}
