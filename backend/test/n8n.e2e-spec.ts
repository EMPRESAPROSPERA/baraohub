import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Injectable, ValidationPipe } from '@nestjs/common';

import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { AxiosResponse } from 'axios';
import { StrategyAiService } from '../src/marketing/services/strategy-ai.service';
import { CampaignAnalysisService } from '../src/marketing/services/campaign-analysis.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { SupabaseStrategy } from '../src/auth/supabase.strategy';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import * as jwt from 'jsonwebtoken';
import { AuthGuard } from '@nestjs/passport';
import { ChatwootService } from '../src/chatwoot/chatwoot.service';
import { EvolutionMessagingService } from '../src/evolution/services/evolution-messaging.service';
import { N8nTestConnectionService } from '../src/n8n/services/n8n-test-connection.service';
import { N8nProxyWebhookService } from '../src/n8n/services/n8n-proxy-webhook.service';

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
      userId: 'user-1',
      email: 'user@barao-moveis.com',
      role: 'authenticated',
      company_id: '550e8400-e29b-41d4-a716-446655440001',
    };
  }
}

describe('N8N Module (e2e)', () => {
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
        company_id: '550e8400-e29b-41d4-a716-446655440001',
      },
      jwtSecret,
    );

  beforeAll(async () => {
    // Provide dummy environment variables for CI/Test environments
    process.env.ANTHROPIC_API_KEY = 'sk-test-mock-key';
    process.env.EVOLUTION_API_URL = 'http://localhost:8080';
    process.env.EVOLUTION_API_KEY = 'test_key';
    process.env.DATABASE_URL = 'postgresql://user:password@localhost:5432/db';
    process.env.JWT_SECRET = 'test_secret';
    process.env.FRONTEND_URL = 'http://localhost:3000';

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
        },
      })

      .overrideProvider(StrategyAiService)
      .useValue({
        generateStrategy: jest.fn().mockResolvedValue('Mocked strategy'),
      })
      .overrideProvider(CampaignAnalysisService)
      .useValue({
        analyzeCampaign: jest.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue({
        leads: { findFirst: jest.fn(), create: jest.fn() },
        conversations: {
          findFirst: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
          findUnique: jest.fn().mockResolvedValue({} as unknown),
        },
        conversation_messages: { create: jest.fn() },
        $connect: jest.fn(),
        $disconnect: jest.fn(),
      })
      .overrideProvider(ChatwootService)
      .useValue({})
      .overrideProvider(SupabaseStrategy)
      .useClass(MockSupabaseStrategy)
      .overrideProvider(EvolutionMessagingService)
      .useValue({
        sendMessage: jest.fn().mockResolvedValue({} as unknown),
      })
      .overrideProvider(N8nTestConnectionService)
      .useValue({
        testConnection: jest.fn().mockResolvedValue({
          success: true,
          message: 'Connection to N8N established successfully',
          status: 200,
          authType: 'REST API',
          workflows: 5,
        }),
      })
      .overrideProvider(N8nProxyWebhookService)
      .useValue({
        proxyWebhook: jest.fn((input) => {
          // Return different responses based on the webhook URL
          if (input?.webhookUrl?.includes('pdf')) {
            return Promise.resolve({
              data: Buffer.from('binary-data'),
              status: 200,
              isFile: true,
              contentType: 'application/pdf',
            });
          }
          return Promise.resolve({
            data: { result: 'ok' },
            status: 200,
            isFile: false,
            contentType: 'application/json',
          });
        }),
      })
      .overrideGuard(AuthGuard('jwt'))
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();

    httpService = moduleFixture.get<HttpService>(HttpService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/n8n/test', () => {
    it('should test N8N connection successfully', async () => {
      const mockResponse: Partial<AxiosResponse> = {
        data: [{ id: '1', name: 'Workflow 1' }],
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { headers: {} as unknown },
      };

      jest
        .spyOn(httpService, 'get')
        .mockReturnValue(of(mockResponse as AxiosResponse));

      const response = await request(app.getHttpServer())
        .post('/api/n8n/test-connection')
        .set('Authorization', mockToken)
        .send({
          url: 'https://n8n.example.com',
          apiKey: 'test-api-key',
        });

      expect(response.status).toBe(201);
      expect(response.body).toEqual(
        expect.objectContaining({
          success: true,
          message: 'Connection to N8N established successfully',
        }),
      );
    });

    it('should return 400 if URL or apiKey is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/n8n/test-connection')
        .set('Authorization', mockToken)
        .send({
          url: 'https://n8n.example.com',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/n8n/proxy-webhook', () => {
    it('should proxy request to N8N', async () => {
      const mockResponse: Partial<AxiosResponse> = {
        data: Buffer.from(JSON.stringify({ result: 'ok' })),
        status: 200,
        headers: { 'content-type': 'application/json' },
      };

      jest
        .spyOn(httpService, 'request')
        .mockReturnValue(of(mockResponse as AxiosResponse));

      const response = await request(app.getHttpServer())
        .post('/api/n8n/proxy-webhook')
        .set('Authorization', mockToken)
        .send({
          webhookUrl: 'https://n8n.example.com/webhook/test',
          method: 'POST',
          body: { test: true },
        });

      expect(response.status).toBe(201);
      expect(response.body).toEqual(
        expect.objectContaining({
          data: { result: 'ok' },
        }),
      );
    });

    it('should handle binary response from N8N', async () => {
      const mockResponse: Partial<AxiosResponse> = {
        data: Buffer.from('binary-data'),
        status: 200,
        headers: { 'content-type': 'application/pdf' },
      };

      jest
        .spyOn(httpService, 'request')
        .mockReturnValue(of(mockResponse as AxiosResponse));

      const response = await request(app.getHttpServer())
        .post('/api/n8n/proxy-webhook')
        .set('Authorization', mockToken)
        .send({
          webhookUrl: 'https://n8n.example.com/webhook/pdf',
        });

      expect(response.status).toBe(201);
      expect(response.body.isFile).toBe(true);
      expect(response.body.contentType).toBe('application/pdf');
    });
  });

  describe('POST /api/n8n/evolution', () => {
    it('should proxy action to Evolution API', async () => {
      const mockResponse: Partial<AxiosResponse> = {
        data: { instances: [] },
        status: 200,
        headers: { 'content-type': 'application/json' },
      };

      jest
        .spyOn(httpService, 'request')
        .mockReturnValue(of(mockResponse as AxiosResponse));

      const response = await request(app.getHttpServer())
        .post('/api/n8n/evolution')
        .set('Authorization', mockToken)
        .send({
          action: 'fetch-instances',
          instance: 'test-instance',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({ instances: [] });
    });
  });

  describe('POST /api/n8n/webhook', () => {
    it('should process basic webhook message', async () => {
      const mockLead = {
        id: 'lead-1',
        phone: '5511999999999',
        hub_company_id: 'company-1',
      };
      const mockConversation = { id: 'conv-1', hub_company_id: 'company-1' };

      jest
        .spyOn(app.get(PrismaService).leads, 'findFirst')
        .mockResolvedValue(mockLead);
      jest
        .spyOn(app.get(PrismaService).conversations, 'findFirst')
        .mockResolvedValue(mockConversation);
      jest
        .spyOn(app.get(PrismaService).conversation_messages, 'create')
        .mockResolvedValue({} as unknown);
      jest
        .spyOn(app.get(PrismaService).conversations, 'update')
        .mockResolvedValue(mockConversation);

      const response = await request(app.getHttpServer())
        .post('/api/n8n/webhook')
        .set('Authorization', mockToken)
        .send({
          from: '5511999999999',
          to: 'instance-1',
          message: 'Hello',
          direction: 'in',
          message_type: 'text',
        });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        lead_id: 'lead-1',
        conversation_id: 'conv-1',
        message: 'Message received and processed',
        success: true,
      });
    });
  });

  describe('POST /api/n8n/message-webhook', () => {
    it('should process detailed message webhook', async () => {
      const mockResponse = { message_id: 'msg-1', type: 'text' };

      // Mocking the service directly since the Prisma override is already handle in beforeAll
      // but here we might want to see the whole flow or just mock the service.
      // Given we are testing the Controller -> Service integration, let's let the service run
      // but ensure its dependencies (Prisma, Http) are mocked.

      const response = await request(app.getHttpServer())
        .post('/api/n8n/message-webhook')
        .set('Authorization', mockToken)
        .set('company-id', 'company-1')
        .send({
          conversation_id: '550e8400-e29b-41d4-a716-446655440001',
          content: 'Hello world',
          message_type: 'text',
          direction: 'inbound',
          phone_number: '5511999999999',
        });

      expect([201, 200]).toContain(response.status);
    });
  });
});
