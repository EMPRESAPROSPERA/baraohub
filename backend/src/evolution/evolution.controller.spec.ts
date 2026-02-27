import { Test, TestingModule } from '@nestjs/testing';
import { EvolutionController } from './evolution.controller';
import { EvolutionService } from './evolution.service';
import { EvolutionMessagingService } from './services/evolution-messaging.service';
import { BulkSendService } from './services/bulk-send.service';

describe('EvolutionController', () => {
  let controller: EvolutionController;

  const mockEvolutionService = {
    getInstances: jest.fn(),
    createInstance: jest.fn(),
    deleteInstance: jest.fn(),
  };

  const mockEvolutionMessagingService = {
    sendMessage: jest.fn(),
  };

  const mockBulkSendService = {
    bulkSend: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EvolutionController],
      providers: [
        {
          provide: EvolutionService,
          useValue: mockEvolutionService,
        },
        {
          provide: EvolutionMessagingService,
          useValue: mockEvolutionMessagingService,
        },
        {
          provide: BulkSendService,
          useValue: mockBulkSendService,
        },
      ],
    }).compile();

    controller = module.get<EvolutionController>(EvolutionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
