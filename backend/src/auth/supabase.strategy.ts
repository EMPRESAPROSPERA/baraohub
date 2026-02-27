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
      secretOrKey: configService.get<string>('JWT_SECRET')!,
    });
  }

  validate(payload: Record<string, unknown>): Record<string, unknown> {
    // Supabase JWT payload contains sub (userId), email, role, and metadata
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      user_metadata: (payload.user_metadata as Record<string, unknown>) || {},
      app_metadata: (payload.app_metadata as Record<string, unknown>) || {},
    };
  }
}
