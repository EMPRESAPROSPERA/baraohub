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
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64').toString(),
      );

      req.user = {
        userId: payload.user_id,
        email: payload.email,
        role: payload.role || 'authenticated',
        company_id: payload.company_id,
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

describe('CRM Controller - Contacts (E2E)', () => {
  let app: INestApplication;

  // Test company IDs
  const baraoMoveis = 'f7e8d9c0-1234-5678-9abc-def012345678';
  const baraoMadeiras = 'ca5a72d0-55af-4367-bb99-255b2c43c580';

  // Test JWTs - one for each company
  const tokenBaraoMoveis = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiZjdlOGQ5YzAtMTIzNC01Njc4LTlhYmMtZGVmMDEyMzQ1Njc4IiwidXNlcl9pZCI6InVzZXItMSIsImVtYWlsIjoidXNlckBiYXJhby1tb3ZlaXMuY29tIiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQifQ.test`;
  const tokenBaraoMadeiras = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiY2E1YTcyZDAtNTVhZi00MzY3LWJiOTktMjU1YjJjNDNjNTgwIiwidXNlcl9pZCI6InVzZXItMiIsImVtYWlsIjoidXNlckBiYXJhby1tYWRlaXJhcy5jb20iLCJyb2xlIjoiYXV0aGVudGljYXRlZCJ9.test`;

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

  describe('GET /crm/contacts - List Contacts', () => {
    it('should return 200 with contacts list', async () => {
      const response = await request(app.getHttpServer())
        .get('/crm/contacts')
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.total).toBeDefined();
    });

    it('should filter contacts by search term', async () => {
      const response = await request(app.getHttpServer())
        .get('/crm/contacts')
        .query({ search: 'João' })
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      expect(response.body.status).toBe('success');
    });

    it('should enforce multi-tenancy (cross-company isolation)', async () => {
      // Barão Madeiras should only see its own contacts
      const response = await request(app.getHttpServer())
        .get('/crm/contacts')
        .set('Authorization', tokenBaraoMadeiras)
        .expect(200);

      if (response.body.data.length > 0) {
        response.body.data.forEach((contact: any) => {
          expect(contact.hub_company_id).toBe(baraoMadeiras);
          expect(contact.hub_company_id).not.toBe(baraoMoveis);
        });
      }
    });

    it('should require authentication (missing token = 403)', async () => {
      await request(app.getHttpServer())
        .get('/crm/contacts')
        .expect(403);
    });
  });

  describe('GET /crm/contacts/stats - Contact Statistics', () => {
    it('should return counts grouped by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/crm/contacts/stats')
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(typeof response.body.data.total).toBe('number');
    });
  });
});
