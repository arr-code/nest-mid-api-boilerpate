// Main application entry point
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ConfigService } from '@/config/config.service';
import { ResponseFormatter } from '@/utils/response-formatter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Get configuration service
  const configService = app.get(ConfigService);
  const corsConfig = configService.cors;

  // Enable CORS with configuration
  if (corsConfig.enabled) {
    app.enableCors({
      origin: corsConfig.origin,
      methods: corsConfig.methods,
      allowedHeaders: corsConfig.allowed_headers,
      credentials: true,
    });
  }

  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  }));

  // Global exception filter for consistent error responses
  app.useGlobalFilters({
    catch(exception: any, host: any) {
      const ctx = host.switchToHttp();
      const response = ctx.getResponse();
      const request = ctx.getRequest();

      let status = 500;
      let message = 'Internal server error';
      let code = 'INTERNAL_ERROR';

      if (exception.getStatus) {
        status = exception.getStatus();
        message = exception.message || exception.getResponse?.()?.message || message;
        
        switch (status) {
          case 400:
            code = 'BAD_REQUEST';
            break;
          case 401:
            code = 'UNAUTHORIZED';
            break;
          case 403:
            code = 'FORBIDDEN';
            break;
          case 404:
            code = 'NOT_FOUND';
            break;
          case 422:
            code = 'VALIDATION_ERROR';
            break;
          case 429:
            code = 'TOO_MANY_REQUESTS';
            break;
          default:
            code = 'ERROR';
        }
      }

      const errorResponse = ResponseFormatter.error(message, code, {
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
      });

      response.status(status).json(errorResponse);
    },
  });

  // Set global prefix
  app.setGlobalPrefix('v1');

  // Start the application
  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  console.log(`🚀 Application is running on: http://localhost:${port}/v1`);
  console.log(`📋 Health check: http://localhost:${port}/v1/api/health`);
  console.log(`🔄 Proxy endpoint: http://localhost:${port}/v1/api/proxy`);
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

bootstrap();