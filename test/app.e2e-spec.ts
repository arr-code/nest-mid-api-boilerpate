// Simple test script to verify basic functionality
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { ConfigService } from '../src/config/config.service';
import { ResponseFormatter } from '../src/utils/response-formatter';

describe('Application Bootstrap Test', () => {
  let app: TestingModule;
  let configService: ConfigService;

  beforeEach(async () => {
    app = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    configService = app.get<ConfigService>(ConfigService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('should load configuration correctly', () => {
    expect(configService).toBeDefined();
    expect(configService.api).toBeDefined();
    expect(configService.security).toBeDefined();
    expect(configService.cors).toBeDefined();
  });

  it('should format responses correctly', () => {
    const successResponse = ResponseFormatter.success({ test: 'data' }, 'Test message');
    expect(successResponse.code).toBe('SUCCESS');
    expect(successResponse.message).toBe('Test message');
    expect(successResponse.data).toEqual({ test: 'data' });

    const errorResponse = ResponseFormatter.error('Test error', 'TEST_ERROR');
    expect(errorResponse.code).toBe('TEST_ERROR');
    expect(errorResponse.message).toBe('Test error');
  });
});