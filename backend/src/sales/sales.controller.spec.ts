import { Test, TestingModule } from '@nestjs/testing';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

describe('SalesController', () => {
  let controller: SalesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SalesController],
      providers: [
        {
          provide: SalesService,
          useValue: {
            createProposal: jest
              .fn()
              .mockResolvedValue({ id: '1', status: 'draft' }),
            getProposals: jest.fn().mockResolvedValue([]),
            updateProposal: jest
              .fn()
              .mockResolvedValue({ id: '1', status: 'updated' }),
          },
        },
      ],
    }).compile();

    controller = module.get<SalesController>(SalesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
