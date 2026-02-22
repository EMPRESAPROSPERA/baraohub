import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { SupabaseStrategy } from './supabase.strategy';
import { ConfigModule } from '@nestjs/config';
import { UserCreationService } from './services/user-creation.service';

@Module({
  imports: [PassportModule, ConfigModule],
  providers: [SupabaseStrategy, UserCreationService],
  exports: [PassportModule, UserCreationService],
})
export class AuthModule {}
