// API proxy service for forwarding requests to external APIs
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@/config/config.service';
import { Logger } from '@/utils/logger';
import { ResponseFormatter } from '@/utils/response-formatter';
import { 
  ApiRequest, 
  ExternalApiResponse,
  ProxyRequestDto 
} from '@/models/api.models';
import { AxiosResponse, AxiosError } from 'axios';
import { firstValueFrom, timeout, catchError } from 'rxjs';

@Injectable()
export class ApiProxyService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly logger: Logger,
  ) {}

  async forwardRequest(request: ProxyRequestDto): Promise<any> {
    try {
      const apiConfig = this.configService.api;
      const method = request.method?.toLowerCase() || 'get';
      const endpoint = request.endpoint || '';
      const url = `${apiConfig.base_url}${endpoint}`;

      // Prepare request configuration
      const requestConfig = {
        method: method as any,
        url,
        headers: {
          'Content-Type': 'application/json',
          ...request.headers,
          // Add API key if configured
          ...(this.configService.auth.api_key ? {
            'Authorization': `Bearer ${this.configService.auth.api_key}`
          } : {}),
        },
        ...(request.body ? { data: request.body } : {}),
        ...(request.params ? { params: request.params } : {}),
        timeout: apiConfig.timeout,
      };

      this.logger.info('Forwarding request to external API', {
        url,
        method,
        headers: requestConfig.headers,
      });

      // Make the HTTP request with timeout and retry logic
      const response = await this.makeRequestWithRetry(requestConfig, apiConfig.retry_attempts);

      this.logger.info('Received response from external API', {
        status: response.status,
        url,
      });

      return ResponseFormatter.success(response.data, 'Request forwarded successfully');

    } catch (error) {
      return this.handleError(error);
    }
  }

  private async makeRequestWithRetry(config: any, maxRetries: number): Promise<any> {
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response$ = this.httpService.request(config).pipe(
          timeout(config.timeout),
          catchError((error: AxiosError) => {
            throw error;
          })
        );

        const response = await firstValueFrom(response$);
        return response;
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
          this.logger.info(`Request attempt ${attempt} failed, retrying in ${delay}ms`, {
            error: error.message,
            attempt,
            maxRetries,
          });
          
          await this.sleep(delay);
        }
      }
    }

    throw lastError;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private handleError(error: any): any {
    this.logger.error('Error in API proxy service', error);

    // Handle Axios errors
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const message = error.response.data?.message || error.message;
      
      if (status === 404) {
        return ResponseFormatter.notFound('External API endpoint not found');
      } else if (status === 401) {
        return ResponseFormatter.unauthorized('Authentication failed with external API');
      } else if (status === 403) {
        return ResponseFormatter.forbidden('Access forbidden by external API');
      } else if (status >= 500) {
        return ResponseFormatter.internalError('External API server error');
      } else {
        return ResponseFormatter.error(message, 'EXTERNAL_API_ERROR', error.response.data);
      }
    } else if (error.code === 'ECONNABORTED' || error.name === 'TimeoutError') {
      // Request timeout
      return ResponseFormatter.timeout('Request to external API timed out');
    } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      // Network errors
      return ResponseFormatter.error('Unable to connect to external API', 'CONNECTION_ERROR');
    } else {
      // Other errors
      return ResponseFormatter.internalError('An unexpected error occurred');
    }
  }

  async healthCheck(): Promise<any> {
    try {
      const apiConfig = this.configService.api;
      const healthUrl = `${apiConfig.base_url}/health`;

      const response$ = this.httpService.get(healthUrl).pipe(
        timeout(5000), // 5 second timeout for health check
      );

      const response = await firstValueFrom(response$);
      
      return ResponseFormatter.success({
        external_api_status: 'healthy',
        response_time: Date.now(),
        status_code: response.status,
      }, 'External API is healthy');

    } catch (error) {
      return ResponseFormatter.error('External API health check failed', 'HEALTH_CHECK_FAILED', {
        error: error.message,
      });
    }
  }
}