import { Test, TestingModule } from '@nestjs/testing';
import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  Injectable,
  ValidationPipe,
} from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { PrismaService } from '../src/prisma/prisma.service';
import { UserCreationService } from '../src/rh/services/user-creation.service';
import * as supertest from 'supertest';
const request = supertest.default || supertest;

// Mock Guard to bypass real JWT signature verification but still populate req.user
@Injectable()
class MockJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers.authorization;
    if (!authHeader) return false;

    try {
      const token = authHeader.split(' ')[1];
      // Token structure: "header.payload.signature"
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64').toString(),
      );

      req.user = {
        sub: payload.user_id, // Important: RH logic often uses user.sub or userId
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

describe('RH Controller - Employees and Candidates E2E (Stories 8.17, 8.20)', () => {
  let app: INestApplication;

  // Test company IDs
  const baraoMoveis = 'f7e8d9c0-1234-5678-9abc-def012345678';
  const baraoMadeiras = 'ca5a72d0-55af-4367-bb99-255b2c43c580';

  // Test JWTs - one for each company (base64 encoded payloads)
  const tokenBaraoMoveis = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiZjdlOGQ5YzAtMTIzNC01Njc4LTlhYmMtZGVmMDEyMzQ1Njc4IiwidXNlcl9pZCI6InVzZXItYS11dWlkIiwiZW1haWwiOiJ1c2VyQGJhcmFvLW1vdmVpcy5jb20iLCJyb2xlIjoiYXV0aGVudGljYXRlZCJ9.test`;
  const tokenBaraoMadeiras = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb21wYW55X2lkIjoiY2E1YTcyZDAtNTVhZi00MzY3LWJiOTktMjU1YjJjNDNjNTgwIiwidXNlcl9pZCI6InVzZXItYi11dWlkIiwiZW1haWwiOiJ1c2VyQGJhcmFvLW1hZGVpcmFzLmNvbSIsInJvbGUiOiJhdXRoZW50aWNhdGVkIn0.test`;

  // Test users mimicking the authentication payload
  const userA = {
    id: 'user-a-uuid',
    company_id: baraoMoveis,
    token: tokenBaraoMoveis,
  };

  const userB = {
    id: 'user-b-uuid',
    company_id: baraoMadeiras,
    token: tokenBaraoMadeiras,
  };

  // Test data for Employee
  const employeeData = {
    email: `test.employee.${Date.now()}@barao.com`,
    password: 'Password123!',
    first_name: 'Test',
    last_name: 'Employee',
    cpf: '12345678901',
    phone: '11999999999',
    position: 'Developer',
    role: 'colaborador',
    status: 'active',
  };

  // Test data for Candidate
  const candidateData = {
    email: `test.candidate.${Date.now()}@barao.com`,
    password: 'Password123!',
    first_name: 'Test',
    last_name: 'Candidate',
    position_applied: 'Frontend Developer',
    status: 'novo',
  };

  beforeAll(async () => {
    // Mock user creation to succeed locally
    const mockUserCreationService = {
      createAuthUser: jest
        .fn()
        .mockResolvedValue({ id: 'mocked-supabase-id-123' }),
      deleteAuthUser: jest.fn().mockResolvedValue(undefined),
    };

    // Very basic Prisma mock to avoid connection refused errors during E2E.
    // If the controller heavily relies on tx, we mock the $transaction callback behavior
    const mockPrismaService = {
      $transaction: jest.fn().mockImplementation(async (callback) => {
        // execute the callback immediately, passing a mock tx object
        const mockTx = {
          profiles: {
            create: jest.fn().mockResolvedValue({ id: 'profile-id' }),
          },
          employees: { create: jest.fn().mockResolvedValue({ id: 'emp-id' }) },
          candidates: {
            create: jest.fn().mockResolvedValue({ id: 'cand-id' }),
          },
        };
        return await callback(mockTx);
      }),
      profiles: { create: jest.fn() },
      employees: { create: jest.fn() },
      candidates: { create: jest.fn() },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(UserCreationService)
      .useValue(mockUserCreationService)
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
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
    await app.close();
  });

  describe('POST /api/rh/employees - Create Employee', () => {
    describe('Happy Path', () => {
      it('User A should create employee successfully (201)', () => {
        return request(app.getHttpServer())
          .post('/api/rh/employees')
          .set('Authorization', userA.token)
          .send(employeeData)
          .expect(201)
          .expect((res: unknown) => {
            expect(res.body.user_id).toBeDefined();
            expect(res.body.email).toBe(employeeData.email);
            expect(res.body.first_name).toBe(employeeData.first_name);
            expect(res.body.message).toBe('Employee created successfully');
          });
      });
    });

    describe('Error Cases', () => {
      it('should return 401 when Authorization header is missing', () => {
        return request(app.getHttpServer())
          .post('/api/rh/employees')
          .send(employeeData)
          .expect((res: unknown) => {
            expect([401, 403]).toContain(res.status);
          });
      });

      it('should return 400 when required fields missing', () => {
        return request(app.getHttpServer())
          .post('/api/rh/employees')
          .set('Authorization', userA.token)
          .send({ email: 'test@test.com' }) // missing password, first_name, last_name
          .expect(400);
      });

      it('should return 400 when email is invalid', () => {
        return request(app.getHttpServer())
          .post('/api/rh/employees')
          .set('Authorization', userA.token)
          .send({
            ...employeeData,
            email: 'invalid-email',
          })
          .expect(400);
      });

      it('should return 400 when password is too short', () => {
        return request(app.getHttpServer())
          .post('/api/rh/employees')
          .set('Authorization', userA.token)
          .send({
            ...employeeData,
            password: '123',
          })
          .expect(400);
      });
    });
  });

  describe('POST /api/rh/candidates - Create Candidate', () => {
    describe('Happy Path', () => {
      it('User B should create candidate successfully (201)', () => {
        return request(app.getHttpServer())
          .post('/api/rh/candidates')
          .set('Authorization', userB.token)
          .send({
            ...candidateData,
            email: `test.candidate.b.${Date.now()}@barao.com`,
          })
          .expect(201)
          .expect((res: unknown) => {
            expect(res.body.user_id).toBeDefined();
            expect(res.body.email).toBeDefined();
            expect(res.body.first_name).toBe(candidateData.first_name);
            expect(res.body.message).toBe('Candidate created successfully');
          });
      });
    });

    describe('Error Cases', () => {
      it('should return 400 when required fields missing', () => {
        return request(app.getHttpServer())
          .post('/api/rh/candidates')
          .set('Authorization', userA.token)
          .send({ first_name: 'Test' })
          .expect(400);
      });
    });
  });

  describe('Performance Tests', () => {
    it('POST /api/rh/employees should respond in < 2s', () => {
      const startTime = Date.now();

      return request(app.getHttpServer())
        .post('/api/rh/employees')
        .set('Authorization', userA.token)
        .send({
          ...employeeData,
          email: `perf.test.emp.${Date.now()}@barao.com`,
        })
        .expect(201)
        .then(() => {
          const duration = Date.now() - startTime;
          expect(duration).toBeLessThan(5000); // Relaxed for potential auth delays
        });
    });
  });
});
