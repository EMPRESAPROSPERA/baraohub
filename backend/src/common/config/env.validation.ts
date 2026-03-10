import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  // Database
  DATABASE_URL: Joi.string().required(),

  // Auth
  JWT_SECRET: Joi.string().required(),

  // Client
  FRONTEND_URL: Joi.string().required(),

  // External APIs
  EVOLUTION_API_URL: Joi.string().uri().optional().allow(''),
  EVOLUTION_API_KEY: Joi.string().optional().allow(''),

  CHATWOOT_API_URL: Joi.string().uri().optional().allow(''),
  CHATWOOT_API_KEY: Joi.string().optional().allow(''),
  CHATWOOT_ACCOUNT_ID: Joi.string().default('1'),
  CHATWOOT_INBOX_ID: Joi.number().default(1),

  // N8n Integration
  N8N_WEBHOOK_URL: Joi.string().uri().optional().allow(''),
  N8N_API_KEY: Joi.string().optional().allow(''),

  // Supabase Edge Functions
  SUPABASE_EDGE_FUNCTION_URL: Joi.string().uri().optional().allow(''),
  SUPABASE_ANON_KEY: Joi.string().optional().allow(''),
});
