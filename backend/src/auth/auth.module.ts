import { Module } from '@nestjs/common';
import { SupabaseModule } from '../common/supabase.module';
import { PassportModule } from '@nestjs/passport';
import { SupabaseStrategy } from './supabase.strategy';
import { ConfigModule } from '@nestjs/config';
import { UserCreationService } from './services/user-creation.service';

@Module({
  imports: [SupabaseModule, PassportModule, ConfigModule],
  providers: [SupabaseStrategy, UserCreationService],
  exports: [PassportModule, UserCreationService],
})
export class AuthModule {}
