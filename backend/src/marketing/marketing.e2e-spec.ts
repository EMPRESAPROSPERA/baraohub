import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../app.module';

describe('Marketing API E2E Tests', () => {
  let app: INestApplication;
  let validToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    // Mock JWT token for testing (normally would come from auth)
    validToken =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0LXVzZXIiLCJjb21wYW55X2lkIjoidGVzdC1jb21wYW55IiwiaWF0IjoxNjcxMDAwMDAwfQ.test';
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/marketing/strategy - Generate Strategy', () => {
    describe('Happy Path', () => {
      it('should generate strategy for furniture market segment', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            company_id: '123e4567-e89b-12d3-a456-426614174000',
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(200);

        expect(response.body).toHaveProperty('status', 'success');
        expect(response.body).toHaveProperty('company_id');
        expect(response.body).toHaveProperty('product_type');
        expect(response.body).toHaveProperty('market_segment');
        expect(response.body).toHaveProperty('strategy');
        expect(response.body).toHaveProperty('generated_at');
        expect(typeof response.body.strategy).toBe('string');
        expect(response.body.strategy.length).toBeGreaterThan(0);
      });

      it('should generate strategy for lumber market segment', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            company_id: '223e4567-e89b-12d3-a456-426614174000',
            product_type: 'lumber',
            market_segment: 'industrial',
          })
          .expect(200);

        expect(response.body).toHaveProperty('status', 'success');
        expect(response.body.product_type).toBe('lumber');
        expect(response.body.market_segment).toBe('industrial');
      });
    });

    describe('Error Cases - Missing Fields', () => {
      it('should return 400 when company_id is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when product_type is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            company_id: '123e4567-e89b-12d3-a456-426614174000',
            market_segment: 'luxury',
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when market_segment is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            company_id: '123e4567-e89b-12d3-a456-426614174000',
            product_type: 'furniture',
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when company_id is invalid UUID', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            company_id: 'invalid-uuid',
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });
    });

    describe('Error Cases - Authentication', () => {
      it('should return 401 when Authorization header is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .send({
            company_id: '123e4567-e89b-12d3-a456-426614174000',
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(401);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 401 when Authorization header is invalid', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', 'Bearer invalid-token')
          .send({
            company_id: '123e4567-e89b-12d3-a456-426614174000',
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(401);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 401 when Authorization header format is wrong', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', 'InvalidToken')
          .send({
            company_id: '123e4567-e89b-12d3-a456-426614174000',
            product_type: 'furniture',
            market_segment: 'luxury',
          })
          .expect(401);

        expect(response.body).toHaveProperty('message');
      });
    });

    describe('Error Cases - Invalid Content-Type', () => {
      it('should return 400 when sending invalid JSON', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/strategy')
          .set('Authorization', `Bearer ${validToken}`)
          .set('Content-Type', 'application/json')
          .send('invalid json')
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });
    });
  });

  describe('POST /api/marketing/analyze - Analyze Campaign', () => {
    describe('Happy Path', () => {
      it('should analyze campaign with valid metrics', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200);

        expect(response.body).toHaveProperty('status', 'success');
        expect(response.body).toHaveProperty('campaign_id');
        expect(response.body).toHaveProperty('metrics');
        expect(response.body.metrics).toHaveProperty('ctr');
        expect(response.body.metrics).toHaveProperty('cpc');
        expect(response.body.metrics).toHaveProperty('cpa');
        expect(response.body.metrics).toHaveProperty('roas');
        expect(response.body.metrics).toHaveProperty('conversion_rate');
        expect(response.body).toHaveProperty('summary');
        expect(response.body).toHaveProperty('recommendations');
        expect(Array.isArray(response.body.recommendations)).toBe(true);
        expect(response.body).toHaveProperty('analyzed_at');
      });

      it('should calculate CTR correctly (clicks / views)', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '223e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200);

        // CTR = 150 / 1000 = 0.15
        expect(response.body.metrics.ctr).toBeCloseTo(0.15, 5);
      });

      it('should calculate CPC correctly (spend / clicks)', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '323e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200);

        // CPC = 500 / 150 = 3.333...
        expect(response.body.metrics.cpc).toBeCloseTo(3.333, 2);
      });

      it('should calculate CPA correctly (spend / conversions)', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '423e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200);

        // CPA = 500 / 30 = 16.666...
        expect(response.body.metrics.cpa).toBeCloseTo(16.666, 2);
      });

      it('should calculate ROAS correctly ((conversions * 100) / spend)', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '523e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200);

        // ROAS = (30 * 100) / 500 = 6
        expect(response.body.metrics.roas).toBeCloseTo(6, 5);
      });

      it('should calculate conversion rate correctly (conversions / clicks)', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '623e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(200);

        // Conversion Rate = 30 / 150 = 0.2
        expect(response.body.metrics.conversion_rate).toBeCloseTo(0.2, 5);
      });

      it('should handle zero metrics gracefully', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '723e4567-e89b-12d3-a456-426614174000',
            views: 0,
            clicks: 0,
            conversions: 0,
            spend: 0,
          })
          .expect(200);

        expect(response.body.metrics.ctr).toBe(0);
        expect(response.body.metrics.cpc).toBe(0);
        expect(response.body.metrics.cpa).toBe(0);
        expect(response.body.metrics.roas).toBe(0);
        expect(response.body.metrics.conversion_rate).toBe(0);
      });
    });

    describe('Error Cases - Missing Fields', () => {
      it('should return 400 when campaign_id is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when views is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when clicks is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when campaign_id is invalid UUID', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: 'invalid-uuid',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });
    });

    describe('Error Cases - Negative Values', () => {
      it('should return 400 when views is negative', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: -100,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when clicks is negative', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: -50,
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when conversions is negative', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: -10,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when spend is negative', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: -200,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });
    });

    describe('Error Cases - Logical Constraints', () => {
      it('should return 400 when clicks > views', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 100,
            clicks: 200, // More clicks than views
            conversions: 30,
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 400 when conversions > clicks', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', `Bearer ${validToken}`)
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 100,
            conversions: 200, // More conversions than clicks
            spend: 500,
          })
          .expect(400);

        expect(response.body).toHaveProperty('message');
      });
    });

    describe('Error Cases - Authentication', () => {
      it('should return 401 when Authorization header is missing', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(401);

        expect(response.body).toHaveProperty('message');
      });

      it('should return 401 when Authorization header is invalid', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/marketing/analyze')
          .set('Authorization', 'Bearer invalid-token')
          .send({
            campaign_id: '123e4567-e89b-12d3-a456-426614174000',
            views: 1000,
            clicks: 150,
            conversions: 30,
            spend: 500,
          })
          .expect(401);

        expect(response.body).toHaveProperty('message');
      });
    });
  });

  describe('HTTP Method Validation', () => {
    it('should return 405 for GET /api/marketing/strategy', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/marketing/strategy')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(405);

      expect(response.body).toBeDefined();
    });

    it('should return 405 for GET /api/marketing/analyze', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/marketing/analyze')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(405);

      expect(response.body).toBeDefined();
    });
  });
});
