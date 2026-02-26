import { Module } from '@nestjs/common';
import { MessagingController } from './messaging.controller';
import { MessagingService } from './services/messaging.service';

/**
 * Messaging Module
 *
 * Handles messaging operations via Evolution API
 *
 * Services:
 * - MessagingService: Send individual and bulk messages
 *
 * APIs refactored from Supabase Edge Functions:
 * - evolution-send-message
 * - bulk-send-messages
 */
@Module({
  controllers: [MessagingController],
  providers: [MessagingService],
  exports: [MessagingService],
})
export class MessagingModule {}
