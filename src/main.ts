// Main application entry point
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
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

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('NestJS Mid Boilerplate API')
    .setDescription('Clean and minimal NestJS boilerplate for middle API service with proxy capabilities')
    .setVersion('1.0.0')
    .addTag('api', 'Main API endpoints')
    .addTag('proxy', 'API proxy endpoints')
    .addTag('health', 'Health check endpoints')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'X-API-Key',
        in: 'header',
        description: 'API Key for external service authentication',
      },
      'api-key',
    )
    .addServer('http://localhost:3000/v1', 'Development server')
    .addServer('https://api.yourdomain.com/v1', 'Production server')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
    customSiteTitle: 'NestJS Mid Boilerplate API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: `
      .topbar-wrapper img {
        content: url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJMMTMuMDkgOC4yNkwyMCA5TDEzLjA5IDE1Ljc0TDEyIDIyTDEwLjkxIDE1Ljc0TDQgOUwxMC45MSA4LjI2TDEyIDJaIiBmaWxsPSIjRUEzMzIzIi8+Cjwvc3ZnPgo=');
        width: 40px;
        height: auto;
      }
      .swagger-ui .topbar { background-color: #1f2937; }
    `,
  });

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
  console.log(`📖 API Documentation: http://localhost:${port}/api-docs`);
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