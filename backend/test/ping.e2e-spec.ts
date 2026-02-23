import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StrategyAiService } from '../src/marketing/services/strategy-ai.service';
import { EvolutionMessagingService } from '../src/evolution/services/evolution-messaging.service';

describe('Ping (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Set mandatory environment variables for ConfigModule validation
    process.env.DATABASE_URL = 'postgresql://user:password@localhost:5432/db';
    process.env.JWT_SECRET = 'test_secret';
    process.env.FRONTEND_URL = 'http://localhost:3000';
    process.env.ANTHROPIC_API_KEY = 'sk-test-mock-key';
    process.env.EVOLUTION_API_URL = 'http://localhost:8080';
    process.env.EVOLUTION_API_KEY = 'test_key';

    try {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue({
          onModuleInit: jest.fn(),
          $connect: jest.fn(),
          $disconnect: jest.fn(),
        })
        .overrideProvider(StrategyAiService)
        .useValue({
          generateStrategy: jest.fn().mockResolvedValue('Mocked strategy'),
        })
        .overrideProvider(EvolutionMessagingService)
        .useValue({
          sendMessage: jest.fn().mockResolvedValue({ status: 'success' }),
        })
        .compile();

      app = moduleFixture.createNestApplication();
      await app.init();
    } catch (error) {
      console.error('INITIALIZATION ERROR:', error);
      throw error;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('should respond to health check (GET /)', async () => {
    // Basic test to see if the app even starts
    try {
      const response = await request(app.getHttpServer()).get('/');
      expect([200, 404]).toContain(response.status);
    } catch (e) {
      console.error('Test error:', e);
      throw e;
    }
  });
});
