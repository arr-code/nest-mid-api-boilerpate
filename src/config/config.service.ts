// Configuration service for loading TOML configuration
import { Injectable } from '@nestjs/common';
import * as toml from 'toml';
import * as fs from 'fs';
import * as path from 'path';

export interface ApiConfig {
  base_url: string;
  timeout: number;
  retry_attempts: number;
}

export interface SecurityConfig {
  ip_whitelist: string[];
}

export interface AuthConfig {
  api_key: string;
  secret_key: string;
}

export interface CorsConfig {
  enabled: boolean;
  origin: string;
  methods: string[];
  allowed_headers: string[];
}

export interface LoggingConfig {
  level: string;
  file_path: string;
  console_output: boolean;
  log_requests: boolean;
  log_responses: boolean;
}

export interface RateLimitConfig {
  enabled: boolean;
  ttl: number;
  limit: number;
  skip_successful_requests: boolean;
  skip_failed_requests: boolean;
  block_duration: number;
  whitelist_ips: string[];
}

export interface AppConfig {
  api: ApiConfig;
  security: SecurityConfig;
  auth: AuthConfig;
  cors: CorsConfig;
  logging: LoggingConfig;
  rate_limit: RateLimitConfig;
}

@Injectable()
export class ConfigService {
  private config: AppConfig;

  constructor() {
    this.loadConfig();
  }

  private loadConfig(): void {
    try {
      const configPath = path.join(process.cwd(), 'config.toml');
      const configFile = fs.readFileSync(configPath, 'utf8');
      this.config = toml.parse(configFile) as AppConfig;
    } catch (error) {
      console.error('Failed to load configuration:', error.message);
      process.exit(1);
    }
  }

  get api(): ApiConfig {
    return this.config.api;
  }

  get security(): SecurityConfig {
    return this.config.security;
  }

  get auth(): AuthConfig {
    return this.config.auth;
  }

  get cors(): CorsConfig {
    return this.config.cors;
  }

  get logging(): LoggingConfig {
    return this.config.logging;
  }

  get rateLimit(): RateLimitConfig {
    return this.config.rate_limit;
  }
}