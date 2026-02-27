import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { EvolutionService } from './evolution.service';
import { AuthGuard } from '@nestjs/passport';
import { CreateInstanceDto } from './dto/create-instance.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EvolutionMessagingService } from './services/evolution-messaging.service';
import { BulkSendService } from './services/bulk-send.service';
import { SendMessageDto } from './dto/send-message.dto';
import { BulkSendMessageDto } from './dto/bulk-send-message.dto';
import {
  EvolutionProxyDto,
  EvolutionProxyResponseDto,
} from './dto/evo-proxy.dto';
import { UserPayload } from '../common/decorators/user-payload.decorator';
import { HttpCode, HttpStatus } from '@nestjs/common';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@ApiTags('Evolution')
@ApiBearerAuth()
@Controller('evolution')
@UseGuards(AuthGuard('jwt'))
export class EvolutionController {
  constructor(
    private readonly evolutionService: EvolutionService,
    private readonly evolutionMessagingService: EvolutionMessagingService,
    private readonly bulkSendService: BulkSendService,
  ) {}

  @ApiOperation({ summary: 'List all Evolution instances' })
  @Get('instances')
  async getInstances() {
    return this.evolutionService.getInstances();
  }

  @ApiOperation({ summary: 'Get connection status of a specific instance' })
  @Get('connection/:instance')
  async getInstanceStatus(@Param('instance') instance: string) {
    return this.evolutionService.getInstanceStatus(instance);
  }

  @ApiOperation({ summary: 'Create a new Evolution instance' })
  @Post('instance')
  async createInstance(@Body() createInstanceDto: CreateInstanceDto) {
    return this.evolutionService.createInstance(
      createInstanceDto.instanceName,
      createInstanceDto.webhookUrl,
    );
  }

  @ApiOperation({ summary: 'Delete an Evolution instance' })
  @Delete('instance/:instance')
  async deleteInstance(@Param('instance') instance: string) {
    return this.evolutionService.deleteInstance(instance);
  }

  @ApiOperation({ summary: 'Send a text message' })
  @Post('send-message')
  async sendMessage(@Body() sendMessageDto: SendMessageDto) {
    return this.evolutionMessagingService.sendTextMessage(sendMessageDto);
  }

  @ApiOperation({ summary: 'Send bulk messages to leads' })
  @Post('bulk-send')
  async bulkSend(
    @Body() bulkSendMessageDto: BulkSendMessageDto,
    @UserPayload() user: JwtPayload | undefined,
  ) {
    const hubCompanyId = String((user?.user_metadata as Record<string, unknown>)?.company_id || user?.company_id || '');
    const userId = String(user?.sub || user?.id || '');
    return this.bulkSendService.processBulk(
      bulkSendMessageDto,
      hubCompanyId,
      userId,
    );
  }

  /**
   * Generic proxy to Evolution API
   *
   * Flexible proxy for Evolution API with action mapping and direct path support.
   * Maps common actions to Evolution API endpoints or forwards custom paths.
   *
   * Supported Actions:
   * - find-chats, find-messages, find-contacts, find-status
   * - fetch-profile-picture, connection-state, fetch-instances
   * - set-settings, set-webhook, find-settings, find-webhook
   *
   * @param dto Proxy request with action/path and method
   * @returns Evolution API response
   */
  @Post('proxy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Evolution API proxy',
    description:
      'Generic proxy to Evolution API with action mapping and direct path support',
  })
  async proxy(
    @Body() dto: EvolutionProxyDto,
  ): Promise<EvolutionProxyResponseDto> {
    try {
      const data = await this.evolutionService.proxyRequest(
        dto.action,
        dto.instance,
        dto.method || 'GET',
        dto.path,
        dto.payload,
      );

      return {
        data,
        status: 200,
      };
    } catch (error) {
      return {
        data: { error: error.message },
        status: 400,
      };
    }
  }
}
