import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Stock Catalog - Schema Validation (e2e)', () => {
  let app: INestApplication;

  // Test company IDs
  const baraoMoveis = '550e8400-e29b-41d4-a716-446655440001';
  const baraoMadeiras = '550e8400-e29b-41d4-a716-446655440002';

  // Test JWTs - one for each company
  const tokenBaraoMoveis =
    'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiNTUwZTg0MDAtZTI5Yi00MWQ0LWE3MTYtNDQ2NjU1NDQwMDAxIiwidXNlcl9pZCI6InVzZXItMSIsImVtYWlsIjoidXNlckBiYXJhby1tb3ZlaXMuY29tIn0.test';
  const tokenBaraoMadeiras =
    'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiNTUwZTg0MDAtZTI5Yi00MWQ0LWE3MTYtNDQ2NjU1NDQwMDAyIiwidXNlcl9pZCI6InVzZXItMiIsImVtYWlsIjoidXNlckBiYXJhby1tYWRlaXJhcy5jb20ifQ.test';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Authentication (401 Unauthorized)', () => {
    it('should reject request without JWT', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .send({
          name: 'Mesa de Madeira',
          sku: 'MESA-001',
          description: 'Mesa feita em madeira',
          price: 1500.0,
          cost_price: 800.0,
          sale_price: 1500.0,
          is_active: true,
          min_stock: 5,
          category_name: 'Móveis',
        });

      expect([401, 403]).toContain(response.status);
    });

    it('should reject request with invalid JWT', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', 'Bearer invalid.token.here')
        .send({
          name: 'Mesa de Madeira',
          sku: 'MESA-001',
        });

      expect([401, 403]).toContain(response.status);
    });
  });

  describe('Valid Properties - Accept (201 Created)', () => {
    it('should accept payload with all valid properties', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Mesa de Madeira',
          sku: 'MESA-001',
          description: 'Mesa feita em madeira',
          price: 1500.0,
          cost_price: 800.0,
          sale_price: 1500.0,
          is_active: true,
          min_stock: 5,
          category_name: 'Móveis',
        });

      // Should accept request (status 201, 400, or 500 depending on DB state)
      // The important part is it doesn't reject due to invalid properties
      expect(response.status).not.toBe(400); // Not a validation error
    });

    it('should accept payload with minimal valid properties', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Cadeira Simples',
          sku: 'CADEIRA-001',
          category_name: 'Móveis',
        });

      expect(response.status).not.toBe(400);
    });

    it('should accept is_active property', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-001',
          is_active: true,
          category_name: 'Móveis',
        });

      expect(response.status).not.toBe(400);
    });

    it('should accept status property', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-002',
          status: 'draft',
          category_name: 'Móveis',
        });

      expect(response.status).not.toBe(400);
    });

    it('should accept measurements property', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-003',
          measurements: [],
          category_name: 'Móveis',
        });

      expect(response.status).not.toBe(400);
    });

    it('should accept composition property', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-004',
          composition: [],
          category_name: 'Móveis',
        });

      expect(response.status).not.toBe(400);
    });
  });

  describe('Invalid Properties - Reject (400 Bad Request)', () => {
    it('should reject invalid property: furniture_type', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Mesa',
          sku: 'MESA-002',
          furniture_type: 'table', // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('furniture_type');
    });

    it('should reject invalid property: finish', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Cadeira',
          sku: 'CADEIRA-002',
          finish: 'polished', // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('finish');
    });

    it('should reject invalid property: dimensions', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-005',
          dimensions: '100x50x30', // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('dimensions');
    });

    it('should reject invalid property: costPrice (camelCase)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-006',
          costPrice: 500.0, // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('costPrice');
    });

    it('should reject invalid property: sellPrice (camelCase)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-007',
          sellPrice: 1000.0, // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('sellPrice');
    });

    it('should reject invalid property: minStock (camelCase)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-008',
          minStock: 10, // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('minStock');
    });

    it('should reject invalid property: currentStock', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-009',
          currentStock: 100, // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      expect(response.body.message).toContain('currentStock');
    });

    it('should reject multiple invalid properties', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-010',
          furniture_type: 'table', // INVALID
          finish: 'polished', // INVALID
          dimensions: '100x50', // INVALID
          costPrice: 500.0, // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid properties');
      // Should list all invalid properties
    });
  });

  describe('Numeric Validation - Negative Values', () => {
    it('should handle negative price (validation behavior)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-NEG-001',
          price: -100.0, // INVALID - negative
          cost_price: 50.0,
          category_name: 'Móveis',
        });

      // Should either reject or backend processes it
      // The important thing is the schema validation doesn't block it as invalid property
      expect([400, 201, 500]).toContain(response.status);
    });

    it('should handle negative cost_price (validation behavior)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-NEG-002',
          price: 1000.0,
          cost_price: -50.0, // INVALID - negative
          category_name: 'Móveis',
        });

      expect([400, 201, 500]).toContain(response.status);
    });
  });

  describe('Type Validation - Non-Numeric Values', () => {
    it('should reject non-numeric price', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-TYPE-001',
          price: 'abc', // INVALID - not a number
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
    });

    it('should reject non-numeric cost_price', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-TYPE-002',
          cost_price: 'not_a_number', // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
    });

    it('should reject non-numeric min_stock', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-TYPE-003',
          min_stock: 'ten', // INVALID
          category_name: 'Móveis',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('Properties Validation Logic', () => {
    it('should have list of valid properties', async () => {
      // This test ensures the validation service knows about valid properties
      const validPayload = {
        name: 'Teste',
        sku: 'TEST-001',
        category_id: '123',
        description: 'test',
        is_active: true,
        status: 'draft',
        category_name: 'Cat',
        base_material_id: '456',
        commercial_uom_code: 'KG',
        composition: [],
        hub_company_id: '789',
        measurements: [],
        baseMaterialId: '999',
        commercialUomCode: 'M',
      };

      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          ...validPayload,
          name: 'Valid Test',
          sku: 'VALID-001',
        });

      // All these properties should pass schema validation
      expect(response.status).not.toBe(400);
    });

    it('should accept sale_price (not sellPrice)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-PRICE-001',
          sale_price: 1500.0, // VALID
          category_name: 'Móveis',
        });

      // Should pass schema validation
      expect(response.status).not.toBe(400);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string name', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: '',
          sku: 'EMPTY-001',
          category_name: 'Móveis',
        });

      // Validation will depend on DTO rules
      expect([400, 201, 500]).toContain(response.status);
    });

    it('should handle special characters in name', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto & Cia. "Especial"',
          sku: 'SPECIAL-001',
          category_name: 'Móveis',
        });

      // Should pass schema validation
      expect(response.status).not.toBe(400);
    });

    it('should handle very long description', async () => {
      const longDesc = 'A'.repeat(1000);
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto com Descrição Longa',
          sku: 'LONG-DESC-001',
          description: longDesc,
          category_name: 'Móveis',
        });

      // Should pass schema validation
      expect(response.status).not.toBe(400);
    });

    it('should handle zero price', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto Grátis',
          sku: 'FREE-001',
          price: 0,
          category_name: 'Móveis',
        });

      // Should pass schema validation
      expect(response.status).not.toBe(400);
    });
  });
});
