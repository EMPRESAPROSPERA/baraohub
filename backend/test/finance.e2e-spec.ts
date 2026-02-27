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
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';

// Mock Guard to bypass real JWT signature verification but still populate req.user
@Injectable()
class MockJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers.authorization;
    if (!authHeader) return false;

    try {
      const token = authHeader.split(' ')[1];
      // Token structure: "header.payload.signature"
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64').toString(),
      );

      req.user = {
        userId: payload.user_id,
        email: payload.email,
        role: payload.role || 'authenticated',
        user_metadata: {
          company_id: payload.company_id,
        },
      };
      return true;
    } catch (e) {
      return false;
    }
  }
}

describe('Finance Controller - Transactions (E2E)', () => {
  let app: INestApplication;

  // Test company IDs
  const baraoMoveis = 'f7e8d9c0-1234-5678-9abc-def012345678';
  const baraoMadeiras = 'ca5a72d0-55af-4367-bb99-255b2c43c580';

  // Test JWTs - one for each company (base64 encoded payloads)
  const tokenBaraoMoveis = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiZjdlOGQ5YzAtMTIzNC01Njc4LTlhYmMtZGVmMDEyMzQ1Njc4IiwidXNlcl9pZCI6InVzZXItMSIsImVtYWlsIjoidXNlckBiYXJhby1tb3ZlaXMuY29tIiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQifQ.test`;
  const tokenBaraoMadeiras = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiY2E1YTcyZDAtNTVhZi00MzY3LWJiOTktMjU1YjJjNDNjNTgwIiwidXNlcl9pZCI6InVzZXItMiIsImVtYWlsIjoidXNlckBiYXJhby1tYWRlaXJhcy5jb20iLCJyb2xlIjoiYXV0aGVudGljYXV0ZWQifQ.test`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useClass(MockJwtGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('GET /api/finance/transactions - List Transactions', () => {
    it('should return 200 with data list', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/finance/transactions')
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.total).toBeDefined();
    });

    it('should filter by type=income', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/finance/transactions')
        .query({ type: 'income' }) // User sends "income"
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      if (response.body.data.length > 0) {
        response.body.data.forEach((tx: unknown) => {
          expect(tx.type).toBe('receita'); // API returns DB value "receita"
        });
      }
    });

    it('should filter by date range', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/finance/transactions')
        .query({ start_date: '2020-01-01', end_date: '2026-12-31' })
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      expect(response.body.status).toBe('success');
    });

    it('should prevent cross-company access (Multi-tenancy)', async () => {
      // User from Barao Madeiras should not see Moveis data
      const response = await request(app.getHttpServer())
        .get('/api/finance/transactions')
        .set('Authorization', tokenBaraoMadeiras)
        .expect(200);

      if (response.body.data.length > 0) {
        response.body.data.forEach((tx: unknown) => {
          expect(tx.hub_company_id).toBe(baraoMadeiras);
          expect(tx.hub_company_id).not.toBe(baraoMoveis);
        });
      }
    });
  });

  describe('POST /api/finance/transactions/zero - Zero Balance', () => {
    it('should execute zero balance adjustment', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/finance/transactions/zero')
        .set('Authorization', tokenBaraoMoveis)
        .expect(201); // Controller uses @Post, default is 201

      expect(response.body.status).toBe('success');
      expect(response.body.balanceAfterZero).toBe(0);
    });
  });
});
