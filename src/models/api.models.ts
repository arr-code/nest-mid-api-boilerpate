// Request and response models/interfaces
import { IsString, IsOptional, IsObject, IsNumber } from 'class-validator';

// Generic API request interface
export interface ApiRequest {
  endpoint?: string;
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  params?: Record<string, string>;
  query?: Record<string, string>;
}

// Generic API response interface
export interface ApiResponse<T = any> {
  code: string;
  message: string;
  data: T;
}

// External API response interface
export interface ExternalApiResponse {
  status: number;
  data: any;
  headers?: Record<string, string>;
}

// Proxy request DTO
export class ProxyRequestDto {
  @IsString()
  @IsOptional()
  endpoint?: string;

  @IsString()
  @IsOptional()
  method?: string;

  @IsObject()
  @IsOptional()
  headers?: Record<string, string>;

  @IsOptional()
  body?: any;

  @IsObject()
  @IsOptional()
  params?: Record<string, string>;

  @IsObject()
  @IsOptional()
  query?: Record<string, string>;
}

// Health check response
export interface HealthCheckResponse {
  status: string;
  timestamp: string;
  uptime: number;
  version: string;
}

// Error response interface
export interface ErrorResponse {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
}

// Configuration validation interfaces
export interface ConfigValidation {
  isValid: boolean;
  errors: string[];
}

// Request context interface for middleware
export interface RequestContext {
  requestId: string;
  startTime: number;
  clientIp: string;
  userAgent?: string;
}

// Timeout configuration interface
export interface TimeoutConfig {
  request: number;
  connection: number;
  response: number;
}