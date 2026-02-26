import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { PrismaService } from '../src/prisma/prisma.service';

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

describe('Sales/Proposals Integration (e2e)', () => {
  let app: INestApplication;

  // Test company IDs
  const baraoMoveis = 'f7e8d9c0-1234-5678-9abc-def012345678';
  const baraoMadeiras = 'ca5a72d0-55af-4367-bb99-255b2c43c580';

  // Test JWTs - one for each company
  const tokenBaraoMoveis = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiZjdlOGQ5YzAtMTIzNC01Njc4LTlhYmMtZGVmMDEyMzQ1Njc4IiwidXNlcl9pZCI6InVzZXItMSIsImVtYWlsIjoidXNlckBiYXJhby1tb3ZlaXMuY29tIiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQifQ.test`;
  const tokenBaraoMadeiras = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiY2E1YTcyZDAtNTVhZi00MzY3LWJiOTktMjU1YjJjNDNjNTgwIiwidXNlcl9pZCI6InVzZXItMiIsImVtYWlsIjoidXNlckBiYXJhby1tYWRlaXJhcy5jb20iLCJyb2xlIjoiYXV0aGVudGljYXV0ZWQifQ.test`;

  // Valid IDs from DB
  const validCustomerIdMoveis = 'd0c83e33-25fd-4e79-a72a-c023c12961cc';
  const validProductIdMoveis = '8221f0d8-3a9e-4c67-8456-dd5222efb490';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useClass(MockJwtGuard)
      .overrideProvider(PrismaService)
      .useValue({
        proposals: {
          create: jest.fn(),
          findMany: jest.fn(),
          findUnique: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
        $transaction: jest.fn((callback) => {
          // Generate a unique ID for this transaction call
          const proposalId = 'd0c83e33-25fd-4e79-a72a-' + Math.random().toString(16).slice(2, 14).padStart(12, '0');

          // Mock transaction callback with queryRaw method
          const mockTx = {
            $queryRaw: jest.fn((query) => {
              // For INSERT RETURNING queries, return the generated ID
              if (typeof query[0] === 'string' && query[0].includes('RETURNING')) {
                return Promise.resolve([{ id: proposalId }]);
              }
              // For other queries, return empty array
              return Promise.resolve([]);
            }),
          };

          return Promise.resolve(callback(mockTx));
        }),
        $connect: jest.fn(),
        $disconnect: jest.fn(),
      })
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

  describe('Authentication', () => {
    it('should reject request without JWT', async () => {
      await request(app.getHttpServer()).get('/api/sales').expect(403); // Our mock guard returns false, which Nest maps to 403 Forbidden or 401 depending on context
    });
  });

  describe('Proposal CRUD & Multi-tenancy', () => {
    let createdProposalId: string;

    it('should create a proposal for Barão Móveis', async () => {
      const payload = {
        customer_id: validCustomerIdMoveis,
        quote_type: 'furniture',
        status: 'draft',
        total: 1000,
        items: [
          {
            product_id: validProductIdMoveis,
            product_name: 'Mesa de Teste',
            quantity: 1,
            unit_price: 1000,
            total_price: 1000,
          },
        ],
      };

      const response = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', tokenBaraoMoveis)
        .send(payload)
        .expect(201);

      createdProposalId = response.body.id;
      expect(createdProposalId).toBeDefined();
    });

    it('should list proposals for Barão Móveis', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/sales')
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      expect(Array.isArray(response.body.items)).toBe(true);
      expect(
        response.body.items.some((p: any) => p.id === createdProposalId),
      ).toBe(true);
    });

    it('should NOT list Barão Móveis proposals for Barão Madeiras (RLS)', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/sales')
        .set('Authorization', tokenBaraoMadeiras)
        .expect(200);

      expect(
        response.body.items.some((p: any) => p.id === createdProposalId),
      ).toBe(false);
    });

    it('should NOT allow Barão Madeiras to retrieve Barão Móveis proposal', async () => {
      await request(app.getHttpServer())
        .get(`/api/sales/${createdProposalId}`)
        .set('Authorization', tokenBaraoMadeiras)
        .expect(404);
    });

    it('should update proposal status for Barão Móveis', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/sales/${createdProposalId}`)
        .set('Authorization', tokenBaraoMoveis)
        .send({ status: 'sent' })
        .expect(200);

      expect(response.body.status).toBe('sent');
    });

    it('should NOT allow Barão Madeiras to update Barão Móveis proposal', async () => {
      await request(app.getHttpServer())
        .patch(`/api/sales/${createdProposalId}`)
        .set('Authorization', tokenBaraoMadeiras)
        .send({ status: 'accepted' })
        .expect(404);
    });

    it('should delete (archive) proposal for Barão Móveis', async () => {
      await request(app.getHttpServer())
        .delete(`/api/sales/${createdProposalId}`)
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);

      // Verify it's gone from active access
      await request(app.getHttpServer())
        .get(`/api/sales/${createdProposalId}`)
        .set('Authorization', tokenBaraoMoveis)
        .expect(404);
    });

    it('should NOT allow deleting an ACCEPTED proposal', async () => {
      // Create a new proposal
      const payload = {
        customer_id: validCustomerIdMoveis,
        quote_type: 'furniture',
        status: 'accepted',
        total: 2000,
        items: [
          {
            product_id: validProductIdMoveis,
            product_name: 'Produto Aceito',
            quantity: 1,
            unit_price: 2000,
            total_price: 2000,
          },
        ],
      };

      const createResponse = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', tokenBaraoMoveis)
        .send(payload)
        .expect(201);

      const acceptedId = createResponse.body.id;

      // Try to delete - should fail with 409 Conflict
      await request(app.getHttpServer())
        .delete(`/api/sales/${acceptedId}`)
        .set('Authorization', tokenBaraoMoveis)
        .expect(409);

      // Verify it still exists
      await request(app.getHttpServer())
        .get(`/api/sales/${acceptedId}`)
        .set('Authorization', tokenBaraoMoveis)
        .expect(200);
    });
  });
});
