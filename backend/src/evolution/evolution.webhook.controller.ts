import { Body, Controller, Logger, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatwootService } from '../chatwoot/chatwoot.service';
import { WebhookPayloadDto } from './dto/webhook-payload.dto';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { EvolutionWebhookGuard } from './guards/evolution-webhook.guard';

@ApiTags('Evolution Webhook')
@Controller('evolution/webhook')
export class EvolutionWebhookController {
  private readonly logger = new Logger(EvolutionWebhookController.name);

  constructor(
    private readonly chatwootService: ChatwootService,
    private readonly configService: ConfigService,
  ) {}

  @ApiOperation({ summary: 'Receive events from Evolution API' })
  @ApiSecurity('apikey')
  @UseGuards(EvolutionWebhookGuard)
  @Post()
  async handleWebhook(@Body() payload: WebhookPayloadDto) {
    this.logger.log('Received Evolution Webhook', payload);

    // Check if it is a message upsert event
    const eventType = payload.event;

    if (eventType === 'messages.upsert') {
      const messageData = payload.data;

      // Basic extraction (Adapt based on real Evolution Payload)
      // Evolution v2 usually gives: data: { key: { remoteJid }, message: { conversation: "text" }, pushName }
      const remoteJid = messageData.key?.remoteJid;
      const fromMe = messageData.key?.fromMe;

      if (fromMe) {
        return { status: 'ignored_me' };
      }

      const phoneIndex = remoteJid?.indexOf('@');
      const phoneNumber = remoteJid
        ? remoteJid.substring(0, phoneIndex)
        : 'unknown';
      const pushName = messageData.pushName || phoneNumber;

      // Extract text content
      let content = '';
      if (messageData.message?.conversation) {
        content = messageData.message.conversation;
      } else if (messageData.message?.extendedTextMessage?.text) {
        content = messageData.message.extendedTextMessage.text;
      }
      // TODO: Handle media

      if (!content) {
        return { status: 'no_content' };
      }

      this.logger.log(
        `Processing message from ${pushName} (${phoneNumber}): ${content}`,
      );

      try {
        // 1. Find Contact in Chatwoot
        let contact =
          await this.chatwootService.findContactByPhone(phoneNumber);
        if (!contact) {
          contact = await this.chatwootService.createContact(
            pushName,
            phoneNumber,
          );
        }

        // 2. Find Conversation
        // Using configured Inbox ID
        const inboxId =
          this.configService.get<number>('CHATWOOT_INBOX_ID') || 1;
        const conversation = await this.chatwootService.createConversation(
          contact.id,
          inboxId,
        );

        // 3. Create Message
        await this.chatwootService.createMessage(
          conversation.id,
          content,
          'incoming',
        );

        return { status: 'processed' };
      } catch (error) {
        this.logger.error('Error processing webhook message', error);
        return { status: 'error', error: error.message };
      }
    }

    return { status: 'ignored_event' };
  }
}
