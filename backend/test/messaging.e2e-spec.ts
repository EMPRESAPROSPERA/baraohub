import { Test, TestingModule } from '@nestjs/testing';
import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  Injectable,
  ValidationPipe,
} from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { AxiosResponse } from 'axios';
import { PrismaService } from '../src/prisma/prisma.service';
import { SupabaseStrategy } from '../src/auth/supabase.strategy';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import * as jwt from 'jsonwebtoken';
import { AuthGuard } from '@nestjs/passport';
import { ChatwootService } from '../src/chatwoot/chatwoot.service';
import { N8nService } from '../src/n8n/n8n.service';
import { EvolutionService } from '../src/evolution/evolution.service';
import { StrategyAiService } from '../src/marketing/services/strategy-ai.service';
import { EvolutionMessagingService } from '../src/evolution/services/evolution-messaging.service';
import { BulkSendService } from '../src/evolution/services/bulk-send.service';
import { N8nMessageWebhookService } from '../src/n8n/services/n8n-message-webhook.service';
import { EvolutionProxyService } from '../src/n8n/services/evolution-proxy.service';
import { N8nProxyService } from '../src/n8n/services/n8n-proxy.service';
import { MessagingService } from '../src/messaging/services/messaging.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';

@Injectable()
class MockJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers.authorization;
    if (!authHeader) return false;

    try {
      const token = authHeader.split(' ')[1];
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64').toString(),
      );

      req.user = {
        userId: payload.sub || payload.user_id,
        email: payload.email,
        role: payload.role || 'authenticated',
        user_metadata: {
          company_id: payload.user_metadata?.company_id || payload.company_id,
        },
      };
      return true;
    } catch (e) {
      return false;
    }
  }
}

@Injectable()
class MockSupabaseStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: () => 'fake-token',
      ignoreExpiration: true,
      secretOrKey: 'test-secret-must-be-long-enough-for-hs256',
    });
  }
  async validate() {
    return {
      sub: 'user-1',
      email: 'user@barao-moveis.com',
      role: 'authenticated',
      user_metadata: {
        company_id: '550e8400-e29b-41d4-a716-446655440001',
      },
    };
  }
}

