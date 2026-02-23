import {
  Controller,
  Get,
  Param,
  UseGuards,
  Post,
  Body,
  Delete,
} from '@nestjs/common';
import { EvolutionService } from './evolution.service';
import { AuthGuard } from '@nestjs/passport';
import { CreateInstanceDto } from './dto/create-instance.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EvolutionMessagingService } from './services/evolution-messaging.service';
import { BulkSendService } from './services/bulk-send.service';
import { SendMessageDto } from './dto/send-message.dto';
import { BulkSendMessageDto } from './dto/bulk-send-message.dto';
import { UserPayload } from '../common/decorators/user-payload.decorator';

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
    @UserPayload() user: any,
  ) {
    const hubCompanyId = user?.user_metadata?.company_id || '';
    const userId = user?.sub || '';
    return this.bulkSendService.processBulk(
      bulkSendMessageDto,
      hubCompanyId,
      userId,
    );
  }
}
