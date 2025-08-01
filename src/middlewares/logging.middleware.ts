// Logging middleware for request/response logging
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { Logger } from '@/utils/logger';

@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  constructor(private readonly logger: Logger) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const startTime = Date.now();
    const originalSend = res.send;
    let responseBody: any;

    // Capture response body
    res.send = function (body: any) {
      responseBody = body;
      return originalSend.call(this, body);
    };

    // Log after response is sent
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const clientIp = this.getClientIp(req);

      const logEntry = {
        timestamp: new Date().toISOString(),
        method: req.method,
        route: req.originalUrl,
        clientIp,
        requestBody: req.body,
        responseBody: this.parseResponseBody(responseBody),
        statusCode: res.statusCode,
        duration,
      };

      this.logger.log(logEntry);
    });

    next();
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

  private parseResponseBody(body: any): any {
    if (!body) return null;
    
    try {
      // If body is a string, try to parse it as JSON
      if (typeof body === 'string') {
        return JSON.parse(body);
      }
      return body;
    } catch (error) {
      // If parsing fails, return the raw body
      return body;
    }
  }
}