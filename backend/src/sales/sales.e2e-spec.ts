import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';

describe('Sales Controller - Proposals E2E (Story 8.3)', () => {
  let app: INestApplication;

  // Test users
  const userA = {
    id: 'user-a-uuid',
    company_id: 'baraomoveis-uuid',
    token: 'Bearer valid-token-user-a',
  };

  const userB = {
    id: 'user-b-uuid',
    company_id: 'baraomadera-uuid',
    token: 'Bearer valid-token-user-b',
  };

  const invalidToken = 'Bearer invalid-token';

  // Test data
  const proposalA = {
    customer_id: 'cust-456-uuid',
    customer_name: 'Cliente ABC',
    quote_type: 'furniture',
    status: 'draft',
    total: 5000.0,
    gross_amount: 5000.0,
    discount_amount: 0,
    payment_terms: 'Net 30',
  };

  const proposalB = {
    customer_id: 'cust-789-uuid',
    customer_name: 'Cliente XYZ',
    quote_type: 'wood',
    status: 'draft',
    total: 3000.0,
    gross_amount: 3000.0,
    discount_amount: 0,
    payment_terms: 'Net 60',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/sales/proposals - Create Proposal', () => {
    describe('Happy Path', () => {
      it('User A should create proposal successfully (201)', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', userA.token)
          .send(proposalA)
          .expect(201)
          .expect((res) => {
            expect(res.body.id).toBeDefined();
            expect(res.body.hub_company_id).toBe(userA.company_id);
            expect(res.body.status).toBe('draft');
            expect(res.body.total).toBe(5000.0);
            expect(res.body.customer_name).toBe('Cliente ABC');
          });
      });

      it('User B should create proposal successfully (different customer)', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', userB.token)
          .send(proposalB)
          .expect(201)
          .expect((res) => {
            expect(res.body.id).toBeDefined();
            expect(res.body.hub_company_id).toBe(userB.company_id);
            expect(res.body.status).toBe('draft');
            expect(res.body.total).toBe(3000.0);
            expect(res.body.customer_name).toBe('Cliente XYZ');
          });
      });
    });

    describe('Error Cases', () => {
      it('should return 401 when Authorization header is missing', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .send(proposalA)
          .expect(401);
      });

      it('should return 401 when Authorization header is invalid', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', 'InvalidFormat token123')
          .send(proposalA)
          .expect(401);
      });

      it('should return 400 when required fields missing', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', userA.token)
          .send({ customer_name: 'Test' }) // missing customer_id, total, etc
          .expect(400);
      });

      it('should return 400 when customer_id is invalid UUID', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', userA.token)
          .send({
            ...proposalA,
            customer_id: 'not-a-uuid',
          })
          .expect(400);
      });
    });

    describe('Data Integrity', () => {
      it('hub_company_id should be set automatically from JWT', () => {
        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', userA.token)
          .send(proposalA)
          .expect(201)
          .expect((res) => {
            // Should match the JWT company_id, not what user sends
            expect(res.body.hub_company_id).toBe(userA.company_id);
          });
      });

      it('proposal cannot override hub_company_id via API', () => {
        const malicious = {
          ...proposalA,
          hub_company_id: 'different-company-uuid',
        };

        return request(app.getHttpServer())
          .post('/api/sales')
          .set('Authorization', userA.token)
          .send(malicious)
          .expect(201)
          .expect((res) => {
            // Should still be userA's company, not the malicious one
            expect(res.body.hub_company_id).toBe(userA.company_id);
            expect(res.body.hub_company_id).not.toBe('different-company-uuid');
          });
      });
    });
  });

  describe('GET /api/sales/proposals - List Proposals', () => {
    describe('Happy Path', () => {
      it('should return paginated list of proposals (200)', () => {
        return request(app.getHttpServer())
          .get('/api/sales')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.items).toBeInstanceOf(Array);
            expect(res.body.total).toBeDefined();
            expect(res.body).toHaveProperty('items');
            expect(res.body).toHaveProperty('total');
          });
      });

      it('User A should see only own company proposals (RLS)', () => {
        return request(app.getHttpServer())
          .get('/api/sales')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            if (res.body.items.length > 0) {
              res.body.items.forEach((proposal: any) => {
                expect(proposal.hub_company_id).toBe(userA.company_id);
              });
            }
          });
      });

      it('User B should see only own company proposals (RLS)', () => {
        return request(app.getHttpServer())
          .get('/api/sales')
          .set('Authorization', userB.token)
          .expect(200)
          .expect((res) => {
            if (res.body.items.length > 0) {
              res.body.items.forEach((proposal: any) => {
                expect(proposal.hub_company_id).toBe(userB.company_id);
              });
            }
          });
      });

      it('should support pagination with page and pageSize', () => {
        return request(app.getHttpServer())
          .get('/api/sales?page=1&pageSize=10')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.items).toBeInstanceOf(Array);
            expect(res.body.items.length).toBeLessThanOrEqual(10);
          });
      });

      it('should support search by customer_name', () => {
        return request(app.getHttpServer())
          .get('/api/sales?search=Cliente')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body).toHaveProperty('items');
            expect(res.body).toHaveProperty('total');
          });
      });

      it('should support filter by quote type', () => {
        return request(app.getHttpServer())
          .get('/api/sales?type=furniture')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            if (res.body.items.length > 0) {
              res.body.items.forEach((proposal: any) => {
                expect(proposal.quote_type).toBe('furniture');
              });
            }
          });
      });
    });

    describe('Authentication & Authorization', () => {
      it('should return 401 when Authorization header missing', () => {
        return request(app.getHttpServer())
          .get('/api/sales')
          .expect(401);
      });

      it('should return 401 when Authorization header invalid', () => {
        return request(app.getHttpServer())
          .get('/api/sales')
          .set('Authorization', 'InvalidFormat token123')
          .expect(401);
      });
    });
  });

  describe('GET /api/sales/proposals/:id - Get Single Proposal', () => {
    let proposalIdA: string;

    beforeAll(async () => {
      // Create a proposal to fetch
      const res = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userA.token)
        .send(proposalA);
      proposalIdA = res.body.id;
    });

    describe('Happy Path', () => {
      it('User A should retrieve own proposal (200)', () => {
        return request(app.getHttpServer())
          .get(`/api/sales/${proposalIdA}`)
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.id).toBe(proposalIdA);
            expect(res.body.hub_company_id).toBe(userA.company_id);
            expect(res.body.customer_name).toBe('Cliente ABC');
          });
      });
    });

    describe('RLS Security - Cross-Company Isolation', () => {
      it('User B should NOT access User A proposal (404)', () => {
        return request(app.getHttpServer())
          .get(`/api/sales/${proposalIdA}`)
          .set('Authorization', userB.token)
          .expect(404);
      });
    });

    describe('Error Cases', () => {
      it('should return 404 for non-existent proposal', () => {
        return request(app.getHttpServer())
          .get('/api/sales/nonexistent-uuid')
          .set('Authorization', userA.token)
          .expect(404);
      });

      it('should return 401 when Authorization missing', () => {
        return request(app.getHttpServer())
          .get(`/api/sales/${proposalIdA}`)
          .expect(401);
      });
    });
  });

  describe('PATCH /api/sales/proposals/:id - Update Proposal', () => {
    let proposalIdA: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userA.token)
        .send(proposalA);
      proposalIdA = res.body.id;
    });

    describe('Happy Path', () => {
      it('should update proposal status successfully (200)', () => {
        return request(app.getHttpServer())
          .patch(`/api/sales/${proposalIdA}`)
          .set('Authorization', userA.token)
          .send({ status: 'sent' })
          .expect(200)
          .expect((res) => {
            expect(res.body.id).toBe(proposalIdA);
            expect(res.body.status).toBe('sent');
            expect(res.body.hub_company_id).toBe(userA.company_id);
          });
      });

      it('should update proposal notes and total', () => {
        return request(app.getHttpServer())
          .patch(`/api/sales/${proposalIdA}`)
          .set('Authorization', userA.token)
          .send({
            status: 'accepted',
            notes: 'Approved by customer',
            total: 4750.0,
            discount_amount: 250.0,
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.notes).toBe('Approved by customer');
            expect(res.body.total).toBe(4750.0);
          });
      });
    });

    describe('RLS Security - Cross-Company Isolation', () => {
      it('User B should NOT update User A proposal (404)', () => {
        return request(app.getHttpServer())
          .patch(`/api/sales/${proposalIdA}`)
          .set('Authorization', userB.token)
          .send({ status: 'sent' })
          .expect(404);
      });
    });

    describe('Data Integrity', () => {
      it('hub_company_id cannot be modified via PATCH', () => {
        return request(app.getHttpServer())
          .patch(`/api/sales/${proposalIdA}`)
          .set('Authorization', userA.token)
          .send({
            status: 'draft',
            hub_company_id: 'different-uuid',
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.hub_company_id).toBe(userA.company_id);
            expect(res.body.hub_company_id).not.toBe('different-uuid');
          });
      });
    });

    describe('Error Cases', () => {
      it('should return 404 for non-existent proposal', () => {
        return request(app.getHttpServer())
          .patch('/api/sales/nonexistent-uuid')
          .set('Authorization', userA.token)
          .send({ status: 'sent' })
          .expect(404);
      });

      it('should return 401 when Authorization missing', () => {
        return request(app.getHttpServer())
          .patch(`/api/sales/${proposalIdA}`)
          .send({ status: 'sent' })
          .expect(401);
      });
    });
  });

  describe('DELETE /api/sales/proposals/:id - Delete Proposal', () => {
    let proposalIdA: string;
    let proposalIdB: string;

    beforeAll(async () => {
      const resA = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userA.token)
        .send(proposalA);
      proposalIdA = resA.body.id;

      const resB = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userB.token)
        .send(proposalB);
      proposalIdB = resB.body.id;
    });

    describe('Happy Path', () => {
      it('User A should delete own proposal (200)', () => {
        return request(app.getHttpServer())
          .delete(`/api/sales/${proposalIdA}`)
          .set('Authorization', userA.token)
          .expect(200);
      });

      it('deleted proposal should not be retrievable', () => {
        return request(app.getHttpServer())
          .get(`/api/sales/${proposalIdA}`)
          .set('Authorization', userA.token)
          .expect(404);
      });
    });

    describe('RLS Security - Cross-Company Isolation', () => {
      it('User B should NOT delete User A proposal (404)', () => {
        return request(app.getHttpServer())
          .delete(`/api/sales/${proposalIdA}`)
          .set('Authorization', userB.token)
          .expect(404);
      });

      it('User B can delete own proposal independently', () => {
        return request(app.getHttpServer())
          .delete(`/api/sales/${proposalIdB}`)
          .set('Authorization', userB.token)
          .expect(200);
      });
    });

    describe('Error Cases', () => {
      it('should return 404 for non-existent proposal', () => {
        return request(app.getHttpServer())
          .delete('/api/sales/nonexistent-uuid')
          .set('Authorization', userA.token)
          .expect(404);
      });

      it('should return 401 when Authorization missing', () => {
        return request(app.getHttpServer())
          .delete(`/api/sales/${proposalIdA}`)
          .expect(401);
      });
    });
  });

  describe('Performance Tests', () => {
    it('POST /api/sales should respond in < 2s', () => {
      const startTime = Date.now();

      return request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userA.token)
        .send(proposalA)
        .expect(201)
        .then(() => {
          const duration = Date.now() - startTime;
          expect(duration).toBeLessThan(2000);
        });
    });

    it('GET /api/sales should respond in < 500ms', () => {
      const startTime = Date.now();

      return request(app.getHttpServer())
        .get('/api/sales')
        .set('Authorization', userA.token)
        .expect(200)
        .then(() => {
          const duration = Date.now() - startTime;
          expect(duration).toBeLessThan(500);
        });
    });

    it('PATCH /api/sales/:id should respond in < 1s', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userA.token)
        .send(proposalA);

      const proposalId = createRes.body.id;
      const startTime = Date.now();

      return request(app.getHttpServer())
        .patch(`/api/sales/${proposalId}`)
        .set('Authorization', userA.token)
        .send({ status: 'sent' })
        .expect(200)
        .then(() => {
          const duration = Date.now() - startTime;
          expect(duration).toBeLessThan(1000);
        });
    });

    it('DELETE /api/sales/:id should respond in < 2s', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/sales')
        .set('Authorization', userA.token)
        .send(proposalA);

      const proposalId = createRes.body.id;
      const startTime = Date.now();

      return request(app.getHttpServer())
        .delete(`/api/sales/${proposalId}`)
        .set('Authorization', userA.token)
        .expect(200)
        .then(() => {
          const duration = Date.now() - startTime;
          expect(duration).toBeLessThan(2000);
        });
    });
  });
});
