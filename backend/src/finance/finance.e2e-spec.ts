import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';

describe('Finance Controller - Transactions (E2E)', () => {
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

  describe('GET /api/finance/transactions - List Transactions', () => {
    describe('Happy Path - List All', () => {
      it('should return 200 with empty list if no transactions', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.total).toBeDefined();
            expect(res.body.limit).toBeDefined();
            expect(res.body.offset).toBeDefined();
          });
      });

      it('User A should see only own company transactions', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            // All transactions should have User A's company_id (if any exist)
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                expect(transaction.hub_company_id).toBe(userA.company_id);
              });
            }
          });
      });

      it('User B should see only own company transactions (different from User A)', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', userB.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            // All transactions should have User B's company_id (if any exist)
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                expect(transaction.hub_company_id).toBe(userB.company_id);
              });
            }
          });
      });
    });

    describe('Query Filters - Date Range', () => {
      it('should filter transactions by start_date', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ start_date: '2026-01-01' })
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            // All transactions should be >= start_date (if any)
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                const txDate = new Date(transaction.created_at);
                expect(txDate.getTime()).toBeGreaterThanOrEqual(
                  new Date('2026-01-01T00:00:00Z').getTime(),
                );
              });
            }
          });
      });

      it('should filter transactions by date range (start_date and end_date)', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({
            start_date: '2026-01-01',
            end_date: '2026-02-28',
          })
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            // All transactions should be within date range (if any)
            if (res.body.data.length > 0) {
              const startDate = new Date('2026-01-01T00:00:00Z');
              const endDate = new Date('2026-02-28T23:59:59Z');
              res.body.data.forEach((transaction: any) => {
                const txDate = new Date(transaction.created_at);
                expect(txDate.getTime()).toBeGreaterThanOrEqual(
                  startDate.getTime(),
                );
                expect(txDate.getTime()).toBeLessThanOrEqual(endDate.getTime());
              });
            }
          });
      });

      it('should reject invalid start_date format', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ start_date: '2026/01/01' })
          .set('Authorization', userA.token)
          .expect(400)
          .expect((res) => {
            expect(res.body.message).toContain('Invalid start_date format');
          });
      });

      it('should reject invalid end_date format', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ end_date: '28-02-2026' })
          .set('Authorization', userA.token)
          .expect(400)
          .expect((res) => {
            expect(res.body.message).toContain('Invalid end_date format');
          });
      });
    });

    describe('Query Filters - Transaction Type', () => {
      it('should filter transactions by type=income', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ type: 'income' })
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            // All transactions should be type income (if any)
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                expect(transaction.type).toBe('income');
              });
            }
          });
      });

      it('should filter transactions by type=expense', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ type: 'expense' })
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            // All transactions should be type expense (if any)
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                expect(transaction.type).toBe('expense');
              });
            }
          });
      });

      it('should reject invalid type parameter', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ type: 'invalid_type' })
          .set('Authorization', userA.token)
          .expect(400)
          .expect((res) => {
            expect(res.body.message).toContain('Invalid type');
          });
      });
    });

    describe('Pagination', () => {
      it('should respect limit parameter', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ limit: '10' })
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.limit).toBe(10);
            expect(res.body.data.length).toBeLessThanOrEqual(10);
          });
      });

      it('should respect offset parameter', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .query({ limit: '5', offset: '5' })
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.limit).toBe(5);
            expect(res.body.offset).toBe(5);
          });
      });
    });

    describe('Authentication & Authorization', () => {
      it('should return 401 when Authorization header is missing', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .expect(401);
      });

      it('should return 401 when Authorization header is invalid', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', 'InvalidFormat token123')
          .expect(401);
      });

      it('should return 403 when user context missing company_id', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', 'Bearer invalid-user-without-company')
          .expect(403);
      });
    });

    describe('RLS Security - Cross-Company Isolation', () => {
      it('User A should NOT access User B company transactions', () => {
        // This test validates that even if User A makes a request,
        // they only see transactions for their company_id (baraomoveis-uuid)
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            // All returned transactions should belong to User A's company
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                expect(transaction.hub_company_id).toBe(userA.company_id);
                expect(transaction.hub_company_id).not.toBe(userB.company_id);
              });
            }
          });
      });

      it('User B should NOT access User A company transactions', () => {
        return request(app.getHttpServer())
          .get('/api/finance/transactions')
          .set('Authorization', userB.token)
          .expect(200)
          .expect((res) => {
            // All returned transactions should belong to User B's company
            if (res.body.data.length > 0) {
              res.body.data.forEach((transaction: any) => {
                expect(transaction.hub_company_id).toBe(userB.company_id);
                expect(transaction.hub_company_id).not.toBe(userA.company_id);
              });
            }
          });
      });
    });
  });

  describe('POST /api/finance/transactions/zero - Zero Balance', () => {
    describe('Happy Path', () => {
      it('should zero transactions successfully', () => {
        return request(app.getHttpServer())
          .post('/api/finance/transactions/zero')
          .set('Authorization', userA.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.message).toContain('successfully');
            expect(res.body.balanceBeforeZero).toBeDefined();
            expect(res.body.balanceAfterZero).toBeDefined();
            expect(res.body.balanceAfterZero).toBe(0);
          });
      });

      it('User B can zero their own transactions independently', () => {
        return request(app.getHttpServer())
          .post('/api/finance/transactions/zero')
          .set('Authorization', userB.token)
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.balanceAfterZero).toBe(0);
          });
      });
    });

    describe('Authentication & Authorization', () => {
      it('should return 401 when Authorization header is missing', () => {
        return request(app.getHttpServer())
          .post('/api/finance/transactions/zero')
          .expect(401);
      });

      it('should return 401 when Authorization header is invalid', () => {
        return request(app.getHttpServer())
          .post('/api/finance/transactions/zero')
          .set('Authorization', 'InvalidFormat token123')
          .expect(401);
      });

      it('should return 403 when user context missing company_id', () => {
        return request(app.getHttpServer())
          .post('/api/finance/transactions/zero')
          .set('Authorization', 'Bearer invalid-user-without-company')
          .expect(403);
      });
    });

    describe('RLS Security - User Isolation', () => {
      it('User A zero operation should not affect User B transactions', () => {
        // After User A zeros, only User A should have 0 balance
        // User B should be unaffected
        return request(app.getHttpServer())
          .post('/api/finance/transactions/zero')
          .set('Authorization', userA.token)
          .expect(200)
          .then(() => {
            // Verify User B transactions are unaffected
            return request(app.getHttpServer())
              .get('/api/finance/transactions')
              .set('Authorization', userB.token)
              .expect(200)
              .expect((res) => {
                // User B should still see their own transactions
                if (res.body.data.length > 0) {
                  res.body.data.forEach((transaction: any) => {
                    expect(transaction.hub_company_id).toBe(userB.company_id);
                  });
                }
              });
          });
      });
    });
  });

  describe('Performance Tests', () => {
    it('GET /api/finance/transactions should respond in < 500ms', () => {
      const startTime = Date.now();

      return request(app.getHttpServer())
        .get('/api/finance/transactions')
        .set('Authorization', userA.token)
        .expect(200)
        .then(() => {
          const endTime = Date.now();
          const duration = endTime - startTime;
          expect(duration).toBeLessThan(500);
        });
    });

    it('POST /api/finance/transactions/zero should respond in < 2s', () => {
      const startTime = Date.now();

      return request(app.getHttpServer())
        .post('/api/finance/transactions/zero')
        .set('Authorization', userA.token)
        .expect(200)
        .then(() => {
          const endTime = Date.now();
          const duration = endTime - startTime;
          expect(duration).toBeLessThan(2000);
        });
    });
  });
});
