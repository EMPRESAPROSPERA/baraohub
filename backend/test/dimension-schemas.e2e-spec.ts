import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Dimension Schemas E2E Tests (Story 8.28)', () => {
  let app: INestApplication;
  let jwtToken: string;
  let companyId: string;
  let schemaId: string;

  // Mock JWT token for Barão Móveis
  const mockJwtToken = 'mock-jwt-token-barao-moveis';
  const mockCompanyId = 'barao-moveis-uuid-123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    jwtToken = mockJwtToken;
    companyId = mockCompanyId;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/stock/dimension-schemas - Create Dimension Schema', () => {
    it('[8.28 AC1] Should create dimension schema with material_base_type LUMBER', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: 'Wood Lumber Standard',
          material_base_type: 'LUMBER',
          label_width: 'Largura',
          label_height: 'Altura',
          label_length: 'Comprimento',
          is_wood_schema: true,
          is_active: true,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Wood Lumber Standard');
      expect(response.body.material_base_type).toBe('LUMBER');
      expect(response.body.hub_company_id).toBe(companyId);
      expect(response.body.is_active).toBe(true);

      schemaId = response.body.id;
    });

    it('[8.28 AC2] Should create dimension schema with material_base_type FURNITURE', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: 'Furniture Dimensions Standard',
          material_base_type: 'FURNITURE',
          label_width: 'Largura',
          label_height: 'Altura',
          label_length: 'Comprimento',
          is_active: true,
        })
        .expect(201);

      expect(response.body.material_base_type).toBe('FURNITURE');
      expect(response.body.name).toBe('Furniture Dimensions Standard');
    });

    it('[8.28 AC3] Should reject invalid material_base_type with 400', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: 'Invalid Schema',
          material_base_type: 'INVALID_TYPE',
        })
        .expect(400);

      expect(response.body.message).toMatch(/material_base_type|Invalid/i);
    });

    it('[8.28 AC3b] Should reject missing required fields with 400', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          // Missing name and material_base_type
        })
        .expect(400);

      expect(response.body.message).toBeDefined();
    });
  });

  describe('GET /api/stock/dimension-schemas - List Dimension Schemas', () => {
    it('[8.28 AC4] Should return list with material_base_type field', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      if (response.body.length > 0) {
        const schema = response.body[0];
        expect(schema).toHaveProperty('material_base_type');
        expect(['LUMBER', 'FURNITURE']).toContain(schema.material_base_type);
      }
    });

    it('[8.28 AC26] Should filter by hub_company_id (RLS validation)', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .expect(200);

      const schemas = response.body;
      if (schemas.length > 0) {
        schemas.forEach((schema: unknown) => {
          expect(schema.hub_company_id).toBe(companyId);
        });
      }
    });
  });

  describe('GET /api/stock/dimension-schemas/:id - Get Single Dimension Schema', () => {
    it('[8.28 AC4b] Should return single schema with material_base_type', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/stock/dimension-schemas/${schemaId}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .expect(200);

      expect(response.body.id).toBe(schemaId);
      expect(response.body.material_base_type).toBe('LUMBER');
      expect(response.body.hub_company_id).toBe(companyId);
    });

    it('[8.28 AC42] Should return 404 for non-existent schema', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      await request(app.getHttpServer())
        .get(`/api/stock/dimension-schemas/${fakeId}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .expect(404);
    });

    it('[8.28 AC42b] Should return 404 for another company schema (RLS)', async () => {
      const otherCompanyId = 'barao-madeiras-uuid-456';
      await request(app.getHttpServer())
        .get(`/api/stock/dimension-schemas/${schemaId}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId: otherCompanyId })
        .expect(404);
    });
  });

  describe('Error Cases - JWT & Authorization', () => {
    it('[8.28 AC28] Should return 401 without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .query({ companyId })
        .send({
          name: 'Test',
          material_base_type: 'LUMBER',
        })
        .expect(401);

      expect(response.body.message).toMatch(/unauthorized|authentication/i);
    });

    it('[8.28 AC28b] GET without JWT should return 401', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/stock/dimension-schemas')
        .query({ companyId })
        .expect(401);

      expect(response.body.message).toMatch(/unauthorized|authentication/i);
    });
  });

  describe('Data Integrity & RLS', () => {
    it('[8.28 AC56] Should have correct hub_company_id', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: 'Test RLS Schema',
          material_base_type: 'LUMBER',
        })
        .expect(201);

      expect(response.body.hub_company_id).toBe(companyId);
    });

    it('[8.28 AC57] Should not allow cross-company access', async () => {
      // Create schema for company A
      const schemaResponse = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: 'Company A Schema',
          material_base_type: 'LUMBER',
        })
        .expect(201);

      const createdSchemaId = schemaResponse.body.id;

      // Try to access with company B
      const otherCompanyId = 'other-company-uuid-789';
      await request(app.getHttpServer())
        .get(`/api/stock/dimension-schemas/${createdSchemaId}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId: otherCompanyId })
        .expect(404);
    });
  });

  describe('Material Type Selection Coverage', () => {
    it('[8.28 AC61] Should work for Barão Móveis', async () => {
      const baraomoveisId = 'barao-moveis-uuid';
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId: baraomoveisId })
        .send({
          name: 'Móveis Standard',
          material_base_type: 'FURNITURE',
        })
        .expect(201);

      expect(response.body.hub_company_id).toBe(baraomoveisId);
    });

    it('[8.28 AC62] Should work for Barão Madeiras', async () => {
      const baraomadeirasId = 'barao-madeiras-uuid';
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId: baraomadeirasId })
        .send({
          name: 'Madeiras Standard',
          material_base_type: 'LUMBER',
        })
        .expect(201);

      expect(response.body.hub_company_id).toBe(baraomadeirasId);
    });
  });

  describe('Performance', () => {
    it('[8.28 AC69] GET should be < 500ms', async () => {
      const startTime = Date.now();
      await request(app.getHttpServer())
        .get('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId });
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(500);
    });

    it('[8.28 AC70] POST should be < 2000ms', async () => {
      const startTime = Date.now();
      await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: `Perf Test ${Date.now()}`,
          material_base_type: 'LUMBER',
        });
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(2000);
    });
  });

  describe('Edge Cases', () => {
    it('Should allow schemas with same name in different companies', async () => {
      const name = `Shared Name ${Date.now()}`;
      const company1 = 'company-1-uuid';
      const company2 = 'company-2-uuid';

      const res1 = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId: company1 })
        .send({
          name,
          material_base_type: 'LUMBER',
        })
        .expect(201);

      const res2 = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId: company2 })
        .send({
          name,
          material_base_type: 'FURNITURE',
        })
        .expect(201);

      expect(res1.body.hub_company_id).toBe(company1);
      expect(res2.body.hub_company_id).toBe(company2);
    });

    it('Should handle optional fields gracefully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/dimension-schemas')
        .set('Authorization', `Bearer ${jwtToken}`)
        .query({ companyId })
        .send({
          name: 'Minimal Schema',
          material_base_type: 'LUMBER',
          // Omit optional fields
        })
        .expect(201);

      expect(response.body.name).toBe('Minimal Schema');
      expect(response.body.material_base_type).toBe('LUMBER');
      // Should have default values for optional fields
      expect(response.body.label_width).toBeDefined();
      expect(response.body.label_height).toBeDefined();
      expect(response.body.label_length).toBeDefined();
    });
  });
});
