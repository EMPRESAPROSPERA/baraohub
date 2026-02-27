import { Test, TestingModule } from '@nestjs/testing';
import { CustomersService } from './customers.service';
import { PrismaService } from '../prisma/prisma.service';
import { UnauthorizedException } from '@nestjs/common';
import { CustomerType } from './dto/create-customer.dto';

describe('CustomersService', () => {
  let service: CustomersService;
  let prisma: PrismaService;

  const mockPrismaService = {
    customers: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<CustomersService>(CustomersService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      name: 'Test Customer',
      email: 'test@example.com',
      phone: '(11) 98765-4321',
      customer_type: CustomerType.PF,
    };

    const userPayload = {
      user_metadata: {
        company_id: 'company-uuid-123',
      },
      role: 'authenticated',
    };

    it('should create a customer with hub_company_id from user metadata', async () => {
      mockPrismaService.customers.create.mockResolvedValue({
        id: '1',
        ...createDto,
      });

      await service.create(createDto, userPayload);

      expect(mockPrismaService.customers.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: createDto.name,
          email: createDto.email,
          hub_company_id: 'company-uuid-123',
          company_id: 'company-uuid-123',
        }),
      });
    });

    it('should throw UnauthorizedException if no company_id is provided', async () => {
      // User is undefined - no company_id can be extracted
      const userWithoutCompany = undefined;

      await expect(
        service.create(createDto, userWithoutCompany),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should use provided companyId if present', async () => {
      mockPrismaService.customers.create.mockResolvedValue({
        id: '1',
        ...createDto,
      });
      const overrideCompanyId = 'override-uuid-456';

      await service.create(createDto, userPayload, overrideCompanyId);

      expect(mockPrismaService.customers.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          hub_company_id: overrideCompanyId,
        }),
      });
    });
  });
});
