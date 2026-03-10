import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { PerformanceInterceptor } from './common/interceptors/performance.interceptor';
import { CacheControlInterceptor } from './common/interceptors/cache-control.interceptor';
import helmet from 'helmet';
import compression from 'compression';
import { winstonLogger } from './common/config/winston.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: winstonLogger,
  });

  // 1. Security Headers (Helmet)
  app.use(helmet());

  // 2. Encryption/Compression
  app.use(compression());

  // 3. Enable CORS (Restricted)
  app.enableCors({
    origin: process.env.FRONTEND_URL?.split(',') || [],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // 4. API Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // 5. Global API Prefix
  app.setGlobalPrefix('api');

  // 6. Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties not in DTO
      transform: true, // Auto-transform payloads to DTO instances
      forbidNonWhitelisted: true, // Throw error if extra properties exist
    }),
  );

  // 7. Global Exception Filter
  const httpAdapter = app.get(HttpAdapterHost);
  app.useGlobalFilters(new AllExceptionsFilter(httpAdapter));

  // 8. Global Interceptors
  app.useGlobalInterceptors(
    new PerformanceInterceptor(),
    new CacheControlInterceptor(),
  );

  // 8. Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('Prospera Nexus Backend')
    .setDescription('Dedicated Node.js Backend for Prospera Nexus')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
