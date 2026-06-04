import { Test, TestingModule } from '@nestjs/testing';
import { SalesService } from './sales.service';
import { PrismaService } from '@/prisma/prisma.service';
import {
  CreateProposalDto,
  ProposalStatus,
  QuoteType,
} from './dto/create-proposal.dto';

describe('SalesService', () => {
  let service: SalesService;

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

    it('should reject operational statuses for a wood proposal', async () => {
      await expect(service.create({
        ...proposalDto,
        status: ProposalStatus.ACCEPTED,
      }, userPayload)).rejects.toThrow(
        'Status não permitido para orçamento Madeiras nesta etapa',
      );
    });

    it('should persist the supplied calculation snapshot without rebuilding it', async () => {
      const calcSnapshot = {
        schema_version: 1,
        product_id: '550e8400-e29b-41d4-a716-446655440001',
        calculation: { status: 'pending_conversion' },
        beneficiations: [
          { code: 'sanded', label: 'Lixado', percentage: 5, amount: 10 },
        ],
      };
      const dto: CreateProposalDto = {
        ...proposalDto,
        items: [{ ...proposalDto.items[0], calc_snapshot: calcSnapshot }],
      };

      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: 'new-proposal-uuid' }])
        .mockResolvedValueOnce([{ id: 'new-proposal-uuid', ...dto }])
        .mockResolvedValueOnce([{ quote_id: 'new-proposal-uuid', calc_snapshot: calcSnapshot }]);

      const result = await service.create(dto, userPayload);
      const rawInsertValues = mockPrismaService.$executeRaw.mock.calls.flat();

      expect(rawInsertValues).toContain(JSON.stringify(calcSnapshot));
      expect(result.quote_items[0].calc_snapshot).toEqual(calcSnapshot);
    });
  });

  describe('update', () => {
    it('should preserve the supplied calculation snapshot when replacing items', async () => {
      const calcSnapshot = {
        schema_version: 1,
        product_id: '550e8400-e29b-41d4-a716-446655440001',
        calculation: { status: 'calculated' },
        beneficiations: [],
      };
      const userPayload = {
        user_metadata: {
          company_id: '550e8400-e29b-41d4-a716-446655440002',
        },
        role: 'authenticated',
      };

      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ id: 'proposal-id', status: 'draft' }])
        .mockResolvedValueOnce([{ quote_id: 'proposal-id', calc_snapshot: calcSnapshot }]);

      const result = await service.update('proposal-id', {
        items: [{
          product_id: '550e8400-e29b-41d4-a716-446655440001',
          quantity: 1,
          unit_price: 100,
          calc_snapshot: calcSnapshot,
        }],
      }, userPayload);
      const rawValues = mockPrismaService.$executeRaw.mock.calls.flat();

      expect(rawValues).toContain(JSON.stringify(calcSnapshot));
      expect(result.quote_items[0].calc_snapshot).toEqual(calcSnapshot);
    });
  });
});
