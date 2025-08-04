// Application module - main module configuration
import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@/config/config.module';
import { ConfigService } from '@/config/config.service';
import { Logger } from '@/utils/logger';
import { ApiProxyService } from '@/services/api-proxy.service';
import { ApiController } from '@/controllers/api.controller';
import { IpWhitelistMiddleware } from '@/middlewares/ip-whitelist.middleware';
import { LoggingMiddleware } from '@/middlewares/logging.middleware';
import { CustomThrottlerGuard } from '@/middlewares/rate-limit.guard';

@Module({
  imports: [
    ConfigModule,
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 3,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const rateLimitConfig = configService.rateLimit;
        return [
          {
            name: 'default',
            ttl: rateLimitConfig.ttl,
            limit: rateLimitConfig.limit,
            skipSuccessfulRequests: rateLimitConfig.skip_successful_requests,
            skipFailedRequests: rateLimitConfig.skip_failed_requests,
          },
        ];
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [ApiController],
  providers: [
    Logger,
    ApiProxyService,
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply IP whitelist middleware to all routes
    consumer
      .apply(IpWhitelistMiddleware)
      .forRoutes('*');
    
    // Apply logging middleware to all routes
    consumer
      .apply(LoggingMiddleware)
      .forRoutes('*');
  }
}