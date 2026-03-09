import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { SupabaseService } from './supabase/supabase.service';

/**
 * Supabase Module
 *
 * Provides a centralized SupabaseClient instance for all modules
 * that need direct Supabase database access (in addition to Prisma)
 *
 * Exports:
 * - SupabaseClient: Service role authenticated client for admin operations
 */
@Module({
  providers: [
    {
      provide: 'SupabaseClient',
      useFactory: (configService: ConfigService): SupabaseClient | null => {
        const supabaseUrl = configService.get<string>('SUPABASE_URL');
        const serviceRoleKey = configService.get<string>(
          'SUPABASE_SERVICE_ROLE_KEY',
        );

        // In test environment without Supabase config, return null client
        // Services should handle null gracefully
        if (!supabaseUrl || !serviceRoleKey) {
          // Return a mock client for testing
          return createClient('http://localhost:54321', 'mock-key', {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
              detectSessionInUrl: false,
            },
          });
        }

        return createClient(supabaseUrl, serviceRoleKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false,
          },
        });
      },
      inject: [ConfigService],
    },
    SupabaseService,
  ],
  exports: ['SupabaseClient', SupabaseService],
})
export class SupabaseModule {}
