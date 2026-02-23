import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../app.module';

describe('Marketing Edge Functions - RLS Security (E2E)', () => {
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
  const noToken = '';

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

  describe('marketing-strategy - Authorization & RLS', () => {
    describe('Happy Path - Authentication', () => {
      it('should return 401 when Authorization header is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Content-Type', 'application/json')
          .send({
            company_id: userA.company_id,
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(401)
          .expect((res) => {
            expect(res.body.error).toBe('Unauthorized');
          });
      });

      it('should return 401 when Authorization header is invalid format', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', 'InvalidFormat token123')
          .set('Content-Type', 'application/json')
          .send({
            company_id: userA.company_id,
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(401)
          .expect((res) => {
            expect(res.body.error).toBe('Unauthorized');
          });
      });

      it('User A should generate strategy successfully with valid auth', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            company_id: userA.company_id,
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.company_id).toBe(userA.company_id);
            expect(res.body.product_type).toBe('furniture');
            expect(res.body.market_segment).toBe('luxury');
            expect(res.body.strategy).toBeDefined();
            expect(res.body.generated_at).toBeDefined();
          });
      });

      it('User B should generate different strategy successfully', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userB.token)
          .set('Content-Type', 'application/json')
          .send({
            company_id: userB.company_id,
            product_type: 'lumber',
            market_segment: 'commercial',
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.company_id).toBe(userB.company_id);
            expect(res.body.product_type).toBe('lumber');
            expect(res.body.market_segment).toBe('commercial');
            expect(res.body.strategy).toBeDefined();
            expect(res.body.generated_at).toBeDefined();
          });
      });
    });

    describe('RLS Security - Cross-Company Access Prevention', () => {
      it('User A should NOT access User B company data (403 Forbidden)', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            company_id: userB.company_id, // User A trying User B's company_id
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(403)
          .expect((res) => {
            expect(res.body.error).toContain('Forbidden');
          });
      });

      it('User B should NOT access User A company data (403 Forbidden)', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userB.token)
          .set('Content-Type', 'application/json')
          .send({
            company_id: userA.company_id, // User B trying User A's company_id
            product_type: 'lumber',
            market_segment: 'commercial',
          })
          .expect(403)
          .expect((res) => {
            expect(res.body.error).toContain('Forbidden');
          });
      });
    });

    describe('Error Cases - Request Validation', () => {
      it('should return 405 on non-POST request', () => {
        return request(app.getHttpServer())
          .get('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .expect(405)
          .expect((res) => {
            expect(res.body.error).toContain('Method not allowed');
          });
      });

      it('should return 400 when company_id is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Validation failed');
          });
      });

      it('should return 400 when product_type is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            company_id: userA.company_id,
            market_segment: 'luxury',
          })
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Validation failed');
          });
      });

      it('should return 400 when market_segment is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            company_id: userA.company_id,
            product_type: 'furniture',
          })
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Validation failed');
          });
      });

      it('should return 400 on invalid request format (malformed JSON)', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send('invalid json {')
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Invalid request format');
          });
      });
    });
  });

  describe('analyze-campaign - Authorization & RLS', () => {
    describe('Happy Path - Authentication', () => {
      it('should return 401 when Authorization header is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-1-uuid',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(401)
          .expect((res) => {
            expect(res.body.error).toBe('Unauthorized');
          });
      });

      it('User A should analyze campaign successfully with valid auth', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-user-a-uuid',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.campaign_id).toBe('campaign-user-a-uuid');
            expect(res.body.metrics).toBeDefined();
            expect(res.body.metrics.ctr).toBe(0.15); // 150/1000
            expect(res.body.metrics.cpc).toBe(3.33); // ~500/150
            expect(res.body.metrics.cpa).toBe(16.67); // ~500/30
            expect(res.body.metrics.roas).toBe(6); // (30*100)/500
            expect(res.body.metrics.conversion_rate).toBe(0.2); // 30/150
            expect(res.body.summary).toBeDefined();
            expect(res.body.recommendations).toBeInstanceOf(Array);
            expect(res.body.analyzed_at).toBeDefined();
          });
      });

      it('User B should analyze campaign successfully', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userB.token)
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-user-b-uuid',
            views: 2000,
            clicks: 300,
            conversions: 60,
            spend: 1000,
          })
          .expect(200)
          .expect((res) => {
            expect(res.body.status).toBe('success');
            expect(res.body.campaign_id).toBe('campaign-user-b-uuid');
            expect(res.body.metrics).toBeDefined();
          });
      });
    });

    describe('RLS Security - Cross-Company Campaign Access Prevention', () => {
      it('User A should NOT access User B campaign data (403 Forbidden)', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-user-b-uuid', // User A trying User B's campaign
            views: 2000,
            clicks: 300,
            conversions: 60,
            spend: 1000,
          })
          .expect(403)
          .expect((res) => {
            expect(res.body.error).toContain('Forbidden');
          });
      });

      it('User B should NOT access User A campaign data (403 Forbidden)', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userB.token)
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-user-a-uuid', // User B trying User A's campaign
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(403)
          .expect((res) => {
            expect(res.body.error).toContain('Forbidden');
          });
      });
    });

    describe('Error Cases - Request Validation', () => {
      it('should return 405 on non-POST request', () => {
        return request(app.getHttpServer())
          .get('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .expect(405)
          .expect((res) => {
            expect(res.body.error).toContain('Method not allowed');
          });
      });

      it('should return 400 when campaign_id is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Validation failed');
          });
      });

      it('should return 400 when numeric field is missing', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-1-uuid',
            views: 1000,
            clicks: 150,
            // conversions missing
            spend: 500,
          })
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Validation failed');
          });
      });

      it('should return 400 when numeric values are negative', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send({
            campaign_id: 'campaign-1-uuid',
            views: -1000, // Negative value
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Validation failed');
            expect(res.body.details).toContain('non-negative');
          });
      });

      it('should return 400 on invalid request format (malformed JSON)', () => {
        return request(app.getHttpServer())
          .post('/api/marketing/analyze-campaign')
          .set('Authorization', userA.token)
          .set('Content-Type', 'application/json')
          .send('invalid json {')
          .expect(400)
          .expect((res) => {
            expect(res.body.error).toContain('Invalid request format');
          });
      });
    });
  });
});
