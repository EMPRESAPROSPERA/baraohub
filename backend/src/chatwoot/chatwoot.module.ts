import { Module } from '@nestjs/common';
import { ChatwootService } from './chatwoot.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [HttpModule, ConfigModule],
  providers: [ChatwootService],
  exports: [ChatwootService],
})
export class ChatwootModule {}
