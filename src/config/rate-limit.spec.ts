// Unit tests for rate limiting configuration
import { ConfigService } from '../config/config.service';

describe('Rate Limiting Configuration', () => {
  let configService: ConfigService;

  beforeEach(() => {
    // Mock the config file reading
    jest.spyOn(require('fs'), 'readFileSync').mockReturnValue(`
[rate_limit]
enabled = true
ttl = 60000
limit = 100
skip_successful_requests = false
skip_failed_requests = false
block_duration = 300000
whitelist_ips = ["127.0.0.1", "::1"]

[api]
base_url = "https://api.example.com"
timeout = 30000
retry_attempts = 3

[security]
ip_whitelist = ["127.0.0.1", "::1"]

[auth]
api_key = "test-key"
secret_key = "test-secret"

[cors]
enabled = true
origin = "*"
methods = ["GET", "POST"]
allowed_headers = ["Content-Type"]

[logging]
level = "info"
file_path = "./logs/app.log"
console_output = true
log_requests = true
log_responses = true
    `);

    configService = new ConfigService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('rateLimit configuration', () => {
    it('should load rate limit configuration correctly', () => {
      const rateLimitConfig = configService.rateLimit;
      
      expect(rateLimitConfig).toBeDefined();
      expect(rateLimitConfig.enabled).toBe(true);
      expect(rateLimitConfig.ttl).toBe(60000);
      expect(rateLimitConfig.limit).toBe(100);
      expect(rateLimitConfig.skip_successful_requests).toBe(false);
      expect(rateLimitConfig.skip_failed_requests).toBe(false);
      expect(rateLimitConfig.block_duration).toBe(300000);
      expect(rateLimitConfig.whitelist_ips).toEqual(['127.0.0.1', '::1']);
    });

    it('should provide correct time window settings', () => {
      const rateLimitConfig = configService.rateLimit;
      
      // 60000ms = 1 minute
      expect(rateLimitConfig.ttl).toBe(60000);
      // 300000ms = 5 minutes
      expect(rateLimitConfig.block_duration).toBe(300000);
    });

    it('should have reasonable default limits', () => {
      const rateLimitConfig = configService.rateLimit;
      
      expect(rateLimitConfig.limit).toBeGreaterThan(0);
      expect(rateLimitConfig.limit).toBeLessThanOrEqual(1000); // Reasonable upper bound
      expect(rateLimitConfig.ttl).toBeGreaterThan(1000); // At least 1 second
    });

    it('should include localhost in whitelist', () => {
      const rateLimitConfig = configService.rateLimit;
      
      expect(rateLimitConfig.whitelist_ips).toContain('127.0.0.1');
      expect(rateLimitConfig.whitelist_ips).toContain('::1');
    });
  });
});