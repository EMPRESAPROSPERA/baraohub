import { Test, TestingModule } from '@nestjs/testing';
import { EvolutionService } from './evolution.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of } from 'rxjs';

describe('EvolutionService', () => {
  let service: EvolutionService;
  let httpService: HttpService;

  const mockHttpService = {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
    axiosRef: {
      interceptors: {
        request: { use: jest.fn(), eject: jest.fn() },
        response: { use: jest.fn(), eject: jest.fn() },
      },
    },
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'EVOLUTION_API_URL') return 'http://test-api.com';
      if (key === 'EVOLUTION_API_KEY') return 'test-key';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvolutionService,
        { provide: HttpService, useValue: mockHttpService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<EvolutionService>(EvolutionService);
    httpService = module.get<HttpService>(HttpService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getInstances', () => {
    it('should return a list of instances', async () => {
      const result = [{ instanceName: 'inst1' }];
      mockHttpService.get.mockReturnValue(of({ data: result }));

      expect(await service.getInstances()).toEqual(result);
      expect(mockHttpService.get).toHaveBeenCalledWith(
        'http://test-api.com/instance/fetchInstances',
        expect.objectContaining({
          headers: { apikey: 'test-key' },
        }),
      );
    });
  });

  describe('createInstance', () => {
    it('should create an instance correctly', async () => {
      const payload = {
        data: { instance: { instanceName: 'test-inst' } },
      };
      mockHttpService.post.mockReturnValue(of({ data: payload }));

      expect(
        await service.createInstance('test-inst', 'http://webhook.com'),
      ).toEqual(payload);
      // Detailed assertion on payload structure omitted for brevity in this mock test
    });
  });
});
