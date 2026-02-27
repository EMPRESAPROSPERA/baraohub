import { Test, TestingModule } from '@nestjs/testing';
import { SalesService } from './sales.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProposalDto,
  ProposalStatus,
  QuoteType,
} from './dto/create-proposal.dto';

describe('SalesService', () => {
  let service: SalesService;
  let prisma: PrismaService;

  const mockPrismaService: unknown = {
    $transaction: jest.fn((callback) => callback(mockPrismaService)),
    $queryRaw: jest.fn(),
    $executeRaw: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SalesService>(SalesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const proposalDto: CreateProposalDto = {
      customer_id: '550e8400-e29b-41d4-a716-446655440000',
      quote_type: QuoteType.WOOD,
      status: ProposalStatus.DRAFT,
      gross_amount: 1000,
      total: 1000,
      payment_terms: 'Net 30',
      items: [
        {
          product_id: '550e8400-e29b-41d4-a716-446655440001',
          quantity: 10,
          unit_price: 100,
        },
      ],
    };

    const userPayload = {
      user_metadata: {
        company_id: '550e8400-e29b-41d4-a716-446655440002',
      },
      role: 'authenticated',
    };

    it('should create a proposal successfully', async () => {
      // Mock result for ID selection
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: 'new-proposal-uuid' }]) // INSERT result
        .mockResolvedValueOnce([{ id: 'new-proposal-uuid', ...proposalDto }]) // Selection result
        .mockResolvedValueOnce([]); // Items selection result

      const result = await service.create(proposalDto, userPayload);

      expect(result).toBeDefined();
      expect(result.id).toBe('new-proposal-uuid');
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should throw error if company ID is missing', async () => {
      await expect(
        service.create(proposalDto, { user_metadata: {} }),
      ).rejects.toThrow('Company ID is required');
    });
  });
});
