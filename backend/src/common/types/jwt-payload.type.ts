/**
 * JWT Payload type for authenticated requests
 * Represents the decoded JWT token from Supabase authentication
 */
export interface JwtPayload {
  id?: string;
  userId?: string;
  sub?: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
  company_id?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  [key: string]: unknown; // Allow additional properties from JWT
}

/**
 * Supabase JWT specific payload with Supabase fields
 */
export interface SupabaseJwtPayload extends JwtPayload {
  sub: string;
  email: string;
  user_metadata?: {
    company_id?: string;
    [key: string]: unknown;
  };
  app_metadata?: {
    role?: string;
    [key: string]: unknown;
  };
}

/**
 * Request with authenticated user context
 */
export interface AuthenticatedRequest extends Express.Request {
  user?: JwtPayload;
}
