import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

export async function createApp() {
  const logger = new Logger('FlowGateAPI');
  const app = await NestFactory.create(AppModule, { abortOnError: false });

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);
  expressApp.disable('x-powered-by');

  const rawCorsOrigin =
    process.env.CORS_ORIGIN ||
    (process.env.NODE_ENV === 'production'
      ? 'https://flowgate-web.vercel.app'
      : 'http://localhost:3000,http://127.0.0.1:3000');

  if (rawCorsOrigin.trim() === '*') {
    logger.warn(
      'CORS_ORIGIN is set to "*"; credentials are disabled for wildcard origins. Set explicit origins in production.',
    );
    app.enableCors({
      origin: '*',
      credentials: false,
    });
  } else {
    const allowedOrigins = rawCorsOrigin
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    app.enableCors({
      origin: allowedOrigins,
      credentials: true,
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('FlowGate Enterprise API')
    .setDescription(
      'FlowGate Multi-Tenant Approval Workflow Platform & DAG Execution Engine REST API',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT access token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'FlowGate API Documentation',
  });

  return app;
}

async function bootstrap() {
  const logger = new Logger('FlowGateAPI');
  const app = await createApp();
  const port = process.env.API_PORT || process.env.PORT || 4000;
  await app.listen(port, '0.0.0.0');
  logger.log(`FlowGate API is running on port: ${port}`);
  logger.log(`Health check available at: /health`);
  logger.log(`OpenAPI documentation available at: /api/docs`);
}

if (require.main === module) void bootstrap();
