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

  // ── In-memory proposal store (simulates database) ──
  const proposalStore = new Map<string, unknown>();
  let idCounter = 0;

  function generateId(): string {
    idCounter++;
    return `a0000000-0000-0000-0000-${String(idCounter).padStart(12, '0')}`;
  }

  /**
   * Creates a mock $queryRaw handler that works with tagged template literals.
   * Prisma calls $queryRaw as: $queryRaw`SELECT ... WHERE id = ${val}::uuid`
   * The function receives (TemplateStringsArray, ...interpolatedValues)
   */
  function createQueryRawHandler() {
    return (templateOrStr: unknown, ...values: any[]) => {
      const queryStr = Array.isArray(templateOrStr)
        ? templateOrStr.join('?')
        : String(templateOrStr);

      // ── INSERT RETURNING ──
      if (queryStr.includes('INSERT INTO') && queryStr.includes('RETURNING')) {
        const newId = generateId();
        // Extract status from interpolated values (4th value in create = status)
        // Store a stub proposal
        const statusVal = values.length >= 4 ? values[3] : 'draft';
        const companyVal = values.length >= 2 ? values[1] : baraoMoveis;
        const customerVal =
          values.length >= 1 ? values[0] : validCustomerIdMoveis;

        proposalStore.set(newId, {
          id: newId,
          customer_id: customerVal,
          hub_company_id: companyVal,
          company_id: companyVal,
          status: statusVal || 'draft',
          total: values[4] || 0,
          gross_amount: values[5] || 0,
          discount_amount: values[6] || 0,
          notes: values[7] || null,
          quote_type: values[8] || 'furniture',
          payment_terms: null,
          customer_name: null,
          customer_phone: null,
          customer_email: null,
          document_number: null,
          created_at: new Date(),
          updated_at: new Date(),
        });

        return Promise.resolve([{ id: newId }]);
      }

      // ── SELECT COUNT ──
      if (queryStr.includes('COUNT')) {
        // Filter by company (2nd interpolated value)
        const filterCompany = values[0];
        const count = Array.from(proposalStore.values()).filter(
          (p) => p.hub_company_id === filterCompany,
        ).length;
        return Promise.resolve([{ count }]);
      }

      // ── SELECT status FROM vw_mod_crm_proposals WHERE id = ? ──
      // (used by remove() to check status before delete)
      if (
        queryStr.includes('SELECT') &&
        queryStr.includes('status') &&
        queryStr.includes('vw_mod_crm_proposals') &&
        queryStr.includes('WHERE') &&
        !queryStr.includes('SELECT *')
      ) {
        const proposalId = values[0];
        const companyId = values.length >= 2 ? values[1] : null;
        const proposal = proposalStore.get(proposalId);

        if (!proposal) return Promise.resolve([]);
        if (companyId && proposal.hub_company_id !== companyId)
          return Promise.resolve([]);

        return Promise.resolve([{ status: proposal.status }]);
      }

      // ── SELECT * FROM vw_mod_crm_proposals WHERE id = ? AND hub_company_id = ? ──
      // (used by findOne() - has both "WHERE" and values[0] is a proposal ID)
      // Distinguish from findAll by checking: findOne has exactly id + company as first 2 values
      // and the query is shorter (no LIMIT/OFFSET)
      if (
        queryStr.includes('SELECT *') &&
        queryStr.includes('vw_mod_crm_proposals') &&
        !queryStr.includes('LIMIT') &&
        !queryStr.includes('ORDER BY')
      ) {
        const proposalId = values[0];
        const companyId = values.length >= 2 ? values[1] : null;
        const proposal = proposalStore.get(proposalId);

        if (!proposal) return Promise.resolve([]);
        if (companyId && proposal.hub_company_id !== companyId)
          return Promise.resolve([]);

        return Promise.resolve([proposal]);
      }

      // ── SELECT * FROM vw_mod_crm_proposals WHERE hub_company_id = ? ... ORDER BY ... LIMIT ──
      // (used by findAll() - has LIMIT/OFFSET)
      if (
        queryStr.includes('SELECT') &&
        queryStr.includes('vw_mod_crm_proposals') &&
        (queryStr.includes('LIMIT') || queryStr.includes('ORDER BY'))
      ) {
        const filterCompany = values[0];
        const proposals = Array.from(proposalStore.values()).filter(
          (p) => p.hub_company_id === filterCompany,
        );
        return Promise.resolve(proposals);
      }

      // ── SELECT * FROM vw_mod_crm_quote_items ──
      if (queryStr.includes('vw_mod_crm_quote_items')) {
        return Promise.resolve([]);
      }

      return Promise.resolve([]);
    };
  }

  function createExecuteRawHandler() {
    return (templateOrStr: unknown, ...values: any[]) => {
      const queryStr = Array.isArray(templateOrStr)
        ? templateOrStr.join('?')
        : String(templateOrStr);

      // ── DELETE FROM vw_mod_crm_proposals ──
      if (
        queryStr.includes('DELETE') &&
        queryStr.includes('vw_mod_crm_proposals')
      ) {
        const proposalId = values[0];
        if (proposalStore.has(proposalId)) {
          proposalStore.delete(proposalId);
          return Promise.resolve(1);
        }
        return Promise.resolve(0);
      }

      // ── DELETE FROM vw_mod_crm_quote_items ──
      if (
        queryStr.includes('DELETE') &&
        queryStr.includes('vw_mod_crm_quote_items')
      ) {
        return Promise.resolve(0);
      }

      // ── INSERT INTO vw_mod_crm_quote_items ──
      if (
        queryStr.includes('INSERT') &&
        queryStr.includes('vw_mod_crm_quote_items')
      ) {
        return Promise.resolve(1);
      }

      return Promise.resolve(0);
    };
  }

  function createExecuteRawUnsafeHandler() {
    return (query: string) => {
      // ── UPDATE vw_mod_crm_proposals SET ... WHERE id = '...' AND hub_company_id = '...' ──
      if (query.includes('UPDATE') && query.includes('vw_mod_crm_proposals')) {
        // Extract id from WHERE clause
        const idMatch = query.match(/WHERE id = '([^']+)'/);
        const companyMatch = query.match(/hub_company_id = '([^']+)'/);

        if (idMatch) {
          const proposalId = idMatch[1];
          const companyId = companyMatch ? companyMatch[1] : null;
          const proposal = proposalStore.get(proposalId);

          if (
            proposal &&
            (!companyId || proposal.hub_company_id === companyId)
          ) {
            // Extract status update
            const statusMatch = query.match(/status = '([^']+)'/);
            if (statusMatch) {
              proposal.status = statusMatch[1];
            }
            proposal.updated_at = new Date();
            proposalStore.set(proposalId, proposal);
            return Promise.resolve(1);
          }
        }
        return Promise.resolve(0);
      }

      return Promise.resolve(0);
    };
  }

  beforeAll(async () => {
    // Reset state
    proposalStore.clear();
    idCounter = 0;

    const queryRawHandler = createQueryRawHandler();
    const executeRawHandler = createExecuteRawHandler();
    const executeRawUnsafeHandler = createExecuteRawUnsafeHandler();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useClass(MockJwtGuard)
      .overrideProvider(PrismaService)
      .useValue({
        // Top-level Prisma methods (used by findAll, findOne, remove)
        $queryRaw: queryRawHandler,
        $executeRaw: executeRawHandler,
        $executeRawUnsafe: executeRawUnsafeHandler,

        // Transaction support (used by create, update)
        $transaction: (callback: unknown) => {
          const mockTx = {
            $queryRaw: queryRawHandler,
            $executeRaw: executeRawHandler,
            $executeRawUnsafe: executeRawUnsafeHandler,
          };
          return callback(mockTx);
        },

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
      await request(app.getHttpServer()).get('/api/sales').expect(403);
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
        response.body.items.some((p: unknown) => p.id === createdProposalId),
      ).toBe(true);
    });

    it('should NOT list Barão Móveis proposals for Barão Madeiras (RLS)', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/sales')
        .set('Authorization', tokenBaraoMadeiras)
        .expect(200);

      expect(
        response.body.items.some((p: unknown) => p.id === createdProposalId),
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
      // Create a new proposal with accepted status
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
