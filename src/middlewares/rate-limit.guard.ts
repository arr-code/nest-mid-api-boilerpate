// Custom rate limiting guard with IP-based whitelist and configuration
import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModuleOptions } from '@nestjs/throttler';
import { ThrottlerStorage } from '@nestjs/throttler/dist/throttler-storage.interface';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@/config/config.service';
import { ResponseFormatter } from '@/utils/response-formatter';
import { Request, Response } from 'express';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  constructor(
    options: ThrottlerModuleOptions,
    storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly configService: ConfigService
  ) {
    super(options, storageService, reflector);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rateLimitConfig = this.configService.rateLimit;
    
    // Skip rate limiting if disabled
    if (!rateLimitConfig.enabled) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const clientIp = this.getClientIp(request);

    // Check if IP is whitelisted
    if (this.isIpWhitelisted(clientIp, rateLimitConfig.whitelist_ips)) {
      return true;
    }

    try {
      // Call the parent throttler guard
      return await super.canActivate(context);
    } catch (error) {
      // Handle rate limit exceeded
      const errorResponse = ResponseFormatter.error(
        'Rate limit exceeded. Please try again later.',
        'RATE_LIMIT_EXCEEDED',
        {
          limit: rateLimitConfig.limit,
          window: `${rateLimitConfig.ttl / 1000}s`,
          retryAfter: `${rateLimitConfig.block_duration / 1000}s`,
          clientIp: clientIp,
        }
      );

      response.status(429).json(errorResponse);
      return false;
    }
  }

  protected async getTracker(req: Request): Promise<string> {
    // Use client IP as the tracking key
    return this.getClientIp(req);
  }

  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'] as string;
    const realIp = req.headers['x-real-ip'] as string;
    const cfConnectingIp = req.headers['cf-connecting-ip'] as string;
    
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    
    if (realIp) {
      return realIp;
    }
    
    if (cfConnectingIp) {
      return cfConnectingIp;
    }
    
    return req.connection.remoteAddress || req.socket.remoteAddress || req.ip || '127.0.0.1';
  }

  private isIpWhitelisted(clientIp: string, whitelist: string[]): boolean {
    // Always allow localhost variations
    const localhostIps = ['127.0.0.1', '::1', 'localhost'];
    if (localhostIps.includes(clientIp)) {
      return true;
    }

    // Check against configured whitelist
    return whitelist.includes(clientIp);
  }
}