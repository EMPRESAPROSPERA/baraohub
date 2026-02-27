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
      const messageData = payload.data as Record<string, unknown>;

      // Basic extraction (Adapt based on real Evolution Payload)
      // Evolution v2 usually gives: data: { key: { remoteJid }, message: { conversation: "text" }, pushName }
      const messageDataKey = messageData.key as Record<string, unknown>;
      const remoteJid = messageDataKey?.remoteJid as string | undefined;
      const fromMe = messageDataKey?.fromMe as boolean | undefined;

      if (fromMe) {
        return { status: 'ignored_me' };
      }

      const phoneIndex = remoteJid?.indexOf('@');
      const phoneNumber = remoteJid
        ? remoteJid.substring(0, phoneIndex)
        : 'unknown';
      const pushName = (messageData.pushName as string) || phoneNumber;

      // Extract text content
      let content = '';
      const message = messageData.message as Record<string, unknown>;
      if (message?.conversation) {
        content = message.conversation as string;
      } else if (message?.extendedTextMessage) {
        const extMessage = message.extendedTextMessage as Record<
          string,
          unknown
        >;
        content = (extMessage?.text as string) || '';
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
