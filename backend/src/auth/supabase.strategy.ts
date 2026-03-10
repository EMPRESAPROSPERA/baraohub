import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SupabaseStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  validate(payload: Record<string, unknown>): Record<string, unknown> {
    // Supabase JWT payload contains sub (userId), email, role, and metadata
    const userMetadata = (payload.user_metadata as Record<string, unknown>) || {};
    const appMetadata = (payload.app_metadata as Record<string, unknown>) || {};

    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      // Extract company_id from user_metadata (multi-tenancy standard)
      company_id: userMetadata.company_id,
      user_metadata: userMetadata,
      app_metadata: appMetadata,
    };
  }
}
