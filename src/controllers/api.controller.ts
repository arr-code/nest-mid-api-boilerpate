// API proxy controller for handling incoming requests
import { 
  Controller, 
  Post, 
  Get, 
  Body, 
  Param, 
  Query, 
  Headers,
  HttpCode,
  HttpStatus,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import { ApiProxyService } from '@/services/api-proxy.service';
import { ResponseFormatter } from '@/utils/response-formatter';
import { ProxyRequestDto, HealthCheckResponse } from '@/models/api.models';

@Controller('api')
export class ApiController {
  constructor(private readonly apiProxyService: ApiProxyService) {}

  /**
   * Health check endpoint
   */
  @Get('health')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle() // Skip rate limiting for health checks
  async healthCheck(): Promise<any> {
    const healthData = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    };

    return ResponseFormatter.success(healthData, 'Service is healthy');
  }

  /**
   * External API health check
   */
  @Get('external-health')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle() // Skip rate limiting for health checks
  async externalHealthCheck(): Promise<any> {
    return await this.apiProxyService.healthCheck();
  }

  /**
   * Generic proxy endpoint for forwarding requests
   */
  @Post('proxy')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ transform: true }))
  @Throttle({ default: { limit: 50, ttl: 60000 } }) // More restrictive for proxy endpoints
  async proxyRequest(@Body() request: ProxyRequestDto): Promise<any> {
    return await this.apiProxyService.forwardRequest(request);
  }

  /**
   * Dynamic proxy endpoint with path parameter
   */
  @Post('proxy/:endpoint(*)')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } }) // Even more restrictive for dynamic endpoints
  async proxyWithEndpoint(
    @Param('endpoint') endpoint: string,
    @Body() body: any,
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ): Promise<any> {
    const request: ProxyRequestDto = {
      endpoint: `/${endpoint}`,
      method: 'POST',
      body,
      query,
      headers: this.sanitizeHeaders(headers),
    };

    return await this.apiProxyService.forwardRequest(request);
  }

  /**
   * GET proxy with dynamic endpoint
   */
  @Get('proxy/:endpoint(*)')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 60, ttl: 60000 } }) // Less restrictive for GET requests
  async getProxyWithEndpoint(
    @Param('endpoint') endpoint: string,
    @Query() query: Record<string, string>,
    @Headers() headers: Record<string, string>,
  ): Promise<any> {
    const request: ProxyRequestDto = {
      endpoint: `/${endpoint}`,
      method: 'GET',
      query,
      headers: this.sanitizeHeaders(headers),
    };

    return await this.apiProxyService.forwardRequest(request);
  }

  /**
   * Generic endpoint for any HTTP method
   */
  @Post('forward')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ transform: true }))
  @Throttle({ default: { limit: 20, ttl: 60000 } }) // Most restrictive for flexible forwarding
  async forwardRequest(
    @Body() request: {
      method: string;
      endpoint: string;
      headers?: Record<string, string>;
      body?: any;
      query?: Record<string, string>;
    }
  ): Promise<any> {
    const proxyRequest: ProxyRequestDto = {
      method: request.method || 'GET',
      endpoint: request.endpoint,
      headers: request.headers,
      body: request.body,
      query: request.query,
    };

    return await this.apiProxyService.forwardRequest(proxyRequest);
  }

  /**
   * Sanitize headers to remove sensitive information
   */
  private sanitizeHeaders(headers: Record<string, string>): Record<string, string> {
    const sanitized = { ...headers };
    
    // Remove sensitive headers that shouldn't be forwarded
    delete sanitized['host'];
    delete sanitized['connection'];
    delete sanitized['content-length'];
    delete sanitized['x-forwarded-for'];
    delete sanitized['x-real-ip'];
    
    return sanitized;
  }
}