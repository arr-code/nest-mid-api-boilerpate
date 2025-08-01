// IP whitelist middleware for validating client IPs
import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@/config/config.service';
import { ResponseFormatter } from '@/utils/response-formatter';

@Injectable()
export class IpWhitelistMiddleware implements NestMiddleware {
  constructor(private readonly configService: ConfigService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const clientIp = this.getClientIp(req);
    const whitelist = this.configService.security.ip_whitelist;

    if (!this.isIpAllowed(clientIp, whitelist)) {
      const response = ResponseFormatter.forbidden(
        `Access denied for IP: ${clientIp}`
      );
      
      res.status(403).json(response);
      return;
    }

    next();
  }

  private getClientIp(req: Request): string {
    // Check various headers for the real client IP
    const forwarded = req.headers['x-forwarded-for'] as string;
    const realIp = req.headers['x-real-ip'] as string;
    const cfConnectingIp = req.headers['cf-connecting-ip'] as string;
    
    if (forwarded) {
      // X-Forwarded-For can contain multiple IPs, take the first one
      return forwarded.split(',')[0].trim();
    }
    
    if (realIp) {
      return realIp;
    }
    
    if (cfConnectingIp) {
      return cfConnectingIp;
    }
    
    // Fallback to connection remote address
    return req.connection.remoteAddress || req.socket.remoteAddress || req.ip || '127.0.0.1';
  }

  private isIpAllowed(clientIp: string, whitelist: string[]): boolean {
    // Always allow localhost variations
    const localhostIps = ['127.0.0.1', '::1', 'localhost'];
    if (localhostIps.includes(clientIp)) {
      return true;
    }

    // Check against whitelist
    for (const allowedIp of whitelist) {
      try {
        // Handle CIDR notation and single IPs
        if (allowedIp.includes('/')) {
          // CIDR range check
          if (this.isInCidrRange(clientIp, allowedIp)) {
            return true;
          }
        } else {
          // Exact IP match
          if (clientIp === allowedIp) {
            return true;
          }
        }
      } catch (error) {
        console.error(`Invalid IP range in whitelist: ${allowedIp}`, error);
      }
    }

    return false;
  }

  private isInCidrRange(ip: string, cidr: string): boolean {
    try {
      // Simple CIDR check implementation
      const [network, prefixLength] = cidr.split('/');
      const prefix = parseInt(prefixLength, 10);
      
      // Convert IPs to numbers for comparison (simplified for IPv4)
      const ipNum = this.ipToNumber(ip);
      const networkNum = this.ipToNumber(network);
      const mask = (-1 << (32 - prefix)) >>> 0;
      
      return (ipNum & mask) === (networkNum & mask);
    } catch (error) {
      return false;
    }
  }

  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
  }
}