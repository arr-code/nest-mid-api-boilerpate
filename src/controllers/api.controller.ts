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
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiParam, 
  ApiQuery,
  ApiBody,
  ApiHeader,
  ApiBearerAuth,
  ApiSecurity,
} from '@nestjs/swagger';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import { ApiProxyService } from '@/services/api-proxy.service';
import { ResponseFormatter } from '@/utils/response-formatter';
import { 
  ProxyRequestDto, 
  HealthCheckResponse, 
  ForwardRequestDto,
  ApiResponseDto,
  ErrorResponseDto,
} from '@/models/api.models';

@ApiTags('api')
@Controller('api')
export class ApiController {
  constructor(private readonly apiProxyService: ApiProxyService) {}

  /**
   * Health check endpoint
   */
  @Get('health')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle() // Skip rate limiting for health checks
  @ApiOperation({ 
    summary: 'Health Check', 
    description: 'Check the health status of the API service',
    tags: ['health'],
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Service is healthy',
    type: ApiResponseDto<HealthCheckResponse>,
    example: {
      code: 'SUCCESS',
      message: 'Service is healthy',
      data: {
        status: 'healthy',
        timestamp: '2024-01-01T12:00:00.000Z',
        uptime: 3600,
        version: '1.0.0'
      }
    }
  })
  @ApiResponse({ 
    status: 500, 
    description: 'Service is unhealthy',
    type: ErrorResponseDto,
  })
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
  @ApiOperation({ 
    summary: 'External API Health Check', 
    description: 'Check the health status of the external API service',
    tags: ['health'],
  })
  @ApiResponse({ 
    status: 200, 
    description: 'External API is healthy',
    type: ApiResponseDto,
  })
  @ApiResponse({ 
    status: 500, 
    description: 'External API is unhealthy',
    type: ErrorResponseDto,
  })
  @ApiResponse({ 
    status: 503, 
    description: 'External API is unavailable',
    type: ErrorResponseDto,
  })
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
  @ApiOperation({ 
    summary: 'Generic Proxy Request', 
    description: 'Forward a request to an external API with configurable parameters',
    tags: ['proxy'],
  })
  @ApiBody({ 
    type: ProxyRequestDto,
    description: 'Proxy request configuration',
    examples: {
      'GET Request': {
        summary: 'Simple GET request',
        value: {
          endpoint: '/users',
          method: 'GET',
          query: { page: '1', limit: '10' }
        }
      },
      'POST Request': {
        summary: 'POST request with body',
        value: {
          endpoint: '/users',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: { name: 'John Doe', email: 'john@example.com' }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Request forwarded successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - invalid parameters',
    type: ErrorResponseDto,
  })
  @ApiResponse({ 
    status: 429, 
    description: 'Too many requests - rate limit exceeded',
    type: ErrorResponseDto,
  })
  @ApiResponse({ 
    status: 500, 
    description: 'Internal server error',
    type: ErrorResponseDto,
  })
  @ApiSecurity('api-key')
  async proxyRequest(@Body() request: ProxyRequestDto): Promise<any> {
    return await this.apiProxyService.forwardRequest(request);
  }

  /**
   * Dynamic proxy endpoint with path parameter
   */
  @Post('proxy/:endpoint(*)')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } }) // Even more restrictive for dynamic endpoints
  @ApiOperation({ 
    summary: 'Dynamic POST Proxy', 
    description: 'Forward a POST request to a dynamic endpoint path',
    tags: ['proxy'],
  })
  @ApiParam({ 
    name: 'endpoint', 
    description: 'Dynamic endpoint path to forward the request to',
    example: 'users/123/posts',
    type: 'string',
  })
  @ApiBody({ 
    description: 'Request body to forward',
    examples: {
      'User Update': {
        summary: 'Update user data',
        value: { name: 'John Doe', email: 'john@example.com' }
      },
      'Create Post': {
        summary: 'Create a new post',
        value: { title: 'My Post', content: 'Post content here' }
      }
    }
  })
  @ApiQuery({ 
    name: 'query', 
    description: 'Query parameters to forward',
    required: false,
    type: 'object',
    example: { page: '1', limit: '10' }
  })
  @ApiHeader({ 
    name: 'headers', 
    description: 'Custom headers to forward',
    required: false,
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Request forwarded successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request',
    type: ErrorResponseDto,
  })
  @ApiResponse({ 
    status: 429, 
    description: 'Rate limit exceeded',
    type: ErrorResponseDto,
  })
  @ApiSecurity('api-key')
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
  @ApiOperation({ 
    summary: 'Dynamic GET Proxy', 
    description: 'Forward a GET request to a dynamic endpoint path',
    tags: ['proxy'],
  })
  @ApiParam({ 
    name: 'endpoint', 
    description: 'Dynamic endpoint path to forward the request to',
    example: 'users/123',
    type: 'string',
  })
  @ApiQuery({ 
    name: 'query', 
    description: 'Query parameters to forward',
    required: false,
    type: 'object',
    example: { include: 'profile,posts', fields: 'id,name,email' }
  })
  @ApiHeader({ 
    name: 'headers', 
    description: 'Custom headers to forward',
    required: false,
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Request forwarded successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Resource not found',
    type: ErrorResponseDto,
  })
  @ApiResponse({ 
    status: 429, 
    description: 'Rate limit exceeded',
    type: ErrorResponseDto,
  })
  @ApiSecurity('api-key')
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
  @ApiOperation({ 
    summary: 'Flexible Request Forwarder', 
    description: 'Forward any HTTP method request with full configuration flexibility',
    tags: ['proxy'],
  })
  @ApiBody({ 
    type: ForwardRequestDto,
    description: 'Complete request configuration',
    examples: {
      'PUT Request': {
        summary: 'Update resource with PUT',
        value: {
          method: 'PUT',
          endpoint: '/users/123',
          headers: { 'Content-Type': 'application/json' },
          body: { name: 'Updated Name', email: 'updated@example.com' }
        }
      },
      'DELETE Request': {
        summary: 'Delete resource',
        value: {
          method: 'DELETE',
          endpoint: '/users/123',
          headers: { 'Authorization': 'Bearer token' }
        }
      },
      'PATCH Request': {
        summary: 'Partial update with PATCH',
        value: {
          method: 'PATCH',
          endpoint: '/users/123',
          body: { email: 'newemail@example.com' }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Request forwarded successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - invalid method or parameters',
    type: ErrorResponseDto,
  })
  @ApiResponse({ 
    status: 429, 
    description: 'Rate limit exceeded',
    type: ErrorResponseDto,
  })
  @ApiSecurity('api-key')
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