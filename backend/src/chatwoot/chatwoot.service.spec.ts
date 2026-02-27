import { Test, TestingModule } from '@nestjs/testing';
import { ChatwootService } from './chatwoot.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

describe('ChatwootService', () => {
  let service: ChatwootService;

  const mockHttpService = {
    get: jest.fn(),
    post: jest.fn(),
    axiosRef: {
      get: jest.fn(),
      post: jest.fn(),
      request: jest.fn(),
      defaults: {
        headers: {
          common: {},
        },
      },
      interceptors: {
        request: { use: jest.fn(), eject: jest.fn() },
        response: { use: jest.fn(), eject: jest.fn() },
      },
    },
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config: Record<string, string> = {
        CHATWOOT_API_URL: 'https://api.chatwoot.com',
        CHATWOOT_API_KEY: 'test-key',
        CHATWOOT_ACCOUNT_ID: '1',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatwootService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<ChatwootService>(ChatwootService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