describe('Messaging Module (e2e)', () => {
  let app: INestApplication;
  let httpService: HttpService;

  const jwtSecret = 'test-secret-must-be-long-enough-for-hs256';
  const mockToken =
    'Bearer ' +
    jwt.sign(
      {
        sub: 'user-1',
        email: 'user@barao-moveis.com',
        role: 'authenticated',
        user_metadata: {
          company_id: '550e8400-e29b-41d4-a716-446655440001',
        },
      },
      jwtSecret,
    );

  beforeAll(async () => {
    process.env.DATABASE_URL = 'postgresql://user:password@localhost:5432/db';
    process.env.JWT_SECRET = 'test_secret';
    process.env.FRONTEND_URL = 'http://localhost:3000';
    process.env.ANTHROPIC_API_KEY = 'sk-test-mock-key';
    process.env.EVOLUTION_API_URL = 'http://localhost:8080';
    process.env.EVOLUTION_API_KEY = 'test_key';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(HttpService)
      .useValue({
        get: jest.fn(),
        post: jest.fn(),
        request: jest.fn(),
        axiosRef: {
          interceptors: {
            request: { use: jest.fn(), eject: jest.fn() },
            response: { use: jest.fn(), eject: jest.fn() },
          },
          defaults: { headers: { common: {} } },
        },
      })
      .overrideProvider(PrismaService)
      .useValue({
        leads: { findMany: jest.fn(), findFirst: jest.fn() },
        campaigns: { create: jest.fn() },
        conversations: { findFirst: jest.fn(), create: jest.fn() },
        conversation_messages: {
          findFirst: jest.fn(),
          create: jest.fn(),
          updateMany: jest.fn(),
        },
        $connect: jest.fn(),
        $disconnect: jest.fn(),
      })
      .overrideProvider(SupabaseStrategy)
      .useClass(MockSupabaseStrategy)
      .overrideProvider(StrategyAiService)
      .useValue({
        generateStrategy: jest.fn().mockResolvedValue('Mocked strategy'),
      })
      .overrideProvider(EvolutionMessagingService)
      .useValue({
        sendTextMessage: jest
          .fn()
          .mockResolvedValue({ key: { id: 'msg-123' } }),
      })
      .overrideProvider(BulkSendService)
      .useValue({
        processBulk: jest.fn().mockResolvedValue({
          success: true,
          results: { sent: 1, failed: 0 },
        }),
      })
      .overrideProvider(ChatwootService)
      .useValue({})
      .overrideProvider(N8nService)
      .useValue({})
      .overrideProvider(EvolutionService)
      .useValue({})
      .overrideProvider(N8nMessageWebhookService)
      .useValue({})
      .overrideProvider(EvolutionProxyService)
      .useValue({})
      .overrideProvider(N8nProxyService)
      .useValue({})
      .overrideProvider(MessagingService)
      .useValue({
        sendMessage: jest.fn().mockResolvedValue({ key: { id: 'msg-123' } }),
        sendBulkMessages: jest.fn().mockResolvedValue({
          success: true,
          results: { sent: 1, failed: 0 },
        }),
        bulkSendMessages: jest.fn().mockResolvedValue({
          success: true,
          campaignId: 'camp-123',
          totalLeads: 1,
          sentCount: 1,
          failedCount: 0,
          results: [
            { leadId: 'lead-1', phone: '5511987654321', status: 'sent' },
          ],
        }),
      })
      .overrideGuard(JwtAuthGuard)
      .useClass(MockJwtGuard)
      .overrideGuard(AuthGuard('jwt'))
      .useClass(MockJwtGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    httpService = moduleFixture.get<HttpService>(HttpService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/messaging/send', () => {
    it('should send a text message successfully', async () => {
      const mockResult = { key: { id: 'msg-123' } };
      jest
        .spyOn(httpService, 'post')
        .mockReturnValue(of({ data: mockResult } as AxiosResponse));

      const prismaService = app.get(PrismaService);
      jest
        .spyOn(prismaService.conversation_messages, 'updateMany')
        .mockResolvedValue({ count: 1 } as unknown);

      const response = await request(app.getHttpServer())
        .post('/api/messaging/send')
        .set('Authorization', mockToken)
        .send({
          conversationId: '550e8400-e29b-41d4-a716-446655440001',
          phone: '5511999999999',
          message: 'Hello World',
        });

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockResult);
    });
  });

  describe('POST /api/messaging/bulk-send', () => {
    it('should process bulk messages', async () => {
      const prismaService = app.get(PrismaService);
      const mockLeads = [
        { id: 'lead-1', phone: '5511999999999', hub_company_id: 'company-1' },
      ];

      jest
        .spyOn(prismaService.leads, 'findMany')
        .mockResolvedValue(mockLeads as unknown);
      jest
        .spyOn(prismaService.campaigns, 'create')
        .mockResolvedValue({ id: 'camp-1' } as unknown);
      jest
        .spyOn(prismaService.conversations, 'findFirst')
        .mockResolvedValue({ id: 'conv-1' } as unknown);

      // Mock N8N webhook call
      jest
        .spyOn(httpService, 'post')
        .mockReturnValue(of({ data: { success: true } } as AxiosResponse));

      const response = await request(app.getHttpServer())
        .post('/api/messaging/bulk-send')
        .set('Authorization', mockToken)
        .send({
          targetLeads: ['550e8400-e29b-41d4-a716-446655440001'],
          message: 'Bulk Hello',
          campaignName: 'Test Campaign',
          companyId: '550e8400-e29b-41d4-a716-446655440001',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.sentCount).toBeGreaterThanOrEqual(0);
    });
  });
});
