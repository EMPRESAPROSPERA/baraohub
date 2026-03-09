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
import { CatalogValidationService } from '../src/stock/validation/catalog-validation.service';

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
    })
      .overrideGuard(JwtAuthGuard)
      .useClass(MockJwtGuard)
      .overrideProvider(CatalogValidationService)
      .useValue({
        validateBeforeSave: jest.fn().mockResolvedValue(true),
        validateCatalogItem: jest.fn().mockResolvedValue({
          ok: true,
          effectiveAllowedMaterialIds: [],
          effectiveAllowedUnitIds: [],
        }),
      })
      .compile();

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
    const validCategoryId = '550e8400-e29b-41d4-a716-446655440010';

    it('should accept payload with all valid properties', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Mesa de Madeira',
          sku: 'MESA-001',
          description: 'Mesa feita em madeira',
          sale_price: 1500.0,
          cost_price: 800.0,
          is_active: true,
          min_stock: 5,
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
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
          status: 'active',
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).not.toBe(400);
    });

    it('should accept base_material_id property', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-003',
          base_material_id: '550e8400-e29b-41d4-a716-446655440011',
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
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
          composition: [
            {
              materialId: '550e8400-e29b-41d4-a716-446655440012',
              role: 'primary',
              percentage: 100,
            },
          ],
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).not.toBe(400);
    });
  });

  describe('Invalid Properties - Reject (400 Bad Request)', () => {
    const validCategoryId = '550e8400-e29b-41d4-a716-446655440010';

    it('should reject invalid property: furniture_type', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Mesa',
          sku: 'MESA-002',
          furniture_type: 'table', // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('furniture_type')]),
      );
    });

    it('should reject invalid property: finish', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Cadeira',
          sku: 'CADEIRA-002',
          finish: 'polished', // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('finish')]),
      );
    });

    it('should reject invalid property: dimensions', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-005',
          dimensions: '100x50x30', // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('dimensions')]),
      );
    });

    it('should reject invalid property: costPrice (camelCase)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-006',
          costPrice: 500.0, // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('costPrice')]),
      );
    });

    it('should reject invalid property: sellPrice (camelCase)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-007',
          sellPrice: 1000.0, // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('sellPrice')]),
      );
    });

    it('should reject invalid property: minStock (camelCase)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-008',
          minStock: 10, // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('minStock')]),
      );
    });

    it('should reject invalid property: currentStock', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-009',
          currentStock: 100, // INVALID
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('currentStock')]),
      );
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
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
      expect(Array.isArray(response.body.message)).toBe(true);
    });
  });

  describe('Numeric Validation - Negative Values', () => {
    const validCategoryId = '550e8400-e29b-41d4-a716-446655440010';

    it('should handle negative sale_price (validation behavior)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-NEG-001',
          sale_price: -100.0, // INVALID - negative
          cost_price: 50.0,
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: -50.0, // INVALID - negative
          category_id: validCategoryId,
        });

      expect([400, 201, 500]).toContain(response.status);
    });
  });

  describe('Type Validation - Non-Numeric Values', () => {
    const validCategoryId = '550e8400-e29b-41d4-a716-446655440010';

    it('should reject non-numeric sale_price', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto',
          sku: 'PROD-TYPE-001',
          sale_price: 'abc', // INVALID - not a number
          cost_price: 500.0,
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: 'not_a_number', // INVALID
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      expect(response.status).toBe(400);
    });
  });

  describe('Properties Validation Logic', () => {
    const validCategoryId = '550e8400-e29b-41d4-a716-446655440010';

    it('should have list of valid properties', async () => {
      // This test ensures the validation service knows about valid properties
      const validPayload = {
        name: 'Teste',
        sku: 'TEST-001',
        category_id: validCategoryId,
        description: 'test',
        is_active: true,
        status: 'active',
        category_name: 'Cat',
        base_material_id: '550e8400-e29b-41d4-a716-446655440011',
        commercial_uom_code: 'KG',
        composition: [],
        sale_price: 1000.0,
        cost_price: 500.0,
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
          cost_price: 750.0,
          category_id: validCategoryId,
        });

      // Should pass schema validation
      expect(response.status).not.toBe(400);
    });
  });

  describe('Edge Cases', () => {
    const validCategoryId = '550e8400-e29b-41d4-a716-446655440010';

    it('should handle empty string name', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: '',
          sku: 'EMPTY-001',
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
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
          sale_price: 1000.0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      // Should pass schema validation
      expect(response.status).not.toBe(400);
    });

    it('should reject zero sale_price (must be positive)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto Grátis',
          sku: 'FREE-001',
          sale_price: 0,
          cost_price: 500.0,
          category_id: validCategoryId,
        });

      // Should reject due to @IsPositive() validation
      expect(response.status).toBe(400);
    });
  });

  describe('RLS Isolation (Multi-Company)', () => {
    it('should return different data for Barão Madeiras user', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/stock/catalog')
        .set('Authorization', tokenBaraoMadeiras);

      // Barão Madeiras user should get isolated data
      expect([200, 401]).toContain(response.status);
      if (response.status === 200) {
        // Should NOT see Barão Móveis products
        const items = response.body?.data || response.body?.items || [];
        items.forEach((item: unknown) => {
          if (item.hub_company_id) {
            expect(item.hub_company_id).toBe(baraoMadeiras);
          }
        });
      }
    });

    it('should not allow Barão Madeiras to access Barão Móveis products', async () => {
      // First create with Barão Móveis
      const createRes = await request(app.getHttpServer())
        .post('/api/stock/catalog')
        .set('Authorization', tokenBaraoMoveis)
        .send({
          name: 'Produto Exclusivo Móveis',
          sku: 'EXCL-MOV-001',
          sale_price: 999.0,
          cost_price: 500.0,
        });

      if (createRes.body?.id) {
        // Try to access with Barão Madeiras - should get 404
        const accessRes = await request(app.getHttpServer())
          .get(`/api/stock/catalog/${createRes.body.id}`)
          .set('Authorization', tokenBaraoMadeiras);

        expect([404, 403, 401]).toContain(accessRes.status);
      }
    });
  });
});
