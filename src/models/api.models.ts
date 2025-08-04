// Request and response models/interfaces
import { IsString, IsOptional, IsObject, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
  @ApiPropertyOptional({
    description: 'The API endpoint to forward the request to',
    example: '/users/123',
    type: String,
  })
  @IsString()
  @IsOptional()
  endpoint?: string;

  @ApiPropertyOptional({
    description: 'HTTP method for the request',
    example: 'GET',
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    default: 'GET',
  })
  @IsString()
  @IsOptional()
  method?: string;

  @ApiPropertyOptional({
    description: 'Request headers to forward',
    example: { 'Content-Type': 'application/json', 'Authorization': 'Bearer token' },
    type: 'object',
  })
  @IsObject()
  @IsOptional()
  headers?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Request body data',
    example: { name: 'John Doe', email: 'john@example.com' },
  })
  @IsOptional()
  body?: any;

  @ApiPropertyOptional({
    description: 'URL parameters',
    example: { id: '123', category: 'users' },
    type: 'object',
  })
  @IsObject()
  @IsOptional()
  params?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Query parameters',
    example: { page: '1', limit: '10', search: 'john' },
    type: 'object',
  })
  @IsObject()
  @IsOptional()
  query?: Record<string, string>;
}

// Health check response
export class HealthCheckResponse {
  @ApiProperty({
    description: 'Service status',
    example: 'healthy',
    enum: ['healthy', 'unhealthy'],
  })
  status: string;

  @ApiProperty({
    description: 'Current timestamp',
    example: '2024-01-01T12:00:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Application uptime in seconds',
    example: 3600,
  })
  uptime: number;

  @ApiProperty({
    description: 'Application version',
    example: '1.0.0',
  })
  version: string;
}

// Forward request DTO
export class ForwardRequestDto {
  @ApiProperty({
    description: 'HTTP method for the request',
    example: 'POST',
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
  })
  @IsString()
  method: string;

  @ApiProperty({
    description: 'The API endpoint to forward the request to',
    example: '/api/users',
  })
  @IsString()
  endpoint: string;

  @ApiPropertyOptional({
    description: 'Request headers to forward',
    example: { 'Content-Type': 'application/json' },
    type: 'object',
  })
  @IsObject()
  @IsOptional()
  headers?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Request body data',
    example: { name: 'John Doe', email: 'john@example.com' },
  })
  @IsOptional()
  body?: any;

  @ApiPropertyOptional({
    description: 'Query parameters',
    example: { page: '1', limit: '10' },
    type: 'object',
  })
  @IsObject()
  @IsOptional()
  query?: Record<string, string>;
}

// API Response DTO
export class ApiResponseDto<T = any> {
  @ApiProperty({
    description: 'Response code',
    example: 'SUCCESS',
  })
  code: string;

  @ApiProperty({
    description: 'Response message',
    example: 'Request processed successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Response data',
    example: { id: 1, name: 'John Doe' },
  })
  data: T;
}

// Error Response DTO
export class ErrorResponseDto {
  @ApiProperty({
    description: 'Error code',
    example: 'BAD_REQUEST',
  })
  code: string;

  @ApiProperty({
    description: 'Error message',
    example: 'Invalid request parameters',
  })
  message: string;

  @ApiPropertyOptional({
    description: 'Additional error details',
    example: { field: 'email', error: 'Invalid email format' },
  })
  details?: any;

  @ApiProperty({
    description: 'Error timestamp',
    example: '2024-01-01T12:00:00.000Z',
  })
  timestamp: string;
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