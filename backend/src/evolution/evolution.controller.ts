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

@ApiTags('Evolution')
@ApiBearerAuth()
@Controller('evolution')
@UseGuards(AuthGuard('jwt'))
export class EvolutionController {
  constructor(private readonly evolutionService: EvolutionService) {}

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
}
