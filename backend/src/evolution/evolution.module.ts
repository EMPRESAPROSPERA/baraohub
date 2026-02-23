import { Module } from '@nestjs/common';
import { EvolutionController } from './evolution.controller';
import { EvolutionWebhookController } from './evolution.webhook.controller';
import { EvolutionService } from './evolution.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ChatwootModule } from '../chatwoot/chatwoot.module';

import { PrismaService } from '../prisma/prisma.service';
import { EvolutionMessagingService } from './services/evolution-messaging.service';
import { BulkSendService } from './services/bulk-send.service';

@Module({
  imports: [HttpModule, ConfigModule, ChatwootModule],
  controllers: [EvolutionController, EvolutionWebhookController],
  providers: [
    EvolutionService,
    EvolutionMessagingService,
    BulkSendService,
    PrismaService,
  ],
  exports: [EvolutionService, EvolutionMessagingService, BulkSendService],
})
export class EvolutionModule {}
