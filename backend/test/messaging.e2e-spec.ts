import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe, Injectable } from '@nestjs/common';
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
import { N8nTestService } from '../src/n8n/services/n8n-test.service';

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
      .overrideProvider(N8nTestService)
      .useValue({})
      .overrideGuard(AuthGuard('jwt'))
      .useValue({ canActivate: () => true })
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
        .mockResolvedValue({ count: 1 } as any);

      const response = await request(app.getHttpServer())
        .post('/api/messaging/send')
        .set('Authorization', mockToken)
        .send({
          conversation_id: '550e8400-e29b-41d4-a716-446655440001',
          phone: '5511999999999',
          message: 'Hello World',
        });

      expect(response.status).toBe(201);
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
        .mockResolvedValue(mockLeads as any);
      jest
        .spyOn(prismaService.campaigns, 'create')
        .mockResolvedValue({ id: 'camp-1' } as any);
      jest
        .spyOn(prismaService.conversations, 'findFirst')
        .mockResolvedValue({ id: 'conv-1' } as any);

      // Mock N8N webhook call
      jest
        .spyOn(httpService, 'post')
        .mockReturnValue(of({ data: { success: true } } as AxiosResponse));

      const response = await request(app.getHttpServer())
        .post('/api/messaging/bulk-send')
        .set('Authorization', mockToken)
        .send({
          leadIds: ['550e8400-e29b-41d4-a716-446655440001'],
          message: 'Bulk Hello',
          instanceName: 'test-instance',
          campaignName: 'Test Campaign',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.results.sent).toBe(1);
    });
  });
});
